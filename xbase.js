/* Cópia revista do x.js da xbase (22 dez 2026), alojada no próprio site: só muda com um commit aqui.
   Para atualizar: rever o x.js novo e copiar por cima, mantendo este comentário. */
/* xbase · estatísticas sem cookies.
   Uso, no fim do <body> de cada site:
     <script src="https://xbase-gestao.xbase.workers.dev/x.js" data-site="focus" defer></script>
   Não guarda nada no aparelho de quem visita (nem cookies). Envia três avisos:
     - página aberta: de onde veio (site anterior ou utm_source), idioma, fuso e largura do ecrã;
     - cliques que interessam: tel:, mailto:, WhatsApp, mapas, Instagram, Facebook e plataformas de
       reserva ou de entregas; noutros botões, pôr data-x="reservar" (ou ligar, whatsapp, email, mapa,
       menu, encomendar, formulario, outro);
     - formulários de contacto enviados (versão 7): conta um envio válido com email, telefone ou texto
       preenchido, sem nunca enviar o que se escreveu. Um formulário com validação própria leva
       data-x-manual e, quando o envio correu bem, avisa:
         document.dispatchEvent(new CustomEvent('xbase', { detail: { k: 'formulario', alvo: 'Pedido de consulta' } }));
     - ao sair: tempo com a página à vista, até onde desceu, que secções viu e em qual estava.
   Secções: cada <section id="...">, qualquer elemento com data-seccao="nome" e o <footer> ("rodape").
   Para não contar as tuas visitas: abre o site uma vez com ?xbase=eu (desfaz com ?xbase=todos).
   O CSP do site precisa de: script-src https://xbase-gestao.xbase.workers.dev e
   connect-src https://cckgrpmspyurgmbgtjdu.supabase.co */
