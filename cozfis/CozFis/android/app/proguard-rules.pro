# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ---- CozFis (R8 açık, v0.5.3) ----
# Çökme raporlarında satır numaraları; anotasyon/genel tip bilgisi (Capacitor eklenti kaydı yansıma kullanır)
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile
# Capacitor köprüsü: yansıma + WebView JavaScript arayüzü
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# Uygulamanın kendi yerel eklentileri (CozFisAds / CozFisBilling / CozFisHaptics) ve etkinlik sınıfı
-keep class com.aygforge.cozfis.** { *; }
