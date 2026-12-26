# Audit funcțional al site-ului rGdbet (26.12.2026)

Auditul a fost făcut pe versiunea construită local (cu validarea automată, încă nepublicată) și pe adresele publicate. Nu am reparat nimic.

## Stare după reparații (26.12.2026)

Reparate doar în versiunea web și **publicate** pe GitHub și în Firebase Hosting (versiunea 2ee4ac4590). **Netestate în browser sau pe telefon.** Tabelele de mai jos descriu starea de dinainte.

| Nr. | Stare | Ce face acum |
|---|---|---|
| 1 | Rezolvat | Site-ul este publicat la `https://rgdbet-rgd1495.web.app`; adresele verificate răspund |
| 2–4 | Nereparate | Țin de setări, de Google Play și de planul Blaze. Pe `web.app` domeniul este deja autorizat pentru Google |
| 5 | Reparat | „Profit net” pornește de la zero după retragere; fără bancă de start apare un îndemn în loc de 0,0% |
| 6 | Reparat | Textul din nume, ligă și pronostic rămâne text |
| 7 | Reparat | Butonul de profil apare doar cu cont |
| 8 | Reparat | Vizitatorul vede pe „Social” îndemnul de conectare, nu fluxul. Contul anonim se mai creează doar la deschiderea unui bilet partajat. Fără cont nu apar sugestiile de meciuri |
| 9 | Reparat | Sumele negative devin 0 |
| 10 | Reparat | Cashout cel mult cât câștigul posibil, cu mesaj de eroare |
| 11 | Reparat | Cashout e câștig doar peste miză; apare și la „Câștigate” sau „Pierdute” |
| 12 | Reparat | Datele inversate se schimbă între ele |
| 13 | Reparat | Nume de portofoliu deja folosit este refuzat |
| 14 | Reparat | Butoanele din meniu au fost distanțate |
| 15 | Reparat | Desenele au fost mutate sau micșorate; trofeul din „Vitrina” nu mai apare pe telefon |
| 16 | Nereparat | Ar trebui un serviciu oficial de traducere sau texte traduse manual |
| 17 | Reparat | „Simulator” nu mai trece prin traducerea automată |
| 18–19 | Reparate | Nu se mai cer fișierele lipsă |

Aplicația Android are în continuare problemele din codul comun (5, 6, 8, 9, 10, 11).

**20. (omis inițial din tabele, reparat și publicat):** linkurile partajate din aplicația de pe telefon duc la prima pagină de pe GitHub. Aceasta trimite acum mai departe la `app/?share=…`, unde se deschide biletul (`public/assets/site.js`).

## 1. Critice

| Nr. | Problema | Efect | Cum am verificat | Reparație |
|---|---|---|---|---|
| 1 | `https://rgdbet-rgd1495.web.app` afișează „Site Not Found” | Biletele partajate de pe site duc la o pagină inexistentă. Linkurile spre Confidențialitate și Ștergerea datelor din aplicație nu merg (Google Play le cere). Site-ul publicat are `canonical`, imaginea de partajare, `sitemap` și `robots` spre acest domeniu. | Cerere către adresă (404) | Publicare în Firebase Hosting (merge și pe planul gratuit) |
| 2 | „Continuă cu Google” nu poate merge pe site-ul GitHub | `kretzulinu99-tech.github.io` lipsește din domeniile autorizate Firebase (sunt doar `localhost`, `firebaseapp.com`, `web.app`) | Configurația de autentificare a proiectului | Consola Firebase → Authentication → Settings → Authorized domains (o faci tu) |
| 3 | Premium nu se poate cumpăra de nicăieri | Site-ul trimite la aplicația Android, care „apare în curând în Google Play” | Apăsat „Activează Premium” | Publicarea aplicației, apoi linkul în `web/site/config.mjs` |
| 4 | Funcțiile de server nu se pot publica (proiectul nu e pe Blaze) | Notificările, verificarea Premium, anunțarea raportărilor și validarea automată nu pot funcționa | Eroarea din terminal la salvarea cheii | Planul Blaze |

## 2. Importante (funcționalitate)

