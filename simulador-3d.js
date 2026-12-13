/*
  Simulador BeeSystems: vista 3D del computador por dentro.
  La página (simulador.html) calcula dónde va cada pieza y por dónde pasa el aire, en centímetros,
  y este archivo solo lo dibuja. Se carga únicamente cuando alguien toca «3D».
  Las piezas se dibujan con figuras simples (cajas, cilindros y tubos), sin modelos ni logos de marcas.
  Usa three.js r187 (licencia MIT), copiado en vendor/three/.

  Medidas (en cm) con la torre de pie: x va de atrás (0) al frente, y de abajo hacia arriba,
  z de la pared de la placa (0) hacia la tapa de vidrio. Los chasis horizontales se giran.
*/
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, LineSegments,
  BoxGeometry, CylinderGeometry, CircleGeometry, RingGeometry, TubeGeometry, EdgesGeometry,
  BufferGeometry, BufferAttribute, CatmullRomCurve3,
  MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, PointsMaterial,
  HemisphereLight, DirectionalLight, Vector2, Vector3, Raycaster, CanvasTexture, DoubleSide,
  OrbitControls
} from './vendor/three/three-simulador.min.js';

var CAJA = new BoxGeometry(1, 1, 1);
var ARISTAS = new EdgesGeometry(CAJA);
var CIL = new CylinderGeometry(0.5, 0.5, 1, 28);
var OCULTO = new MeshBasicMaterial({ visible: false, side: DoubleSide });  // zonas para tocar, sin dibujar
var PUNTO = null;

