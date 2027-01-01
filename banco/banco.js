// Caudal: banco ficticio de "Lo que está en juego".
// Estados: a = 0,30 € (sec. 3C) · b = 100,30 € tras el Bizum (sec. 11) · c = 0,30 € tras la apuesta.
(function () {
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var KEY = 'caudal-estado', state = 'a';
  try { var saved = localStorage.getItem(KEY); if (/^[abc]$/.test(saved)) state = saved; } catch (_) {}

  // ── Fechas relativas al día en que se abre: siempre cuadran con el guion ──
  // "el viernes" = último viernes ya pasado; "el lunes cuando cobre" = la nómina entra el lunes que viene.
  var dow = new Date().getDay();
  var F = (dow + 2) % 7 || 7;
  var N = 28 - ((8 - dow) % 7 || 7);

  // [días atrás, concepto, detalle, importe en céntimos, icono, tipo]
  var BASE = [
    [0, 'BETMAX', 'Compra con tarjeta', -14000, 'i-card', 'card'],
    [0, 'BETMAX', 'Compra con tarjeta', -2000, 'i-card', 'card'],
    [Math.max(1, F - 1), 'E.S. Ronda Sur', 'Compra con tarjeta', -3000, 'i-fuel', 'card'],
    [Math.max(1, F - 1), 'BETMAX', 'Compra con tarjeta', -2500, 'i-card', 'card'],
    [F, 'Mamá', 'retrovisor', 20000, 'i-down', 'bizum'],
    [F, 'Bar El Cruce', 'Compra con tarjeta', -650, 'i-cup', 'card'],
    [F + 1, 'BETMAX', 'Compra con tarjeta', -6000, 'i-card', 'card'],
    [F + 1, 'Supermercado Olmo', 'Compra con tarjeta', -2347, 'i-cart', 'card'],
    [F + 2, 'BETMAX', 'Compra con tarjeta', -10000, 'i-card', 'card'],
    [F + 3, 'BETMAX', 'Retirada de saldo', 8500, 'i-down', 'tr'],
    [F + 4, 'Ángela', 'entradas cine', -1800, 'i-up', 'bizum'],
    [F + 6, 'BETMAX', 'Compra con tarjeta', -20000, 'i-card', 'card'],
    [F + 9, 'Supermercado Olmo', 'Compra con tarjeta', -3112, 'i-cart', 'card'],
    [F + 11, 'BETMAX', 'Compra con tarjeta', -15000, 'i-card', 'card'],
    [F + 13, 'Alquiler', 'Transferencia', -55000, 'i-house', 'tr'],
    [N, 'Nómina', 'Transferencia recibida', 118460, 'i-down', 'tr']
  ];
  var BIZUM = [0, 'Fabiola', 'prefiero no saber nada más del tema', 10000, 'i-down', 'bizum'];
  var BET = [0, 'BETMAX', 'Compra con tarjeta', -10000, 'i-card', 'card'];
  var list = [];

  function eur(c, sign) {
    var s = (Math.abs(c) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.');
    return (c < 0 ? '−' : sign ? '+' : '') + s + ' €';
  }
  function date(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }
  function long(n) { return date(n).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function day(n) { var s = long(n); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : s.charAt(0).toUpperCase() + s.slice(1); }
  function name(m) { return m[5] === 'bizum' ? 'Bizum ' + (m[3] > 0 ? 'de ' : 'a ') + m[1] : m[1]; }

  function rows(ms, withBal) {
    var h = '', last = -1;
    ms.forEach(function (m) {
      if (m.d !== last) { h += '<div class="day">' + day(m.d) + '</div>'; last = m.d; }
      h += '<div class="mv" data-m="' + m.i + '"><svg><use href="#' + m.raw[4] + '"/></svg><div class="t"><b>' + name(m.raw) + '</b><span>' + m.raw[2] +
        '</span></div><div class="a"><b' + (m.c > 0 ? ' class="in"' : '') + '>' + eur(m.c, true) + '</b>' + (withBal ? '<span>' + eur(m.bal) + '</span>' : '') + '</div></div>';
    });
    return h;
  }

  var filter = 'all';
  function render() {
    var raw = (state === 'c' ? [BET, BIZUM] : state === 'b' ? [BIZUM] : []).concat(BASE);
    var bal = state === 'b' ? 10030 : 30, total = bal;
    list = raw.map(function (m, i) { var o = { raw: m, d: m[0], c: m[3], bal: bal, i: i }; bal -= m[3]; return o; });
    $$('[data-bal]').forEach(function (e) { e.textContent = eur(total); });
    $('#last').innerHTML = rows(list.slice(0, 6));
    $('#biz').innerHTML = rows(list.filter(function (m) { return m.raw[5] === 'bizum'; }));
    $('#cardm').innerHTML = rows(list.filter(function (m) { return m.raw[5] === 'card'; }).slice(0, 6));
    renderAll();
    $$('[data-scene]').forEach(function (b) { b.classList.toggle('sel', b.dataset.scene === state); });
  }
  function renderAll() {
    $('#all').innerHTML = rows(list.filter(function (m) { return filter === 'all' || (filter === 'in') === (m.c > 0); }), filter === 'all');
  }
  function setState(s) { state = s; try { localStorage.setItem(KEY, s); } catch (_) {} render(); }

  // ── Navegación ──
  var cur = 'inicio', root = 'inicio';
  var ROOTS = ['inicio', 'movs', 'bizum', 'tarjeta'];
  function go(v, anim) {
    $$('.view').forEach(function (e) { e.classList.remove('on', 'push', 'pop'); });
    var el = $('#v-' + v); el.classList.add('on'); if (anim) el.classList.add(anim);
    if (anim !== 'pop') { var sc = el.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
    if (ROOTS.indexOf(v) >= 0) root = v;
    cur = v;
    $$('nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === root); });
  }
  function detail(m) {
    var k = [['Fecha', m.d < 2 ? day(m.d) + ', ' + date(m.d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : day(m.d)],
      [m.raw[5] === 'bizum' ? 'Concepto' : 'Tipo', m.raw[2]], ['Saldo después', eur(m.bal)]];
    if (m.raw[5] === 'card') k.splice(2, 0, ['Tarjeta', 'Débito ·· 0382']);
    $('#det').innerHTML = '<div class="dt"><div>' + name(m.raw) + '</div><b' + (m.c > 0 ? ' class="in"' : '') + '>' + eur(m.c, true) + '</b></div><dl class="kv">' +
      k.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>';
    go('det', 'push');
  }

  // ── Arranque con la marca, como al abrir la app ──
  var st = [];
  function splash() {
    st.forEach(clearTimeout);
    var s = $('#splash'); s.className = '';
    st = [setTimeout(function () { s.className = 'out'; }, 850), setTimeout(function () { s.className = 'off'; }, 1100)];
  }

  // ── Pantalla bloqueada ──
  var armed = null;
  function dark(on) {
    document.body.classList.toggle('dark', on);
    document.documentElement.style.background = on ? '#000' : '';
    $('meta[name=theme-color]').content = on ? '#000000' : '#007c89';
  }
  function lock() { clearTimeout(armed); armed = null; setState('a'); $('#lock').className = 'on'; dark(true); }
  function unlock() { clearTimeout(armed); armed = null; if (!$('#lock').classList.contains('on')) return; $('#lock').className = ''; dark(false); go('inicio'); splash(); }
  function light() {
    var d = new Date();
    $('#lkt').textContent = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
    $('#lkd').textContent = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    $('#lock').classList.add('lit'); setState('b');
  }
  $('#lock').addEventListener('click', function (e) {
    if (this.classList.contains('lit')) { if (e.target.closest('#noti')) unlock(); return; }
    if (!armed) armed = setTimeout(light, 3000);
  });
  // Si Christian apaga el móvil con el botón lateral tras la notificación, al volver se abre el banco.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if ($('#lock').classList.contains('lit')) unlock(); }
    else { render(); if (!$('#lock').classList.contains('on')) { go('inicio'); splash(); } }
  });

  // ── Control de rodaje: mantener pulsado el logotipo ──
  var hold = null;
  $('#logo').addEventListener('pointerdown', function () { clearTimeout(hold); hold = setTimeout(function () { $('#ctl').classList.add('on'); }, 1000); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { $('#logo').addEventListener(t, function () { clearTimeout(hold); }); });

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-scene]'))) {
      $('#ctl').classList.remove('on');
      if (b.dataset.scene === 'n') lock(); else { setState(b.dataset.scene); go('inicio'); splash(); }
    } else if (e.target.closest('[data-close]') || e.target.id === 'ctl') $('#ctl').classList.remove('on');
    else if (e.target.closest('[data-back]')) go(root, 'pop');
    else if ((b = e.target.closest('[data-go]'))) { if (b.dataset.go !== cur) go(b.dataset.go, b.dataset.go === 'cuenta' ? 'push' : ''); }
    else if ((b = e.target.closest('[data-m]'))) detail(list[+b.dataset.m]);
    else if ((b = e.target.closest('[data-f]'))) {
      filter = b.dataset.f; $$('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderAll(); $('#all').scrollTop = 0;
    }
  });
  var P = null;
  document.addEventListener('pointerdown', function (e) { P = e.target.closest('button,.mv,.acc'); if (P) P.classList.add('pressed'); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { var p = P; P = null; if (p) setTimeout(function () { p.classList.remove('pressed'); }, 120); }, { passive: true }); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  render(); go('inicio'); splash();
})();
