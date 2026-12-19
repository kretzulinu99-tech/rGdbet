# Plan de Expunere UI: Secțiunea Auto-Excludere în Profil

Acest plan detaliază adăugarea opțiunii vizuale de **Auto-Excludere** în secțiunea de setări a paginii de Profil din interfața web a aplicației (`social.js`), astfel încât utilizatorul să poată accesa și activa această funcție.

## User Review Required

> [!NOTE]
> Voi adăuga un nou rând în meniul „ACCOUNT SETTINGS” din pagina de Profil, numit „Auto-Excludere”, care va deschide un dialog sau va afișa opțiunile de blocare temporară / permanentă.

## Propuneri de Modificări

### 1. Adăugare Buton în Pagina de Profil [MODIFY] [social.js](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/assets/social.js)
*   În funcția `buildProfilePage()`, în cardul de „ACCOUNT SETTINGS”, vom adăuga un nou rând:
    `<div class="prof-row" onclick="openSelfExclusionModal()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-ban" style="color:var(--danger);"></i><span>Auto-Excludere</span></div><i class="fa-solid fa-chevron-right"></i></div>`

### 2. Creare Modal / Funcție de Interacțiune [MODIFY] [social.js](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/assets/social.js)
*   Implementarea funcției `window.openSelfExclusionModal()` care afișează un dialog cu avertismentele de joc responsabil și opțiuni de blocare (24 ore, 7 zile, 30 zile sau permanent).

## Plan de Verificare

### Verificare Vizuală
*   Navigarea în aplicație către pagina de **Profil**.
*   Verificarea prezenței opțiunii „Auto-Excludere” sub „Test Joc Responsabil”.
*   Deschiderea modalului și testarea interacțiunii.