(function () {
  'use strict';
  var s = document.currentScript;
  var site = s && s.getAttribute('data-site');
  if (!site || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(site)) return;
  var FIM = 'https://cckgrpmspyurgmbgtjdu.supabase.co/functions/v1/xbase-recolha';
  var teste = Array.isArray(window.xbaseTeste) ? window.xbaseTeste : null;
  var q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
  try {
    if (q.get('xbase') === 'eu') localStorage.setItem('xbase-eu', '1');
    if (q.get('xbase') === 'todos') localStorage.removeItem('xbase-eu');
    if (!teste && localStorage.getItem('xbase-eu') === '1') return;
  } catch (e) { /* sem armazenamento: conta a visita */ }
  if (!teste && (navigator.webdriver || /bot|crawl|spider|preview|lighthouse|headless/i.test(navigator.userAgent || ''))) return;

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var id = uuid();
  var url = location.origin + location.pathname;

  function enviar(o) {
    o.s = site; o.i = id; o.u = url;
    if (teste) { teste.push(o); return; }
    var corpo = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(FIM, new Blob([corpo], { type: 'text/plain' }))) return; } catch (e) { /* tenta o fetch */ }
    try { fetch(FIM, { method: 'POST', body: corpo, keepalive: true, mode: 'no-cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }); } catch (e) { /* perde-se este aviso */ }
  }

  // ---------- página aberta ----------
  var ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { ref = ''; }
  var zona = '';
  try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { zona = ''; }
  enviar({ t: 'v', r: ref, us: q.get('utm_source'), um: q.get('utm_medium'), uc: q.get('utm_campaign'), l: navigator.language || '', z: zona, w: window.innerWidth });

  // ---------- até onde desceu ----------
  var maxScroll = 0, pendente = false;
  function medir() {
    var d = document.documentElement;
    var alto = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0);
    var p = alto > 0 ? Math.round((window.scrollY + window.innerHeight) / alto * 100) : 100;
    if (p > maxScroll) maxScroll = Math.min(100, p);
  }
  addEventListener('scroll', function () {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; medir(); });
  }, { passive: true });
  addEventListener('load', medir);

  // ---------- secções vistas e onde estava ----------
  // O topo (o primeiro ecrã, antes da primeira secção com nome) conta como "topo": toda a gente o vê.
  var vistas = { topo: 1 }, altura = {}, ultima = '', primeira = null;
  function nomeDe(el) {
    var n = el.getAttribute('data-seccao') || (el.tagName === 'FOOTER' ? 'rodape' : el.id) || '';
    return String(n).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  }
  function observar() {
    if (!('IntersectionObserver' in window)) return;
    var els = document.querySelectorAll('[data-seccao], section[id], footer');
    primeira = els[0] || null;
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        var n = nomeDe(en.target);
        if (!n) return;
        var h = en.isIntersecting ? en.intersectionRect.height : 0;
        altura[n] = h;
        if (h > 0 && h >= Math.min(window.innerHeight * 0.35, en.boundingClientRect.height * 0.6)) { vistas[n] = 1; ultima = n; }
      });
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
  }
  function atual() {
    var m = '', mh = 0;
    for (var n in altura) if (altura[n] > mh) { mh = altura[n]; m = n; }
    if (primeira) {
      var topo = Math.min(primeira.getBoundingClientRect().top, window.innerHeight);
      if (topo > mh) { mh = topo; m = 'topo'; }
    }
    return m || ultima || 'topo';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observar); else observar();

  // ---------- tempo à vista e saída ----------
  var visivel = 0, desde = document.visibilityState === 'visible' ? Date.now() : 0, ultimoEnvio = 0;
  function sair() {
    if (desde) { visivel += Date.now() - desde; desde = 0; }
    if (Date.now() - ultimoEnvio < 800) return;
    ultimoEnvio = Date.now();
    medir();
    var x = atual();
    enviar({ t: 's', d: Math.round(visivel / 1000), p: maxScroll, x: x, v: Object.keys(vistas).slice(0, 30) });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') sair(); else if (!desde) desde = Date.now();
  });
  addEventListener('pagehide', sair);

  // ---------- cliques que interessam ----------
  var REGRAS = [
    [/(wa\.me|whatsapp\.com)/i, 'whatsapp'],
    [/(google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl|maps\.apple\.com|waze\.com)/i, 'mapa'],
    [/(thefork|lafourchette|umai\.io|dish\.co|opentable|covermanager|qpiato|booksy|buk\.pt|reservation|reserva)/i, 'reservar'],
    [/(ubereats|glovo|bolt\.eu|takeaway\.com)/i, 'encomendar'],
    [/instagram\.com/i, 'instagram'],
    [/(facebook\.com|fb\.me|m\.me)/i, 'facebook']
  ];
  var TIPOS = /^(reservar|ligar|whatsapp|email|mapa|menu|instagram|facebook|encomendar|formulario|outro)$/;
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('[data-x], a[href]') : null;
    if (!a) return;
    var k = a.getAttribute('data-x') || '';
    if (!k && a.href) {
      var h = a.getAttribute('href') || '';
      if (/^tel:/i.test(h)) k = 'ligar';
      else if (/^mailto:/i.test(h)) k = 'email';
      else if (a.host && a.host !== location.host) {
        for (var i = 0; i < REGRAS.length; i++) if (REGRAS[i][0].test(a.href)) { k = REGRAS[i][1]; break; }
      }
    }
    if (!TIPOS.test(k)) return;
    var alvo = (a.getAttribute('data-x-alvo') || a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    enviar({ t: 'c', k: k, a: alvo });
  }, true);

  // ---------- formulários enviados (versão 7) ----------
  function texto(v) { return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 80); }
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || f.tagName !== 'FORM' || f.hasAttribute('data-x-manual')) return;
    try { if (typeof f.checkValidity === 'function' && !f.checkValidity()) return; } catch (e) { return; }
    var campos = f.querySelectorAll('input[type=email], input[type=tel], textarea'), cheio = false;
    for (var i = 0; i < campos.length; i++) if (campos[i].value && campos[i].value.trim()) { cheio = true; break; }
    if (!cheio) return;
    enviar({ t: 'c', k: 'formulario', a: texto(f.getAttribute('data-x-alvo') || f.getAttribute('aria-label') || f.getAttribute('id') || 'Formulário') });
  }, true);
  // aviso do próprio site (formulários com data-x-manual e outros contactos sem link)
  document.addEventListener('xbase', function (ev) {
    var d = ev && ev.detail;
    if (!d || typeof d.k !== 'string' || !TIPOS.test(d.k)) return;
    enviar({ t: 'c', k: d.k, a: texto(d.alvo) });
  });
})();
