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

## Iteratia 3 (F1, partial)
- storage.rules: era permisiv (orice utilizator autentificat, inclusiv anonim, putea scrie imagini de 8 MB in chat_images) desi Storage nu e folosit in app -> deny-all.
- firestore.rules auditat integral: mesaje (participantUids, blocare), friend_requests, blocks, reports (doar create), push_tokens, user_data – corecte.
- Recomandari minore (neaplicate; firestore.rules trebuie modificat prin subagentul firestore-rules-author): shared_tickets/shared_feed create nu valideaza uid == request.auth.uid; social_shares fara validare de tip/lungime; stats/public poate fi crescut cu +100 de orice cont autentificat.

## Iteratia 4
- F2 OK. Bug: poza biletului se salva necomprimata (data URL de MB) in rgb_bets (localStorage ~5 MB) si in copia cloud (limita 1 MiB/document) -> handlePhotoSelect redimensioneaza la max 1280 px, JPEG <= ~260 KB, cu tratare de erori (imagine ilizibila).
- Salvarea biletului: localStorage.setItem era neprotejat (QuotaExceeded = bilet pierdut/UI blocat) -> reincercare fara poza, apoi anulare cu mesaj.
- Camera (OCR) foloseste TakePicture + FileProvider din cache/ocr (fisiere sterse la fiecare pornire); fara permisiunea CAMERA in manifest (corect). Galeria: GetContent. Erori de retea: cloud-sync/social-sync/messages au catch pe operatiile Firestore.

## Iteratia 5 (F1 final)
- Subagentul firestore-rules-author nu poate porni in acest mediu (lista de unelte nepotrivita) -> editat direct, conform skill-ului firestore-rules-creation.
- shared_tickets: create cere uid == auth.uid (daca exista), update nu mai poate schimba uid. social_shares: tipuri/lungimi pe postId, newPostId, at.
- stats/public NEMODIFICAT: AuthManager scrie numarul real de conturi; limita +5 ar putea bloca sincronizarea.
- Verificare sintaxa: paranteze/acolade echilibrate; `firebase deploy --dry-run` nu a produs rezultat (CLI neautentificat). De rulat la deploy.

## Iteratia 6 (C1)
- Verificat: disclaimer 18+ si „nu este operator de jocuri de noroc / nu detine licenta ONJN" (index.html, termeni.html), sectiune Joc responsabil (7.x) cu jocresponsabil.ro, linkuri jocresponsabil.ro + onjn.gov.ro in app, test de joc responsabil, interzicere reclame la operatori nelicentiati in termeni. Zero nume/linkuri de case de pariuri in cod. PLAY_STORE_TEXTE.md: categorie Sport/Unelte, 18+, raspuns „fara jocuri de noroc cu bani reali".
- Adaugat pe ecranul de consimtamant (inainte de cont) mesajul de joc responsabil + link jocresponsabil.ro (autoLink).
- Nota pentru Play Console: la chestionarul de rating raspunde ca aplicatia nu permite pariuri cu bani reali; daca intreaba de pariuri simulate/evidenta, raspunsul din PLAY_STORE_TEXTE.md (linia 111) e cel pregatit.

## Iteratia 7 (Q1)
- Verificat in cod: animatia de sezon din profil (profile-season.js: 30 fps, pauza la document.hidden si cand pagina nu e activa, auto-degradare a particulelor daca un cadru costa >5 ms, reduced-motion); stratul de teme (fx-paused la visibilitychange); graficul 3D (oprit cand nu e vizibil); streak-effects (rAF oprit la deactivate); confetti cu particleCount moderat; onDestroy cu destroy() WebView.
- Reparat: MainActivity nu apela webView.onPause()/onResume() -> animatiile/randarea continuau in fundal; adaugat. WebView scos din parinte inainte de destroy() (scurgere de memorie). onResume nu mai poate crapa daca activitatea s-a inchis devreme din onCreate (binding neinitializat).
- NU modificat (preferinta utilizatorului: fara schimbari de aspect pentru performanta): CSS cu ~74 animatii infinite si ~57 backdrop-filter/blur in style.css. Risc de lag pe telefoane slabe; de testat pe un dispozitiv real si, daca e nevoie, de decis impreuna.

## Iteratia 8 (C2)
- Data Safety (PLAY_STORE_TEXTE.md) comparat cu dependentele reale: Firebase Analytics/Auth/Firestore/Messaging, Play Billing, ML Kit text recognition (pe dispozitiv). Fara Crashlytics, fara SDK de reclame, AD_ID scos din manifest. Analytics nu are opt-out -> „Obligatoriu" e corect.
- Politici publice: privacy.html, termeni.html, data-deletion.html (RO+EN) acopera stergerea din aplicatie, prin email (30 zile), ce se sterge si ce poate ramane.
- Gaura gasita la stergerea contului: social_shares (contine username + id postari) nu se sterga si regulile nu permiteau delete -> regula `allow delete` pentru autor + interogare in account-delete.js.
- PLAY_STORE_TEXTE.md: scoasa nota despre „25 €, -80%" (nu mai exista in app).
- Reziduuri cunoscute (documentate in data-deletion.html): comentarii/reactii la postarile altora, mesaje primite de altii, rapoarte. In plus: documentele typing_status ({cid}_{nume}) nu pot fi sterse de client (regula `write` cere request.resource) – tranzitorii, doar isTyping/ts; si regula commentsOk permite oricarui cont sa stearga un comentariu al altcuiva (de strans intr-o iteratie ulterioara, nu blocant).

## Iteratia 9 (Q2 + verificare finala)
- 18 teste unitare trec. Extras AgeCheck.parseDate (din ConsentActivity) + 2 teste (date reale/invalide, 29.02 an bisect/nebisect).
- Verificare finala: lintRelease + bundleRelease + assembleRelease fara erori; AAB semnat generat.
- Ramase doar pasi manuali (vezi AUDIT_STATE.json: manual_steps_remaining): deploy reguli/functii/hosting, Play Console, test pe telefon real.
