# AUDIT_LOG

## Iteratia 0
- Creat AUDIT_STATE.json. Deja facute anterior: Billing 8.3.0, pagini publice, blocare/raportare UGC, varsta+termeni nativ, reducere 25EUR scoasa, notificare rapoarte.

## Iteratia 1
- R1 OK: lintRelease + assembleRelease fara erori (0 erori lint; doar avertismente de stil), AAB generat.
- R2 OK: APK release semnat (apksigner verify), versionCode 50 / versionName 49.1, targetSdk 36.
- C2 (partial): APK continea ACCESS_ADSERVICES_AD_ID/ATTRIBUTION (din Firebase Analytics) desi declaram „fara Advertising ID"; scoase prin tools:node=remove, verificat cu aapt2 (0 aparitii).
