package com.rgdbet.app.billing

import android.app.Activity
import android.content.Context
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class BillingManager(private val context: Context) : PurchasesUpdatedListener {

    private val TAG = "BillingManager"
    private val PREMIUM_PRODUCT_ID = "rgdbet_premium"

    private val billingClient = BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .build()

    private val _premiumDetails = MutableStateFlow<ProductDetails?>(null)
    val premiumDetails = _premiumDetails.asStateFlow()

    private val _isPremium = MutableStateFlow(false)
    val isPremium = _isPremium.asStateFlow()

    private val scope = CoroutineScope(Dispatchers.IO)

    /** Mesaje pentru utilizator (produs indisponibil, plată în așteptare...). Afișate de MainActivity. */
    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages: SharedFlow<String> = _messages.asSharedFlow()

    private var retryAttempt = 0

    init {
        startConnection()
    }

    private fun startConnection() {
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(billingResult: BillingResult) {
                if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                    Log.d(TAG, "Billing setup successful")
                    retryAttempt = 0
                    queryPremiumProduct()
                    checkCurrentPurchases()
                } else {
                    Log.e(TAG, "Billing setup failed: ${billingResult.debugMessage}")
                    scheduleReconnect()
                }
            }

            override fun onBillingServiceDisconnected() {
                Log.w(TAG, "Billing service disconnected. Retrying...")
                scheduleReconnect()
            }
        })
    }

    /** Reconectare cu pauză crescătoare (2s, 4s ... max 60s), ca serviciul Play să revină fără intervenția utilizatorului. */
    private fun scheduleReconnect() {
        retryAttempt++
        val wait = minOf(60_000L, 2_000L * (1L shl minOf(retryAttempt, 5)))
        scope.launch {
            delay(wait)
            if (!billingClient.isReady) startConnection()
        }
    }

    private fun queryPremiumProduct() {
        val productList = listOf(
            QueryProductDetailsParams.Product.newBuilder()
                .setProductId(PREMIUM_PRODUCT_ID)
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
        )

        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(productList)
            .build()

        billingClient.queryProductDetailsAsync(params) { billingResult, productDetailsList ->
            if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                _premiumDetails.value = productDetailsList.find { it.productId == PREMIUM_PRODUCT_ID }
                Log.d(TAG, "Product details loaded: ${_premiumDetails.value?.name}")
            } else {
                Log.e(TAG, "Error querying products: ${billingResult.debugMessage}")
            }
        }
    }

    fun launchBillingFlow(activity: Activity) {
        if (!billingClient.isReady) {
            _messages.tryEmit("Magazinul Google Play nu este disponibil acum. Încearcă din nou în câteva secunde.")
            startConnection()
            return
        }
        val productDetails = _premiumDetails.value
        if (productDetails == null) {
            _messages.tryEmit("Abonamentul nu a putut fi încărcat din Google Play. Verifică conexiunea și încearcă din nou.")
            queryPremiumProduct()
            return
        }

        // Prima ofertă disponibilă a abonamentului (lunar/anual se configurează în Play Console)
        val offerToken = productDetails.subscriptionOfferDetails?.firstOrNull()?.offerToken
        if (offerToken.isNullOrEmpty()) {
            _messages.tryEmit("Abonamentul nu are nicio ofertă activă în Google Play.")
            return
        }

        val productDetailsParamsList = listOf(
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(productDetails)
                .setOfferToken(offerToken)
                .build()
        )

        val billingFlowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(productDetailsParamsList)
            .build()

        val r = billingClient.launchBillingFlow(activity, billingFlowParams)
        if (r.responseCode != BillingClient.BillingResponseCode.OK) {
            Log.e(TAG, "launchBillingFlow: ${r.responseCode} ${r.debugMessage}")
            _messages.tryEmit("Nu s-a putut deschide plata (cod ${r.responseCode}).")
        }
    }

    override fun onPurchasesUpdated(billingResult: BillingResult, purchases: List<Purchase>?) {
        if (billingResult.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (purchase in purchases) {
                handlePurchase(purchase)
            }
        } else if (billingResult.responseCode == BillingClient.BillingResponseCode.USER_CANCELED) {
            Log.d(TAG, "User canceled purchase flow")
        } else if (billingResult.responseCode == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            checkCurrentPurchases()
            _messages.tryEmit("Ai deja abonamentul Premium. Se actualizează starea contului.")
        } else {
            Log.e(TAG, "Purchase update error: ${billingResult.debugMessage}")
            _messages.tryEmit("Plata nu a putut fi finalizată (cod ${billingResult.responseCode}).")
        }
    }

    private fun handlePurchase(purchase: Purchase) {
        if (purchase.purchaseState == Purchase.PurchaseState.PENDING) {
            _messages.tryEmit("Plata este în așteptare. Premium se activează automat după confirmare.")
            return
        }
        if (purchase.purchaseState == Purchase.PurchaseState.PURCHASED) {
            if (!purchase.isAcknowledged) {
                val acknowledgeParams = AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchase.purchaseToken)
                    .build()
                
                billingClient.acknowledgePurchase(acknowledgeParams) { billingResult ->
                    if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                        Log.d(TAG, "Purchase acknowledged successfully")
                        _isPremium.value = true
                        
                        // Sincronizăm cu Firestore via PremiumManager
                        val app = context.applicationContext as? com.rgdbet.app.RgdbetApplication
                        app?.let {
                            scope.launch {
                                it.premiumManager.updatePremiumStatus(true)
                            }
                        }
                    }
                }
            } else {
                _isPremium.value = true
            }
        }
    }

    fun checkCurrentPurchases() {
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.SUBS)
            .build()

        billingClient.queryPurchasesAsync(params) { billingResult, purchases ->
            if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                // achiziție neconfirmată (acknowledge) încă în curs de procesare: o confirmăm acum
                purchases.filter { it.products.contains(PREMIUM_PRODUCT_ID) && it.purchaseState == Purchase.PurchaseState.PURCHASED && !it.isAcknowledged }
                    .forEach { handlePurchase(it) }
                val hasPremium = purchases.any { purchase ->
                    purchase.products.contains(PREMIUM_PRODUCT_ID) && 
                    purchase.purchaseState == Purchase.PurchaseState.PURCHASED
                }
                _isPremium.value = hasPremium
                Log.d(TAG, "Premium status check: $hasPremium")
                // oglindim starea reală în Firestore (și o retragem când abonamentul expiră)
                val pm = (context.applicationContext as? com.rgdbet.app.RgdbetApplication)?.premiumManager
                if (pm != null && pm.isPremium.value != hasPremium) scope.launch { pm.updatePremiumStatus(hasPremium) }
            }
        }
    }
}
