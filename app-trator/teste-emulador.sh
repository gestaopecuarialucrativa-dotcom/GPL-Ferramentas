#!/bin/bash
# Teste no celular de mentira: cola o link, confere a tela, confere os avisos agendados, tira a internet e abre de novo.
P=br.com.gestaopecuarialucrativa.trator
mkdir -p prints
adb install -r gpl-trator.apk
adb shell pm grant $P android.permission.ACCESS_FINE_LOCATION || true
adb shell pm grant $P android.permission.ACCESS_COARSE_LOCATION || true
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
sleep 20
for i in 1 2 3 4 5 6 7 8; do adb shell uiautomator dump /sdcard/u1.xml >/dev/null 2>&1; adb pull /sdcard/u1.xml prints/1.xml >/dev/null 2>&1 || true
  grep -q "Primeira vez" prints/1.xml && grep -q "EditText" prints/1.xml && break; sleep 8; done
adb exec-out screencap -p > prints/1-primeira-vez.png
grep -o 'class="android.widget.EditText"[^>]*' prints/1.xml | head -2
# cola o link de teste no campo e toca em Entrar
B=$(python3 - <<'PY'
import re
x=open('prints/1.xml').read()
m=re.search(r'class="android.widget.EditText"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
print(f"{(int(m[1])+int(m[3]))//2} {(int(m[2])+int(m[4]))//2}" if m else "")
PY
)
echo "campo do link: $B"
if [ -n "$B" ]; then adb shell input tap $B; sleep 1
  adb shell input text 'https://gestaopecuarialucrativa.com.br/gpl-trator.html?o=teste-emulador\&a=AKfycbwl10JY5bieZPmggtR9VTtTzQGyJKmDOBj7Me75jjhEbHr0JLDHCDb4lXHB3BnsLSk-\&f=canaa'
  sleep 1; adb shell input keyevent 66; sleep 1
  E=$(python3 - <<'PY'
import re,subprocess
subprocess.run("adb shell uiautomator dump /sdcard/u1b.xml && adb pull /sdcard/u1b.xml prints/1b.xml",shell=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
x=open('prints/1b.xml').read()
m=re.search(r'text="Entrar"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x) or re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"[^>]*text="Entrar"',x)
print(f"{(int(m[1])+int(m[3]))//2} {(int(m[2])+int(m[4]))//2}" if m else "")
PY
)
  echo "botao entrar: $E"; [ -n "$E" ] && adb shell input tap $E
fi
sleep 15
for i in 1 2 3 4 5 6; do adb shell uiautomator dump /sdcard/u2.xml >/dev/null 2>&1; adb pull /sdcard/u2.xml prints/2.xml >/dev/null 2>&1 || true
  grep -qi "Fazenda Cana" prints/2.xml && break; sleep 8; done
adb exec-out screencap -p > prints/2-com-link.png
adb shell dumpsys alarm > prints/alarmes.txt 2>&1 || true
AV=$(grep -c "$P" prints/alarmes.txt || true); echo "alarmes do app: $AV" > prints/avisos.txt
adb shell am force-stop $P
adb shell svc wifi disable; adb shell svc data disable
adb shell cmd connectivity airplane-mode enable || true
sleep 5
adb shell ping -c 1 -W 2 8.8.8.8 > prints/ping.txt 2>&1 || echo "sem internet confirmado" >> prints/ping.txt
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
sleep 15
for i in 1 2 3 4 5 6; do adb shell uiautomator dump /sdcard/u3.xml >/dev/null 2>&1; adb pull /sdcard/u3.xml prints/3.xml >/dev/null 2>&1 || true
  grep -q "aplicativo" prints/3.xml && break; sleep 8; done
adb exec-out screencap -p > prints/3-sem-internet.png
adb logcat -d > prints/logcat.txt || true
# passa se: abriu sem internet com a tela do app, com o GPS do aplicativo, e o link ficou guardado (Fazenda Canaã)
if grep -q "unreachable\|sem internet confirmado" prints/ping.txt && grep -q "aplicativo" prints/3.xml && grep -qi "Fazenda Cana" prints/3.xml && ! grep -q "sem GPS" prints/3.xml; then echo OK > prints/resultado.txt; else echo FALHOU > prints/resultado.txt; fi
echo "--- textos 1ª vez:"; grep -o 'text="[^"]\{2,\}"' prints/1.xml | head -30
echo "--- textos com link:"; grep -o 'text="[^"]\{2,\}"' prints/2.xml | head -40
echo "--- textos sem internet:"; grep -o 'text="[^"]\{2,\}"' prints/3.xml | head -40
cat prints/avisos.txt; grep -i "$P" prints/alarmes.txt | head -8
echo "--- ping:"; cat prints/ping.txt
cat prints/resultado.txt
