// Pruebas del simulador. Se corren con: node pruebas/motor.test.js
'use strict';
const path = require('path');
const raiz = path.join(__dirname, '..');
const DATOS = require(path.join(raiz, 'simulador-datos.js'));
const MOTOR = require(path.join(raiz, 'simulador-motor.js'));
const CATS = ['procesadores', 'graficas', 'tarjetas', 'placas', 'chasis', 'fuentes', 'disipadores', 'ventiladores', 'ram', 'discos'];
const PIEZAS = {};
CATS.forEach(c => { PIEZAS[c] = require(path.join(raiz, 'simulador-piezas', c + '.js')); });
const CAL = require(path.join(__dirname, 'calibracion.json'));
const m = MOTOR.crear(DATOS, PIEZAS);

let total = 0, fallas = 0;
function prueba(nombre, fn) {
  total++;
  try { fn(); console.log('  ok   ' + nombre); } catch (e) { fallas++; console.log('  FALLA ' + nombre + '\n         ' + e.message); }
}
function exigir(cond, msg) { if (!cond) throw new Error(msg); }
const juegos = DATOS.juegos.map(j => j.id);
const programas = DATOS.programas.map(p => p.id);
const CAL4 = ['baja', 'media', 'alta', 'ultra'];
const TAM = ['liviano', 'mediano', 'pesado'];
const cpus = m.lista('procesadores'), gpus = m.lista('graficas');
const escritorioCpu = cpus.filter(c => c.tipo === 'escritorio');
const ejemplo = id => DATOS.equiposEjemplo.find(e => e.id === id);

console.log('Datos');
prueba('procesadores completos', () => {
  for (const c of cpus) for (const k of ['id', 'nombre', 'tipo', 'nucleos', 'hilos', 'nucleosRendimiento', 'indicePorNucleo', 'indiceMultinucleo'])
    exigir(c[k] !== undefined && c[k] !== null, c.id + ' sin ' + k);
  for (const c of escritorioCpu) exigir(c.socket && c.potenciaMaxW > 0, c.id + ' sin socket o consumo');
});
prueba('gráficas completas', () => {
  for (const g of gpus) for (const k of ['id', 'nombre', 'tipo', 'indice', 'nivelDirectX'])
    exigir(g[k] !== undefined && g[k] !== null, g.id + ' sin ' + k);
  for (const c of cpus) if (c.graficaIntegrada) exigir(m.grafica(c.graficaIntegrada), c.id + ': integrada desconocida ' + c.graficaIntegrada);
});
prueba('cada juego tiene requisitos y modelo de FPS', () => {
  for (const j of DATOS.juegos) {
    exigir(j.minimo && j.fuente, j.id + ' sin requisitos o fuente');
    const mj = DATOS.modeloJuegos.juegos[j.id];
    exigir(mj && CAL4.every(q => mj.k[q] > 0 && mj.a[q] > 0) && mj.cpu > 0, j.id + ' sin modelo completo');
  }
});
prueba('cada programa tiene niveles, pieza clave y fuente', () => {
  for (const p of DATOS.programas) exigir(p.minimo && p.recomendado && p.piezaClave && p.fuente && p.exige, p.id + ' incompleto');
});
prueba('equipos de ejemplo usan piezas que existen', () => {
  for (const e of DATOS.equiposEjemplo) exigir(m.procesador(e.procesador) && m.grafica(e.grafica), e.id);
});
prueba('versiones de tarjetas apuntan a chips que existen', () => {
  for (const t of m.lista('tarjetas')) exigir(m.grafica(t.grafica), t.id + ' -> ' + t.grafica);
});

