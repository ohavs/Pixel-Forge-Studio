#!/bin/bash
# Packs a Watch Face Format folder (watchface.xml, drawable/, font/) into a signed APK without Gradle.
# usage: mkface.sh <dir> <package> <out.apk>
set -e
SDK=${ANDROID_HOME:-/opt/android-sdk}; BT=$(ls -d $SDK/build-tools/* | sort -V | tail -1); PL=$(ls -d $SDK/platforms/android-3[3-9]* | sort -V | tail -1)
D=$1; W=$(mktemp -d); mkdir -p $W/res/raw $W/res/values
cp $D/watchface.xml $W/res/raw/; for k in drawable font xml; do [ -d $D/$k ] && { mkdir -p $W/res/$k; cp $D/$k/* $W/res/$k/; }; done
echo "<resources><string name=\"app_name\">${2##*.}</string></resources>" > $W/res/values/s.xml
cat > $W/AndroidManifest.xml <<M
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$2" android:versionCode="1" android:versionName="1">
<uses-sdk android:minSdkVersion="36" android:targetSdkVersion="36"/><uses-feature android:name="android.hardware.type.watch"/>
<application android:hasCode="false" android:label="@string/app_name"><meta-data android:name="com.google.android.wearable.standalone" android:value="true"/>
<property android:name="com.google.wear.watchface.format.version" android:value="4"/><property android:name="com.google.wear.watchface.format.publisher" android:value="lab"/></application></manifest>
M
$BT/aapt2 compile --no-crunch --dir $W/res -o $W/c.zip; $BT/aapt2 link --auto-add-overlay -I $PL/android.jar --manifest $W/AndroidManifest.xml -o $W/u.apk $W/c.zip
$BT/zipalign -f 4 $W/u.apk $W/a.apk
[ -f ~/.lab.jks ] || keytool -genkeypair -keystore ~/.lab.jks -storepass android -keypass android -alias lab -keyalg RSA -dname CN=lab -validity 9999 2>/dev/null
$BT/apksigner sign --ks ~/.lab.jks --ks-pass pass:android --out $3 $W/a.apk; rm -rf $W