| Nr. | Problema | Detalii | Loc în cod |
|---|---|---|---|
| 5 | „Retrage profitul” nu resetează „Profit net” | Fereastra promite zero, dar cifra rămâne (−50,00 înainte și după). Banca de start devine 0, deci randamentul rămâne 0,0%. Graficul ignoră suma retrasă. | `script.js:967` și graficul (`pc-value`) |
| 6 | Text cu cod în numele meciului se execută | În lista de meciuri a biletului nou. Se execută doar ce scrie utilizatorul pentru sine; cardurile partajate filtrează textul. | `script.js:491` |
| 7 | Vizitator pe telefon: apare butonul „? USER” | După adăugarea sau modificarea unui bilet. Duce la o pagină goală cu „Revenire acasă”. | `script.js:45-48` |
| 8 | Se creează automat cont anonim | La deschiderea „Social” sau „Mesaje”, chiar fără cont. Se adună conturi în Firebase. | `social-feed.js:88`, `messages.js:886` |
| 9 | Banca de start acceptă 0 și sume negative | „din −500 RON la început” | `script.js:1125` |
| 10 | Cashout fără limită și fără mesaj de eroare | Am introdus 999999 la un bilet cu câștig maxim 30 RON: profit +999.939. La „-50” sau „abc” nu se întâmplă nimic și nu apare explicație. | `script.js:897` |
| 11 | Orice cashout e numărat ca bilet câștigat | Chiar dacă suma încasată e sub miză (din citirea codului). Biletele cashout apar doar la „Toate”. | `script.js:1309` |
| 12 | Perioadă inversată: „0,00 RON” fără avertisment | Data de final înaintea celei de început | Profit pe o perioadă |
| 13 | Se pot crea portofolii cu același nume | Nu se mai pot deosebi în listă | Portofoliu nou |

## 3. Suprapuneri (vizuale)

| Nr. | Unde | Ce se vede |
|---|---|---|
| 14 | Meniul din stânga, vizitator, pe calculator | „Insigne” și „RO” acoperă partea de sus a butonului „Intră în cont” (6 px) |
| 15 | Profil, Acasă, conectare, Bilete (telefon) | Desenele decorative trec peste text: „Vezi toate”, „Toate biletele”, „Cont nou”, „Altele” |

## 4. Text și traducere

| Nr. | Problema |
|---|---|
| 16 | Traducerea folosește un punct de acces neoficial Google. La prima încărcare în engleză câteva cereri au fost blocate. |
| 17 | În engleză, „Simulator” din meniu apare „simulate”. |

## 5. Mărunte

| Nr. | Problema | Loc |
|---|---|---|
| 18 | Se cere `upgrade.css`, care nu există (404 în consolă) | `upgrade.js:22` |
| 19 | Fundalul conversației cere `social_bg.webp`, exclus din construcție (din citirea codului) | `tools/build-web.mjs:10` |

## 6. Cod nefolosit

Nu afectează utilizatorul: editorul vechi de profil (`auth.js`), `toggleCustomWallpaper`, `runStrategySim`, selectorul de emoji din mesaje, fluxul social vechi din `social.js`, `web/js/grafic-profit.js`, `web/js/jucator.js`.

## Ce funcționează

- 89 de fișiere JavaScript fără erori de sintaxă; nicio funcție globală declarată de două ori; niciun buton din cod care să cheme o funcție inexistentă.
- 158 de linkuri interne pe site-ul GitHub, toate bune.
- Paginile publice: fără suprapuneri sau depășiri, pe calculator și telefon.
- Adăugare, câștigat, pierdut, cashout, ștergere, filtre; calculele de profit și randament sunt corecte.
- Validarea formularului (gol, miză negativă, cotă ≤ 1).
- Calendar, Termeni, Confidențialitate, portofoliu nou, insigne, limba engleză.
- Laborator (simularea dă 67,2 / 21,8 / 11,0 %) și Simulator (ambele reprize și raportul).

## Ce nu am verificat

- Crearea contului și conectarea, sincronizarea între dispozitive.
- Mesaje și prieteni între două conturi, postări sociale, ștergerea contului.
- Premium activ real și validarea automată a biletelor.
- Aplicația Android, alte browsere, regulile publicate în Firebase.
- Profil și Mesaje au fost văzute doar ca aspect, cu un utilizator fictiv local.

## Despre testare

Testele au rulat pe o adresă locală separată, fără conectare la conturi. Aplicația a creat singură un cont anonim gol în Firebase; l-am șters. Datele de probă din browser au fost șterse și serverul oprit.
