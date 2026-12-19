# Plan de Implementare: Blocare Sistem-Wide a Site-urilor de Gambling (v32.0)

Acest plan detaliază crearea unei funcții dedicate prin care utilizatorul poate bloca accesul la site-urile de gambling la nivelul întregului telefon, folosind setările native de **DNS Privat (Private DNS)** din Android și un panou de ghidaj / auto-excludere avansată în aplicație.

## User Review Required

> [!IMPORTANT]
> Pentru a asigura conformitatea cu politicile Google Play Store și a evita riscul de suspendare a aplicației (care apare la folosirea serviciilor VPN neautorizate), vom implementa un **Asistent Nativ de Auto-Excludere Sistem-Wide**:
> 1. Un ecran dedicat în aplicație („Protecție Dispozitiv & Auto-Excludere”).
> 2. Posibilitatea de a seta automat sau ghida utilizatorul spre setările de **DNS Privat** din Android, activând un filtru DNS familial (cum ar fi `family.cloudflare-dns.com` sau `dns.adguard.com`) care blochează complet cazinourile și site-urile de pariuri la nivel de rețea.
> 3. O listă personalizată de domenii introduse de utilizator pe care aplicația le poate monitoriza/bloca în browserul intern.

## Propuneri de Modificări

### 1. Extindere Intent Setări Android (Kotlin) [NEW]
*   Crearea unei funcții în Kotlin care deschide direct ecranul de setări **DNS Privat** din sistemul Android (`android.settings.PRIVATE_DNS_SETTINGS`), facilitând configurarea rapidă de către utilizator.

### 2. Creare Interfață dedicată Auto-Excludere (Frontend) [MODIFY] [social.js](file:///C:/Users/kretzu/AndroidStudioProjects/rGdbet2/app/src/main/assets/social.js)
*   Dezvoltarea unui panou complet în pagina de Profil numit „Centru de Auto-Excludere și Blocare Rețea”.
*   Buton pentru „Deschidere Setări DNS Sistem” și un ghid pas cu pas cu adrese DNS recomandate anti-gambling.

## Plan de Verificare

### Verificare Funcțională
*   Accesarea opțiunii de auto-excludere din profil.
*   Testarea butonului care deschide setările native de rețea ale telefonului Android.
*   Verificarea mesajelor de ghidaj pentru blocarea totală a traficului de cazinouri de pe dispozitiv.
