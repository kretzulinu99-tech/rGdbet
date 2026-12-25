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
import com.google.firebase.auth.FirebaseAuth
import java.security.MessageDigest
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

    /** Identificator opac al contului curent, trimis la Google Play: abonamentul aparține contului Rgdbet, nu doar telefonului. */
    private fun accountTag(): String? {
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return null
        return MessageDigest.getInstance("SHA-256").digest(("rgdbet:" + uid).toByteArray())
            .joinToString("") { "%02x".format(it) }.take(48)
    }

    private fun ownedByCurrentUser(p: Purchase): Boolean {
        val tag = accountTag() ?: return false
        return p.accountIdentifiers?.obfuscatedAccountId == tag
    }

    init {
        startConnection()
        // schimbare de cont: starea Premium a contului anterior nu se păstrează; se recalculează pentru contul nou
        FirebaseAuth.getInstance().addAuthStateListener {
            _isPremium.value = false
            if (billingClient.isReady) checkCurrentPurchases()
        }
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

        billingClient.queryProductDetailsAsync(params) { billingResult, result ->
            if (billingResult.responseCode == BillingClient.BillingResponseCode.OK) {
                _premiumDetails.value = result.productDetailsList.find { it.productId == PREMIUM_PRODUCT_ID }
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

        val tag = accountTag()
        if (tag == null) {
            _messages.tryEmit("Autentifică-te în cont înainte de a activa abonamentul.")
            return
        }
        val billingFlowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(productDetailsParamsList)
            .setObfuscatedAccountId(tag)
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
        if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED) return
        if (!ownedByCurrentUser(purchase)) { Log.w(TAG, "Achiziție a altui cont Rgdbet: ignorată"); return }
        if (!purchase.isAcknowledged) {
            val acknowledgeParams = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.purchaseToken).build()
            billingClient.acknowledgePurchase(acknowledgeParams) { r ->
                if (r.responseCode == BillingClient.BillingResponseCode.OK) { Log.d(TAG, "Purchase acknowledged"); _isPremium.value = true }
            }
        } else {
            _isPremium.value = true
        }
    }

    /** Sursa unică de adevăr pentru Premium: abonamentele active din Google Play, legate de contul Rgdbet curent. */
    fun checkCurrentPurchases() {
        val params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()
        billingClient.queryPurchasesAsync(params) { billingResult, purchases ->
            if (billingResult.responseCode != BillingClient.BillingResponseCode.OK) return@queryPurchasesAsync
            val mine = purchases.filter { it.products.contains(PREMIUM_PRODUCT_ID) && ownedByCurrentUser(it) }
            // achiziție neconfirmată (acknowledge) încă în curs de procesare: o confirmăm acum
            mine.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED && !it.isAcknowledged }.forEach { handlePurchase(it) }
            val hasPremium = mine.any { it.purchaseState == Purchase.PurchaseState.PURCHASED }
            _isPremium.value = hasPremium   // fals și la expirare / altă achiziție / alt cont
            Log.d(TAG, "Premium status check: $hasPremium")
        }
    }
}
