/* =====================================================================
   GPL — App do campo do vaqueiro: abrir SEM INTERNET (service worker)
   - Só cuida da página campo-vaqueiro (escopo /campo-vaqueiro). Não mexe em
     nenhuma outra ferramenta do site (nem no vaqueiro.html nem no trator).
   - Página: busca a versão nova na internet; sem sinal, usa a última guardada.
   - Planilha (script.google.com): NUNCA passa por aqui.
   Para forçar atualizar no celular: mude a VERSAO.
   ===================================================================== */
var VERSAO = 'gpl-campo-vaqueiro-v2';
var GUARDAR = ['/campo-vaqueiro.html', '/icone-caixa-gpl.png', '/campo-vaqueiro.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSAO).then(function (c) {
      return Promise.all(GUARDAR.map(function (u) {
        return fetch(u, { cache: 'reload' }).then(function (r) { if (r && r.ok) return c.put(u, r); }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('gpl-campo-vaqueiro-') === 0 && k !== VERSAO; })
                           .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // planilha e fontes: não mexe
  var chave = /^\/campo-vaqueiro(\.html)?$/.test(url.pathname) ? '/campo-vaqueiro.html'
            : (GUARDAR.indexOf(url.pathname) >= 0 ? url.pathname : null);
  if (!chave) return;
  e.respondWith(
    fetch(req).then(function (r) {
      if (r && r.ok) { var copia = r.clone(); caches.open(VERSAO).then(function (c) { c.put(chave, copia); }); }
      return r;
    }).catch(function () {
      return caches.open(VERSAO).then(function (c) { return c.match(chave); }).then(function (r) {
        return r || new Response('<h3 style="font-family:Arial">Sem internet e o app ainda não foi aberto neste celular com sinal.<br>Abra uma vez com internet que depois ele abre sem.</h3>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      });
    })
  );
});
