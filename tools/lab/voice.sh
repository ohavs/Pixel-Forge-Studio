#!/bin/bash
# Builds the stand-in for the Voice Recorder of Samsung (tools/lab/voice): voice.sh <out.apk>
set -e; O=$(realpath -m "$1"); cd "$(dirname "$0")/voice"; T=$(mktemp -d); B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); J=$(ls -d "$ANDROID_HOME"/platforms/android-3[0-9]/android.jar | sort -V | tail -1)
"$B"/aapt2 compile --dir res -o "$T"/res.zip; "$B"/aapt2 link -o "$T"/a.apk -I "$J" --manifest AndroidManifest.xml --java "$T"/gen "$T"/res.zip
mkdir "$T"/cls; javac -source 11 -target 11 -nowarn -cp "$J" -d "$T"/cls $(find src "$T"/gen -name '*.java') 2>&1 | grep -v warning || true; "$B"/d8 --min-api 30 --lib "$J" --output "$T" $(find "$T"/cls -name '*.class')
(cd "$T"; python3 -c "import zipfile;z=zipfile.ZipFile('a.apk','a');z.write('classes.dex')"); keytool -genkeypair -keystore "$T"/k.jks -storepass android -keypass android -alias lab -keyalg RSA -dname CN=lab -validity 9999 2>/dev/null
"$B"/zipalign -f 4 "$T"/a.apk "$T"/b.apk; "$B"/apksigner sign --ks "$T"/k.jks --ks-pass pass:android --out "$O" "$T"/b.apk; rm -r "$T"; ls -la "$O"
