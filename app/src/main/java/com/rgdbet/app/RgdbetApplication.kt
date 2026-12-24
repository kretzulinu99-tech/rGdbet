package com.rgdbet.app

import android.app.Application
import com.rgdbet.app.auth.AuthManager
import com.rgdbet.app.billing.BillingManager
import com.rgdbet.app.billing.PremiumManager
import com.google.firebase.auth.FirebaseAuth
import com.rgdbet.app.notify.AppNotifier
import com.rgdbet.app.push.PushTokens
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class RgdbetApplication : Application() {
    lateinit var authManager: AuthManager
        private set
    lateinit var billingManager: BillingManager
        private set
    lateinit var premiumManager: PremiumManager
        private set

    override fun onCreate() {
        super.onCreate()
        authManager = AuthManager()
        billingManager = BillingManager(this)
        premiumManager = PremiumManager()
        AppNotifier.createChannel(this)
        // la fiecare autentificare, tokenul FCM al telefonului se leagă de contul curent
        FirebaseAuth.getInstance().addAuthStateListener { a ->
            if (a.currentUser != null) CoroutineScope(Dispatchers.IO).launch { PushTokens.registerCurrent() }
        }
    }
}
