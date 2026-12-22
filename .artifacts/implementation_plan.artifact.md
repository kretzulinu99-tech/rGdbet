# Plan de Remediere și Optimizare: Recuperare Parolă & Confirmare Email (v42.0)

Acest plan detaliază măsurile de depanare și întărire a fluxurilor de autentificare (Resetare Parolă și Verificare Email prin Firebase Auth) pentru a garanta funcționarea lor impecabilă.

## User Review Required

> [!IMPORTANT]
> Voi optimiza codul nativ din `AuthManager.kt`, `LoginActivity.kt` și `VerifyEmailActivity.kt` pentru a asigura tratarea corectă a erorilor de rețea, reîncărcarea instantanee a stării utilizatorului și mesaje de ghidaj clare în limba română.

## Propuneri de Modificări

### 1. Întărire `AuthManager.kt` [MODIFY] [AuthManager.kt](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/java/com/rgdbet/app/auth/AuthManager.kt)
*   Asigurarea că `sendPasswordReset` și `resendVerificationEmail` gestionează corect excepțiile Firebase și oferă mesaje prietenoase în limba română.
*   Optimizarea metodei `reloadUser()` pentru a forța reîmprospătarea token-ului de autentificare.

### 2. Optimizare `LoginActivity.kt` (Recuperare Parolă) [MODIFY] [LoginActivity.kt](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/java/com/rgdbet/app/ui/LoginActivity.kt)
*   Verificarea prezenței emailului în câmp și afișarea unui feedback vizual clar atunci când emailul de resetare a fost trimis cu succes.

### 3. Optimizare `VerifyEmailActivity.kt` (Confirmare Email) [MODIFY] [VerifyEmailActivity.kt](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/java/com/rgdbet/app/ui/VerifyEmailActivity.kt)
*   Îmbunătățirea verificării la revenirea în activitate (`onResume`) și la apăsarea butonului de confirmare.

## Plan de Verificare

### Verificare Build
*   Rularea unui build complet prin Gradle (`app:assembleDebug`) pentru a garanta că nu există erori de compilare.
