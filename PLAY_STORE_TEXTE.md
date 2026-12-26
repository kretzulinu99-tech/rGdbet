# rGdbet — texte și răspunsuri pentru Google Play Console

Fișier de lucru: copiezi textele în Play Console, în ordinea de mai jos. Nu face parte din aplicație.
Verifică totul înainte să trimiți: răspunsurile trebuie să corespundă cu ce face aplicația, iar formularele se mai schimbă.

Build de încărcat: `app/build/outputs/bundle/release/app-release.aab` (versionCode 50, versionName 49.1).

---

## 1. Detalii aplicație (Creează aplicația)
- **Nume aplicație** (max 30): `rGdbet – Analiză sportivă`
- **Limbă implicită:** Română (România)
- **Tip:** Aplicație
- **Gratuită sau cu plată:** Gratuită (abonamentul se declară la „Monetizare”)
- **Categorie:** Sport (sau Unelte, dacă Sport nu e disponibilă pentru tipul tău)
- **Etichete (tags):** Sport, Statistici, Analiză, Educație

## 2. Pagina din magazin — română
**Descriere scurtă** (max 80):
```
Analiză statistică sportivă, simulator și comunitate. Doar pentru 18+.
```

**Descriere completă** (max 4000):
```
rGdbet este o aplicație de analiză statistică și simulare pentru pasionații de sport. Nu este casă de pariuri: nu primește mize, nu face depuneri și nu plătește câștiguri. Toate sumele din aplicație sunt virtuale și servesc doar analizei. Doar pentru persoane de 18 ani sau peste.

CE POȚI FACE
• Evidența biletelor tale: introdu manual biletele sau scanează-le cu camera ori dintr-o poză. Scanarea se face pe telefon.
• Statistici clare: distribuție pe sporturi, evoluție, rata de reușită și istoric.
• Laborator statistic (Premium): calculează probabilități cu modele recunoscute (Poisson, Dixon-Coles, Binomială Negativă, Monte Carlo) pornind de la datele introduse de tine.
• Simulator (Premium): simulări de meci și scenarii, doar ca indicator teoretic. Nu sunt recomandări și nu garantează rezultate.
• Comunitate: feed cu postări și comentarii, mesaje între utilizatori și profiluri personalizabile.
• Teme și personalizare: teme vizuale, avatar și profil.
• Siguranță: poți raporta conținutul abuziv și poți bloca utilizatori.

PREMIUM
Laboratorul și Simulatorul se deblochează cu un abonament lunar plătit prin Google Play. Îl poți anula oricând din Google Play → Abonamente.

IMPORTANT
• Aplicația este un instrument de analiză și educație. Nu oferă sfaturi de pariere sau garanții de câștig.
• Jocurile de noroc pot crea dependență. Joacă responsabil. Dacă te afectează, cere ajutor de specialitate.
• Contul și toate datele asociate pot fi șterse din aplicație.

Contact: rotarugabrieldanut@yahoo.com
```

## 3. Pagina din magazin — engleză (en-US)
**App name:** `rGdbet – Sports Analytics`
**Short description:**
```
Sports statistics analysis, simulator and community. 18+ only.
```
**Full description:**
```
rGdbet is a statistical analysis and simulation app for sports fans. It is not a betting operator: it does not accept stakes, take deposits or pay out winnings. All amounts in the app are virtual and are used for analysis only. For adults aged 18 or over.

WHAT YOU CAN DO
• Keep track of your tickets: enter them manually or scan them with the camera or from a photo. Scanning runs on your device.
• Clear statistics: distribution by sport, trends, hit rate and history.
• Statistical Lab (Premium): compute probabilities with well-known models (Poisson, Dixon-Coles, Negative Binomial, Monte Carlo) from the data you enter.
• Simulator (Premium): match simulations and scenarios, shown as a theoretical indicator only. They are not recommendations and do not guarantee results.
• Community: a feed with posts and comments, messages between users, rankings and customizable profiles.
• Themes and personalization: visual themes, avatar and profile.
• Safety: you can report abusive content and block users.

PREMIUM
The Lab and the Simulator are unlocked with a monthly subscription paid through Google Play. You can cancel at any time in Google Play → Subscriptions.

IMPORTANT
• This app is an analysis and education tool. It does not give betting advice or guarantee results.
• Gambling can be addictive. Play responsibly. If it affects you, seek professional help.
• Your account and all associated data can be deleted from within the app.

Contact: rotarugabrieldanut@yahoo.com
```

