#!/bin/bash
# Teste no celular de mentira: abre com internet, fecha, tira a internet, abre de novo e tira print.
P=br.com.gestaopecuarialucrativa.campo
mkdir -p prints
adb install -r gpl-campo.apk
adb shell pm grant $P android.permission.ACCESS_FINE_LOCATION || true
adb shell pm grant $P android.permission.ACCESS_COARSE_LOCATION || true
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
sleep 30
adb exec-out screencap -p > prints/1-com-internet.png
adb shell uiautomator dump /sdcard/u1.xml; adb pull /sdcard/u1.xml prints/1.xml || true
adb shell am force-stop $P
adb shell svc wifi disable; adb shell svc data disable
adb shell cmd connectivity airplane-mode enable || true
sleep 5
adb shell ping -c 1 -W 2 8.8.8.8 > prints/ping.txt 2>&1 || echo "sem internet confirmado" >> prints/ping.txt
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > prints/2-sem-internet.png
adb shell uiautomator dump /sdcard/u2.xml; adb pull /sdcard/u2.xml prints/2.xml || true
adb logcat -d > prints/logcat.txt || true
# passa se abriu sem internet (ping sem rede), com a tela do app e o GPS do aplicativo
if grep -q "unreachable\|sem internet confirmado" prints/ping.txt && grep -q "aplicativo" prints/2.xml && grep -q "Campo do vaqueiro\|Ol" prints/2.xml && ! grep -q "sem GPS" prints/2.xml; then echo OK > prints/resultado.txt; else echo FALHOU > prints/resultado.txt; fi
echo "--- textos com internet:"; grep -o 'text="[^"]\{2,\}"' prints/1.xml | head -40
echo "--- textos sem internet:"; grep -o 'text="[^"]\{2,\}"' prints/2.xml | head -40
echo "--- ping:"; cat prints/ping.txt
cat prints/resultado.txt
