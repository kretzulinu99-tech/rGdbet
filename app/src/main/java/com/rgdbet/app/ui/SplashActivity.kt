package com.rgdbet.app.ui

import android.content.Intent
import android.os.Bundle
import android.util.Log
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthState
import com.rgdbet.app.legal.Consent
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

class SplashActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // „Deschide aplicația” de pe pagina de cont a site-ului: dacă aplicația e deja deschisă, revine exact unde era
        if (intent?.action == Intent.ACTION_VIEW && !isTaskRoot) { finish(); return }
        // vârsta și termenii, înainte de orice autentificare
        if (!Consent.isGiven(this)) { startActivity(Intent(this, ConsentActivity::class.java)); finish(); return }
        val authManager = (application as RgdbetApplication).authManager

        lifecycleScope.launch {
            Log.d("SplashActivity", "Checking auth state...")
            // Așteptăm starea, dar cu un timeout de 3 secunde pentru siguranță
            val state = withTimeoutOrNull(3000) {
                authManager.authState.first { it !is AuthState.Loading }
            }

            Log.d("SplashActivity", "State received: ${state?.javaClass?.simpleName}")     // fără adresa de email în jurnal

            val next = if (state is AuthState.SignedIn) {
                authManager.homeIntent(this@SplashActivity)
            } else {
                Intent(this@SplashActivity, LoginActivity::class.java)
            }
            startActivity(next)
            finish()
        }
    }
}
