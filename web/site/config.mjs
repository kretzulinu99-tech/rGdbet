/* Datele care apar pe tot site-ul. Se schimbă DOAR aici, apoi se rulează: node tools/build-web.mjs */
export default {
  adresa: 'https://rgdbet.ro',                // domeniul public, fără „/” la final; rgdbet-rgd1495.web.app arată același site
  googlePlay: '',                             // linkul din magazin; cât e gol, site-ul scrie „În curând pe Google Play”
  pret: '5 €',                                // prețul afișat; suma finală o arată Google Play
  premiumPeWeb: false,                        // true DOAR după ce funcția verifyPremium este publicată și testată
  donatii: 'https://revolut.me/rgdbet',                                // linkul de plată pentru donații (PayPal.me, Revolut, Ko-fi…), cu https://; cât e gol, butonul „Donează” deschide un email
  email: 'rotarugabrieldanut@yahoo.com',
  actualizat: '2026-12-27',                   // data ultimei schimbări importante (apare în sitemap)
  firma: { nume: '', adresa: '', cui: '', regcom: '' }   // datele vânzătorului; se completează înainte de a vinde abonamente
};
