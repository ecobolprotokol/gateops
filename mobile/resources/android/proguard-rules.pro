# GateOps ProGuard/R8 rules for release builds

# Keep WebView JavaScript interface (GateOpsAndroid) - used by the web app
-keep class com.gateops.mobile.MainActivity$GateOpsJsInterface { *; }
-keepclassmembers class com.gateops.mobile.MainActivity$GateOpsJsInterface {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep GpsForegroundService callback interface
-keep class com.gateops.mobile.GpsForegroundService$LocationCallback { *; }

# Keep AndroidX classes used by native code
-keep class androidx.core.app.** { *; }
-keep class androidx.core.content.** { *; }

# Keep Capacitor-related classes if present
-keep class com.getcapacitor.** { *; }

# Keep native methods used by reflection
-keepclasseswithmembers class * {
    native <methods>;
}

# Keep classes that extend Activity/Service
-keep public class * extends android.app.Activity
-keep public class * extends android.app.Service

# Keep WebView-related classes
-keep class android.webkit.** { *; }

# Optimize: remove unused code, obfuscate
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
}