/* BeeSystems · sitio.js
 * Código compartido por todas las páginas públicas. Cada página lo carga en su <head>,
 * antes de su propio código.
 *  - Bee.loop(el, fn): un solo reloj de animación. fn(t, dt) solo corre mientras el
 *    elemento se ve en pantalla (sin elemento, corre siempre). dt = 1 equivale a 60 cuadros por segundo.
 *  - Pausa las animaciones CSS que no se ven en pantalla.
 *  - La abeja que vuela por la página (#bee).
 *  - Apariciones suaves al bajar, cifras que cuentan una vez, preguntas que se abren suave,
 *    paso suave entre páginas y respuesta al tocar los botones.
 *  - El menú compacto (botón «Menú») en pantallas angostas.
 *  - La barra de desplazamiento de miel (computador con mouse) y el botón para subir al inicio.
 * Todo respeta la opción «reducir movimiento» del sistema. Si este archivo no carga,
 * la página funciona igual, solo que sin estos efectos.
 */
(function () {
  "use strict";
  var W = window, D = document, R = D.documentElement;
  if (W.Bee) return;

  var reduce = !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var nv = navigator, cn = nv.connection || {};
  /* Equipos modestos: menos cosas moviéndose */
  var lite = !!((nv.hardwareConcurrency && nv.hardwareConcurrency <= 4) || (nv.deviceMemory && nv.deviceMemory <= 2) || cn.saveData);
  var MENU_MQ = "(max-width: 960px)"; /* medido: con 9 enlaces el menú necesita unos 944 px */
  /* Abeja-puntero (computador con mouse): en los campos de texto vuelve el cursor normal y la abeja
     se hace a un lado; sobre lo que se puede tocar, la abeja se agranda y aletea lento.
     .session-top (ventana del inicio) y .part (piezas de Aprende) tenían cursor propio. */
  var TXT = "textarea,[contenteditable=true],[contenteditable=\"\"],input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=image]):not([type=hidden])";
  var ACT = "a[href],button,[role=button],summary,label,select,input,.btn,.session-top,.part";
  R.classList.add("bs-js");
  if (lite) R.classList.add("bs-lite");
  /* Barra de miel: solo con mouse y sin colores de alto contraste. Se decide ya, para que nada se corra al cargar */
  var barMq = W.matchMedia ? W.matchMedia("(hover:hover) and (pointer:fine)") : null;
  var hcMq = W.matchMedia ? W.matchMedia("(forced-colors:active)") : null;
  function barOk() { return !!(barMq && barMq.matches && !hcMq.matches); }
  if (barOk()) R.classList.add("bs-bar");

  /* ---------- Estilos comunes ---------- */
  var CSS = [
    "@view-transition{navigation:auto}",
    "@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}",
    "::view-transition-old(root),::view-transition-new(root){animation-duration:.3s}",
    ".nav{view-transition-name:bs-nav}",
    ".bee{view-transition-name:bs-bee}",
    ".bs-off,.bs-off *{animation-play-state:paused!important}",
    ".bs-far{display:none}.bs-far,.bs-far *{animation:none!important}",
    ".bee.bs-fast .wing{animation-duration:.08s}",
    ".bee.bs-slow .wing{animation-duration:.5s}",
    ".bs-lite .bee svg{filter:drop-shadow(0 2px 2px #0006)}",
    ".bs-menu-open .bee{z-index:5}",
    "html.bs-cursor,html.bs-cursor *{cursor:none!important}",
    TXT.split(",").map(function (s) { return "html.bs-cursor " + s; }).join(",") + "{cursor:text!important}",
    "html.bs-cursor .bee{z-index:2147483647}",
    /* Barra de miel (solo con mouse) y barras pequeñas de las listas */
    "html.bs-bar{scrollbar-width:none}html.bs-bar::-webkit-scrollbar{display:none}",
    ".bs-sbar{position:fixed;top:0;right:0;bottom:0;width:16px;z-index:90;touch-action:none;-webkit-user-select:none;user-select:none;view-transition-name:bs-bar}",
    ".bs-sbar canvas{position:absolute;top:0;right:0;width:26px;pointer-events:none}",
    "html:not(.bs-bar) .bs-sbar,.bs-sbar[hidden]{display:none}",
    "html.bs-cursor .bs-sbar{cursor:default!important}",
    "html.bs-bar body{scrollbar-color:#c47a12 #f3e2bd}html.bs-bar .nav ul{scrollbar-color:#ffb81c #4a3216}",
    "html.bs-bar .nav{padding-right:12px}html.bs-bar .fija{right:12px}", /* el espacio que ocupa la barra */
    /* Botón para subir */
    ".bs-top{position:fixed;right:20px;bottom:18px;z-index:20;width:54px;height:58px;padding:0;border:0;background:none;cursor:pointer;filter:drop-shadow(0 4px 7px #0006);visibility:hidden;opacity:0;translate:0 18px;scale:.6;transition:opacity .2s ease,translate .35s cubic-bezier(.3,1.5,.5,1),scale .35s cubic-bezier(.3,1.5,.5,1),bottom .3s ease,visibility 0s linear .35s}",
    ".bs-top.bs-on{visibility:visible;opacity:1;translate:none;scale:1;transition-delay:0s}",
    ".bs-top-fab{bottom:86px}",
    ".bs-top svg{display:block;width:100%;height:100%}",
    ".bs-top.bs-on:hover{scale:1.08}.bs-top.bs-on:active{scale:.94}",
    "@keyframes bs-hop{50%{transform:translateY(-5px)}}",
    ".bs-top:hover .bs-top-a,.bs-top:focus-visible .bs-top-a{animation:bs-hop .7s ease-in-out infinite}",
    ".bs-menu-open .bs-top{visibility:hidden;opacity:0}",
    /* Pantallas angostas: al lado del de WhatsApp, y con aire al final para no tapar los enlaces del pie */
    "@media (max-width:1000px){.bs-top-fab{bottom:18px;right:88px}html.bs-js body:not(.con-fija) footer{padding-bottom:92px}}",
    "@media (max-width:979px){.fija.ver~.bs-top{bottom:80px}}",
    "@media (prefers-reduced-motion:reduce){.bs-top,.bs-top.bs-on{transition:none;translate:none}.bs-top.bs-on:hover,.bs-top.bs-on:active{scale:1}.bs-top .bs-top-a{animation:none!important}}",
    ".bs-rv{opacity:0;translate:0 22px}",
    ".bs-rv.bs-in{opacity:1;translate:none;transition:opacity .55s ease var(--bs-d,0s),translate .7s cubic-bezier(.2,.8,.2,1) var(--bs-d,0s)}",
    ".bs-count{font-variant-numeric:tabular-nums}",
    "@supports (interpolate-size:allow-keywords){",
    "  details{interpolate-size:allow-keywords}",
    "  details::details-content{block-size:0;overflow-y:clip;transition:block-size .35s cubic-bezier(.2,.7,.2,1),content-visibility .35s allow-discrete}",
    "  details[open]::details-content{block-size:auto}",
    "}",
    ".btn{transition:scale .15s ease,background-color .2s,border-color .2s,color .2s}",
    ".btn:active{scale:.96}",
    ".nav a:focus-visible,.bs-menu:focus-visible{outline-color:var(--tag,#ffb81c)}",
    ".bs-menu{display:none}",
    ".bs-burger{position:relative;display:inline-block;width:20px;height:14px;flex:none}",
    ".bs-burger i{position:absolute;left:0;width:100%;height:2px;border-radius:2px;background:currentColor;transition:top .25s ease,rotate .25s ease,opacity .15s}",
    ".bs-burger i:nth-child(1){top:0}.bs-burger i:nth-child(2){top:6px}.bs-burger i:nth-child(3){top:12px}",
    ".nav.bs-open .bs-burger i:nth-child(1){top:6px;rotate:45deg}",
    ".nav.bs-open .bs-burger i:nth-child(2){opacity:0}",
    ".nav.bs-open .bs-burger i:nth-child(3){top:6px;rotate:-45deg}",
    "@keyframes bs-li{from{opacity:0;translate:-12px 0}}",
    "@media " + MENU_MQ + "{",
    "  .bs-js .nav .bar{flex-wrap:nowrap;padding-left:12px;padding-right:12px}",
    "  .bs-js .nav .logo{width:auto}",
    "  .bs-js .bs-menu{display:inline-flex;align-items:center;gap:10px;margin-left:auto;min-height:44px;padding:8px 14px;border:2px solid #5c3d16;border-radius:10px;background:transparent;color:#fff;font:600 1rem var(--body,sans-serif);cursor:pointer;transition:background-color .2s,border-color .2s}",
    "  .bs-js .bs-menu:hover,.bs-js .nav.bs-open .bs-menu{background:#4a3216;border-color:var(--tag,#ffb81c)}",
    "  .bs-js .nav ul{position:absolute;top:100%;left:0;right:0;flex-direction:column;flex-wrap:nowrap;gap:2px;padding:10px 20px 18px;background:var(--ink,#2b1a09);border-bottom:3px solid var(--tag,#ffb81c);box-shadow:0 22px 34px #0007;max-height:calc(100vh - 56px);overflow-y:auto;overscroll-behavior:contain;visibility:hidden;opacity:0;translate:0 -12px;transition:opacity .2s ease,translate .28s cubic-bezier(.2,.8,.2,1),visibility 0s linear .28s}",
    "  .bs-js .nav.bs-open ul{visibility:visible;opacity:1;translate:none;transition:opacity .2s ease,translate .28s cubic-bezier(.2,.8,.2,1),visibility 0s}",
    "  .bs-js .nav li a{padding:13px 14px;font-size:1.05rem;border-radius:8px}",
    "  .bs-js .nav li a[aria-current=\"page\"]{background:#4a3216;color:#fff}",
    "  .bs-js .nav li a.navcta{margin-top:8px;text-align:center}",
    "  .bs-js .nav.bs-open li{animation:bs-li .32s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 28ms)}",
    "}",
    "@media (prefers-reduced-motion:reduce){.btn,.bs-burger i,.bs-js .nav ul,.bs-js .nav.bs-open ul{transition:none}.bs-js .nav.bs-open li{animation:none}.btn:active{scale:none}}",
    "@media print{.bee,.bs-sbar,.bs-top{display:none}.bs-rv{opacity:1!important;translate:none!important}}"
  ].join("\n");
  var st = D.createElement("style");
  st.id = "bs-css";
  st.textContent = CSS;
  (D.head || R).appendChild(st);

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var now = function () { return W.performance && performance.now ? performance.now() : Date.now(); };

  /* ---------- ¿Se ve en pantalla? ---------- */
  var vio = W.IntersectionObserver ? new IntersectionObserver(function (es) {
    for (var i = 0; i < es.length; i++) {
      var l = es[i].target.__bsW;
      if (l) for (var j = 0; j < l.length; j++) l[j](es[i].isIntersecting);
    }
  }, { rootMargin: "100px 0px" }) : null;
  function watch(el, fn) {
    if (!el) return;
    if (!vio) { fn(true); return; }
    if (el.__bsW) { el.__bsW.push(fn); vio.unobserve(el); vio.observe(el); return; }
    el.__bsW = [fn];
    vio.observe(el);
  }

  /* ---------- Un solo reloj de animación ---------- */
  var tasks = [], raf = 0, lastT = 0;
  function frame(t) {
    raf = 0;
    var dt = lastT ? Math.min(40, t - lastT) / 16.7 : 1;
    lastT = t;
    for (var i = 0; i < tasks.length; i++) {
      var k = tasks[i];
      if (!k.on) continue;
      try { k.fn(t, dt); } catch (e) { k.on = false; k.dead = true; setTimeout(function () { throw e; }, 0); }
    }
    kick();
  }
  function kick() {
    for (var i = 0; i < tasks.length; i++) if (tasks[i].on) { if (!raf) raf = requestAnimationFrame(frame); return; }
    lastT = 0;
  }
  function loop(el, fn) {
    var k = { fn: fn, on: !el, dead: false };
    tasks.push(k);
    if (el) watch(el, function (v) { if (!k.dead) { k.on = v; if (v) kick(); } });
    kick();
    return { stop: function () { k.on = false; k.dead = true; var i = tasks.indexOf(k); if (i >= 0) tasks.splice(i, 1); } };
  }

  var Bee = W.Bee = { reduce: reduce, lite: lite, loop: loop, watch: watch, bee: null };

  /* ---------- Pausar las animaciones CSS que no se ven ---------- */
  function scanAnims() {
    if (!D.getAnimations || !vio) return;
    var list = D.getAnimations();
    for (var i = 0; i < list.length; i++) {
      var ef = list[i].effect, el = ef && ef.target;
      if (!el || !ef.getComputedTiming || ef.getComputedTiming().iterations !== Infinity) continue;
      if (el.closest && el.closest(".bee")) continue; /* la abeja siempre está en pantalla */
      var u = el;
      while (u.ownerSVGElement) u = u.ownerSVGElement; /* el dibujo completo */
      if (u.__bsU) continue;
      u.__bsU = 1;
      (function (u) { watch(u, function (v) { u.classList.toggle("bs-off", !v); }); })(u);
    }
  }

  /* ---------- La abeja ---------- */
  function initBee() {
    var el = D.getElementById("bee");
    if (!el || reduce) return null;
    var KEY = "bs-bee", vw = W.innerWidth, vh = W.innerHeight, navEl = D.querySelector(".nav"), navB = 60;
    var x = -40, y = vh * 0.32, vx = 3, vy = 0, face = -1, rot = 0, wing = "", lastTf = "";
    var st = "wander", tx = vw * 0.4, ty = vh * 0.35, until = 0, hops = 0, ph = Math.random() * 6.3, nextFlip = 0;
    var pEl = null, pOff = 0, pX = 0, pDocY = 0, pCheck = 0;
    var mx = 0, my = 0, mouseT = -1e9, touch = false, lastPT = "", tapX = 0, tapY = 0, lastSY = W.pageYOffset || 0, cmd = null, navT = 0;
    try {
      var s = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (s && Date.now() - s.ts < 60000) restore(s);
    } catch (e) {}
    function restore(s) {
      x = clamp(+s.x || 0, 20, vw - 20); y = clamp(+s.y || 0, 70, vh - 40);
      vx = (+s.vx || 0) * 0.5; vy = (+s.vy || 0) * 0.5; face = s.f === 1 ? 1 : -1; touch = !!s.touch;
      st = "wander"; hops = 0; pickWander();
    }
    function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ x: x, y: y, vx: vx, vy: vy, f: face, touch: touch, ts: Date.now() })); } catch (e) {} }
    W.addEventListener("pagehide", save);
    W.addEventListener("pageswap", save);
    W.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      try { var s = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (s) restore(s); } catch (er) {}
    });
    W.addEventListener("resize", function () { vw = W.innerWidth; vh = W.innerHeight; });

    /* Con mouse, la abeja es el puntero: llega volando, se pega a él (su cabeza marca el clic) y
       esconde la flecha. Si el mouse se queda quieto IDLE ms, vuelve la flecha y la abeja se va a pasear. */
    var IDLE = 3000, HX = 16, HY = 6; /* cabeza respecto al centro del dibujo de 54 px, mirando a la izquierda */
    var cur = 0, chaseT = 0, hov = "", tb = 0, sd = 34, sc = 1, lpx = 0, lpy = 0; /* cur: 0 libre, 1 llegando, 2 es el puntero */
    function mouseAct(e) { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; mouseT = now(); } }
    function kind(t) { return !t || !t.closest ? "" : t.closest(".bs-sbar") ? "bar" : t.closest(TXT) ? "text" : t.closest(ACT) ? "act" : ""; }
    function unlock() {
      if (!cur) return;
      cur = 0; R.classList.remove("bs-cursor");
      if (!cmd) takeOff();
    }
    /* Dónde va el centro de la abeja para que su cabeza quede en el puntero (o a un lado en los campos de texto y en la barra) */
    function goal() {
      var a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ux = -HX * face * sc, uy = HY * sc;
      var ax = -(ux * c - uy * s), ay = -(ux * s + uy * c);
      return [mx + ax + (sd - ax) * tb, my + ay + (-30 - ay) * tb];
    }
    W.addEventListener("pointermove", mouseAct, { passive: true });
    W.addEventListener("wheel", function () { if (cur === 2) mouseT = now(); }, { passive: true });
    D.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") hov = kind(e.target); }, { passive: true });
    R.addEventListener("mouseleave", function () { mouseT = -1e9; });
    W.addEventListener("pointerdown", function (e) { lastPT = e.pointerType; if (e.pointerType === "mouse") mouseAct(e); else unlock(); }, { passive: true });
    /* En el celular vuela a donde tocas (solo toques, no al desplazar) */
    D.addEventListener("click", function (e) {
      if (lastPT !== "touch" && lastPT !== "pen") return;
      touch = true;
      if (cmd || !e.isTrusted || !e.clientX && !e.clientY) return;
      tapX = clamp(e.clientX + 26, 30, vw - 30); tapY = clamp(e.clientY - 48, navB + 30, vh - 60);
      st = "tap"; until = now() + 1700;
    }, true);

    function steer(gx, gy, maxV, force, slowR, dt) {
      var dx = gx - x, dy = gy - y, d = Math.sqrt(dx * dx + dy * dy) || 1e-4;
      var sp = maxV * Math.min(1, d / slowR), ax = dx / d * sp - vx, ay = dy / d * sp - vy, a = Math.sqrt(ax * ax + ay * ay);
      if (a > force) { ax = ax / a * force; ay = ay / a * force; }
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
      return d;
    }
    function pickWander() {
      var top = navB + 40;
      tx = 40 + Math.random() * Math.max(60, vw - 120);
      ty = top + Math.random() * Math.max(60, vh - top - 150);
      if (tx > vw - 130 && ty > vh - 170) tx -= 140; /* lejos del botón de WhatsApp */
    }
    /* Dónde posarse: sobre la primera línea de un título o sobre un botón */
    function lineRect(e) {
      if (!e.classList.contains("btn") && D.createRange) {
        var rg = D.createRange(); rg.selectNodeContents(e);
        var rs = rg.getClientRects();
        for (var i = 0; i < rs.length; i++) if (rs[i].width > 8) return rs[i];
      }
      var r = e.getBoundingClientRect();
      return r.width ? r : null;
    }
    function pickPerch(nx, ny, maxD) {
      var list = D.querySelectorAll("h1,h2,h3,.btn"), c = [], i, e, r, dd;
      for (i = 0; i < list.length; i++) {
        e = list[i];
        if (e.closest(".nav,.fab,.toast,[hidden],.bs-rv")) continue;
        r = lineRect(e);
        if (!r || r.width < 44 || r.top < navB + 50 || r.top > vh - 90 || r.left < 8 || r.right > vw - 8) continue;
        dd = Math.hypot(r.left + r.width / 2 - nx, r.top - ny);
        if (maxD && dd > maxD) continue;
        c.push([dd, e, r]);
      }
      if (!c.length) return false;
      c.sort(function (a, b) { return a[0] - b[0]; });
      var k = c[Math.floor(Math.pow(Math.random(), 2) * Math.min(c.length, 6))];
      pEl = k[1]; r = k[2];
      pOff = 14 + Math.random() * Math.max(0, r.width - 28);
      pX = r.left + pOff; pDocY = r.top - 12 + (W.pageYOffset || 0);
      st = "toPerch"; pCheck = now() + 600;
      return true;
    }
    function refreshPerch() {
      var r = pEl && pEl.isConnected && lineRect(pEl);
      if (!r || pEl.closest("[hidden]")) return false;
      pOff = Math.min(pOff, Math.max(14, r.width - 14));
      pX = r.left + pOff; pDocY = r.top - 12 + (W.pageYOffset || 0);
      return true;
    }
    function takeOff() {
      st = "wander"; hops = 0; pEl = null; pickWander();
      vy = -2.5; vx = (Math.random() - 0.5) * 4;
    }

    function tick(t, dt) {
      var sY = W.pageYOffset || 0, dS = sY - lastSY, flying = true;
      lastSY = sY;
      if (t > navT) { navT = t + 1000; navB = navEl ? Math.max(0, navEl.getBoundingClientRect().bottom) : 0; }
      var mouseOn = !cmd && t - mouseT < IDLE;
      if (cur && !mouseOn) unlock();
      if (cmd) {
        var p = cmd.fn(t);
        if (cmd.snap) { vx = (p.x - x) / Math.max(dt, 0.5); vy = (p.y - y) / Math.max(dt, 0.5); x = p.x; y = p.y; cmd.d = 0; }
        else cmd.d = steer(p.x, p.y, cmd.v || 9, cmd.f || 0.6, cmd.r || 70, dt);
        if (cmd.rest && cmd.d < 3) { flying = false; vx = vy = 0; }
      } else if (mouseOn) {
        st = "wander"; hops = 0; pEl = null;
        tb += ((hov === "text" || hov === "bar" ? 1 : 0) - tb) * Math.min(1, 0.3 * dt);
        sd += ((hov === "bar" ? -46 : 34) - sd) * Math.min(1, 0.3 * dt);
        if (cur !== 2) { /* llega volando; mientras tanto se ve la flecha normal */
          if (!cur) { cur = 1; chaseT = t; }
          var g = goal();
          if (steer(g[0], g[1], 24, 3, 60, dt) < 20 || t - chaseT > 900) { cur = 2; lpx = mx; lpy = my; R.classList.add("bs-cursor"); }
        }
        if (cur === 2) { /* velocidad del puntero, para la inclinación y hacia dónde mira */
          var k = Math.min(1, 0.35 * dt), md = Math.max(dt, 0.5);
          vx += ((mx - lpx) / md - vx) * k; vy += ((my - lpy) / md - vy) * k; lpx = mx; lpy = my;
        }
      } else if (st === "toPerch" || st === "perch") {
        if (t > pCheck) { pCheck = t + 700; if (!refreshPerch()) takeOff(); }
        var py = pDocY - sY;
        if (st !== "wander" && (py < navB + 24 || py > vh - 60)) takeOff();
        if (st === "toPerch") {
          var d = steer(pX, py, touch ? 6 : 7, 0.4, 90, dt);
          if (d < 2.5 && Math.abs(vx) + Math.abs(vy) < 1.4) {
            st = "perch"; until = t + (touch ? 5000 : 2600) + Math.random() * 3800; nextFlip = t + 1400 + Math.random() * 2000;
          }
        } else if (st === "perch") {
          flying = false; vx = vy = 0; x = pX; y = py + Math.sin(t / 420 + ph) * 0.6;
          if (t > nextFlip) { nextFlip = t + 1600 + Math.random() * 2600; face = -face; }
          if (t > until) takeOff();
        }
      } else if (st === "tap") {
        steer(tapX, tapY, 10, 0.6, 80, dt);
        if (t > until && !pickPerch(tapX, tapY, 260)) { st = "toRest"; }
      } else if (st === "toRest" || st === "rest") {
        var rx = 40, ry = vh - 100;
        if (st === "toRest") { if (steer(rx, ry, 6, 0.35, 90, dt) < 3) { st = "rest"; until = t + 4500 + Math.random() * 4000; } }
        else { flying = false; vx = vy = 0; x = rx; y = ry + Math.sin(t / 420 + ph) * 0.8; if (t > until) takeOff(); }
      } else {
        if (dS) vy -= clamp(dS * 0.035, -3, 3); /* el desplazamiento la empuja un poco */
        if (steer(tx, ty, touch ? 5 : 6.5, 0.3, 90, dt) < 26) {
          hops++;
          if (!(hops >= 2 && Math.random() < (touch ? 0.75 : 0.55) && pickPerch(x, y, 0))) pickWander();
        }
      }
      /* Dibujo: inclinación, mirada, aleteo y un leve vaivén */
      var spd = Math.sqrt(vx * vx + vy * vy), lock = cur === 2 && !cmd;
      if (lock) { if (tb > 0.5) face = sd < 0 ? -1 : 1; else if (vx > 1.5) face = -1; else if (vx < -1.5) face = 1; } /* como puntero gira solo con movimientos claros */
      else if (flying) { if (vx > 0.3) face = -1; else if (vx < -0.3) face = 1; }
      var rt = !flying ? 0 : lock ? clamp(vx * 1.2 - vy * 0.8 * face, -20, 20) : clamp(vx * 2.4 - vy * 1.4 * face, -26, 26);
      rot += (rt - rot) * Math.min(1, 0.18 * dt);
      sc += ((lock && hov === "act" ? 1.15 : 1) - sc) * Math.min(1, 0.25 * dt);
      if (lock) { var gp = goal(); x = gp[0]; y = gp[1]; } /* pegada al puntero, sin retraso */
      var hx = 0, hy = 0;
      if (flying && !lock) { var calm = Math.max(0.3, 1 - spd / 8); hx = Math.sin(t / 230 + ph) * 1.3 * calm; hy = Math.sin(t / 150) * 1.8 * calm; }
      var w = !flying || (lock && hov === "act" && spd < 2) ? "bs-slow" : spd > 5.5 ? "bs-fast" : "";
      if (w !== wing) { if (wing) el.classList.remove(wing); if (w) el.classList.add(w); wing = w; }
      var tf = "translate3d(" + (x + hx - 27).toFixed(1) + "px," + (y + hy - 27).toFixed(1) + "px,0) rotate(" + rot.toFixed(1) + "deg) scaleX(" + face + ")" + (Math.abs(sc - 1) > 0.003 ? " scale(" + sc.toFixed(3) + ")" : "");
      if (tf !== lastTf) { el.style.transform = tf; lastTf = tf; }
    }
    loop(null, tick);
    return {
      el: el,
      /* La página puede pedirle que vaya a un punto: fn(t) devuelve {x, y} en la pantalla.
         Opciones: v = velocidad máxima, f = fuerza de giro, r = radio en que frena, snap = pegada al punto */
      to: function (fn, o) { o = o || {}; cmd = { fn: fn, snap: !!o.snap, rest: !!o.rest, v: o.v, f: o.f, r: o.r, d: 1e9 }; },
      dist: function () { return cmd ? cmd.d : 1e9; },
      free: function () { if (cmd) { cmd = null; takeOff(); } }
    };
  }

  /* ---------- Apariciones suaves al bajar ---------- */
  var RV = ["h2", ".sub", "details", ".deal", ".tmw", ".vscene", ".plancard", ".plancalc", ".bn", ".refbn-in", ".wa-box", ".pay", ".steps li",
    ".pcard", ".cta", ".scenecard", ".lgc", ".rq", ".pc", ".lg", ".cz", ".s3", ".calc2"].map(function (s) { return "main " + s; }).join(",");
  function initReveal() {
    if (reduce || !W.IntersectionObserver) return;
    var vh = W.innerHeight, els = D.querySelectorAll(RV), list = [], i, el, r;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (el.closest(".hero") || (el.parentElement && el.parentElement.closest(RV))) continue;
      r = el.getBoundingClientRect();
      if (!r.height || r.top < vh) continue; /* lo que ya se ve no se esconde */
      list.push(el);
    }
    if (!list.length) return;
    var io = new IntersectionObserver(function (es) {
      var vis = [];
      for (var j = 0; j < es.length; j++) if (es[j].isIntersecting) vis.push([es[j].target, es[j].boundingClientRect]);
      vis.sort(function (a, b) { return (a[1].top - b[1].top) || (a[1].left - b[1].left); });
      vis.forEach(function (v, k) {
        var e = v[0], dl = Math.min(k, 6) * 70;
        io.unobserve(e);
        e.style.setProperty("--bs-d", dl + "ms");
        e.classList.add("bs-in");
        setTimeout(function () { e.classList.remove("bs-rv", "bs-in"); e.style.removeProperty("--bs-d"); }, dl + 800);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    list.forEach(function (e) { e.classList.add("bs-rv"); io.observe(e); });
  }

  /* ---------- Cifras que cuentan hacia arriba (una vez) ---------- */
  var CNT = ".deal .new, .stamp, .hero .pr, [data-count]";
  function countUp(el) {
    var tw = D.createTreeWalker(el, 4), n; /* 4 = solo texto */
    while ((n = tw.nextNode()) && !/\d/.test(n.data)) {}
    if (!n) return;
    var m = /\d{1,3}(?:\.\d{3})+|\d+/.exec(n.data);
    if (!m) return;
    var raw = m[0], to = +raw.replace(/\./g, ""), dig = String(to).length;
    if (to < 10) return;
    var from = Math.pow(10, dig - 1), step = Math.pow(10, Math.max(0, dig - 3)), grp = raw.indexOf(".") > 0;
    var pre = n.data.slice(0, m.index), post = n.data.slice(m.index + raw.length), fin = n.data, t0 = 0, dur = 800 + dig * 90, mine = null;
    var fmt = function (v) { var s = String(Math.round(v / step) * step); return grp ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : s; };
    el.classList.add("bs-count");
    n.data = mine = pre + fmt(from) + post; /* empieza de una vez: no se alcanza a ver la cifra final antes */
    var h = loop(null, function (t) {
      if (mine !== null && n.data !== mine) { h.stop(); el.classList.remove("bs-count"); return; } /* otro código cambió el texto */
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      n.data = p < 1 ? pre + fmt(from + (to - from) * e) + post : fin;
      mine = n.data;
      if (p >= 1) { h.stop(); el.classList.remove("bs-count"); }
    });
  }
  function initCount() {
    if (reduce || !W.IntersectionObserver) return;
    var els = D.querySelectorAll(CNT);
    if (!els.length) return;
    /* Cuenta al mismo tiempo que la tarjeta aparece (mismo margen que las apariciones) */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        countUp(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
  }

  /* ---------- Menú compacto ---------- */
  function initMenu() {
    var navEl = D.querySelector(".nav"), bar = navEl && navEl.querySelector(".bar"), ul = navEl && navEl.querySelector("ul");
    if (!ul || !bar) return;
    if (!ul.id) ul.id = "bs-menu-list";
    var btn = D.createElement("button");
    btn.type = "button";
    btn.className = "bs-menu";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", ul.id);
    btn.innerHTML = '<span class="bs-burger" aria-hidden="true"><i></i><i></i><i></i></span><span>Menú</span>';
    bar.insertBefore(btn, ul);
    for (var i = 0; i < ul.children.length; i++) ul.children[i].style.setProperty("--i", i);
    var isOpen = function () { return navEl.classList.contains("bs-open"); };
    function set(open, focusBtn) {
      navEl.classList.toggle("bs-open", open);
      R.classList.toggle("bs-menu-open", open); /* la abeja pasa por detrás del menú */
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open && focusBtn) btn.focus();
    }
    btn.addEventListener("click", function () { set(!isOpen()); });
    ul.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) set(false, true); });
    D.addEventListener("click", function (e) { if (isOpen() && !navEl.contains(e.target)) set(false); });
    var mq = W.matchMedia(MENU_MQ), onMq = function () { if (!mq.matches) set(false); };
    if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* ---------- Barra de desplazamiento de miel ---------- */
  /* Solo con mouse: en celulares y tabletas queda la barra del aparato. La página se sigue desplazando
     de forma normal (rueda, teclado, enlaces); aquí solo se dibuja dónde va y se puede arrastrar.
     El dibujo corre únicamente mientras algo se mueve. */
  function initBar() {
    if (!barMq) return;
    var box = D.createElement("div"), cv = D.createElement("canvas"), c = cv.getContext && cv.getContext("2d");
    if (!c || !W.PointerEvent) { barMq = null; R.classList.remove("bs-bar"); return; }
    box.className = "bs-sbar";
    box.setAttribute("aria-hidden", "true");
    box.appendChild(cv);
    D.body.appendChild(box);
    var CW = 26, PAD = 3, vh = 0, max = 0, base = 50, dpr = 1, dirty = true, anim = null, one = 0;
    var ly = W.pageYOffset || 0, s = 0, sv = 0, amp = 0, ph = 0, hot = 0, over = false, grab = null, flash = 0, atEnd = true;

    function measure() {
      dirty = false;
      var H = R.scrollHeight, r = Math.min(3, W.devicePixelRatio || 1);
      vh = R.clientHeight; max = Math.max(0, H - vh);
      base = clamp(vh * vh / H, 46, 104);
      box.hidden = max < 4 || vh < 120;
      var w = Math.round(CW * r), h = Math.round(vh * r);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.height = vh + "px"; }
      dpr = r;
    }
    function room() { return Math.max(1, vh - PAD * 2 - base); }
    function topOf(y) { return PAD + room() * clamp(max ? y / max : 0, 0, 1); }

    /* Celda de panal alargada: punta arriba y punta abajo */
    function cell(cx, y0, y1, hw, tip) {
      c.beginPath();
      c.moveTo(cx, y0); c.lineTo(cx + hw, y0 + tip); c.lineTo(cx + hw, y1 - tip);
      c.lineTo(cx, y1); c.lineTo(cx - hw, y1 - tip); c.lineTo(cx - hw, y0 + tip);
      c.closePath();
    }
    function comb(L, w, y0, y1) { /* panal de fondo: una celda por fila y dos medias en la siguiente */
      var e = w / Math.sqrt(3), row = e * 1.5, i = Math.floor(y0 / row), cx = L + w / 2, y;
      c.beginPath();
      for (; (y = i * row) < y1 + row; i++) {
        if (i % 2) { c.moveTo(cx, y - e / 2); c.lineTo(cx, y + e / 2); }
        else { c.moveTo(cx, y - e); c.lineTo(L + w, y - e / 2); c.moveTo(cx, y - e); c.lineTo(L, y - e / 2); c.moveTo(cx, y + e); c.lineTo(L + w, y + e / 2); c.moveTo(cx, y + e); c.lineTo(L, y + e / 2); }
      }
      c.stroke();
    }
    function draw(y) {
      var w = 12 + 3 * hot, L = CW - w, cx = L + w / 2, t0 = topOf(y), t1 = t0 + base, i, g;
      if (s > 0) t0 = Math.max(1, t0 - s); else t1 = Math.min(vh - 1, t1 - s); /* se estira hacia donde venía */
      var mid = (t0 + t1) / 2, hw = (w / 2 + 0.5) * (1 - Math.min(0.2, Math.abs(s) / 150));
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, CW, vh);
      /* Fondo */
      c.fillStyle = "#2b1a09"; c.fillRect(L, 0, w, vh);
      c.fillStyle = "#4a3216"; c.fillRect(L, 0, 1, vh);
      c.lineWidth = 1; c.strokeStyle = "rgba(255,184,28,.2)"; comb(L, w, t1, vh);
      /* Miel: desde arriba hasta la celda, con la orilla ondulada mientras te mueves */
      g = c.createLinearGradient(L, 0, CW, 0);
      g.addColorStop(0, "#f0a41a"); g.addColorStop(0.45, "#dd8c0c"); g.addColorStop(1, "#b96f06");
      c.fillStyle = g;
      c.save();
      c.beginPath(); c.moveTo(CW, 0); c.lineTo(CW, mid);
      for (i = mid; i > -5; i -= 5) c.lineTo(L + 1 + amp * (0.35 + 0.65 * Math.exp((i - mid) / 200)) * (0.7 + Math.sin(i * 0.1 - ph)), i);
      c.lineTo(L + 1, 0); c.closePath(); c.fill(); c.clip();
      c.strokeStyle = "rgba(43,26,9,.22)"; comb(L, w, 0, mid);
      c.fillStyle = "rgba(255,240,190,.5)"; c.fillRect(L + 2.5 + amp, 0, 1.2, mid);
      if (flash) { /* al llegar al final, un brillo sube por la miel */
        var fy = mid * (1 - flash * flash * (3 - 2 * flash)), a = Math.sin(Math.PI * flash);
        g = c.createLinearGradient(0, fy - 90, 0, fy + 90);
        g.addColorStop(0, "rgba(255,244,200,0)"); g.addColorStop(0.5, "rgba(255,244,200," + (0.95 * a).toFixed(3) + ")"); g.addColorStop(1, "rgba(255,244,200,0)");
        c.fillStyle = g; c.fillRect(L, fy - 90, w, 180);
      }
      c.restore();
      /* Gota que cuelga de la celda */
      var dl = clamp(9 - s * 0.5, 3, 22), dw = w * 0.24, db = Math.min(vh - 2, t1 + dl);
      if (db > t1 - 2) {
        c.fillStyle = "#dd8c0c";
        c.beginPath(); c.moveTo(cx - hw * 0.8, t1 - 6); c.quadraticCurveTo(cx - dw, t1 - 1, cx - dw, db - dw);
        c.arc(cx, db - dw, dw, Math.PI, 0, true); c.quadraticCurveTo(cx + dw, t1 - 1, cx + hw * 0.8, t1 - 6); c.fill();
      }
      /* Celda */
      var glow = Math.max(hot * 0.55, flash ? Math.sin(Math.PI * flash) : 0);
      g = c.createLinearGradient(0, t0, 0, t1);
      g.addColorStop(0, "#ffe07a"); g.addColorStop(0.5, grab !== null ? "#ffd04d" : "#ffc53a"); g.addColorStop(1, "#ffb81c");
      cell(cx, t0, t1, hw, 6);
      c.save();
      if (glow > 0.01) { c.shadowColor = "rgba(255,200,60," + Math.min(1, glow * 1.3).toFixed(3) + ")"; c.shadowBlur = 12 * glow * dpr; }
      c.fillStyle = g; c.fill();
      c.restore();
      c.lineWidth = 1.5; c.lineJoin = "round"; c.strokeStyle = "#2b1a09"; c.stroke();
      c.fillStyle = "#2b1a09";
      for (i = -1; i < 2; i++) { cell(cx, mid + i * 9 - 3.2, mid + i * 9 + 3.2, 2.8, 1.6); c.globalAlpha = i ? 0.45 : 0.85; c.fill(); }
      c.globalAlpha = 1;
    }

    function step(t, dt) {
      if (dirty) measure();
      var y = W.pageYOffset || 0, v = (y - ly) / Math.max(dt, 0.5), k = Math.min(1, 0.22 * dt), end = max > vh * 0.5 && y >= max - 2;
      ly = y;
      sv = (sv + (clamp(v * 0.45, -30, 30) - s) * 0.16 * dt) * Math.pow(0.74, dt);
      s += sv * dt;
      var am = Math.min(3, Math.abs(v) * 0.14);
      amp = am > amp ? amp + (am - amp) * k : amp * Math.pow(0.95, dt);
      ph += (v < 0 ? -1 : 1) * (0.16 + Math.min(0.2, Math.abs(v) * 0.006)) * dt;
      hot += ((over || grab !== null ? 1 : 0) - hot) * k;
      if (end && !atEnd && !flash) flash = 0.001;
      atEnd = end;
      if (flash) { flash += dt * 16.7 / 950; if (flash >= 1) flash = 0; }
      var goal = over || grab !== null ? 1 : 0;
      if (!v && !flash && Math.abs(s) < 0.06 && Math.abs(sv) < 0.06 && amp < 0.05 && Math.abs(hot - goal) < 0.01) {
        s = sv = amp = 0; hot = goal;
        anim.stop(); anim = null;
      }
      if (!box.hidden) draw(y);
    }
    function still() { /* «reducir movimiento»: solo se dibuja dónde va */
      one = 0;
      if (dirty) measure();
      hot = over || grab !== null ? 1 : 0;
      if (!box.hidden) draw(W.pageYOffset || 0);
    }
    function wake() {
      if (!R.classList.contains("bs-bar")) return;
      if (reduce) { if (!one) one = requestAnimationFrame(still); }
      else if (!anim) anim = loop(null, step);
    }
    function remeasure() { dirty = true; wake(); }

    /* Arrastrar la celda, o mantener el clic en la barra para ir de a una pantalla */
    var pageT = 0, pageDir = 0, py = 0;
    function go(y, how) { W.scrollTo({ top: y, behavior: how }); }
    function pager(first) {
      var a = topOf(W.pageYOffset || 0);
      if (pageDir > 0 ? py <= a + base : py >= a) return;
      go((W.pageYOffset || 0) + pageDir * vh * 0.88, reduce ? "instant" : "smooth");
      pageT = setTimeout(pager, first ? 450 : 180);
    }
    function release() { clearTimeout(pageT); pageDir = 0; if (grab !== null) { grab = null; wake(); } }
    box.addEventListener("pointerenter", function () { over = true; wake(); });
    box.addEventListener("pointerleave", function () { over = false; wake(); });
    box.addEventListener("mousedown", function (e) { e.preventDefault(); }); /* no quita el foco ni selecciona texto */
    box.addEventListener("pointerdown", function (e) {
      if (e.button || !max) return;
      if (dirty) measure();
      try { box.setPointerCapture(e.pointerId); } catch (er) {}
      release();
      py = e.clientY;
      var a = topOf(W.pageYOffset || 0);
      if (py >= a - 2 && py <= a + base + 2) { grab = py - a; go(W.pageYOffset || 0, "instant"); wake(); }
      else { pageDir = py < a ? -1 : 1; pager(true); }
    });
    box.addEventListener("pointermove", function (e) {
      py = e.clientY;
      if (grab !== null) go((py - grab - PAD) / room() * max, "instant");
    });
    box.addEventListener("pointerup", release);
    box.addEventListener("pointercancel", release);
    box.addEventListener("lostpointercapture", release);

    function sync() { R.classList.toggle("bs-bar", barOk()); remeasure(); }
    [barMq, hcMq].forEach(function (m) { if (m.addEventListener) m.addEventListener("change", sync); else if (m.addListener) m.addListener(sync); });
    W.addEventListener("scroll", wake, { passive: true });
    W.addEventListener("resize", remeasure);
    W.addEventListener("load", remeasure);
    W.addEventListener("pageshow", remeasure);
    if (W.ResizeObserver) new ResizeObserver(remeasure).observe(D.body);
    sync();
  }

  /* ---------- Botón para subir al inicio ---------- */
  function initTop() {
    var b = D.createElement("button"), on = false;
    b.type = "button";
    b.className = "bs-top" + (D.querySelector(".fab") ? " bs-top-fab" : ""); /* encima del botón de WhatsApp */
    b.setAttribute("aria-label", "Subir al inicio de la página");
    b.title = "Subir";
    b.innerHTML = '<svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 3l20 11.5v23L24 49 4 37.5v-23z" fill="#ffb81c" stroke="#2b1a09" stroke-width="3" stroke-linejoin="round"/><path class="bs-top-a" d="M24 37V17M15 25.5l9-9 9 9" fill="none" stroke="#2b1a09" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    D.body.appendChild(b);
    function look() {
      var v = (W.pageYOffset || 0) > W.innerHeight * 0.8;
      if (v !== on) { on = v; b.classList.toggle("bs-on", v); }
    }
    b.addEventListener("click", function (e) {
      W.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
      var l = !e.detail && D.querySelector(".nav .logo"); /* con teclado, el foco también sube */
      if (l) l.focus({ preventScroll: true });
    });
    W.addEventListener("scroll", look, { passive: true });
    W.addEventListener("resize", look);
    W.addEventListener("pageshow", look);
    look();
  }

  /* ---------- Arranque ---------- */
  function ready() {
    try { initMenu(); } catch (e) { setTimeout(function () { throw e; }, 0); }
    try { initBar(); } catch (e) { R.classList.remove("bs-bar"); setTimeout(function () { throw e; }, 0); }
    try { initTop(); } catch (e) { setTimeout(function () { throw e; }, 0); }
    try { Bee.bee = initBee(); } catch (e) { setTimeout(function () { throw e; }, 0); }
    try { initReveal(); } catch (e) { setTimeout(function () { throw e; }, 0); }
    try { initCount(); } catch (e) { setTimeout(function () { throw e; }, 0); }
    setTimeout(scanAnims, 60);
    setTimeout(scanAnims, 2500);
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
