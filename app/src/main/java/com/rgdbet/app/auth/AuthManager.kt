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
        // doar documentele de cont (au displayName); profilurile publice din cloud au alt format și nu se dublează
        db.collection("users").whereGreaterThanOrEqualTo("displayName", "").count().get(AggregateSource.SERVER).await().count.toInt()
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

    /**
     * Parola folosită la autentificarea curentă, ținută DOAR în memorie și doar până o preia WebView-ul
     * (activează contul social fără să mai ceară parola). Nu se salvează pe disc.
     */
    @Volatile private var handoffPassword: String? = null
    @Volatile private var handoffGoogle: Pair<String?, String?>? = null     // (idToken, accessToken)
    fun takeHandoffPassword(): String? { val p = handoffPassword; handoffPassword = null; return p }
    fun takeHandoffGoogle(): Pair<String?, String?>? { val g = handoffGoogle; handoffGoogle = null; return g }

    /** Numele (în forma din cloud) e liber? Dacă nu putem verifica (offline), lăsăm serverul să decidă la revendicare. */
    suspend fun isNameAvailable(cloud: String): Boolean {
        if (cloud.length < 3) return false
        val wasSignedIn = auth.currentUser != null
        return try {
            if (!wasSignedIn) auth.signInAnonymously().await()
            !db.collection("usernames").document(cloud).get().await().exists()
        } catch (e: Exception) {
            Log.w(TAG, "name availability not checked: ${e.message}"); true
        } finally {
            if (!wasSignedIn) try { auth.signOut() } catch (_: Exception) {}
        }
    }

    /** Revendică numele în cloud (usernames + uids) pentru contul curent. false = ocupat de altcineva. */
    private suspend fun claimName(uid: String, display: String): Boolean {
        val cloud = AuthValidator.cloudName(display)
        if (cloud.length < 3) return true            // nume imposibil de revendicat: JS va încerca la activare
        return try {
            val now = System.currentTimeMillis()
            val batch = db.batch()
            batch.set(db.collection("usernames").document(cloud), hashMapOf("uid" to uid, "username" to cloud, "createdAt" to now))
            batch.set(db.collection("uids").document(uid), hashMapOf("name" to cloud, "display" to cloud, "createdAt" to now))
            batch.commit().await()
            true
        } catch (e: Exception) {
            val code = (e as? com.google.firebase.firestore.FirebaseFirestoreException)?.code
            Log.w(TAG, "claimName: ${e.message}")
            code != com.google.firebase.firestore.FirebaseFirestoreException.Code.PERMISSION_DENIED   // refuz = nume ocupat
        }
    }

    suspend fun register(
        email: String,
        password: String,
        displayName: String,
        selfConfirmEmail: Boolean = false
    ): AuthResult {
        val cleanEmail = AuthValidator.normalizeEmail(email)
        val cleanName = displayName.trim()
        return try {
            Log.d(TAG, "Attempting to register: $cleanEmail")
            if (!isNameAvailable(AuthValidator.cloudName(cleanName)))
                return AuthResult.Error("Numele „$cleanName” este deja folosit. Alege alt nume de utilizator.")

            val result = auth.createUserWithEmailAndPassword(cleanEmail, password).await()
            val user = result.user ?: return AuthResult.Error("Contul nu a putut fi creat. Încearcă din nou.")
            Log.d(TAG, "User created successfully: ${user.uid}")

            if (cleanName.isNotBlank()) {
                val req = UserProfileChangeRequest.Builder().setDisplayName(cleanName).build()
                try { user.updateProfile(req).await() } catch (e: Exception) { Log.w(TAG, "displayName not set: ${e.message}") }
            }

            // Numele devine al acestui cont, imediat (nimeni altcineva nu îl mai poate lua)
            if (!claimName(user.uid, cleanName)) {
                try { user.delete().await() } catch (e: Exception) { auth.signOut() }
                updateState()
                return AuthResult.Error("Numele „$cleanName” tocmai a fost luat de altcineva. Alege alt nume.")
            }

            // Document public pentru contorul de jucători — FĂRĂ email (date personale)
            try {
                db.collection("users").document(user.uid).set(hashMapOf(
                    "uid" to user.uid, "displayName" to cleanName, "createdAt" to System.currentTimeMillis()
                )).await()
            } catch (e: Exception) { Log.w(TAG, "Firestore user doc not written: ${e.message}") }

            lastVerificationError = null
            if (selfConfirmEmail) {
                setSelfConfirmed(user.uid)
            } else try {
                user.sendEmailVerification().await()
                markVerificationSent()
                Log.d(TAG, "Verification email request accepted by Firebase")
            } catch (e: Exception) {
                Log.e(TAG, "Verification email not sent: ${e.javaClass.simpleName}: ${e.message}", e)
                lastVerificationError = "Emailul de confirmare NU a putut fi trimis: ${verificationError(e)}"
            }

            handoffPassword = password
            updateState()
            AuthResult.Success
        } catch (e: Exception) {
            Log.e(TAG, "Registration error: ${e.message}", e)
            AuthResult.Error(friendlyError(e))
        }
    }

    suspend fun login(email: String, password: String): AuthResult = try {
        val result = auth.signInWithEmailAndPassword(AuthValidator.normalizeEmail(email), password).await()
        val user = result.user

        // Contorul de jucători: document fără email (date personale)
        user?.let {
            val userData = hashMapOf<String, Any>(
                "uid" to it.uid,
                "displayName" to (it.displayName ?: ""),
                "lastLogin" to System.currentTimeMillis(),
                // documentele create de versiunile vechi conțineau emailul: îl ștergem la fiecare autentificare
                "email" to com.google.firebase.firestore.FieldValue.delete()
            )
            try { db.collection("users").document(it.uid).set(userData, com.google.firebase.firestore.SetOptions.merge()).await() }
            catch (e: Exception) { Log.w(TAG, "Firestore user doc not updated: ${e.message}") }
        }

        handoffPassword = password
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
        (result.credential as? com.google.firebase.auth.OAuthCredential)?.let { handoffGoogle = it.idToken to it.accessToken }
        user?.let {
            val userData = hashMapOf<String, Any>(
                "uid" to it.uid,
                "displayName" to (it.displayName ?: ""),
                "provider" to providerId,
                "lastLogin" to System.currentTimeMillis(),
                "email" to com.google.firebase.firestore.FieldValue.delete()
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
        auth.sendPasswordResetEmail(AuthValidator.normalizeEmail(email)).await()
        AuthResult.Success
    } catch (e: Exception) {
        AuthResult.Error(friendlyError(e))
    }

    fun logout() {
        auth.signOut()
        updateState()
    }

    /** Cont creat exclusiv prin Google (nu are parolă): pentru el contul social se activează prin tokenul Google. */
    fun isGoogleOnlyUser(): Boolean {
        val p = auth.currentUser?.providerData?.map { it.providerId }.orEmpty()
        return "google.com" in p && "password" !in p
    }

    fun currentUserId(): String? = auth.currentUser?.uid

    fun currentEmail(): String? = auth.currentUser?.email

    /** True doar pentru conturile cu email+parolă a căror adresă nu a fost încă confirmată (Google confirmă automat). */
    fun needsEmailVerification(): Boolean {
        val u = auth.currentUser ?: return false
        if (isSelfConfirmed(u.uid)) return false
        return !u.isEmailVerified && u.providerData.any { it.providerId == "password" }
    }

    /**
     * Starea verificării contului, pentru ecranul de profil:
     * "verified" (email confirmat prin link sau cont Google), "self" (adresă doar declarată de utilizator),
     * "unverified" (neconfirmată), "none" (nu există utilizator).
     */
    fun verificationState(): String {
        val u = auth.currentUser ?: return "none"
        val viaPassword = u.providerData.any { it.providerId == "password" }
        if (u.isEmailVerified || !viaPassword) return "verified"
        return if (isSelfConfirmed(u.uid)) "self" else "unverified"
    }

    /** Ecranul următor după autentificare: aplicația, sau confirmarea emailului dacă lipsește. */
    fun homeIntent(ctx: android.content.Context): android.content.Intent =
        android.content.Intent(ctx, if (needsEmailVerification())
            com.rgdbet.app.ui.VerifyEmailActivity::class.java else com.rgdbet.app.ui.MainActivity::class.java)

    /**
     * Utilizatorul declară că adresa îi aparține și continuă fără linkul din email (același mecanism ca
     * bifa „confirm eu adresa” de la înregistrare). Util când emailul de confirmare nu ajunge.
     */
    suspend fun confirmEmailManually(): AuthResult {
        val u = auth.currentUser ?: return AuthResult.Error("Nu ești autentificat.")
        setSelfConfirmed(u.uid)
        try { db.collection("users").document(u.uid).set(hashMapOf("emailSelfConfirmed" to true), com.google.firebase.firestore.SetOptions.merge()).await() }
        catch (e: Exception) { Log.w(TAG, "emailSelfConfirmed not written: ${e.message}") }
        updateState()
        return AuthResult.Success
    }

    private fun markVerificationSent() { auth.currentUser?.let { prefs.edit().putLong("verifSentAt_${it.uid}", System.currentTimeMillis()).apply() } }
    /** Milisecunde rămase până la următoarea retrimitere permisă (Firebase refuză trimiteri repetate rapid). */
    fun verificationCooldownMs(): Long {
        val u = auth.currentUser ?: return 0
        val left = 60_000L - (System.currentTimeMillis() - prefs.getLong("verifSentAt_${u.uid}", 0L))
        return if (left > 0) left else 0
    }
    /** Cât timp a trecut de când a fost trimis ultimul email (pentru a oferi „nu primesc emailul” abia după un timp rezonabil). */
    fun msSinceVerificationSent(): Long {
        val u = auth.currentUser ?: return Long.MAX_VALUE
        val at = prefs.getLong("verifSentAt_${u.uid}", 0L)
        return if (at == 0L) Long.MAX_VALUE else System.currentTimeMillis() - at
    }

    private fun verificationError(e: Exception): String {
        val m = e.message.orEmpty()
        return when {
            e is com.google.firebase.FirebaseTooManyRequestsException || m.contains("TOO_MANY_ATTEMPTS", true) || m.contains("too many", true) ->
                "Ai cerut prea multe emailuri. Așteaptă 1–2 minute și încearcă din nou."
            m.contains("INVALID_EMAIL", true) || m.contains("invalid-email", true) -> "Adresa de email pare invalidă. Folosește „Am greșit adresa”."
            m.contains("DYNAMIC_LINK_NOT_ACTIVATED", true) -> "Configurarea Firebase pentru linkuri nu este activă."
            m.contains("invalid-email-template", true) -> "Șablonul de email din Firebase este invalid."
            e is com.google.firebase.FirebaseNetworkException -> "Fără conexiune la internet."
            else -> friendlyError(e)
        }
    }

    suspend fun resendVerificationEmail(): AuthResult {
        val left = verificationCooldownMs()
        if (left > 0) return AuthResult.Error("Mai așteaptă ${(left + 999) / 1000} secunde înainte de a cere din nou emailul.")
        return try {
            Log.d(TAG, "Resending verification email")
            auth.currentUser?.sendEmailVerification()?.await()
            markVerificationSent()
            AuthResult.Success
        } catch (e: Exception) {
            Log.e(TAG, "Resend verification error: ${e.message}", e)
            if (e is com.google.firebase.FirebaseTooManyRequestsException || e.message.orEmpty().contains("TOO_MANY", true))
                prefs.edit().putLong("verifSentAt_${auth.currentUser?.uid}", System.currentTimeMillis()).apply()   // blocăm butonul încă 60 s
            AuthResult.Error(verificationError(e))
        }
    }

    /**
     * Adresa introdusă la înregistrare a fost greșită: o schimbăm. Firebase cere reconfirmarea parolei și trimite
     * emailul de confirmare la ADRESA NOUĂ; adresa contului se schimbă după ce apeși linkul.
     */
    suspend fun changeUnverifiedEmail(newEmailRaw: String, password: String): AuthResult {
        val user = auth.currentUser ?: return AuthResult.Error("Nu ești autentificat.")
        val newEmail = AuthValidator.normalizeEmail(newEmailRaw)
        AuthValidator.email(newEmail)?.let { return AuthResult.Error(it) }
        val oldEmail = user.email ?: return AuthResult.Error("Contul nu are adresă de email.")
        if (newEmail == oldEmail) return AuthResult.Error("Aceasta este deja adresa contului.")
        if (password.isBlank()) return AuthResult.Error("Introdu parola contului pentru a schimba adresa.")
        return try {
            user.reauthenticate(com.google.firebase.auth.EmailAuthProvider.getCredential(oldEmail, password)).await()
            user.verifyBeforeUpdateEmail(newEmail).await()
            markVerificationSent()
            prefs.edit().putString("pendingEmail_${user.uid}", newEmail).apply()
            AuthResult.Success
        } catch (e: Exception) {
            Log.e(TAG, "changeUnverifiedEmail: ${e.message}", e)
            AuthResult.Error(verificationError(e))
        }
    }
    fun pendingEmail(): String? = auth.currentUser?.let { prefs.getString("pendingEmail_${it.uid}", null) }

    suspend fun reloadUser(): AuthResult = try {
        auth.currentUser?.reload()?.await()
        updateState()
        AuthResult.Success
    } catch (e: Exception) {
        AuthResult.Error(friendlyError(e))
    }

    private fun friendlyError(e: Exception): String {
        val code = (e as? com.google.firebase.auth.FirebaseAuthException)?.errorCode.orEmpty()
        val m = e.message.orEmpty()
        return when {
            code == "ERROR_INVALID_EMAIL" || m.contains("INVALID_EMAIL", true) -> "Adresa de email nu este validă. Verifică-o (ex: nume@gmail.com)."
            code == "ERROR_USER_DISABLED" || m.contains("USER_DISABLED", true) -> "Acest cont a fost dezactivat. Contactează suportul."
            code == "ERROR_EMAIL_ALREADY_IN_USE" || e is FirebaseAuthUserCollisionException ->
                "Există deja un cont cu această adresă. Intră în cont sau folosește „Ai uitat parola?”."
            code == "ERROR_WEAK_PASSWORD" || e is FirebaseAuthWeakPasswordException -> "Parola este prea slabă. Folosește cel puțin 6 caractere."
            code == "ERROR_REQUIRES_RECENT_LOGIN" || e is com.google.firebase.auth.FirebaseAuthRecentLoginRequiredException ->
                "Pentru siguranță, confirmă parola și încearcă din nou."
            code == "ERROR_WRONG_PASSWORD" || code == "ERROR_INVALID_CREDENTIAL" || e is FirebaseAuthInvalidCredentialsException ||
                m.contains("INVALID_LOGIN_CREDENTIALS", true) || m.contains("INVALID_PASSWORD", true) -> "Email sau parolă incorectă."
            code == "ERROR_USER_NOT_FOUND" || e is FirebaseAuthInvalidUserException -> "Email sau parolă incorectă."
            e is com.google.firebase.FirebaseNetworkException || code == "ERROR_NETWORK_REQUEST_FAILED" ->
                "Fără conexiune la internet. Verifică rețeaua și încearcă din nou."
            e is com.google.firebase.FirebaseTooManyRequestsException || m.contains("TOO_MANY_ATTEMPTS", true) ->
                "Prea multe încercări. Așteaptă câteva minute și încearcă din nou."
            code == "ERROR_OPERATION_NOT_ALLOWED" -> "Metoda de autentificare nu este activată în Firebase."
            else -> e.localizedMessage ?: "A apărut o eroare. Încearcă din nou."
        }
    }
}
