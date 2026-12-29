# R8 rules
# The watch face check (Watch Face Push validator) finds its parts by name while it runs: its XML parser, XPath, schema types,
# resource tables. R8 cannot see that, and what it removes is only missed when a face is sent. So all of it stays whole.
-keep class com.google.android.wearable.watchface.validator.** { *; }
-keep class org.apache.xerces.** { *; }
-keep class org.apache.xml.** { *; }
-keep class org.apache.html.** { *; }
-keep class org.apache.wml.** { *; }
# Copies of what Android itself has. Under their own names Android's win, as in every unshrunk build; renamed, the copies would run.
-keep class javax.xml.** { *; }
-keep class org.w3c.** { *; }
-keep class org.xml.sax.** { *; }
-keep class org.eclipse.wst.** { *; }
-keep class java_cup.** { *; }
-keep class com.ibm.icu.** { *; }
-keep class com.google.protobuf.** { *; }
-keep class com.android.aapt.** { *; }
-keep class android.aapt.pb.** { *; }
-keep class com.android.apksig.** { *; }
-dontwarn **
-keep class com.ohav.pixelforge.wall.Cut { *; }
-keep interface com.ohav.pixelforge.wall.Cut$Told { *; }
-keepclassmembers class * implements com.ohav.pixelforge.wall.Cut$Told { boolean at(float); }
-keepclassmembers class com.ohav.pixelforge.** { @android.webkit.JavascriptInterface <methods>; }