## 4. Grafică (de pregătit tu)
- Icoană: 512×512 PNG, fără transparență pe margini.
- Imagine de prezentare (feature graphic): 1024×500.
- Capturi de ecran telefon: minim 2, ideal 6–8, 16:9 sau 9:16. Propuneri: (1) Acasă cu graficul de sporturi, (2) lista de bilete, (3) Laboratorul cu rezultate, (4) Simulatorul, (5) Feed, (6) Profil, (7) ecranul de upgrade.
- Nu pune în capturi sume reale, nume de case de pariuri sau text de tip „câștigă”.

## 5. Politici și contact (Conținutul aplicației)
- **Politica de confidențialitate:** `https://rgdbet-rgd1495.web.app/privacy.html`
- **Ștergerea contului (URL):** `https://rgdbet-rgd1495.web.app/data-deletion.html`
- **Email de contact public:** `rotarugabrieldanut@yahoo.com`
- **Termeni:** `https://rgdbet-rgd1495.web.app/termeni.html`
⚠ Paginile se publică din folderul `public/` pe Firebase Hosting (`firebase deploy --only hosting`). Verifică în browser că se deschid înainte de trimitere și completează în politică numele legal al operatorului.

## 6. Declarații (App content)
| Declarație | Răspuns |
|---|---|
| Politica de confidențialitate | URL-ul de mai sus |
| Aplicația conține reclame? | **Nu** |
| Acces la aplicație (login) | Aplicația cere cont. Dă instrucțiuni: „Creează un cont gratuit cu email și parolă (18+). Nu e nevoie de date speciale.” **Creează tu un cont de test** și confirmă-i adresa din emailul primit (fără asta recenzorul nu poate posta și nu poate trimite mesaje), apoi introdu email + parolă dacă ți se cere accesul pentru recenzor. |
| Public țintă și conținut | Grupa de vârstă: **18+** (nu bifa grupe sub 18). Nu e destinată copiilor. |
| Aplicație de știri | Nu |
| COVID-19 | Nu |
| Funcții financiare | Nu (nu e bancă, credit, investiții, plăți între persoane) |
| Aplicații de sănătate | Nu |
| Aplicație guvernamentală | Nu |
| ID de publicitate (Advertising ID) | **Nu** îl folosim. Permisiunea `AD_ID` a fost scoasă din manifest în build-ul 50. |
| Jocuri de noroc cu bani reali | **Nu** — aplicația nu permite pariuri, depuneri sau câștiguri reale; sumele sunt virtuale. Nu bifa „aplicație de jocuri de noroc”. |
| Conținut generat de utilizatori | **Da** — feed, comentarii și mesaje. Moderare: raportare și blocare în Feed, ștergerea propriului conținut, ștergerea contului. În Mesaje și Profil: raportare și blocare (butonul „⋯”). ⚠ Blocarea pe server cere publicarea `firestore.rules`. |

## 7. Chestionarul de vârstă (IARC)
Răspunde exact la întrebările din formular. Orientativ:
- Categorie: **Altceva / Utilitar sau Social**, nu „Joc”.
- Violență, sex, limbaj vulgar, droguri, frică: **Nu**.
- Jocuri de noroc: **Nu** conține jocuri de noroc cu bani reali. Dacă întreabă de „jocuri de noroc simulate” sau pariuri: aplicația nu oferă pariuri, ci evidență și analiză statistică a biletelor; răspunde corect conform formularului și nu ascunde tema pariurilor sportive.
- Utilizatorii pot interacționa / comunica: **Da**.
- Partajarea locației: **Nu**.
- Cumpărături digitale: **Da** (abonament).
Rezultatul va fi probabil 18+ / ridicat, iar în unele țări poate restricționa distribuția.

