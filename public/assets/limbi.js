/* limbi.js — panoul din care alegi limba site-ului: toate limbile pe care le traduce Google, fiecare cu numele ei. Se descarcă abia când cineva atinge butonul (traducere.js).
   O limbă nouă înseamnă un rând nou: codul Google | numele ei | numele românesc. Ordinea este cea alfabetică, întâi literele latine. */
(() => {
'use strict';
const LIMBI = `
ro|Română|Română
ace|Acèh|Acehneză
ach|Acholi|Acholi
om|Afaan Oromoo|Oromo
af|Afrikaans|Afrikaans
ak|Akan|Twi
gn|Avañeʼẽ|Guarani
ay|Aymar|Aymara
az|Azərbaycanca|Azerbaidjană
id|Bahasa Indonesia|Indoneziană
ms|Bahasa Melayu|Malaeză
bm|Bamanakan|Bambara
bci|Baoulé|Baoulé
ban|Basa Bali|Balineză
jw|Basa Jawa|Javaneză
su|Basa Sunda|Sundaneză
btx|Batak Karo|Batak Karo
bts|Batak Simalungun|Batak Simalungun
bbc|Batak Toba|Batak Toba
bew|Betawi|Betawi
bik|Bikol|Bikol
bs|Bosanski|Bosniacă
br|Brezhoneg|Bretonă
ca|Català|Catalană
ceb|Cebuano|Cebuană
cs|Čeština|Cehă
ch|Chamoru|Chamorro
ny|Chichewa|Chichewa
sn|chiShona|Shonă
tum|chiTumbuka|Tumbuka
chk|Chuuk|Chuukeză
co|Corsu|Corsicană
cy|Cymraeg|Galeză
da|Dansk|Daneză
se|Davvisámegiella|Sami (nord)
de|Deutsch|Germană
luo|Dholuo|Luo
alz|Dhu Alur|Alur
zap|Diidxazá|Zapotecă
dov|Dombe|Dombe
yo|Èdè Yorùbá|Yoruba
et|Eesti|Estonă
en|English|Engleză
es|Español|Spaniolă
eo|Esperanto|Esperanto
eu|Euskara|Bască
ee|Eʋegbe|Ewe
tl|Filipino|Filipineză
fo|Føroyskt|Feroeză
fon|Fɔngbè|Fon
fr|Français|Franceză
fr-CA|Français (Canada)|Franceză (Canada)
fy|Frysk|Frizonă
fur|Furlan|Friulană
gaa|Gã|Ga
ga|Gaeilge|Irlandeză
gv|Gaelg|Manx
sm|Gagana Samoa|Samoană
gd|Gàidhlig|Galica scoțiană
gl|Galego|Galiciană
ha|Hausa|Hausa
hil|Hiligaynon|Hiligaynon
hmn|Hmoob|Hmong
hr|Hrvatski|Croată
hrx|Hunsrik|Hunsrik
haw|ʻŌlelo Hawaiʻi|Hawaiiană
bem|Ichibemba|Bemba
ig|Igbo|Igbo
rw|Ikinyarwanda|Kinyarwanda
rn|Ikirundi|Rundi
ilo|Ilokano|Ilocano
iu-Latn|Inuktut|Inuktut (scriere latină)
nr|isiNdebele|Ndebele (sud)
xh|isiXhosa|Xhosa
zu|isiZulu|Zulu
is|Íslenska|Islandeză
it|Italiano|Italiană
iba|Jaku Iban|Iban
kac|Jinghpaw|Jingpo
dyu|Julakan|Dyula
mh|Kajin Majeļ|Marshaleză
kl|Kalaallisut|Kalaallisut
kr|Kanuri|Kanuri
pam|Kapampangan|Kapampangan
kha|Khasi|Khasi
kg|Kikongo|Kikongo
sw|Kiswahili|Swahili
ktu|Kituba|Kituba
trp|Kok Borok|Kok Borok
mfe|Kreol morisien|Creola din Mauritius
ht|Kreyòl ayisyen|Creolă haitiană
kri|Krio|Krio
ku|Kurdî (Kurmancî)|Kurdă (Kurmanji)
cnh|Lai holh|Hakha Chin
ltg|Latgalīšu|Latgaliană
la|Latina|Latină
lv|Latviešu|Letonă
to|Lea fakatonga|Tongană
lb|Lëtzebuergesch|Luxemburgheză
lt|Lietuvių|Lituaniană
lij|Ligure|Ligurică
li|Limburgs|Limburgheză
ln|Lingála|Lingala
lmo|Lombard|Lombardă
lg|Luganda|Luganda
yua|Maaya Tʼaan|Mayașă Yucatec
mad|Madhurâ|Madureză
hu|Magyar|Maghiară
mg|Malagasy|Malgașă
mt|Malti|Malteză
mam|Mam|Mam
mak|Mangkasaraʼ|Makassar
mi|Māori|Maori
min|Minangkabau|Minang
lus|Mizo ṭawng|Mizo
nhe|Nahuatl|Nahuatl (Husteca de Est)
ndc-ZW|Ndau|Ndau
nl|Nederlands|Neerlandeză
no|Norsk|Norvegiană
oc|Occitan|Occitană
uz|Oʻzbekcha|Uzbecă
pag|Pangasinan|Pangasinan
pap|Papiamentu|Papiamento
jam|Patwa|Patois jamaicană
pl|Polski|Poloneză
pt|Português (Brasil)|Portugheză (Brazilia)
pt-PT|Português (Portugal)|Portugheză (Portugalia)
ff|Pulaar|Fulani
aa|Qafar|Afar
crh-Latn|Qırımtatarca|Tătară crimeeană (scriere latină)
kek|Qʼeqchiʼ|Qʼeqchiʼ
ty|Reo Tahiti|Tahitiană
rom|Romani čhib|Romani
cgg|Rukiga|Kiga
qu|Runasimi|Quechua
sg|Sängö|Sango
sat-Latn|Santali (latin)|Santali (scriere latină)
crs|Seselwa|Creola din Seychelles
st|Sesotho|Sesotho
nso|Sesotho sa Leboa|Sepedi
tn|Setswana|Tswana
sq|Shqip|Albaneză
scn|Sicilianu|Siciliană
ss|SiSwati|Swati
szl|Ślōnski|Sileziană
sk|Slovenčina|Slovacă
sl|Slovenščina|Slovenă
so|Soomaaliga|Somali
sus|Sosoxui|Susu
fi|Suomi|Finlandeză
sv|Svenska|Suedeză
ber-Latn|Tamaziɣt|Tamazight
tet|Tetun|Tetum
nus|Thok Naath|Nuer
din|Thuɔŋjäŋ|Dinka
vi|Tiếng Việt|Vietnameză
tiv|Tiv|Tiv
tpi|Tok Pisin|Tok Pisin
lua|Tshiluba|Tshiluba
ve|Tshivenḓa|Venda
tr|Türkçe|Turcă
tk|Türkmençe|Turkmenă
vec|Vèneto|Venețiană
fj|Vosa Vakaviti|Fijiană
war|Winaray|Waray
wo|Wolof|Wolof
ts|Xitsonga|Tsonga
el|Ελληνικά|Greacă
av|Авар|Avar
ab|Аԥсуа|Abhază
ba|Башҡортса|Bașchiră
be|Беларуская|Bielorusă
bua|Буряад хэлэн|Buriată
bg|Български|Bulgară
os|Ирон|Osetă
kv|Коми|Komi
crh|Къырымтатарджа|Tătară crimeeană (scriere chirilică)
ky|Кыргызча|Kârgâză
kk|Қазақша|Kazahă
mk|Македонски|Macedoneană
mn|Монгол|Mongolă
ce|Нохчийн|Cecenă
chm|Олык марий|Meadow Mari
ru|Русский|Rusă
sah|Саха тыла|Iakută
sr|Српски|Sârbă
tt|Татарча|Tătară
tg|Тоҷикӣ|Tadjică
tyv|Тыва дыл|Tuvană
udm|Удмурт|Udmurtă
uk|Українська|Ucraineană
cv|Чӑвашла|Ciuvașă
ka|ქართული|Gruzină
hy|Հայերեն|Armeană
yi|ייִדיש|Idiș
iw|עברית|Ebraică
ug|ئۇيغۇرچە|Uigură
ur|اردو|Urdu
ar|العربية|Arabă
bal|بلۏچی|Baluchi
ms-Arab|بهاس ملايو|Malaeză (Jawi)
ps|پښتو|Pashto
pa-Arab|پنجابی|Punjabi (Shahmukhi)
fa-AF|دری|Dari
sd|سنڌي|Sindhi
fa|فارسی|Persană
ckb|کوردیی ناوەندی|Kurdă (Sorani)
dv|ދިވެހި|Dhivehi
bm-Nkoo|ߒߞߏ|NKo
ber|ⵜⴰⵎⴰⵣⵉⵖⵜ|Tamazight (tifinagh)
ti|ትግርኛ|Tigrină
am|አማርኛ|Amharică
awa|अवधी|Awadhi
gom|कोंकणी|Konkană
doi|डोगरी|Dogri
new|नेपाल भाषा|Nepalbhasa (Newar)
ne|नेपाली|Nepaleză
bho|भोजपुरी|Bhojpuri
mr|मराठी|Marathi
mwr|मारवाड़ी|Marwadi
mai|मैथिली|Maithilă
sa|संस्कृतम्|Sanscrită
hi|हिन्दी|Hindi
as|অসমীয়া|Asameză
bn|বাংলা|Bengali
pa|ਪੰਜਾਬੀ|Punjabi (Gurmukhi)
gu|ગુજરાતી|Gujarati
or|ଓଡ଼ିଆ|Odia (Oriya)
ta|தமிழ்|Tamilă
te|తెలుగు|Telugu
kn|ಕನ್ನಡ|Kannada
tcy|ತುಳು|Tulu
ml|മലയാളം|Malayalam
si|සිංහල|Singhaleză
mni-Mtei|ꯃꯤꯇꯩꯂꯣꯟ|Meiteilon (Manipuri)
th|ไทย|Thailandeză
lo|ລາວ|Laoțiană
bo|བོད་སྐད་|Tibetană
dz|རྫོང་ཁ|Dzongkha
shn|တႆး|Shan
my|မြန်မာ|Myanmar (Birmană)
km|ខ្មែរ|Khmeră
sat|ᱥᱟᱱᱛᱟᱲᱤ|Santali
iu|ᐃᓄᒃᑎᑐᑦ|Inuktut (scriere silabică)
ko|한국어|Coreeană
zh-CN|中文（简体）|Chineză (Simplificată)
zh-TW|中文（繁體）|Chineză (Tradițională)
ja|日本語|Japoneză
yue|粵語|Cantoneză
`.trim().split('\n').map(r => r.split('|'));
/* limba dispozitivului vine prima, apoi limbile cele mai apropiate de cititorii din România */
const DES = ['en', 'hu', 'de', 'it', 'es', 'fr', 'uk', 'ru', 'tr', 'bg', 'zh-CN'], ALTFEL = { he: 'iw', jv: 'jw', fil: 'tl', nb: 'no', nn: 'no', 'zh-hk': 'zh-TW', 'zh-mo': 'zh-TW', 'zh-hant': 'zh-TW', zh: 'zh-CN' };
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const nume = l => { try { const d = new Intl.DisplayNames([l], { type: 'language', fallback: 'none' }); return c => { try { return d.of(c) || ''; } catch (e) { return ''; } }; } catch (e) { return () => ''; } };

window.RGLimbi = (buton, L) => {
  const el = (n, clasa, ...ce) => { const e = document.createElement(n); if (clasa) e.className = clasa; e.append(...ce); return e; };
  const semn = n => { const u = buton.querySelector('use'), s = buton.querySelector('svg').cloneNode(true); s.querySelector('use').setAttribute('href', u.getAttribute('href').split('#')[0] + '#' + n); return s; };
  const engleza = nume('en'), aici = L.tradus ? nume(L.limba) : null, ales = c => c === L.limba;
  /* în varianta tradusă, numele de sub fiecare limbă se scrie în limba paginii, dacă browserul îl știe */
  const bilet = ([cod, al, ro]) => {
    const a = el('a', '', Object.assign(el('b', '', al), { dir: 'auto', lang: cod }), el('span', '', cod === 'ro' ? (aici && aici('ro')) || 'textul original' : (aici && aici(cod)) || ro)); a.href = L.catre(cod); a.rel = 'nofollow'; a.dataset.c = flat([al, ro, engleza(cod), cod].join(' '));
    if (ales(cod)) a.setAttribute('aria-current', 'true'); return a;
  };
  const grup = (titlu, ce) => { const s = el('section', '', el('h3', '', titlu), el('div', 'limbi-grila', ...ce.map(bilet))); s.lastChild.setAttribute('translate', 'no'); return s; };

  const dupa = c => c && LIMBI.find(r => r[0].toLowerCase() === c.toLowerCase());
  const ale = (navigator.languages || [navigator.language || '']).map(x => { const l = x.toLowerCase(), s = l.split('-')[0]; return dupa(ALTFEL[l]) || dupa(l) || dupa(ALTFEL[s]) || dupa(s); });
  const intai = [...new Set([LIMBI[0], dupa(L.limba), ...ale, ...DES.map(dupa)])].filter(Boolean).slice(0, 12);

  const d = el('dialog', 'limbi'), titlu = el('h2', '', 'Alege limba'), inchide = el('button', 'simplu', semn('inchide')), cauta = el('input'), lista = el('div', 'limbi-lista'), nimic = el('p', 'nota', 'Nicio limbă cu numele ăsta.');
  const en = el('span', '', 'Choose your language'); en.lang = 'en'; en.setAttribute('translate', 'no');
  titlu.id = 'limbi-titlu'; d.setAttribute('aria-labelledby', titlu.id); inchide.type = 'button'; inchide.setAttribute('aria-label', 'Închide'); nimic.hidden = true; lista.tabIndex = -1;
  cauta.type = 'search'; cauta.placeholder = 'English, magyar, українська…'; cauta.autocomplete = 'off'; cauta.setAttribute('aria-label', 'Caută limba'); cauta.setAttribute('translate', 'no');
  const scurte = grup('Sugerate', intai), toate = grup(`Toate cele ${LIMBI.length} de limbi`, LIMBI); lista.append(scurte, toate, nimic);
  d.append(el('div', 'limbi-cap', el('div', '', titlu, en), inchide), el('div', 'camp', semn('lupa'), cauta), lista,
    el('p', 'nota', 'Traducerea o face automat Google. Pagina se deschide pe o adresă Google, care primește textul ei, și pot apărea formulări stângace.'));

  const cauta1 = () => { const w = flat(cauta.value).split(/\s+/).filter(Boolean); let n = 0; for (const a of toate.querySelectorAll('a')) { const ok = w.every(x => a.dataset.c.includes(x)); a.hidden = !ok; if (ok) n++; } scurte.hidden = !!w.length; toate.hidden = !n; nimic.hidden = !!n; lista.scrollTop = 0; };
  cauta.addEventListener('input', cauta1);
  cauta.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const a = cauta.value.trim() && toate.querySelector('a:not([hidden])'); if (a) a.click(); } });
  inchide.onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); });
  lista.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; if (a.hasAttribute('aria-current')) { e.preventDefault(); d.close(); } else a.classList.add('merge'); });   // până răspunde Google, linia de sub limbă arată că s-a apăsat
  addEventListener('pagehide', () => { if (d.open) d.close(); for (const a of lista.querySelectorAll('.merge')) a.classList.remove('merge'); });
  document.body.append(d);
  return { deschide() { if (d.open) return; cauta.value = ''; cauta1(); d.showModal(); lista.scrollTop = 0; (matchMedia('(pointer:coarse)').matches ? lista : cauta).focus({ preventScroll: true }); } };
};
})();
