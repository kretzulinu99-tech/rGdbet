package com.rgdbet.app

import android.app.Application
import android.util.Log
import com.rgdbet.app.auth.AuthManager
import com.rgdbet.app.billing.BillingManager
import com.rgdbet.app.billing.PremiumManager
import com.rgdbet.app.utils.SecurityUtils

class RgdbetApplication : Application() {
    lateinit var authManager: AuthManager
        private set
    lateinit var billingManager: BillingManager
        private set
    lateinit var premiumManager: PremiumManager
        private set

    override fun onCreate() {
        super.onCreate()
        
        // Verificare simplă anti-tamper / root la pornire
        if (SecurityUtils.isDeviceRooted()) {
            Log.w("Security", "Atenție: Aplicația rulează pe un dispozitiv cu drepturi de Root.")
        }

        authManager = AuthManager()
        billingManager = BillingManager(this)
        premiumManager = PremiumManager()
    }
}