console.log('Una pieza mejor nunca empeora el resultado');
const base = { tipo: 'escritorio', ramGB: 32, modulos: 2, almacenamiento: 'nvme', pantalla: '1080p', hz: 240 };
function domina(b, a, campos) { return campos.every(k => (b[k] || 0) >= (a[k] || 0)); }
prueba('gráficas: más índice, memoria, DirectX y Vulkan nunca dan menos FPS', () => {
  const lista = gpus.filter(g => g.tipo === 'escritorio').map(g => Object.assign({}, g, { ie: m.indiceGpuJuegos(g), vk: g.vulkan13 ? 1 : 0 }));
  const fps = {};
  for (const g of lista) for (const j of juegos) for (const q of CAL4)
    fps[g.id + j + q] = m.juego(Object.assign({}, base, { procesador: 'r5-7600', grafica: g.id }), j, { calidad: q }).fps;
  let pares = 0;
  for (const a of lista) for (const b of lista) {
    if (a === b || !domina(b, a, ['ie', 'vramGB', 'nivelDirectX', 'vk'])) continue;
    pares++;
    for (const j of juegos) for (const q of CAL4)
      exigir(fps[b.id + j + q] >= fps[a.id + j + q], `${b.id} da menos que ${a.id} en ${j} ${q}: ${fps[b.id + j + q]} < ${fps[a.id + j + q]}`);
  }
  exigir(pares > 1000, 'pocos pares comparados: ' + pares);
});
prueba('procesadores: más índices, núcleos e hilos nunca dan menos FPS', () => {
  const fps = {};
  for (const c of escritorioCpu) for (const j of juegos)
    fps[c.id + j] = m.juego(Object.assign({}, base, { procesador: c.id, grafica: 'rtx4090' }), j, { calidad: 'media' }).fps;
  for (const a of escritorioCpu) for (const b of escritorioCpu) {
    if (a === b || !domina(b, a, ['indicePorNucleo', 'indiceMultinucleo', 'nucleos', 'hilos', 'nucleosRendimiento'])) continue;
    for (const j of juegos) exigir(fps[b.id + j] >= fps[a.id + j], `${b.id} da menos que ${a.id} en ${j}`);
  }
});
prueba('más RAM, dos módulos y mejor disco nunca empeoran juegos ni programas', () => {
  const discos = ['hdd', 'ssd-sata', 'nvme'];
  for (const e of DATOS.equiposEjemplo) {
    for (const j of juegos) for (const q of CAL4) {
      let antes = -1;
      for (const gb of DATOS.ram.tamanosGB) for (const mod of [1, 2]) for (const d of discos) {
        const v = m.juego(Object.assign({}, e, { ramGB: gb, modulos: mod, almacenamiento: d }), j, { calidad: q }).fps;
        if (mod === 1 && d === 'hdd') { exigir(v >= antes, `${e.id} ${j} ${q}: más RAM dio menos (${gb} GB)`); antes = v; }
        const peor = m.juego(Object.assign({}, e, { ramGB: gb, modulos: 1, almacenamiento: 'hdd' }), j, { calidad: q }).fps;
        exigir(v >= peor, `${e.id} ${j} ${q}: dos módulos o SSD dio menos`);
      }
    }
    for (const p of programas) for (const t of TAM) {
      let antes = -1;
      for (const gb of DATOS.ram.tamanosGB) {
        const v = m.programa(Object.assign({}, e, { ramGB: gb }), p, { tamano: t }).puntaje;
        exigir(v >= antes, `${e.id} ${p} ${t}: más RAM dio menos`); antes = v;
      }
    }
  }
});
prueba('programas: mejor gráfica y mejor procesador nunca bajan el puntaje', () => {
  const lista = gpus.filter(g => g.tipo !== 'portatil').map(g => Object.assign({}, g, { vk: g.vulkan13 ? 1 : 0, rt: g.trazadoRayos ? 1 : 0, ded: g.tipo === 'integrada' ? 0 : 1, v: g.vramGB || 0 }));
  const conIntegrada = escritorioCpu.find(c => c.id === 'r5-8600g');
  for (const p of programas) for (const t of TAM) {
    const pt = {};
    for (const g of lista) pt[g.id] = m.programa(Object.assign({}, base, { procesador: conIntegrada.id, grafica: g.tipo === 'integrada' ? null : g.id }), p, { tamano: t }).puntaje;
    for (const a of lista) for (const b of lista) {
      if (a === b || a.tipo === 'integrada' || b.tipo === 'integrada') continue;
      if (domina(b, a, ['indice', 'v', 'vk', 'rt', 'ded'])) exigir(pt[b.id] >= pt[a.id], `${p} ${t}: ${b.id} < ${a.id}`);
    }
    const pc = {};
    const cl = escritorioCpu.map(c => Object.assign({}, c, { w: c.windows11 ? 1 : 0 }));
    for (const c of cl) pc[c.id] = m.programa(Object.assign({}, base, { procesador: c.id, grafica: 'rtx4070' }), p, { tamano: t }).puntaje;
    for (const a of cl) for (const b of cl) {
      if (a !== b && domina(b, a, ['indicePorNucleo', 'indiceMultinucleo', 'nucleos', 'hilos', 'w', 'anio'])) exigir(pc[b.id] >= pc[a.id], `${p} ${t}: ${b.id} < ${a.id}`);
    }
  }
});

