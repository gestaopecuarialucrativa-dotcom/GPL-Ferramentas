// Ajusta o projeto Android gerado pelo Capacitor: permissões e nome do canal do aviso.
const fs = require('fs');
const man = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(man, 'utf8');
const perms = ['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','FOREGROUND_SERVICE','FOREGROUND_SERVICE_LOCATION','POST_NOTIFICATIONS','CAMERA','WAKE_LOCK','SCHEDULE_EXACT_ALARM','RECEIVE_BOOT_COMPLETED'];
const add = perms.filter(p => m.indexOf('android.permission.' + p + '"') < 0).map(p => '    <uses-permission android:name="android.permission.' + p + '" />').join('\n');
if (add) m = m.replace('</manifest>', add + '\n</manifest>');
if (m.indexOf('android.hardware.camera') < 0) m = m.replace('</manifest>', '    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>');
fs.writeFileSync(man, m);
const st = 'android/app/src/main/res/values/strings.xml';
let s = fs.readFileSync(st, 'utf8');
if (s.indexOf('capacitor_background_geolocation_notification_channel_name') < 0)
  s = s.replace('</resources>', '    <string name="capacitor_background_geolocation_notification_channel_name">Trator (GPS)</string>\n</resources>');
fs.writeFileSync(st, s);
console.log('Manifesto e textos ajustados.');
