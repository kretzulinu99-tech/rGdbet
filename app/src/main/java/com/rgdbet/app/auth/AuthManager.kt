package com.rgdbet.app.auth

import android.util.Log
import com.google.android.gms.tasks.Task
import com.google.firebase.auth.ActionCodeSettings
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthException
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
        auth.setLanguageCode("ro")      // emailurile de confirmare și de parolă nouă, în limba acestor ecrane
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

    /**
     * Trimite un email de cont. Linkul din el se întoarce pe pagina de cont a site-ului; dacă adresa ei nu este
     * autorizată în consola Firebase, emailul pleacă fără ea: mai bine fără drum de întoarcere decât deloc.
     */
    private suspend fun sendMail(kind: String, send: (ActionCodeSettings?) -> Task<Void>) {
        try {
            send(ActionCodeSettings.newBuilder().setUrl("$ACCOUNT_PAGE?gata=$kind").build()).await()
        } catch (e: FirebaseAuthException) {
            val why = e.errorCode + " " + e.message
            if (listOf("CONTINUE", "UNAUTHORIZED_DOMAIN", "whitelist", "allowlist").none { why.contains(it, true) }) throw e
            Log.w(TAG, "continue URL refused: ${e.errorCode}")
            send(null).await()
        }
    }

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
        displayName: String
    ): AuthResult {
        val cleanEmail = AuthValidator.normalizeEmail(email)
        val cleanName = displayName.trim()
        return try {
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
            try {
                sendVerification(user)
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

    private fun resetKey(email: String) = "resetSentAt_${AuthValidator.normalizeEmail(email).hashCode()}"
    /** Milisecunde rămase până la următorul email de parolă nouă către aceeași adresă. */
    fun resetCooldownMs(email: String): Long = cooldown(resetKey(email))

    /**
     * Linkul pentru o parolă nouă. Răspunsul este același dacă adresa are sau nu cont: altfel oricine ar putea
     * afla cine este înscris. Între două emailuri către aceeași adresă trece un minut.
     */
    suspend fun sendPasswordReset(email: String): AuthResult {
        val clean = AuthValidator.normalizeEmail(email)
        val left = resetCooldownMs(clean)
        if (left > 0) return AuthResult.Error("Linkul tocmai a plecat. Mai așteaptă ${(left + 999) / 1000} secunde înainte să ceri altul.")
        return try {
            sendMail("parola") { s -> auth.sendPasswordResetEmail(clean, s) }
            markSent(resetKey(clean))
            AuthResult.Success
        } catch (e: FirebaseAuthInvalidUserException) {
            markSent(resetKey(clean))
            if (e.errorCode == "ERROR_USER_DISABLED") AuthResult.Error(friendlyError(e)) else AuthResult.Success
        } catch (e: Exception) {
            if (e is com.google.firebase.FirebaseTooManyRequestsException) markSent(resetKey(clean))
            AuthResult.Error(friendlyError(e))
        }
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

    /** Contul are parolă la noi (nu doar conectare cu Google). */
    fun hasPassword(): Boolean = auth.currentUser?.providerData.orEmpty().any { it.providerId == "password" }

    /** "verified" (adresă confirmată prin link sau cont Google), "unverified" (neconfirmată), "none" (nimeni conectat). */
    fun verificationState(): String {
        val u = auth.currentUser ?: return "none"
        return if (u.isEmailVerified || !hasPassword()) "verified" else "unverified"
    }

    /** Ecranul de confirmare apare la pornire cât timp adresa nu este confirmată; „fără confirmare” îl amână o săptămână. */
    fun needsEmailVerification(): Boolean {
        val u = auth.currentUser ?: return false
        return verificationState() == "unverified" && System.currentTimeMillis() - prefs.getLong("verifyLater_${u.uid}", 0L) > 7 * 86_400_000L
    }
    fun postponeVerification() { auth.currentUser?.let { markSent("verifyLater_${it.uid}") } }

    /** Ecranul următor după autentificare: aplicația, sau confirmarea emailului dacă lipsește. */
    fun homeIntent(ctx: android.content.Context): android.content.Intent =
        android.content.Intent(ctx, if (needsEmailVerification())
            com.rgdbet.app.ui.VerifyEmailActivity::class.java else com.rgdbet.app.ui.MainActivity::class.java)

    private fun markSent(key: String) { prefs.edit().putLong(key, System.currentTimeMillis()).apply() }
    /** Firebase refuză trimiterile dese, iar planul gratuit are un număr limitat de emailuri pe zi: un minut între ele. */
    private fun cooldown(key: String): Long = (60_000L - (System.currentTimeMillis() - prefs.getLong(key, 0L))).coerceIn(0L, 60_000L)
    private fun markVerificationSent() { auth.currentUser?.let { markSent("verifSentAt_${it.uid}") } }
    /** Milisecunde rămase până la următoarea retrimitere permisă. */
    fun verificationCooldownMs(): Long = auth.currentUser?.let { cooldown("verifSentAt_${it.uid}") } ?: 0L

    private suspend fun sendVerification(user: com.google.firebase.auth.FirebaseUser) {
        sendMail("email") { s -> if (s != null) user.sendEmailVerification(s) else user.sendEmailVerification() }
        markVerificationSent()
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
            e is com.google.firebase.auth.FirebaseAuthRecentLoginRequiredException -> "Pentru siguranță, apasă „Am greșit adresa” și scrie din nou adresa și parola."
            else -> friendlyError(e)
        }
    }

    suspend fun resendVerificationEmail(): AuthResult {
        val left = verificationCooldownMs()
        if (left > 0) return AuthResult.Error("Mai așteaptă ${(left + 999) / 1000} secunde înainte de a cere din nou emailul.")
        pendingChange?.let { (email, password) -> return changeUnverifiedEmail(email, password) }     // adresa a fost schimbată: linkul merge la cea nouă
        val user = auth.currentUser ?: return AuthResult.Error("Nu ești autentificat.")
        val next = pendingEmail()
        return try {
            if (next == null) sendVerification(user)
            else { sendMail("adresa") { s -> user.verifyBeforeUpdateEmail(next, s) }; markVerificationSent() }
            AuthResult.Success
        } catch (e: Exception) {
            Log.e(TAG, "Resend verification error: ${e.message}", e)
            if (e is com.google.firebase.FirebaseTooManyRequestsException || e.message.orEmpty().contains("TOO_MANY", true))
                markVerificationSent()   // blocăm butonul încă 60 s
            AuthResult.Error(verificationError(e))
        }
    }

    /**
     * Adresa introdusă la înregistrare a fost greșită: o schimbăm. Firebase cere reconfirmarea parolei și trimite
     * emailul de confirmare la ADRESA NOUĂ; adresa contului se schimbă după ce apeși linkul. Dacă adresa nouă are deja
     * alt cont, Firebase nu trimite nimic și nici nu spune (ar divulga cine este înscris).
     */
    suspend fun changeUnverifiedEmail(newEmailRaw: String, password: String): AuthResult {
        val user = auth.currentUser ?: return AuthResult.Error("Nu ești autentificat.")
        val newEmail = AuthValidator.normalizeEmail(newEmailRaw)
        AuthValidator.newEmail(newEmail)?.let { return AuthResult.Error(it) }
        val oldEmail = user.email ?: return AuthResult.Error("Contul nu are adresă de email.")
        if (newEmail == oldEmail) {
            if (pendingEmail() == null) return AuthResult.Error("Aceasta este deja adresa contului.")
            prefs.edit().remove("pendingEmail_${user.uid}").apply(); pendingChange = null      // s-a răzgândit: rămâne adresa contului
            return resendVerificationEmail()
        }
        if (newEmail == pendingEmail() && verificationCooldownMs() > 0) return AuthResult.Error("Mai așteaptă ${(verificationCooldownMs() + 999) / 1000} secunde înainte de a cere din nou emailul.")
        if (password.isBlank()) return AuthResult.Error("Introdu parola contului pentru a schimba adresa.")
        return try {
            user.reauthenticate(com.google.firebase.auth.EmailAuthProvider.getCredential(oldEmail, password)).await()
            sendMail("adresa") { s -> user.verifyBeforeUpdateEmail(newEmail, s) }
            markVerificationSent()
            prefs.edit().putString("pendingEmail_${user.uid}", newEmail).apply()
            pendingChange = newEmail to password
            AuthResult.Success
        } catch (e: FirebaseAuthInvalidCredentialsException) {
            AuthResult.Error(if (e.errorCode == "ERROR_INVALID_EMAIL") verificationError(e) else "Parola nu este corectă.")
        } catch (e: Exception) {
            Log.e(TAG, "changeUnverifiedEmail: ${e.message}", e)
            AuthResult.Error(verificationError(e))
        }
    }
    /** Adresa nouă care își așteaptă confirmarea. */
    fun pendingEmail(): String? = auth.currentUser?.let { u -> prefs.getString("pendingEmail_${u.uid}", null)?.takeIf { it != u.email } }

    /** Adresa nouă și parola tocmai scrisă, DOAR în memorie: după confirmare intrăm singuri cu ele (Firebase închide sesiunile vechi). */
    @Volatile private var pendingChange: Pair<String, String>? = null

    suspend fun reloadUser(): AuthResult {
        val next = pendingEmail()
        return try {
            auth.currentUser?.reload()?.await()
            if (pendingChange?.first == auth.currentUser?.email) pendingChange = null
            updateState()
            AuthResult.Success
        } catch (e: FirebaseAuthInvalidUserException) {
            // adresa sau parola s-au schimbat prin linkul din email, deci sesiunea veche nu mai este valabilă
            val change = pendingChange
            pendingChange = null
            if (change != null && login(change.first, change.second) is AuthResult.Success) return AuthResult.Success
            logout()
            AuthResult.Error(when {
                e.errorCode == "ERROR_USER_DISABLED" -> friendlyError(e)
                next != null -> "Adresa sau parola contului s-a schimbat. Dacă ai confirmat adresa $next, intră cu ea și cu parola ta."
                else -> "Adresa sau parola contului s-a schimbat. Intră din nou în cont."
            }, signedOut = true, email = next)
        } catch (e: Exception) {
            AuthResult.Error(friendlyError(e))
        }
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

    companion object {
        /** Pagina de cont a site-ului: acolo duc linkurile din emailuri (sursa ei: web/cont). */
        const val ACCOUNT_PAGE = "https://rgdbet-rgd1495.web.app/cont/"
    }
}