console.log('Equipos de ejemplo razonables');
const nivelJ = (e, j, q, extra) => m.juego(Object.assign({}, ejemplo(e), extra || {}), j, { calidad: q }).nivel;
const nivelP = (e, p, t) => m.programa(ejemplo(e), p, { tamano: t }).nivel;
prueba('oficina básica: Office fluido, LoL jugable, Cyberpunk no', () => {
  exigir(nivelP('oficina', 'office', 'mediano') === 3, 'Office');
  exigir(nivelJ('oficina', 'lol', 'baja') >= 2, 'LoL');
  exigir(nivelJ('oficina', 'cyberpunk', 'alta') <= 1, 'Cyberpunk');
});
prueba('portátil de oficina: Office fluido y Fortnite jugable en baja', () => {
  exigir(nivelP('portatil-oficina', 'office', 'mediano') === 3, 'Office');
  exigir(nivelJ('portatil-oficina', 'fortnite', 'baja') >= 2, 'Fortnite');
});
prueba('gamer de entrada: Fortnite muy fluido en media y Cyberpunk fluido en alta', () => {
  exigir(nivelJ('gamer-entrada', 'fortnite', 'media') >= 4, 'Fortnite');
  exigir(nivelJ('gamer-entrada', 'cyberpunk', 'alta') >= 3, 'Cyberpunk');
});
prueba('gamer medio: todos los juegos al menos fluidos en alta', () => {
  for (const j of juegos) exigir(nivelJ('gamer-medio', j, 'alta') >= 3, j);
});
prueba('estación de arquitectura: Revit fluido y Lumion y Enscape al menos aceptables en proyectos pesados', () => {
  exigir(nivelP('estacion-arq', 'revit', 'pesado') === 3, 'Revit');
  exigir(nivelP('estacion-arq', 'lumion', 'pesado') >= 2, 'Lumion');
  exigir(nivelP('estacion-arq', 'enscape', 'pesado') >= 2, 'Enscape');
});
prueba('tope de gama: todos los juegos fluidos en ultra 4K y los programas fluidos', () => {
  for (const j of juegos) exigir(nivelJ('tope', j, 'ultra') >= 3, j);
  for (const p of programas) exigir(nivelP('tope', p, 'pesado') === 3, p);
});

console.log('Calibración con FPS publicados (gráficas que no se usaron al ajustar)');
prueba('al menos 65 % queda dentro de ±20 %', () => {
  const pts = CAL.puntos;
  exigir(pts.length >= 15, 'menos de 15 combinaciones');
  let dentro = 0;
  for (const p of pts) {
    const cpu = { id: 'prueba', nombre: 'Procesador de prueba', tipo: 'escritorio', nucleos: 16, hilos: 32, nucleosRendimiento: 16,
      indicePorNucleo: p.indiceProcesadorPrueba, indiceMultinucleo: 250, graficaIntegrada: null };
    const r = m.juego({ tipo: 'escritorio', procesador: cpu, grafica: p.grafica, ramGB: 32, modulos: 2, almacenamiento: 'nvme', pantalla: p.resolucion, hz: 240 }, p.juego, { calidad: p.calidad });
    if (Math.abs(r.fps / p.fps - 1) <= 0.2) dentro++;
  }
  const pct = Math.round(100 * dentro / pts.length);
  console.log(`         ${dentro} de ${pts.length} combinaciones dentro de ±20 % (${pct} %)`);
  exigir(dentro / pts.length >= 0.65, 'solo ' + pct + ' %');
});

