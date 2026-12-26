# Imaginile site-ului de prezentare

Aici sunt sursele din care au fost făcute imaginile, ramele, iconițele și fonturile din `public/assets`. Construcția obișnuită (`node tools/build-web.mjs`) nu le folosește: se rulează doar când vrei să schimbi o imagine.

Ai nevoie de Chrome, Node 22 sau mai nou și Python cu `pip install pillow fonttools brotli`. Randările brute ajung în dosarul temporar `rgdbet-imagini`, nu în proiect. Comenzile se dau din acest dosar.

| Ce refaci | Comanda | Rezultat |
|---|---|---|
| Gazonul cu proiectorul, pentru calculator | `node randeaza.mjs proiector cap-d .92 104 112 1728 1050 800 150 44000` | cam un minut și jumătate |
| Gazonul cu proiectorul, pentru telefon | `node randeaza.mjs proiector cap-m 1.15 117 128 470 470 860 180 52000` | cam un minut și jumătate |
| Tribuna pentru calculator | `node randeaza.mjs tribuna trib-d 50 20 1.2 60 40 .42 2` | câteva secunde |
| Tribuna pentru telefon | `node randeaza.mjs tribuna trib-m 25 40 0 62 40 .42 2` | câteva secunde |
| Toate fotografiile finale, din cele patru de sus | `python imagini.py` | `holo-*`, `tribuna-*`, `fundal.webp` |
| Marginea de sticlă a panourilor | `python rama-sticla.py` | `rama-n.webp` |
| Rama metalică a tabelei LED | `python rama-led.py` | `rama-led.webp` |
| Iconițele, din Font Awesome Free al aplicației | `python icoane.py` | `icoane.svg` |
| Fonturile, din cele ale aplicației | `python fonturi.py` | `raj-*.woff2`, `titlu-700.woff2` |

De ținut minte:

- Holograma se așază peste fotografie după geometria scrisă în `web/site/site.css`, la `.cap`. Dacă schimbi încadrarea, se schimbă și cifrele de acolo.
- Tribuna are exact 1.000 de oameni. Pozițiile telefoanelor sunt în `trib-d.json` și `trib-m.json`, lângă randări, și sunt copiate în `public/assets/tribuna.js`. După o randare cu alte dimensiuni, trebuie copiate din nou.
- Hologramele nu sunt imagini. Le desenează `tools/holograme.mjs`, la construcție, din `web/site/date.json`.