function textoPunto() {
  var c = document.createElement('canvas');
  c.width = c.height = 64;
  var x = c.getContext('2d');
  var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
function lineal(c) { return Math.pow(c, 2.2); }  // los colores de los puntos van en espacio lineal
function azar() {
  var x, y, z;
  do { x = Math.random() * 2 - 1; y = Math.random() * 2 - 1; z = Math.random() * 2 - 1; } while (x * x + y * y + z * z > 1);
  return [x, y, z];
}
function distancia(a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }

function crear(caja, op) {
  var renderer;
  try {
    renderer = new WebGLRenderer({ antialias: !op.lite, alpha: true, powerPreference: 'low-power' });
  } catch (e) { return null; }
  var lienzo = renderer.domElement;
  lienzo.className = 'v3d-lienzo';
  caja.insertBefore(lienzo, caja.firstChild);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, op.lite ? 1 : 1.75));
  var tip = document.createElement('div');
  tip.className = 'v3d-tip';
  tip.hidden = true;
  caja.appendChild(tip);

  var escena = new Scene();
  var camara = new PerspectiveCamera(30, 1, 1, 3000);
  escena.add(new HemisphereLight(0xfff3dc, 0x4a3a28, 2.1));
  var sol = new DirectionalLight(0xffffff, 1.7);
  sol.position.set(0.5, 1, 0.8);
  escena.add(sol);
  var contra = new DirectionalLight(0xffd9a0, 0.5);
  contra.position.set(-1, 0.3, -0.6);
  escena.add(contra);
  var raiz = new Group();
  escena.add(raiz);
  var mundo = null, aireG = null;

  var ctl = new OrbitControls(camara, lienzo);
  ctl.enablePan = false;
  ctl.enableDamping = !op.reduce;
  ctl.dampingFactor = 0.08;
  ctl.rotateSpeed = 0.75;
  ctl.minPolarAngle = 0.05;
  ctl.maxPolarAngle = Math.PI * 0.8;

  var E = { tocables: [], rotores: [], brillos: {}, mats: [], geos: [], amats: [], ageos: [], part: null, giro: 0.5, firma: null, dims: null, L: null };
  var reloj = null;

  function dibujar() { renderer.render(escena, camara); }
  function pedir() { if (op.reduce || !reloj) dibujar(); }
  ctl.addEventListener('change', pedir);

  // ---------------------------------------------------------- materiales y piezas
  function mat(color, o, aire) {
    var m = new MeshStandardMaterial({ color: color, roughness: o && o.rugoso != null ? o.rugoso : 0.62, metalness: o && o.metal != null ? o.metal : 0.15 });
    (aire ? E.amats : E.mats).push(m);
    return m;
  }
  function geo(g, aire) { (aire ? E.ageos : E.geos).push(g); return g; }
  function claro(m, opacidad) { m.transparent = true; m.opacity = opacidad; m.depthWrite = false; return m; }
  function tocable(obj, b) {
    if (b && b.parte) { obj.userData = { parte: b.parte, extra: b.extra || null }; E.tocables.push(obj); }
  }
  function brilla(m, b) { if (b && b.brillo) (E.brillos[b.brillo] = E.brillos[b.brillo] || []).push(m); }

  function caja3(b, padre) {
    var m = mat(b.color, b);
    brilla(m, b);
    if (b.opac != null) claro(m, b.opac);
    var o = new Mesh(CAJA, m);
    o.scale.set(Math.max(0.04, b.w), Math.max(0.04, b.h), Math.max(0.04, b.d));
    o.position.set(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2);
    tocable(o, b);
    (padre || mundo).add(o);
    return o;
  }
  function cil3(b) {
    var m = mat(b.color, b);
    brilla(m, b);
    var o = new Mesh(CIL, m);
    o.scale.set(b.r * 2, b.largo, b.r * 2);
    if (b.eje === 'x') o.rotation.z = Math.PI / 2;
    else if (b.eje === 'z') o.rotation.x = Math.PI / 2;
    o.position.set(b.x, b.y, b.z);
    tocable(o, b);
    mundo.add(o);
  }
  function aletas3(b) {
    var m = mat(b.color, { metal: 0.55, rugoso: 0.4 });
    brilla(m, b);
    var n = Math.max(2, op.lite ? Math.min(8, b.n) : b.n);
    var g = new Group();
    for (var i = 0; i < n; i++) {
      var o = new Mesh(CAJA, m), paso;
      if (b.eje === 'z') { paso = b.d / n; o.scale.set(b.w, b.h, Math.max(0.06, paso * 0.35)); o.position.set(b.x + b.w / 2, b.y + b.h / 2, b.z + paso * (i + 0.5)); }
      else if (b.eje === 'y') { paso = b.h / n; o.scale.set(b.w, Math.max(0.06, paso * 0.35), b.d); o.position.set(b.x + b.w / 2, b.y + paso * (i + 0.5), b.z + b.d / 2); }
      else { paso = b.w / n; o.scale.set(Math.max(0.06, paso * 0.35), b.h, b.d); o.position.set(b.x + paso * (i + 0.5), b.y + b.h / 2, b.z + b.d / 2); }
      g.add(o);
    }
    var zona = new Mesh(CAJA, OCULTO);
    zona.scale.set(b.w, b.h, b.d);
    zona.position.set(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2);
    g.add(zona);
    tocable(zona, b);
    mundo.add(g);
  }
  function tubo3(b) {
    var curva = new CatmullRomCurve3(b.pts.map(function (p) { return new Vector3(p[0], p[1], p[2]); }));
    var o = new Mesh(geo(new TubeGeometry(curva, 28, b.r, 8, false)), mat(b.color, { rugoso: 0.5 }));
    tocable(o, b);
    mundo.add(o);
  }
  function vent3(v) {
    var g = new Group(), d = v.diam, esp = v.esp || Math.min(2.5, d * 0.22);
    if (v.hueco) {
      var mr = new MeshBasicMaterial({ color: 0xa85f00, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false });
      E.mats.push(mr);
      g.add(new Mesh(geo(new RingGeometry(d * 0.4, d * 0.47, 36)), mr));
      var mas1 = new Mesh(CAJA, mr), mas2 = new Mesh(CAJA, mr);
      mas1.scale.set(d * 0.3, d * 0.06, 0.05);
      mas2.scale.set(d * 0.06, d * 0.3, 0.05);
      g.add(mas1); g.add(mas2);
      var mc = new MeshBasicMaterial({ color: 0xffb81c, transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
      E.mats.push(mc);
      var tapa = new Mesh(geo(new CircleGeometry(d * 0.47, 28)), mc);
      g.add(tapa);
      tocable(tapa, v);
    } else {
      var mm = mat(v.color || 0x232328, { rugoso: 0.7 });
      if (v.supuesto) claro(mm, 0.4);
      var bw = d * 0.08;
      [[0, (d - bw) / 2, d, bw], [0, -(d - bw) / 2, d, bw], [(d - bw) / 2, 0, bw, d], [-(d - bw) / 2, 0, bw, d]].forEach(function (q) {
        var o = new Mesh(CAJA, mm);
        o.scale.set(q[2], q[3], esp);
        o.position.set(q[0], q[1], 0);
        g.add(o);
      });
      var aro = new Mesh(geo(new CylinderGeometry(d * 0.47, d * 0.47, esp * 0.92, 36, 1, true)), mm);
      aro.rotation.x = Math.PI / 2;
      g.add(aro);
      var rotor = new Group();
      g.add(rotor);
      var ma = mat(v.colorAspas || 0x3a3a42, { rugoso: 0.45 });
      if (v.supuesto) claro(ma, 0.45);
      brilla(ma, v);
      var cubo = new Mesh(CIL, ma);
      cubo.scale.set(d * 0.3, esp * 0.7, d * 0.3);
      cubo.rotation.x = Math.PI / 2;
      rotor.add(cubo);
      for (var i = 0; i < 7; i++) {
        var eje = new Group();
        eje.rotation.z = i * Math.PI * 2 / 7;
        rotor.add(eje);
        var a = new Mesh(CAJA, ma);
        a.scale.set(d * 0.26, d * 0.14, 0.12);
        a.position.set(d * 0.29, 0, 0);
        a.rotation.x = 0.55;
        eje.add(a);
      }
      var zona = new Mesh(geo(new CircleGeometry(d * 0.5, 16)), OCULTO);
      g.add(zona);
      tocable(zona, v);
      E.rotores.push({ g: rotor, vel: v.vel || 1 });
    }
    if (v.eje === 'x') g.rotation.y = Math.PI / 2;
    else if (v.eje === 'y') g.rotation.x = Math.PI / 2;
    g.position.set(v.x, v.y, v.z);
    mundo.add(g);
  }

  function chasis3(L) {
    var c = L.caja, P = L.P, A = L.A, W = L.W, t = 0.5, fr = 1.2;
    var claroCaja = /^#[cdef]/i.test(c.color);
    if (L.abierto) {
      // banco o marco abierto: una base y la placa de atrás, sin paredes
      caja3({ parte: 'chasis', x: -1, y: -1, z: -0.8, w: P + 2, h: A + 2, d: 0.8, color: c.color, metal: 0.4 });
      if (!L.horizontal) caja3({ parte: 'chasis', x: -1, y: -1.8, z: -0.8, w: P + 2, h: 0.8, d: W + 4, color: c.color, metal: 0.4 });
      return;
    }
    var colFrente = c.malla ? (claroCaja ? '#c9c9cf' : '#141417') : c.color;
    caja3({ parte: 'chasis', x: -t, y: -t, z: -t, w: t, h: A + 2 * t, d: W + t, color: c.color });          // atrás
    caja3({ parte: 'chasis', x: P, y: -t, z: -t, w: fr, h: A + 2 * t, d: W + t, color: colFrente, opac: c.malla ? 0.9 : null });  // frente
    caja3({ parte: 'chasis', x: 0, y: A, z: -t, w: P, h: t, d: W + t, color: c.color });                     // techo
    caja3({ parte: 'chasis', x: 0, y: -t, z: -t, w: P, h: t, d: W + t, color: c.color });                   // piso
    caja3({ parte: 'chasis', x: 0, y: 0, z: -t, w: P, h: A, d: t, color: c.bandeja || c.color });           // pared de la placa
    if (c.vidrio) {
      var vidrio = claro(new MeshStandardMaterial({ color: 0xa9c2d6, roughness: 0.05, metalness: 0.1 }), 0.12);
      E.mats.push(vidrio);
      var v = new Mesh(CAJA, vidrio);
      v.scale.set(P + fr + t, A + 2 * t, 0.3);
      v.position.set((P + fr - t) / 2, A / 2, W + 0.15);
      mundo.add(v);
    }
    var borde = new LineSegments(ARISTAS, new LineBasicMaterial({ color: claroCaja ? 0x8a8f98 : 0x6b6f78 }));
    E.mats.push(borde.material);
    borde.scale.set(P + fr + t, A + 2 * t, W + t + 0.3);
    borde.position.set((P + fr - t) / 2, A / 2, (W + 0.3 - t) / 2);
    mundo.add(borde);
    // patas: con la torre de pie van bajo el piso; en los horizontales, bajo la pared de la placa
    var lado = L.horizontal ? A : W, mp = mat('#2b2b30');
    [[3, 3], [P - 3, 3], [3, lado - 3], [P - 3, lado - 3]].forEach(function (p) {
      var o = new Mesh(CIL, mp);
      o.scale.set(3, 1.2, 3);
      if (L.horizontal) { o.rotation.x = Math.PI / 2; o.position.set(p[0], p[1], -t - 0.6); }
      else o.position.set(p[0], -t - 0.6, p[1]);
      mundo.add(o);
    });
  }

  // ---------------------------------------------------------- aire: puntos que van del frío al caliente
  function quitarAire() {
    if (aireG) { (mundo || raiz).remove(aireG); aireG = null; }
    E.amats.forEach(function (m) { m.dispose(); });
    E.ageos.forEach(function (g) { g.dispose(); });
    E.amats = []; E.ageos = []; E.part = null;
  }
  function aire(L) {
    quitarAire();
    aireG = new Group();
    mundo.add(aireG);
    (L.quietas || []).forEach(function (q) {
      var m = new MeshBasicMaterial({ color: 0xb86b5a, transparent: true, opacity: 0.15, depthWrite: false });
      E.amats.push(m);
      var o = new Mesh(CAJA, m);
      o.scale.set(q.w, q.h, q.d);
      o.position.set(q.x + q.w / 2, q.y + q.h / 2, q.z + q.d / 2);
      aireG.add(o);
      var lm = new LineBasicMaterial({ color: 0xb86b5a, transparent: true, opacity: 0.6 });
      E.amats.push(lm);
      var l = new LineSegments(ARISTAS, lm);
      l.scale.copy(o.scale);
      l.position.copy(o.position);
      aireG.add(l);
    });
    var rutas = (L.rutas || []).filter(function (r) { return r.peso > 0 && r.pts.length > 1; });
    if (!rutas.length) return;
    var N = op.lite ? 240 : 640, total = 0, lista = [];
    rutas.forEach(function (r) { total += r.peso; });
    rutas.forEach(function (r) {
      var largo = 0;
      for (var i = 1; i < r.pts.length; i++) largo += distancia(r.pts[i], r.pts[i - 1]);
      r._largo = Math.max(1, largo);
      r._lin = r.cols.map(function (c) { return [lineal(c[0]), lineal(c[1]), lineal(c[2])]; });
      var n = Math.max(6, Math.round(N * r.peso / total));
      for (var k = 0; k < n; k++) lista.push({ r: r, s: op.reduce ? (k + 0.5) / n : Math.random(), o: azar(), v: 0.8 + Math.random() * 0.4 });
    });
    var pos = new Float32Array(lista.length * 3), col = new Float32Array(lista.length * 3);
    var g = geo(new BufferGeometry(), true);
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    if (!PUNTO) PUNTO = textoPunto();
    var m = new PointsMaterial({ size: op.lite ? 1.5 : 1.25, map: PUNTO, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.95 });
    E.amats.push(m);
    var pts = new Points(g, m);
    pts.frustumCulled = false;
    aireG.add(pts);
    E.part = { lista: lista, pos: pos, col: col, g: g };
    moverAire(0);
  }
  var tmp = [0, 0, 0, 0, 0, 0];
  function enRuta(r, s) {
    var n = r.pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, s * n)), i = Math.floor(f), t = f - i;
    var a = r.pts[i], b = r.pts[i + 1], ca = r._lin[i], cb = r._lin[i + 1];
    tmp[0] = a[0] + (b[0] - a[0]) * t; tmp[1] = a[1] + (b[1] - a[1]) * t; tmp[2] = a[2] + (b[2] - a[2]) * t;
    tmp[3] = ca[0] + (cb[0] - ca[0]) * t; tmp[4] = ca[1] + (cb[1] - ca[1]) * t; tmp[5] = ca[2] + (cb[2] - ca[2]) * t;
  }
  function moverAire(seg) {
    var P = E.part;
    if (!P) return;
    for (var i = 0; i < P.lista.length; i++) {
      var q = P.lista[i];
      if (seg) {
        q.s += seg * q.r.vel * q.v / q.r._largo;
        if (q.s >= 1) { q.s -= 1; q.o = azar(); }
      }
      enRuta(q.r, q.s);
      var ancho = q.r.ancho * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, q.s * 1.1)));
      P.pos[i * 3] = tmp[0] + q.o[0] * ancho;
      P.pos[i * 3 + 1] = tmp[1] + q.o[1] * ancho;
      P.pos[i * 3 + 2] = tmp[2] + q.o[2] * ancho;
      P.col[i * 3] = tmp[3]; P.col[i * 3 + 1] = tmp[4]; P.col[i * 3 + 2] = tmp[5];
    }
    P.g.attributes.position.needsUpdate = true;
    P.g.attributes.color.needsUpdate = true;
  }

  // ---------------------------------------------------------- armar, encuadrar y limpiar
  function limpiar() {
    quitarAire();
    if (mundo) raiz.remove(mundo);
    E.mats.forEach(function (m) { m.dispose(); });
    E.geos.forEach(function (g) { g.dispose(); });
    E.mats = []; E.geos = []; E.tocables = []; E.rotores = []; E.brillos = {};
    mundo = null;
  }
  function encuadrar(L, conservar) {
    var r = 0.5 * Math.sqrt(L.P * L.P + L.A * L.A + L.W * L.W) + 2;
    var dist = r / Math.sin(camara.fov * Math.PI / 360) * 1.02;
    if (camara.aspect < 1) dist /= Math.pow(Math.max(0.5, camara.aspect), 0.9);
    var dir = conservar ? camara.position.clone().sub(ctl.target) : (L.horizontal ? new Vector3(0.3, 1, 0.8) : new Vector3(0.5, 0.22, 1));
    if (dir.lengthSq() < 1e-6) dir.set(0.5, 0.22, 1);
    dir.normalize();
    ctl.target.set(0, 0, 0);
    camara.position.copy(dir.multiplyScalar(dist));
    ctl.minDistance = dist * 0.4;
    ctl.maxDistance = dist * 2;
    camara.near = dist / 30;
    camara.far = dist * 8;
    camara.updateProjectionMatrix();
    ctl.update();
  }
  var HACER = { caja: caja3, cil: cil3, aletas: aletas3, tubo: tubo3 };
  function pintar(L, C) {
    if (L.firma !== E.firma) {
      limpiar();
      mundo = new Group();
      raiz.add(mundo);
      raiz.rotation.set(L.horizontal ? -Math.PI / 2 : 0, 0, 0);
      mundo.position.set(-(L.P + 0.7) / 2, -L.A / 2, -L.W / 2);
      chasis3(L);
      L.prim.forEach(function (b) { if (HACER[b.t]) HACER[b.t](b); });
      L.vents.forEach(vent3);
      E.firma = L.firma;
      var dims = [Math.round(L.P), Math.round(L.A), Math.round(L.W), L.horizontal].join();
      if (dims !== E.dims) { encuadrar(L, !!E.dims && E.horizontal === L.horizontal); E.dims = dims; E.horizontal = L.horizontal; }
    }
    E.L = L;
    aire(L);
    cargas(C);
    pedir();
  }
  function cargas(C) {
    ['procesador', 'grafica', 'ram', 'disco'].forEach(function (k) {
      var v = C && C[k];
      (E.brillos[k] || []).forEach(function (m) {
        if (v) { m.emissive.set(v.color); m.emissiveIntensity = v.fuerza * 0.6; }
        else { m.emissive.set(0x000000); m.emissiveIntensity = 0; }
      });
    });
    E.giro = C ? C.giro : 0.5;
  }

  // ---------------------------------------------------------- tamaño, animación y toques
  function medir() {
    var w = caja.clientWidth, h = caja.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    if (E.L) encuadrar(E.L, true);
    pedir();
  }
  var ro = window.ResizeObserver ? new ResizeObserver(medir) : null;
  if (ro) ro.observe(caja); else window.addEventListener('resize', medir);
  medir();

  if (!op.reduce && op.loop) {
    reloj = op.loop(caja, function (t, dt) {
      var seg = dt / 60;
      for (var i = 0; i < E.rotores.length; i++) E.rotores[i].g.rotation.z -= seg * (5 + 25 * E.giro) * E.rotores[i].vel;
      moverAire(seg);
      ctl.update();
      dibujar();
    });
  }

  var ray = new Raycaster(), punto = new Vector2(), abajo = null, pendiente = false, ultimo = null;
  function tocado(ev) {
    var r = lienzo.getBoundingClientRect();
    punto.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(punto, camara);
    var hit = ray.intersectObjects(E.tocables, false)[0];
    return hit ? hit.object.userData : null;
  }
  lienzo.addEventListener('pointerdown', function (e) { abajo = { x: e.clientX, y: e.clientY, id: e.pointerId }; tip.hidden = true; });
  lienzo.addEventListener('pointerup', function (e) {
    if (!abajo || e.pointerId !== abajo.id) return;
    var mov = Math.abs(e.clientX - abajo.x) + Math.abs(e.clientY - abajo.y);
    abajo = null;
    if (mov > 7) return;
    var u = tocado(e);
    if (u && u.parte && op.alTocar) op.alTocar(u.parte, u.extra);
  });
  lienzo.addEventListener('pointercancel', function () { abajo = null; });
  lienzo.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || abajo) return;
    ultimo = e;
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () {
      pendiente = false;
      if (!ultimo) return;
      var u = tocado(ultimo), r = caja.getBoundingClientRect();
      if (u && u.parte && op.nombre) {
        tip.textContent = op.nombre(u.parte, u.extra);
        tip.style.left = (ultimo.clientX - r.left) + 'px';
        tip.style.top = (ultimo.clientY - r.top) + 'px';
        tip.hidden = false;
        lienzo.style.cursor = 'pointer';
      } else {
        tip.hidden = true;
        lienzo.style.cursor = '';
      }
    });
  });
  lienzo.addEventListener('pointerleave', function () { ultimo = null; tip.hidden = true; });
  lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (op.alFallar) op.alFallar(); });

  function destruir() {
    if (reloj) reloj.stop();
    if (ro) ro.disconnect(); else window.removeEventListener('resize', medir);
    ctl.dispose();
    limpiar();
    renderer.dispose();
    lienzo.remove();
    tip.remove();
  }
  return { pintar: pintar, destruir: destruir, medir: medir };
}

window.BeeSim3D = { crear: crear };