console.log('Compatibilidad, calor y fuente');
const lista = c => m.lista(c);
const buscar = (c, fn, msg) => { const x = lista(c).find(fn); if (!x) throw new Error('no encontré ' + msg); return x; };
const torre = extra => Object.assign({ tipo: 'escritorio', ramGB: 32, modulos: 2, almacenamiento: 'nvme', pantalla: '1080p', hz: 144 }, extra);
const errores = eq => m.compatibilidad(eq).filter(a => a.nivel === 'error').map(a => a.texto);
const avisos = eq => m.compatibilidad(eq).filter(a => a.nivel === 'aviso').map(a => a.texto);
prueba('socket distinto: error', () => {
  const b650 = buscar('placas', p => p.chipset === 'B650' && p.formato === 'atx', 'B650');
  exigir(errores(torre({ procesador: 'r5-5600', grafica: 'rtx4060', placa: b650.id })).some(t => /socket/.test(t)), 'sin error de socket');
});
prueba('Ryzen 9000 en placa B650: aviso de BIOS', () => {
  const b650 = buscar('placas', p => p.chipset === 'B650' && p.formato === 'atx', 'B650');
  exigir(avisos(torre({ procesador: 'r7-9700x', grafica: 'rtx4060', placa: b650.id })).some(t => /BIOS/.test(t)), 'sin aviso de BIOS');
});
prueba('Ryzen 2000 en placa B550: error', () => {
  const b550 = buscar('placas', p => p.chipset === 'B550', 'B550');
  exigir(errores(torre({ procesador: 'r5-2600', grafica: 'rtx4060', placa: b550.id })).length > 0, 'sin error');
});
prueba('placa ATX en chasis mini-ITX: error', () => {
  const atx = buscar('placas', p => p.socket === 'AM5' && p.formato === 'atx', 'placa ATX AM5');
  const itx = buscar('chasis', c => c.placas.length === 1 && c.placas[0] === 'itx', 'chasis mini-ITX');
  exigir(errores(torre({ procesador: 'r5-7600', grafica: 'rtx4060', placa: atx.id, chasis: itx.id })).some(t => /chasis/.test(t)), 'sin error de tamaño');
});
prueba('disipador más alto que el chasis: error', () => {
  const ch = buscar('chasis', c => c.altoDisipadorMm && c.altoDisipadorMm < 150 && !(c.est || '').includes('alto'), 'chasis con poco alto');
  const d = buscar('disipadores', x => x.tipo === 'torre' && x.altoMm > 160 && x.sockets.includes('AM5'), 'torre alta');
  exigir(errores(torre({ procesador: 'r5-7600', grafica: 'rtx4060', chasis: ch.id, disipador: d.id })).some(t => /alto/.test(t)), 'sin error de alto');
});
prueba('fuente pequeña para un equipo potente: no alcanza', () => {
  const f = buscar('fuentes', x => x.vatios === 450 && x.formato === 'atx', 'fuente de 450 W');
  const r = m.fuente(torre({ procesador: 'i9-14900k', grafica: 'rtx5090', fuente: f.id }));
  exigir(r.estado === 'no alcanza' && r.recomendadoW >= 1000, JSON.stringify(r));
});
prueba('i9-14900K sin disipador adecuado se frena por calor; con líquida de 360 mm no', () => {
  const ch = buscar('chasis', c => c.tipo === 'media-torre' && c.altoDisipadorMm >= 165, 'media torre');
  const bajo = buscar('disipadores', x => x.tipo === 'perfil-bajo' && x.sockets.includes('LGA1700'), 'perfil bajo LGA1700');
  const liq = buscar('disipadores', x => x.tipo === 'liquida' && x.radiadorMm === 360 && x.sockets.includes('LGA1700'), 'líquida 360');
  const v = buscar('ventiladores', x => x.tamMm === 120 && x.caudalCfm >= 50 && !x.est, 'ventilador 120 mm');
  const vent = [{ id: v.id, cantidad: 3, posicion: 'frente' }, { id: v.id, cantidad: 1, posicion: 'atras' }];
  const conBajo = m.juego(torre({ procesador: 'i9-14900k', grafica: 'rtx4070', chasis: ch.id, disipador: bajo.id, ventiladores: vent }), 'cs2', { calidad: 'baja' });
  const conLiq = m.juego(torre({ procesador: 'i9-14900k', grafica: 'rtx4070', chasis: ch.id, disipador: liq.id, ventiladores: vent }), 'cs2', { calidad: 'baja' });
  exigir(conBajo.calor && conBajo.calor.frena.procesador && conBajo.notas[0].startsWith('Se frena por calor'), 'no se frena con perfil bajo');
  exigir(conLiq.calor && !conLiq.calor.frena.procesador, 'se frena con líquida');
  exigir(conLiq.fps > conBajo.fps, 'la líquida no dio más FPS');
  const sinDis = m.calor(torre({ procesador: 'i9-14900k', grafica: 'rtx4070', chasis: ch.id, ventiladores: vent }));
  exigir(sinDis.niveles.procesador === 'Muy caliente' && sinDis.recomendaciones.length, 'sin disipador debería estar muy caliente');
});
prueba('portátiles: sin cálculo de calor', () => {
  exigir(m.calor(ejemplo('portatil-oficina')) === null, 'calcula calor en portátil');
});
prueba('qué mejorar primero: hasta 3 mejoras, cada una mejora el resultado', () => {
  for (const e of DATOS.equiposEjemplo) {
    const r = m.mejoras(e, { tipo: 'juego', id: 'cyberpunk', calidad: 'alta' });
    exigir(r.mejoras.length <= 3, 'más de 3');
    r.mejoras.forEach(x => exigir(x.mejora >= 3, e.id + ': mejora pequeña'));
  }
  exigir(m.mejoras(ejemplo('oficina'), { tipo: 'programa', id: 'revit', tamano: 'mediano' }).mejoras.length > 0, 'Revit sin mejoras en oficina');
});

console.log(`\n${total - fallas} de ${total} pruebas pasaron.`);
process.exitCode = fallas ? 1 : 0;
