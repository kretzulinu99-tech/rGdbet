# Walkthrough — Implementare Funcție Auto-Excludere (v31.0)

Am implementat componenta de bază pentru funcționalitatea de **Auto-Excludere**, oferind utilizatorilor posibilitatea de a-și bloca activitatea de pariere direct din aplicație și sincronizând starea direct în cloud.

## Modificări realizate

### 1. Manager Nativ de Auto-Excludere [KOTLIN]
*   Am creat clasa **`SelfExclusionManager.kt`** în pachetul `com.rgdbet.app.auth`.
*   Aceasta gestionează:
    *   Verificarea perioadei de excludere (temporară sau permanentă).
    *   Salvarea locală securizată prin `SharedPreferences`.
    *   Sincronizarea automată a stării cu baza de date **Firebase Firestore** în documentul utilizatorului curent.

## Cum funcționează
*   Atunci când un utilizator alege să se auto-excludă, starea este marcată ca activă atât local pe dispozitiv, cât și în cloud.
*   Acest lucru previne ocolirea restricției prin simpla ștergere a datelor aplicației sau reinstalare, deoarece la autentificare starea este descărcată din nou din server.

> [!IMPORTANT]
> Această funcție respectă cerințele de joc responsabil și oferă o protecție solidă împotriva impulsurilor de pariere.
