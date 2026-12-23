package com.rgdbet.app.auth

import android.util.Log
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException
import com.google.firebase.auth.FirebaseAuthInvalidUserException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import com.google.firebase.auth.FirebaseAuthWeakPasswordException
import com.google.firebase.auth.OAuthProvider
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.firestore.AggregateSource
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class AuthManager {

    private val TAG = "AuthManager"
    private val auth: FirebaseAuth = FirebaseAuth.getInstance()
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()

    private val _state = MutableStateFlow<AuthState>(AuthState.Loading)
    val authState: StateFlow<AuthState> = _state.asStateFlow()

    init {
        updateState()
        auth.addAuthStateListener {
            updateState()
            // după login/înregistrare actualizăm contorul public (o dată pe proces, cu mică întârziere ca să existe documentul noului cont)
            if (auth.currentUser != null && !countSynced) {
                countSynced = true
                scope.launch { kotlinx.coroutines.delay(2500); syncPublicUserCount() }
            }
        }
    }

    private fun updateState() {
        val user = auth.currentUser
        _state.value = if (user != null) {
            AuthState.SignedIn(
                uid            = user.uid,
                email          = user.email,
                displayName    = user.displayName,
                isEmailVerified = user.isEmailVerified
            )
        } else {
            AuthState.SignedOut
        }
    }

    /**
     * Numărul total de jucători. Ecranul de login nu e autentificat, iar `users` cere autentificare,
     * deci contorul public stă într-un document `stats/public` (citire permisă oricui).
     * Emite imediat ultima valoare salvată local, apoi valoarea live din Firestore.
     */
    fun observeUserCount(onUpdate: (Int) -> Unit): com.google.firebase.firestore.ListenerRegistration {
        val cached = userCountPrefs.getInt("userCount", -1)
        if (cached >= 0) onUpdate(cached)
        return db.collection("stats").document("public").addSnapshotListener { snap, e ->
            if (e != null) {
                Log.w(TAG, "stats/public indisponibil: ${e.message}")
                if (auth.currentUser != null) scope.launch { getUserCount().takeIf { it > 0 }?.let { cacheAndEmit(it, onUpdate) } }
                return@addSnapshotListener
            }
            val n = snap?.getLong("userCount")?.toInt()
            if (n != null) cacheAndEmit(n, onUpdate)
            else if (auth.currentUser != null) scope.launch { syncPublicUserCount() }
        }
    }

    private fun cacheAndEmit(n: Int, onUpdate: (Int) -> Unit) {
        userCountPrefs.edit().putInt("userCount", n).apply()
        android.os.Handler(android.os.Looper.getMainLooper()).post { onUpdate(n) }
    }

    private val userCountPrefs by lazy {
        com.google.firebase.FirebaseApp.getInstance().applicationContext
            .getSharedPreferences("auth_prefs", android.content.Context.MODE_PRIVATE)
    }
    private val scope = kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.SupervisorJob() + kotlinx.coroutines.Dispatchers.IO)
    @Volatile private var countSynced = false

    /** Recalculează numărul real de conturi (agregare pe server, 1 citire) și îl publică în stats/public. */
    suspend fun syncPublicUserCount() {
        if (auth.currentUser == null) return
        try {
            val n = getUserCount()
            if (n <= 0) return
            db.collection("stats").document("public")
                .set(mapOf("userCount" to n, "updatedAt" to System.currentTimeMillis())).await()
        } catch (e: Exception) { Log.w(TAG, "sync userCount: ${e.message}") }
    }

    suspend fun getUserCount(): Int = try {
        // Folosim o metodă mai robustă pentru a obține numărul de documente
        db.collection("users").count().get(AggregateSource.SERVER).await().count.toInt()
    } catch (e: Exception) {
        Log.e(TAG, "Error getting user count", e)
        // Dacă e prima dată și colecția nu există, sau eroare de permisiuni
        0
    }

    private val prefs by lazy {
        com.google.firebase.FirebaseApp.getInstance().applicationContext
            .getSharedPreferences("auth_prefs", android.content.Context.MODE_PRIVATE)
    }
    private fun setSelfConfirmed(uid: String) { prefs.edit().putBoolean("selfConfirmed_$uid", true).apply() }
    private fun isSelfConfirmed(uid: String) = prefs.getBoolean("selfConfirmed_$uid", false)

    /** Eroarea (dacă a existat) la trimiterea emailului de confirmare din timpul înregistrării. */
    @Volatile var lastVerificationError: String? = null

    suspend fun register(
        email: String,
        password: String,
        displayName: String,
        selfConfirmEmail: Boolean = false
    ): AuthResult = try {
        Log.d(TAG, "Attempting to register: $email")
        val result = auth.createUserWithEmailAndPassword(email.trim(), password).await()
        val user = result.user
        Log.d(TAG, "User created successfully: ${user?.uid}")
        
        if (displayName.isNotBlank()) {
            val req = UserProfileChangeRequest.Builder()
                .setDisplayName(displayName.trim())
                .build()
            user?.updateProfile(req)?.await()
            Log.d(TAG, "Profile updated with displayName: $displayName")
        }

        // Salvează utilizatorul în Firestore pentru numărătoare reală
        user?.let {
            val userData = hashMapOf(
                "uid" to it.uid,
                "email" to it.email,
                "displayName" to displayName,
                "createdAt" to System.currentTimeMillis()
            )
            try { db.collection("users").document(it.uid).set(userData).await() }
            catch (e: Exception) { Log.w(TAG, "Firestore user doc not written: ${e.message}") }
        }
        lastVerificationError = null
        if (selfConfirmEmail && user != null) {
            setSelfConfirmed(user.uid)
            try { db.collection("users").document(user.uid).set(hashMapOf("emailSelfConfirmed" to true), com.google.firebase.firestore.SetOptions.merge()).await() }
            catch (e: Exception) { Log.w(TAG, "emailSelfConfirmed not written: ${e.message}") }
        } else try { user?.sendEmailVerification()?.await(); Log.d(TAG, "Verification email request accepted by Firebase for ${user?.email}") }
        catch (e: Exception) {
            Log.e(TAG, "Verification email not sent: ${e.javaClass.simpleName}: ${e.message}", e)
            lastVerificationError = "Emailul de confirmare NU a putut fi trimis: ${e.localizedMessage ?: e.javaClass.simpleName}"
        }
        
        updateState()
        AuthResult.Success
    } catch (e: Exception) {
        Log.e(TAG, "Registration error: ${e.message}", e)
        AuthResult.Error(friendlyError(e))
    }

    suspend fun login(email: String, password: String): AuthResult = try {
        val result = auth.signInWithEmailAndPassword(email.trim(), password).await()
        val user = result.user
        
        // Sincronizează utilizatorul existent cu Firestore dacă lipsește (pentru numărătoare reală)
        user?.let {
            val userData = hashMapOf(
                "uid" to it.uid,
                "email" to it.email,
                "displayName" to (it.displayName ?: ""),
                "lastLogin" to System.currentTimeMillis()
            )
            try { db.collection("users").document(it.uid).set(userData, com.google.firebase.firestore.SetOptions.merge()).await() }
            catch (e: Exception) { Log.w(TAG, "Firestore user doc not updated: ${e.message}") }
        }

        updateState()
        AuthResult.Success
    } catch (e: Exception) {
        AuthResult.Error(friendlyError(e))
    }

    /**
     * Autentificare cu Google ("google.com") prin Firebase Auth.
     * Contul Firebase se creează automat la prima autentificare. Necesită providerul activat în consola Firebase.
     */
    suspend fun signInWithProvider(activity: android.app.Activity, providerId: String): AuthResult = try {
        val builder = OAuthProvider.newBuilder(providerId)
        when (providerId) {
            "google.com" -> builder.setScopes(listOf("email", "profile"))
        }
        val pending = auth.pendingAuthResult
        val result = (pending ?: auth.startActivityForSignInWithProvider(activity, builder.build())).await()
        val user = result.user
        user?.let {
            val userData = hashMapOf(
                "uid" to it.uid,
                "email" to it.email,
                "displayName" to (it.displayName ?: ""),
                "provider" to providerId,
                "lastLogin" to System.currentTimeMillis()
            )
            try { db.collection("users").document(it.uid).set(userData, com.google.firebase.firestore.SetOptions.merge()).await() }
            catch (e: Exception) { Log.w(TAG, "Firestore user doc not written: ${e.message}") }
        }
        updateState()
        AuthResult.Success
    } catch (e: Exception) {
        Log.e(TAG, "Social sign-in error: ${e.message}", e)
        AuthResult.Error(socialError(e))
    }

    private fun socialError(e: Exception): String {
        val m = e.message.orEmpty()
        return when {
            m.contains("CONFIGURATION_NOT_FOUND", true) || m.contains("OPERATION_NOT_ALLOWED", true) ||
            m.contains("provider is disabled", true) ->
                "Metoda de conectare nu este activată încă în Firebase (Authentication → Sign-in method)."
            m.contains("canceled", true) || m.contains("cancelled", true) -> "Conectare anulată."
            m.contains("account-exists-with-different-credential", true) || e is FirebaseAuthUserCollisionException ->
                "Există deja un cont cu acest email, creat cu altă metodă de conectare."
            else -> friendlyError(e)
        }
    }

    suspend fun sendPasswordReset(email: String): AuthResult = try {
        auth.sendPasswordResetEmail(email.trim()).await()
        AuthResult.Success
    } catch (e: Exception) {
        AuthResult.Error(friendlyError(e))
    }

    fun logout() {
        auth.signOut()
        updateState()
    }

    fun currentUserId(): String? = auth.currentUser?.uid

    fun currentEmail(): String? = auth.currentUser?.email

    /** True doar pentru conturile cu email+parolă a căror adresă nu a fost încă confirmată (Google confirmă automat). */
    fun needsEmailVerification(): Boolean {
        val u = auth.currentUser ?: return false
        if (isSelfConfirmed(u.uid)) return false
        return !u.isEmailVerified && u.providerData.any { it.providerId == "password" }
    }

    /** Ecranul următor după autentificare: aplicația, sau confirmarea emailului dacă lipsește. */
    fun homeIntent(ctx: android.content.Context): android.content.Intent =
        android.content.Intent(ctx, if (needsEmailVerification())
            com.rgdbet.app.ui.VerifyEmailActivity::class.java else com.rgdbet.app.ui.MainActivity::class.java)

    suspend fun resendVerificationEmail(): AuthResult = try {
        Log.d(TAG, "Resending verification email for: ${auth.currentUser?.email}")
        auth.currentUser?.sendEmailVerification()?.await()
        Log.d(TAG, "Resend verification email request successful.")
        AuthResult.Success
    } catch (e: Exception) {
        Log.e(TAG, "Resend verification error: ${e.message}", e)
        // Verificăm dacă eroarea este legată de template sau configurare
        val msg = when {
            e.message?.contains("DYNAMIC_LINK_NOT_ACTIVATED", ignoreCase = true) == true ->
                "Eroare Firebase: Dynamic Links nu sunt activate în consolă."
            e.message?.contains("auth/invalid-email-template", ignoreCase = true) == true ->
                "Eroare Firebase: Șablonul de email este invalid sau șters."
            else -> friendlyError(e)
        }
        AuthResult.Error(msg)
    }

    suspend fun reloadUser(): AuthResult = try {
        auth.currentUser?.reload()?.await()
        updateState()
        AuthResult.Success
    } catch (e: Exception) {
        AuthResult.Error(friendlyError(e))
    }

    private fun friendlyError(e: Exception): String = when (e) {
        is FirebaseAuthWeakPasswordException ->
            "Parola este prea slabă. Folosește cel puțin 6 caractere."
        is FirebaseAuthInvalidCredentialsException ->
            "Email sau parolă incorectă."
        is FirebaseAuthUserCollisionException ->
            "Există deja un cont cu această adresă de email."
        is com.google.firebase.FirebaseNetworkException ->
            "Fără conexiune la internet. Verifică rețeaua și încearcă din nou."
        is com.google.firebase.FirebaseTooManyRequestsException ->
            "Prea multe încercări. Așteaptă câteva minute și încearcă din nou."
        is FirebaseAuthInvalidUserException ->
            "Nu există niciun cont asociat acestei adrese."
        else ->
            e.localizedMessage ?: "A apărut o eroare. Încearcă din nou."
    }
}
