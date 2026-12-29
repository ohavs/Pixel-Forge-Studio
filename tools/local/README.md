# כלים לעבודה בקונטיינר

- **הידור מקומי** (כשיש `/opt/android-sdk`): `ANDROID_HOME=/opt/android-sdk gradle --offline -I tools/local/offline.gradle :app:compileDebugKotlin -x :app:prepareCustom_template -x :wear:prepareDefault_watchface`
- **הווידג'טים של המשפחות, סטודיו מול טלפון:** `tools/local/widgets.sh <תיקייה> [שעה] [מזג אוויר]` (מציג את הזוגות הכי שונים ב־`compare.png`)
- **בדיקות Kotlin:** אותו דבר עם `:app:testDebugUnitTest --tests '*WidgetPictureTest*' -x :wear:assembleDebug -x :app:prepareCustom_template` (צריך `wear/build/outputs/apk/debug/wear-debug.apk` כלשהו)
- **בדיקות הממשק בדפדפן:** `tools/studio/checks/run.sh <תיקייה>` (הכול, כ־4 דקות) או עם שמות של בדיקות
- **תוצאות של מעבדה:** `tools/local/lab.sh <run> <תיקייה>` מוריד לוגים ותמונות
- **העלאת שעונים מצולמים:** `tools/local/lux.sh` מוסיף ל־git בדיוק את מה שרשום ב־`lux/index.js`