## 8. Securitatea datelor (Data Safety)
Întrebări generale:
- Colectează sau partajează date? **Da**
- Toate datele sunt criptate în tranzit? **Da** (HTTPS / Firebase)
- Poți cere ștergerea datelor? **Da**: din aplicație și prin URL-ul din secțiunea 5.
- Vinzi datele? **Nu**. Reclame / marketing din date? **Nu**.

Tipuri de date (bifează aceste categorii; „colectat” = trimis de pe dispozitiv; „partajat” = dat altor firme, fără furnizorii care prelucrează pentru tine, adică Firebase):

| Categorie | Tip | Colectat | Partajat | Scop | Obligatoriu |
|---|---|---|---|---|---|
| Informații personale | Adresă de email | Da | Nu | Gestionarea contului, funcționalitatea aplicației | Da |
| Informații personale | Nume (nume de utilizator / afișat) | Da | Nu | Gestionarea contului, funcționalitatea aplicației | Da |
| Informații personale | ID-uri de utilizator | Da | Nu | Gestionarea contului, funcționalitatea aplicației | Da |
| Fotografii și videoclipuri | Fotografii (avatar, imagini în postări) | Da | Nu | Funcționalitatea aplicației | Nu (opțional) |
| Mesaje | Alte mesaje din aplicație (chat) | Da | Nu | Funcționalitatea aplicației | Nu |
| Activitate în aplicație | Alt conținut generat de utilizatori (postări, comentarii, bilete partajate) | Da | Nu | Funcționalitatea aplicației | Nu |
| Informații și performanță aplicație | Evenimente și diagnosticare (Firebase Analytics) | Da | Nu | Analiză | Da* |
| ID-uri de dispozitiv sau alte ID-uri | Token notificări (FCM) / ID instanță aplicație | Da | Nu | Funcționalitatea aplicației (notificări), analiză | Da* |

*Dacă ai o opțiune de dezactivare a analizei, marchează „Opțional”. Dacă nu, „Obligatoriu”.
⚠ Biletele (sume virtuale, selecții) se copiază în cloud (backup în Firestore). Nu sunt date financiare reale, dar declarate la „Activitate în aplicație / alt conținut utilizator”. Dacă ai dubii, consultă politica Google despre „Informații financiare”.
⚠ Achizițiile prin Google Play: Google le gestionează. Dacă primești starea abonamentului, declară „Istoricul achizițiilor” numai dacă formularul ți-l cere.
Scanarea biletelor (ML Kit) se face pe dispozitiv, deci nu declari imagini trimise pentru asta.

## 9. Abonament (Monetizare → Produse → Abonamente)
- **ID produs:** `rgdbet_premium` (trebuie să fie exact asta, e în cod)
- **Nume:** `rGdbet Premium`
- **Descriere:** `Deblochează Laboratorul statistic și Simulatorul.`
- **Plan de bază:** perioadă de facturare **lunar**, reînnoire automată, preț **5 €** (setează și celelalte țări, sau lasă conversia automată).
- **Perioadă de probă gratuită** (opțional, dar ajută la conversie): configurezi în „Oferte”.
- **Beneficii afișate:** Laborator statistic, Simulator.
- Adaugă-ți contul în **Licențe de testare** (Setări → Testare licențe) ca să cumperi fără plată reală.
⚠ Prețul de 5 €/lună se afișează în aplicație fără „preț inițial” sau reducere (scoase pentru a evita afirmații înșelătoare). Pagina de upgrade arată și prețul real din Google Play pentru contul utilizatorului.

## 10. Lansare
1. Producție → Creează lansare nouă (sau Test intern/Închis dacă ți se cere) → încarci `app-release.aab`.
2. Notițe de lansare (RO): `Prima versiune: evidența biletelor, statistici, Laborator, Simulator și comunitate.`
3. Dacă ai cont personal nou: test închis cu min. 12 testeri, 14 zile, apoi „Aplică pentru acces la producție”.
4. Verifică „Pre-lansare raport” (rulează automat) înainte de trimitere.
