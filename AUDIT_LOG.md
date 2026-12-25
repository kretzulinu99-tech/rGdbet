# AUDIT_LOG

## Iteratia 0
- Creat AUDIT_STATE.json. Deja facute anterior: Billing 8.3.0, pagini publice, blocare/raportare UGC, varsta+termeni nativ, reducere 25EUR scoasa, notificare rapoarte.

## Iteratia 1
- R1 OK: lintRelease + assembleRelease fara erori (0 erori lint; doar avertismente de stil), AAB generat.
- R2 OK: APK release semnat (apksigner verify), versionCode 50 / versionName 49.1, targetSdk 36.
- C2 (partial): APK continea ACCESS_ADSERVICES_AD_ID/ATTRIBUTION (din Firebase Analytics) desi declaram „fara Advertising ID"; scoase prin tools:node=remove, verificat cu aapt2 (0 aparitii).

## Iteratia 2
- B1 OK: BillingManager verificat pe Billing 8.3.0 (PendingPurchasesParams, queryProductDetailsAsync cu ProductDetailsResult, acknowledge, legare obfuscatedAccountId, reconectare cu backoff, recalcul la onResume si la schimbare cont). Debug-unlock doar pe FLAG_DEBUGGABLE.
- Adaugat Android.getPremiumPrice() + linia „Pret in Google Play pentru contul tau" in pagina de upgrade (transparenta pretului real, nu doar 5 EUR hardcodat).
- Limita cunoscuta: starea Premium e verificata doar pe client (fara server/RTDN) – acceptabil pentru functii locale (Laborator/Simulator).
