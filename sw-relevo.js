/* =====================================================================
   GPL — Relevo e Água (marcar no campo): abrir SEM INTERNET (service worker)
   - Só cuida da página da ferramenta (escopo /relevo-agua) e das 2
     bibliotecas dela (relevo e .kmz). Não mexe em nenhuma outra
     ferramenta do site.
   - Página: busca a versão nova na internet; sem sinal, usa a última
     guardada.
   - Planilha (script.google.com): NUNCA passa por aqui — vai direto,
     do jeito que já funcionava.
   Para forçar atualizar este arquivo no celular: mude a VERSAO.
   ===================================================================== */
var VERSAO = 'gpl-relevo-v1';
var BIBLIOTECAS = [
  'https://cdn.jsdelivr.net/npm/geotiff@2.1.3/dist-browser/geotiff.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSAO).then(function (c) {
      // guarda JÁ NA PRIMEIRA ABERTURA: a própria página + as bibliotecas (se falhar uma, não trava)
      var pagina = fetch('/relevo-agua.html', { cache: 'reload' })
        .then(function (r) { if (r && r.ok) return c.put('/relevo-agua.html', r); }).catch(function () {});
      return Promise.all([pagina].concat(BIBLIOTECAS.map(function (u) {
        return fetch(u, { mode: 'no-cors' }).then(function (r) { return c.put(u, r); }).catch(function () {});
      })));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('gpl-relevo-') === 0 && k !== VERSAO; })
                           .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function ehPaginaRelevo(url) {
  return url.origin === self.location.origin && /^\/relevo-agua(\.html)?$/.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                       // POST pra planilha: direto
  var url = new URL(req.url);

  // 1) a página da ferramenta: internet primeiro, sem sinal usa a guardada
  if (ehPaginaRelevo(url)) {
    e.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {   // sempre confere se tem versão nova (não usa a cópia de 10 min do navegador)
        if (r && r.ok) {
          var copia = r.clone();
          caches.open(VERSAO).then(function (c) { c.put('/relevo-agua.html', copia); });
        }
        return r;
      }).catch(function () {
        return caches.open(VERSAO).then(function (c) { return c.match('/relevo-agua.html'); })
          .then(function (r) { return r || new Response('<h3 style="font-family:Arial">Sem internet e a ferramenta ainda não foi aberta neste celular com sinal.<br>Abra uma vez com internet que depois ela abre sem.</h3>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); });
      })
    );
    return;
  }

  // 2) as 2 bibliotecas: usa a guardada (são versões fixas, não mudam)
  if (BIBLIOTECAS.indexOf(req.url) >= 0) {
    e.respondWith(
      caches.open(VERSAO).then(function (c) {
        return c.match(req.url).then(function (r) {
          return r || fetch(req).then(function (n) { c.put(req.url, n.clone()); return n; });
        });
      })
    );
    return;
  }
  // 3) todo o resto (planilha, outras ferramentas): não mexe
});
