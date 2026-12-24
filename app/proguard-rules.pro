# --- rGdbet Proguard Rules ---
# Bibliotecile Firebase / Play Services / ML Kit / Billing își aduc propriile reguli (consumer rules),
# deci nu le mai păstrăm integral: R8 poate reduce din nou APK-ul.

# Podul JavaScript al WebView-ului: metodele @JavascriptInterface trebuie să-și păstreze numele
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.rgdbet.app.ui.MainActivity$WebAppInterface { *; }

# Activitățile sunt păstrate de AAPT din manifest; view-urile custom folosite din XML:
-keep class com.rgdbet.app.ui.Neon* { *; }
-keep class com.rgdbet.app.ui.*View { <init>(...); }

# Modele serializate prin Firestore (fără acces prin reflecție dacă folosim Map-uri; păstrăm ca precauție)
-keepclassmembers class com.rgdbet.app.** {
    @com.google.firebase.firestore.PropertyName <fields>;
    @com.google.firebase.firestore.PropertyName <methods>;
}
