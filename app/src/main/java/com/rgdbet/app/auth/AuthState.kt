package com.rgdbet.app.auth

sealed class AuthState {
    object Loading : AuthState()
    object SignedOut : AuthState()
    data class SignedIn(
        val uid: String,
        val email: String?,
        val displayName: String?,
        val isEmailVerified: Boolean
    ) : AuthState()
}

sealed class AuthResult {
    object Success : AuthResult()
    /** signedOut = sesiunea nu mai este valabilă (adresa sau parola s-au schimbat): urmează ecranul de conectare, cu adresa [email] completată. */
    data class Error(val message: String, val signedOut: Boolean = false, val email: String? = null) : AuthResult()
}
