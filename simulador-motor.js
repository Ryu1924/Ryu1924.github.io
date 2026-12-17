/*
 * simulador-motor.js: el cálculo del simulador de BeeSystems, separado de la pantalla.
 * Funciona en el navegador (window.BeeSimMotor) y en Node (require).
 *
 * Uso:
 *   var motor = BeeSimMotor.crear(BeeSimDatos, BeeSimPiezas);   // BeeSimPiezas es opcional
 *   motor.agregarPiezas('placas', BeeSimPiezas.placas);         // al cargar una lista después
 *   motor.juego(equipo, 'fortnite', { calidad: 'alta' });
 *   motor.programa(equipo, 'revit', { tamano: 'mediano' });
 *   motor.calidadRecomendada(equipo, 'fortnite');
 *   motor.mejoras(equipo, { tipo: 'juego', id: 'fortnite', calidad: 'alta' });
 *   motor.calor(equipo);  motor.fuente(equipo);  motor.compatibilidad(equipo);
 *
 * Un «equipo» es:
 *   { tipo: 'escritorio' | 'portatil', procesador: id, grafica: id o null (usa la integrada),
 *     ramGB, modulos, almacenamiento: 'hdd' | 'ssd-sata' | 'nvme', pantalla: '1080p', hz: 60,
 *     -- solo torres, todo opcional --
 *     tarjeta (versión de marca), placa, chasis, fuente, disipador, ram (kit), disco,
 *     ventiladores: [{ id, cantidad, posicion: 'frente' | 'arriba' | 'atras' | 'abajo' }] }
 *
 * Todo es una estimación orientativa. Los números del cálculo de FPS están en
 * simulador-datos.js («modeloJuegos») y se explican en «Cómo calculamos esto».
 */
(function (raiz) {
  'use strict';

  var CALIDADES = ['baja', 'media', 'alta', 'ultra'];
  var ETIQUETAS_JUEGO = ['No corre', 'Se traba', 'Jugable', 'Fluido', 'Muy fluido', 'Competitivo'];
  var ETIQUETAS_PROGRAMA = ['No recomendado', 'Lento', 'Aceptable', 'Fluido'];
  var NIVELES_CALOR = ['Fresco', 'Tibio', 'Caliente', 'Muy caliente'];
  // ventiladores y radiadores de una media torre típica, para cuando no se eligió chasis
  var MONTAJES_TIPICOS = { frente: 3, arriba: 2, atras: 1, abajo: 0, radiadorFrente: 360, radiadorArriba: 240 };
  var ARC_INTEGRADAS = { 'arc-mtl': 1, 'arc140v': 1, 'arc-b390': 1, 'intel-arl': 1 };
  var NIVEL_PROGRAMA = { liviano: 'minimo', mediano: 'recomendado', pesado: 'pesado' };
  // referencias propias cuando un programa no publica el dato de su pieza clave
  var REF_PROPIA = {
    cpuPorNucleo: { minimo: 55, recomendado: 100, pesado: 110 },
    cpuMultinucleo: { minimo: 40, recomendado: 100, pesado: 150 },
    grafica: { minimo: 20, recomendado: 70, pesado: 150 }
  };
  var NOMBRE_PIEZA = {
    cpuPorNucleo: 'el procesador (velocidad por núcleo)', cpuMultinucleo: 'el procesador (todos sus núcleos)',
    grafica: 'la tarjeta gráfica', ram: 'la memoria RAM', vram: 'la memoria de video', nucleos: 'los núcleos del procesador',
    hilos: 'los hilos del procesador', anio: 'la edad del procesador'
  };

  function numero(n, dec) {
    var t = (dec ? n.toFixed(dec) : String(Math.round(n)));
    return t.replace('.', ',');
  }
  function redondearFps(f) { return f >= 100 ? Math.round(f / 5) * 5 : Math.round(f); }
  function limitar(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function copiar(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

  function filasAObjetos(crudo) {
    var campos = crudo.campos;
    return crudo.filas.map(function (f) {
      var o = {};
      for (var i = 0; i < campos.length; i++) o[campos[i]] = f[i];
      return o;
    });
  }

  function crear(DATOS, PIEZAS) {
    var MJ = DATOS.modeloJuegos;
    var cpus = {}, gpus = {}, partes = {}, listas = {};
    DATOS.procesadores.forEach(function (c) { cpus[c.id] = copiar(c); });
    DATOS.graficas.forEach(function (g) { gpus[g.id] = copiar(g); });
    var juegos = {}, programas = {};
    DATOS.juegos.forEach(function (j) { juegos[j.id] = j; });
    DATOS.programas.forEach(function (p) { programas[p.id] = p; });

    function agregarPiezas(nombre, crudo) {
      if (!crudo || listas[nombre]) return;
      var filas = filasAObjetos(crudo);
      listas[nombre] = filas;
      if (nombre === 'procesadores') {
        filas.forEach(function (c) { cpus[c.id] = c; });
        for (var id in (crudo.complementos || {})) if (cpus[id]) Object.assign(cpus[id], crudo.complementos[id]);
      } else if (nombre === 'graficas') {
        filas.forEach(function (g) { gpus[g.id] = g; });
        for (var gid in (crudo.complementos || {})) if (gpus[gid]) Object.assign(gpus[gid], crudo.complementos[gid]);
      } else {
        var mapa = {};
        filas.forEach(function (p) { mapa[p.id] = p; });
        partes[nombre] = mapa;
        if (nombre === 'chasis') partes.montajesPorTipo = crudo.montajesPorTipo || {};
      }
    }
    if (PIEZAS) for (var n in PIEZAS) agregarPiezas(n, PIEZAS[n]);

    function parte(cat, id) {
      if (!id) return null;
      if (typeof id === 'object') return id;
      return (partes[cat] && partes[cat][id]) || null;
    }

    // ------------------------------------------------------------ equipo
    function resolver(eq) {
      var cpu = typeof eq.procesador === 'object' ? eq.procesador : cpus[eq.procesador];
      if (!cpu) throw new Error('Procesador desconocido: ' + eq.procesador);
      var tarjeta = parte('tarjetas', eq.tarjeta);
      var gid = tarjeta ? tarjeta.grafica : eq.grafica;
      var gpu = gid ? (typeof gid === 'object' ? gid : gpus[gid]) : (cpu.graficaIntegrada ? gpus[cpu.graficaIntegrada] : null);
      if (gid && !gpu) throw new Error('Gráfica desconocida: ' + gid);
      var kit = parte('ram', eq.ram);
      var disco = parte('discos', eq.disco);
      return {
        tipo: eq.tipo || cpu.tipo || 'escritorio', cpu: cpu, gpu: gpu, tarjeta: tarjeta,
        ramGB: kit ? kit.totalGB : (eq.ramGB || 8), modulos: kit ? kit.modulos : (eq.modulos || 1), kit: kit,
        almacenamiento: disco ? disco.tipo : (eq.almacenamiento || 'ssd-sata'), disco: disco,
        pantalla: eq.pantalla || '1080p', hz: eq.hz || 60,
        placa: parte('placas', eq.placa), chasis: parte('chasis', eq.chasis), fuente: parte('fuentes', eq.fuente),
        disipador: parte('disipadores', eq.disipador),
        ventiladores: (eq.ventiladores || []).map(function (v) {
          return { pieza: parte('ventiladores', v.id), cantidad: v.cantidad || 1, posicion: v.posicion || 'frente' };
        }).filter(function (v) { return v.pieza; }),
        original: eq
      };
    }
    function esTorre(r) {
      return r.tipo === 'escritorio' && !!(r.chasis || r.disipador || r.placa || r.fuente || r.ventiladores.length);
    }
    function indiceGpuJuegos(g) {
      if (!g) return 0;
      if (g.marca === 'Intel' && g.tipo !== 'integrada') return g.indice * MJ.arcDedicada;
      if (ARC_INTEGRADAS[g.id]) return g.indice * MJ.arcIntegrada;
      return g.indice;
    }
    function vramDe(r) {
      if (!r.gpu) return 0;
      if (r.gpu.tipo === 'integrada') return Math.min(r.ramGB / 4, 4);  // usa parte de la RAM
      return (r.tarjeta && r.tarjeta.vramGB) || r.gpu.vramGB || 0;
    }
    function potenciaCpu(c) { return c.potenciaMaxW || (c.tdpW ? Math.round(c.tdpW * 1.35) : 65); }
    function potenciaGpu(r) {
      if (!r.gpu || r.gpu.tipo === 'integrada') return 0;
      if (r.tarjeta && r.tarjeta.tdpW) return r.tarjeta.tdpW;
      if (r.gpu.tdpW) return r.gpu.tdpW;
      return Math.round(60 + 1.4 * r.gpu.indice);  // sin dato: aproximado por su rendimiento
    }

    // ------------------------------------------------------------ juegos
    function requisitoNivel(juego, calidad) {
      var m = juego.minimo || {}, rec = juego.recomendado || m, alto = juego.alto || rec;
      return calidad === 'ultra' ? alto : (calidad === 'alta' ? rec : m);
    }
    function vramNecesaria(juego, calidad, res) {
      var m = juego.minimo || {}, rec = juego.recomendado || {}, alto = juego.alto || {};
      var vMin = m.vramGB || 1.5;
      var vRec = rec.vramGB || Math.max(vMin, 4);
      var vAlto = alto.vramGB || vRec + 2;
      var base = { baja: vMin, media: (vMin + vRec) / 2, alta: vRec, ultra: vAlto }[calidad];
      var extra = { '720p': -0.5, '1080p': 0, '1440p': 1, '4k': 2.5 }[res] || 0;
      return Math.max(1, base + extra);
    }
    function ramNecesaria(juego, calidad, integrada) {
      var m = juego.minimo || {}, rec = juego.recomendado || m, alto = juego.alto || rec;
      var base = calidad === 'ultra' ? (alto.ramGB || rec.ramGB || m.ramGB) :
        (calidad === 'alta' ? (rec.ramGB || m.ramGB) : m.ramGB);
      base = base || 8;
      if (integrada) base = Math.max(base, m.ramConIntegradaGB || 0) + (m.ramConIntegradaGB ? 0 : 2);
      return base;
    }
    function nucleosEfectivos(c) {
      var p = c.nucleosRendimiento || c.nucleos || 1;
      return p + 0.3 * Math.max(0, (c.hilos || p) - p);
    }

    function calcularJuego(r, juego, calidad, freno) {
      var M = MJ.juegos[juego.id];
      var res = r.pantalla;
      var integrada = r.gpu && r.gpu.tipo === 'integrada';
      var min = juego.minimo || {};
      var motivos = [];
      // requisitos que impiden jugar
      if (!r.gpu) motivos.push('El equipo no tiene gráficos: el procesador no trae integrados y no hay tarjeta.');
      if (r.gpu && min.directX && r.gpu.nivelDirectX < min.directX) motivos.push('La gráfica no es compatible con DirectX ' + min.directX + ', que el juego exige.');
      if (r.gpu && min.vulkan13 && !r.gpu.vulkan13) motivos.push('La gráfica no es compatible con Vulkan 1.3, que el juego exige.');
      var ramMin = integrada && min.ramConIntegradaGB ? min.ramConIntegradaGB : min.ramGB;
      if (ramMin && r.ramGB < ramMin * 0.75) motivos.push('Tiene ' + r.ramGB + ' GB de RAM y el juego pide al menos ' + ramMin + ' GB.');
      if (min.hilos && (r.cpu.hilos || 0) < min.hilos) motivos.push('El procesador tiene ' + r.cpu.hilos + ' hilos y el juego pide ' + min.hilos + '.');
      if (min.nucleos && (r.cpu.nucleos || 0) < min.nucleos) motivos.push('El procesador tiene ' + r.cpu.nucleos + ' núcleos y el juego pide ' + min.nucleos + '.');
      if (r.gpu && min.indiceGrafica && indiceGpuJuegos(r.gpu) < min.indiceGrafica * 0.3) motivos.push('La gráfica está muy por debajo de la mínima que pide el juego (' + min.grafica + ').');
      if (min.indicePorNucleo && r.cpu.indicePorNucleo < min.indicePorNucleo * 0.5) motivos.push('El procesador está muy por debajo del mínimo que pide el juego (' + min.procesador + ').');

      var fpsG = 0;
      var penal = [];
      if (r.gpu) {
        fpsG = M.k[calidad] * Math.pow(indiceGpuJuegos(r.gpu) / 100, M.a[calidad]) * (M.resolucion[res] || 1);
        if (integrada && r.modulos < 2) {
          fpsG *= 0.7;
          penal.push({ causa: 'modulo', factor: 0.7, texto: 'Los gráficos integrados usan la RAM como memoria de video: con un solo módulo rinden cerca de 30 % menos.' });
        }
      }
      var ef = nucleosEfectivos(r.cpu);
      var fNuc = ef >= juego.usaNucleos ? 1 : Math.pow(ef / juego.usaNucleos, 0.7);
      var fpsC = M.cpu * (r.cpu.indicePorNucleo / 100) * fNuc;
      if (freno && freno.procesador) fpsC *= freno.procesador;
      if (freno && freno.grafica) fpsG *= freno.grafica;
      var base = Math.min(fpsG, fpsC);
      var limita = fpsG <= fpsC ? 'grafica' : 'procesador';

      var factor = 1;
      var ramNec = ramNecesaria(juego, calidad, integrada);
      if (r.ramGB < ramNec) {
        var fr = Math.max(0.5, 0.5 + 0.5 * r.ramGB / ramNec);
        factor *= fr;
        penal.push({ causa: 'ram', factor: fr, texto: 'Falta RAM: con ' + r.ramGB + ' GB, y ' + ramNec + ' GB recomendados en esta calidad, habrá tirones.' });
      }
      var vram = vramDe(r), vNec = vramNecesaria(juego, calidad, res);
      if (r.gpu && vram < vNec) {
        // Los requisitos dan la memoria de la tarjeta de referencia, no la que el juego
        // usa de verdad, y los juegos bajan solos las texturas. Las pruebas medidas
        // (pruebas/calibracion.json) muestran que solo frena cuando falta mucha.
        var rv = vram / vNec;
        var fv = rv >= 0.6 ? 1 : Math.max(0.5, 1 - 0.8 * (0.6 - rv));
        if (fv < 1) factor *= fv;
        penal.push({ causa: 'vram', factor: fv, texto: fv < 1 ?
          'Falta memoria de video: hay ' + numero(vram, vram % 1 ? 1 : 0) + ' GB y esta calidad usa cerca de ' + numero(vNec, vNec % 1 ? 1 : 0) + ' GB.' :
          'La tarjeta tiene menos memoria de video que la recomendada (' + numero(vram, vram % 1 ? 1 : 0) + ' de ' + numero(vNec, vNec % 1 ? 1 : 0) + ' GB): el juego bajará un poco las texturas.' });
      }
      var pideSsd = ['minimo', 'recomendado', 'alto'].some(function (l) { return juego[l] && juego[l].ssd; });
      if (pideSsd && r.almacenamiento === 'hdd') {
        factor *= 0.9;
        penal.push({ causa: 'hdd', factor: 0.9, texto: 'El juego pide SSD: con disco duro carga lento y da tirones al moverse por el mapa.' });
      }
      var fps = base * factor;
      return { fps: fps, fpsG: fpsG, fpsC: fpsC, base: base, limita: limita, penal: penal, motivos: motivos,
        ramNec: ramNec, vram: vram, vNec: vNec };
    }

    function juegoEvaluar(eq, juegoId, op) {
      op = op || {};
      var juego = juegos[juegoId];
      if (!juego) throw new Error('Juego desconocido: ' + juegoId);
      var calidad = op.calidad || 'media';
      var r = resolver(eq);
      var c = calcularJuego(r, juego, calidad, null);
      var calor = null;
      if (esTorre(r) && !c.motivos.length && r.gpu) {
        calor = calorEvaluar(r, { cpu: limitar(c.base / c.fpsC, 0.2, 1) * 0.75, gpu: r.gpu.tipo === 'integrada' ? 0 : limitar(c.base / c.fpsG, 0.2, 1) });
        if (calor.frena.procesador || calor.frena.grafica) c = calcularJuego(r, juego, calidad, calor.frena);
      }
      var noCorre = c.motivos.length > 0;
      var fps = noCorre ? 0 : c.fps;
      var nivel = noCorre ? 0 : (fps < 25 ? 1 : fps < 40 ? 2 : fps < 60 ? 3 : 4);
      if (!noCorre && juego.competitivo && fps >= r.hz && fps >= 60) nivel = 5;
      var notas = [];
      if (calor && (calor.frena.procesador || calor.frena.grafica)) {
        notas.push('Se frena por calor: ' + (calor.frena.procesador ? 'el procesador' : 'la tarjeta gráfica') + ' se calienta demasiado y baja su velocidad.');
      }
      if (!noCorre && fps > r.hz) {
        notas.push('Tu pantalla de ' + r.hz + ' Hz muestra hasta ' + r.hz + ' imágenes por segundo: los FPS de más no se ven, aunque el juego responde un poco más rápido.');
      }
      c.penal.forEach(function (p) { notas.push(p.texto); });
      var uso = {
        procesador: noCorre ? 0 : Math.round(100 * Math.min(1, c.base / c.fpsC)),
        grafica: noCorre || !c.fpsG ? 0 : Math.round(100 * Math.min(1, c.base / c.fpsG)),
        ram: Math.round(100 * Math.min(1, c.ramNec / r.ramGB)),
        vram: c.vram ? Math.round(100 * Math.min(1, c.vNec / c.vram)) : 0
      };
      return {
        juego: juego.id, nombre: juego.nombre, calidad: calidad, resolucion: r.pantalla, hz: r.hz,
        fps: noCorre ? 0 : redondearFps(fps), min: noCorre ? 0 : redondearFps(fps * 0.85), max: noCorre ? 0 : redondearFps(fps * 1.15),
        fpsGrafica: Math.round(c.fpsG), fpsProcesador: Math.round(c.fpsC), limita: c.limita,
        nivel: nivel, etiqueta: ETIQUETAS_JUEGO[nivel], noCorre: noCorre, motivos: c.motivos,
        penalizaciones: c.penal, notas: notas, uso: uso, calor: calor,
        cuello: cuelloJuego(c, noCorre, r),
        estimado: MJ.juegos[juego.id].fuente !== 'notebookcheck'
      };
    }

    function cuelloJuego(c, noCorre, r) {
      if (noCorre) return c.motivos[0];
      var peor = c.penal.slice().sort(function (a, b) { return a.factor - b.factor; })[0];
      if (peor && peor.factor < 0.8 && peor.causa !== 'modulo') {
        return { ram: 'Lo que más frena es la RAM: el juego necesita más memoria de la que tiene el equipo.',
          vram: 'Lo que más frena es la memoria de video de la tarjeta: esta calidad necesita más.',
          hdd: 'Lo que más frena es el disco duro: el juego necesita un SSD.' }[peor.causa];
      }
      if (c.limita === 'procesador' && c.fpsC < c.fpsG * 0.9) {
        return 'El procesador limita: la tarjeta gráfica podría dar unos ' + redondearFps(c.fpsG) + ' FPS, pero el procesador llega a unos ' + redondearFps(c.fpsC) + '.';
      }
      if (c.limita === 'grafica' && c.fpsG < c.fpsC * 0.9) {
        return (r.gpu.tipo === 'integrada' ? 'Los gráficos integrados limitan' : 'La tarjeta gráfica limita') +
          ': el procesador podría dar unos ' + redondearFps(c.fpsC) + ' FPS, pero la gráfica llega a unos ' + redondearFps(c.fpsG) + '.';
      }
      return 'El procesador y la tarjeta gráfica están equilibrados para este juego.';
    }

    function calidadRecomendada(eq, juegoId) {
      var r = resolver(eq);
      var meta = Math.min(60, r.hz);
      var elegida = null;
      CALIDADES.forEach(function (q) {
        var res = juegoEvaluar(eq, juegoId, { calidad: q });
        if (!res.noCorre && res.fps >= meta) elegida = { calidad: q, fps: res.fps };
      });
      return elegida || { calidad: 'baja', fps: juegoEvaluar(eq, juegoId, { calidad: 'baja' }).fps, noAlcanza: true };
    }

    // ------------------------------------------------------------ programas
    function necesidades(p, nivel) {
      var orden = ['minimo', 'recomendado', 'pesado'];
      var hasta = orden.indexOf(nivel);
      var n = {}, propio = [];
      for (var i = 0; i <= hasta; i++) {
        var l = p[orden[i]];
        if (l) for (var k in l) if (k !== 'texto' && k !== 'equivalenciaPropia') n[k] = l[k];
      }
      if (nivel === 'pesado' && !p.pesado) {  // sin nivel pesado publicado: se arma desde el recomendado
        if (n.ramGB) n.ramGB = Math.min(64, n.ramGB * 2);
        if (n.vramGB) n.vramGB = n.vramGB + 4;
        ['indicePorNucleo', 'indiceMultinucleo', 'indiceGrafica'].forEach(function (k) { if (n[k]) n[k] = n[k] * 1.3; });
        propio.push('pesado');
      }
      var clave = { cpuPorNucleo: 'indicePorNucleo', cpuMultinucleo: 'indiceMultinucleo', grafica: 'indiceGrafica' }[p.piezaClave];
      if (clave && !n[clave]) { n[clave] = REF_PROPIA[p.piezaClave][nivel]; propio.push(clave); }
      return { n: n, propio: propio };
    }

    function programaEvaluar(eq, progId, op) {
      op = op || {};
      var p = programas[progId];
      if (!p) throw new Error('Programa desconocido: ' + progId);
      var tamano = op.tamano || 'mediano';
      var nivel = NIVEL_PROGRAMA[tamano];
      var r = resolver(eq);
      var need = necesidades(p, nivel).n;
      var minimo = necesidades(p, 'minimo').n;
      var integrada = !r.gpu || r.gpu.tipo === 'integrada';
      var vram = vramDe(r);
      var gIdx = r.gpu ? r.gpu.indice : 0;
      var comps = [];
      function comp(id, tiene, necesita, unidad) {
        if (!necesita) return;
        comps.push({ id: id, tiene: tiene, necesita: necesita, ratio: tiene / necesita, unidad: unidad });
      }
      comp('cpuPorNucleo', r.cpu.indicePorNucleo, need.indicePorNucleo);
      comp('cpuMultinucleo', r.cpu.indiceMultinucleo, need.indiceMultinucleo);
      comp('grafica', gIdx, need.indiceGrafica);
      comp('ram', r.ramGB, need.ramGB, 'GB');
      if (!integrada || !p.exige.graficaDedicada) comp('vram', vram, need.vramGB, 'GB');
      comp('nucleos', r.cpu.nucleos, need.nucleos);
      comp('hilos', r.cpu.hilos, need.hilos);
      if (need.anioProcesador) comps.push({ id: 'anio', tiene: r.cpu.anio, necesita: need.anioProcesador, ratio: (r.cpu.anio || 0) >= need.anioProcesador ? 1 : 0.6 });

      var claveComp = p.piezaClave;
      var pesoClave = comps.some(function (c) { return c.id === claveComp; }) ? 0.5 : 0;
      var otros = comps.filter(function (c) { return c.id !== claveComp; });
      var puntaje = 0;
      comps.forEach(function (c) {
        var w = c.id === claveComp ? pesoClave : (1 - pesoClave) / Math.max(1, otros.length);
        puntaje += w * 100 * Math.min(1, c.ratio);
      });
      if (r.almacenamiento === 'hdd') puntaje *= 0.85;
      var motivos = [];
      if (minimo.ramGB && r.ramGB < minimo.ramGB) motivos.push('Tiene ' + r.ramGB + ' GB de RAM y ' + p.nombre + ' pide al menos ' + minimo.ramGB + ' GB.');
      if (p.exige.graficaDedicada && integrada) motivos.push(p.nombre + ' necesita una tarjeta gráfica dedicada; los gráficos integrados no sirven.');
      else if (minimo.vramGB && !integrada && vram < minimo.vramGB) motivos.push('La tarjeta tiene ' + numero(vram) + ' GB de memoria de video y ' + p.nombre + ' pide al menos ' + minimo.vramGB + ' GB.');
      if (p.exige.windows11 && r.cpu.windows11 === false) motivos.push('La versión ' + p.version + ' de ' + p.nombre + ' necesita Windows 11, y este procesador no es compatible con Windows 11.');
      if (p.exige.vulkan13 && r.gpu && !r.gpu.vulkan13) motivos.push(p.nombre + ' necesita una gráfica compatible con Vulkan 1.3.');
      if (p.exige.trazadoRayos && !(r.gpu && r.gpu.trazadoRayos)) motivos.push(p.nombre + ' necesita una gráfica con trazado de rayos.');
      var muyBajo = comps.some(function (c) { return c.ratio < 0.5; });
      if (motivos.length || muyBajo) puntaje = Math.min(puntaje, 39);
      puntaje = Math.round(limitar(puntaje, 0, 100));
      var nivelEt = puntaje >= 80 ? 3 : puntaje >= 60 ? 2 : puntaje >= 40 ? 1 : 0;
      var peor = comps.slice().sort(function (a, b) { return a.ratio - b.ratio; })[0];
      var cuello;
      if (motivos.length) cuello = motivos[0];
      else if (peor && peor.ratio < 1) {
        cuello = 'Lo que más frena es ' + NOMBRE_PIEZA[peor.id] + (peor.unidad ?
          ': tiene ' + numero(peor.tiene, peor.tiene % 1 ? 1 : 0) + ' ' + peor.unidad + ' y para un proyecto ' + tamano + ' se recomiendan ' + numero(peor.necesita, peor.necesita % 1 ? 1 : 0) + ' ' + peor.unidad + '.' :
          ', que está por debajo de lo recomendado para un proyecto ' + tamano + '.');
      } else cuello = 'El equipo cumple lo recomendado para un proyecto ' + tamano + '.';
      var render = null;
      if (p.render) {
        var ref = necesidades(p, 'recomendado').n;
        var k = { cpuPorNucleo: ['indicePorNucleo', r.cpu.indicePorNucleo], cpuMultinucleo: ['indiceMultinucleo', r.cpu.indiceMultinucleo],
          grafica: ['indiceGrafica', gIdx], ram: ['ramGB', r.ramGB] }[p.piezaClave];
        if (k && ref[k[0]]) {
          var rel = k[1] / ref[k[0]];
          render = { relativo: rel, texto: rel >= 1.1 ? '≈' + numero(rel, 1) + ' veces más rápido que un equipo recomendado' :
            rel > 0.9 ? 'parecido a un equipo recomendado' : (rel > 0 ? '≈' + numero(1 / rel, 1) + ' veces más lento que un equipo recomendado' : 'no puede hacer render') };
        }
      }
      var notas = [];
      if (r.almacenamiento === 'hdd') notas.push('Con disco duro los archivos abren y guardan más lento: un SSD ayuda mucho.');
      if (integrada && !p.exige.graficaDedicada && p.piezaClave === 'grafica') notas.push('Con gráficos integrados funciona, pero lento en vistas 3D y render.');
      return {
        programa: p.id, nombre: p.nombre, tamano: tamano, puntaje: puntaje, nivel: nivelEt, etiqueta: ETIQUETAS_PROGRAMA[nivelEt],
        noRecomendado: motivos.length > 0, motivos: motivos, componentes: comps, cuello: cuello, render: render, notas: notas,
        uso: {
          procesador: Math.round(100 * Math.min(1, 1 / Math.max(0.01, Math.min.apply(null, comps.filter(function (c) { return /^cpu/.test(c.id); }).map(function (c) { return c.ratio; }).concat([2]))))),
          grafica: Math.round(100 * Math.min(1, need.indiceGrafica ? need.indiceGrafica / Math.max(0.1, gIdx) : 0.3)),
          ram: Math.round(100 * Math.min(1, (need.ramGB || 4) / r.ramGB)),
          vram: vram ? Math.round(100 * Math.min(1, (need.vramGB || 1) / vram)) : 0
        }
      };
    }

    // ------------------------------------------------------------ calor (solo torres)
    function capacidadDisipador(r) {
      if (r.disipador) return { w: r.disipador.capacidadW, nombre: r.disipador.marca + ' ' + r.disipador.modelo };
      if (r.cpu.disipadorIncluido) {
        var t = r.cpu.tdpW || 65;
        var w = r.cpu.marca === 'AMD' ? (t >= 105 ? 142 : 88) : (t >= 125 ? 125 : 75);
        return { w: w, nombre: 'el disipador que trae el procesador', deCaja: true };
      }
      return { w: 0, nombre: null };
    }
    function flujoChasis(r) {
      var tipo = r.chasis ? r.chasis.tipo : 'media-torre';
      if (tipo === 'banco' || tipo === 'marco-abierto') return { cfm: Infinity, abierto: true, entra: 1, sale: 1 };
      var cfm = 0, entra = 0, sale = 0;
      r.ventiladores.forEach(function (v) {
        var c = v.pieza.caudalCfm * v.cantidad * (v.pieza.cantidad || 1);
        cfm += c;
        if (v.posicion === 'frente' || v.posicion === 'abajo') entra += c; else sale += c;
      });
      if (r.disipador && r.disipador.tipo === 'liquida') {  // los ventiladores del radiador también mueven aire
        var cr = 45 * (r.disipador.ventiladores || 2);
        cfm += cr;
        if (lugarRadiador(r.chasis, r.disipador) === 'frente') entra += cr; else sale += cr;  // al frente mete aire
      }
      var supuesto = false;
      if (!r.ventiladores.length) { cfm += 45; sale += 45; supuesto = true; }  // se supone 1 ventilador atrás
      var panel = r.chasis && r.chasis.panel === 'malla' ? 0.85 : 0.75;
      // si casi todo el aire entra o casi todo sale, el flujo rinde menos
      var equilibrio = (entra && sale) ? 1 : 0.7;
      return { cfm: cfm * panel * equilibrio, bruto: cfm, entra: entra, sale: sale, supuesto: supuesto };
    }
    // dónde va el radiador de una líquida: arriba si cabe (saca aire); si no, al frente (mete aire);
    // los de 120 o 140 mm que no caben en ninguno de los dos, atrás
    function montajes(ch) {
      if (!ch) return MONTAJES_TIPICOS;
      var m = (partes.montajesPorTipo || {})[ch.tipo];
      return m === undefined ? MONTAJES_TIPICOS : m;
    }
    function lugarRadiador(ch, d) {
      var mont = montajes(ch), mm = (d && d.radiadorMm) || 240;
      if (!mont) return 'arriba';  // banco o marco abierto
      if ((mont.radiadorArriba || 0) >= mm) return 'arriba';
      if ((mont.radiadorFrente || 0) >= mm) return 'frente';
      return mm <= 140 ? 'atras' : 'frente';
    }
    function nivelCalor(x, cortes) { return x < cortes[0] ? 0 : x < cortes[1] ? 1 : x <= cortes[2] ? 2 : 3; }

    function calorEvaluar(r, carga) {
      carga = carga || { cpu: 0.75, gpu: 1 };
      var wCpu = potenciaCpu(r.cpu) * carga.cpu;
      var wGpu = potenciaGpu(r) * carga.gpu;
      var wResto = 40;
      var total = wCpu + wGpu + wResto;
      var dis = capacidadDisipador(r);
      var flujo = flujoChasis(r);
      var necesita = 0.176 * total;  // CFM para que el aire suba unos 10 °C
      var rCase = flujo.abierto ? 0.3 : necesita / Math.max(1, flujo.cfm);
      var rCpu = dis.w ? (wCpu / dis.w) * (0.85 + 0.15 * Math.min(rCase, 2)) : 2;
      var rGpu = 0;
      if (wGpu) {
        rGpu = 0.55 + 0.25 * rCase;
        var vt = r.tarjeta && r.tarjeta.ventiladores;
        if (vt === 'pasiva') rGpu += 0.15;
        if (vt === 'turbina') rGpu -= 0.05;
        if (vt === 'liquida' || vt === 'hibrida') rGpu -= 0.1;
      }
      var nCpu = nivelCalor(rCpu, [0.7, 0.9, 1.0]);
      var nGpu = wGpu ? nivelCalor(rGpu, [0.7, 0.9, 1.0]) : null;
      var nCase = flujo.abierto ? 0 : nivelCalor(rCase, [0.6, 0.9, 1.2]);
      var frena = {
        procesador: rCpu > 1 ? Math.pow(1 / rCpu, 0.35) : null,
        grafica: rGpu > 1 ? Math.pow(1 / rGpu, 0.5) : null
      };
      var rec = [];
      if (!dis.w) rec.push('Falta el disipador: este procesador no trae uno en la caja.');
      else if (rCpu > 0.9) rec.push('Para el procesador conviene ' + disipadorSugerido(wCpu / carga.cpu) + ' (saca unos ' + Math.round(wCpu / carga.cpu * 1.15) + ' W o más).');
      if (!flujo.abierto && rCase > 0.9) {
        var faltan = Math.max(1, Math.ceil((necesita - flujo.cfm) / (50 * 0.75)));
        rec.push('El chasis necesita más aire: agrega ' + faltan + ' ventilador' + (faltan > 1 ? 'es' : '') + ' de 120 mm (al frente metiendo aire y atrás o arriba sacándolo).');
      }
      if (!flujo.abierto && !flujo.supuesto && (!flujo.entra || !flujo.sale)) {
        rec.push(flujo.entra ? 'Ningún ventilador saca el aire caliente: pon uno atrás o arriba.' : 'Ningún ventilador mete aire fresco: pon uno o más al frente.');
      }
      if (nGpu === 3) rec.push('La tarjeta gráfica se calienta demasiado: mejora el flujo de aire del chasis.');
      return {
        niveles: { procesador: NIVELES_CALOR[nCpu], grafica: nGpu === null ? null : NIVELES_CALOR[nGpu], chasis: NIVELES_CALOR[nCase] },
        nivelesNum: { procesador: nCpu, grafica: nGpu, chasis: nCase },
        vatios: { procesador: Math.round(wCpu), grafica: Math.round(wGpu), resto: wResto, total: Math.round(total) },
        disipador: dis, flujo: { cfm: flujo.abierto ? null : Math.round(flujo.cfm), necesita: Math.round(necesita), supuesto: !!flujo.supuesto, abierto: !!flujo.abierto },
        frena: frena, recomendaciones: rec
      };
    }
    function disipadorSugerido(w) {
      w = w * 1.15;
      if (w <= 95) return 'un disipador de perfil bajo o el de la caja';
      if (w <= 150) return 'una torre con un ventilador';
      if (w <= 230) return 'una torre con dos ventiladores';
      if (w <= 260) return 'una refrigeración líquida de 240 o 280 mm';
      if (w <= 310) return 'una refrigeración líquida de 360 o 420 mm';
      return 'una refrigeración líquida de 360 o 420 mm, y limitar el consumo en la BIOS';
    }
    function calorPublico(eq, carga) {
      var r = resolver(eq);
      if (r.tipo !== 'escritorio') return null;
      return calorEvaluar(r, carga);
    }

    // ------------------------------------------------------------ fuente de poder
    function fuenteEvaluar(eq) {
      var r = resolver(eq);
      var nVent = r.ventiladores.reduce(function (s, v) { return s + v.cantidad * (v.pieza.cantidad || 1); }, 0);
      var gpuW = potenciaGpu(r);
      var consumo = potenciaCpu(r.cpu) + gpuW + 50 + 3 * nVent;
      var margen = gpuW >= 300 ? 1.4 : 1.3;  // las tarjetas grandes tienen picos de consumo
      var recomendado = Math.max(300, Math.ceil(consumo * margen / 50) * 50);
      var out = { consumoW: Math.round(consumo), recomendadoW: recomendado, estado: null, avisos: [] };
      var f = r.fuente;
      if (!f) return out;
      out.estado = f.vatios >= consumo * 1.2 ? 'bien' : f.vatios >= consumo ? 'justa' : 'no alcanza';
      if (out.estado === 'justa') out.avisos.push({ nivel: 'aviso', texto: 'La fuente de ' + f.vatios + ' W alcanza muy justa para unos ' + Math.round(consumo) + ' W: se recomiendan ' + recomendado + ' W.' });
      if (out.estado === 'no alcanza') out.avisos.push({ nivel: 'error', texto: 'La fuente de ' + f.vatios + ' W no alcanza: el equipo puede consumir unos ' + Math.round(consumo) + ' W. Se recomiendan ' + recomendado + ' W.' });
      var t = r.tarjeta;
      if (t) {
        var n8 = (t.conectores6 || 0) + (t.conectores8 || 0);
        if (n8 > (f.conectores8 || 0)) out.avisos.push({ nivel: 'error', texto: 'La tarjeta necesita ' + n8 + ' conector' + (n8 > 1 ? 'es' : '') + ' PCIe de 8 pines y la fuente trae ' + (f.conectores8 || 0) + '.' });
        if ((t.conectores16 || 0) > (f.conectores16 || 0)) {
          if ((f.conectores8 || 0) >= 3 * t.conectores16) out.avisos.push({ nivel: 'aviso', texto: 'La tarjeta usa el conector nuevo de 16 pines (12V-2x6) y la fuente no lo trae: se conecta con el adaptador que viene con la tarjeta.' });
          else out.avisos.push({ nivel: 'error', texto: 'La tarjeta usa el conector de 16 pines (12V-2x6) y la fuente no lo trae ni tiene suficientes conectores de 8 pines para el adaptador.' });
        }
      }
      if (r.placa && r.placa.conectoresCpu && f.conectoresCpu != null && r.placa.conectoresCpu > f.conectoresCpu) {
        out.avisos.push({ nivel: 'aviso', texto: 'La placa tiene ' + r.placa.conectoresCpu + ' conectores de corriente para el procesador y la fuente trae ' + f.conectoresCpu + ': con uno suele bastar, salvo procesadores muy potentes.' });
      }
      return out;
    }

    // ------------------------------------------------------------ compatibilidad
    var SERIE_AM4 = { A320: 300, B350: 300, X370: 300, B450: 400, X470: 400, A520: 500, B550: 500, X570: 500 };
    function soporteChipset(cpu, placa) {
      var ch = (placa.chipset || '').toUpperCase().replace(/\s+/g, '');
      var a = cpu.arquitectura || '';
      var n = (cpu.nombre || '').toLowerCase();
      var s = placa.socket;
      function serie(re) { var m = ch.match(re); return m ? parseInt(m[1], 10) : null; }
      if (s === 'AM4') {
        var sr = SERIE_AM4[ch.replace(/E$/, '')];
        if (!sr) return null;
        var zen = { 'Zen': 1, 'Zen+': 2, 'Zen 2': 3, 'Zen 3': 4 }[a] || (a === 'Excavator' ? 0 : null);
        if (zen === null) return null;
        if (sr === 500 && zen <= 2 && ch !== 'X570') return { nivel: 'error', texto: 'Las placas ' + placa.chipset + ' no aceptan procesadores Ryzen de 1.ª y 2.ª generación ni los de la serie A.' };
        if (ch === 'X570' && zen <= 1) return { nivel: 'error', texto: 'Las placas X570 no aceptan Ryzen de 1.ª generación ni los de la serie A.' };
        if (sr === 300 && zen === 4) return { nivel: 'aviso', texto: 'Las placas ' + placa.chipset + ' aceptan Ryzen 5000 solo con una actualización de la BIOS, y no todos los modelos.' };
        if ((sr === 300 && zen === 3) || (sr === 400 && zen >= 3)) return { nivel: 'aviso', texto: 'Puede que la placa necesite actualizar la BIOS (su programa interno) para este procesador.' };
        return null;
      }
      if (s === 'AM5') {
        var s5 = serie(/^[ABX](\d)\d\d/);
        if (s5 === 6 && /^Zen 5/.test(a)) return { nivel: 'aviso', texto: 'Las placas de la serie 600 necesitan una BIOS actualizada para los Ryzen 9000.' };
        if (s5 === 6 && /8\d00g/.test(n)) return { nivel: 'aviso', texto: 'Las placas de la serie 600 necesitan una BIOS actualizada para los Ryzen 8000G.' };
        return null;
      }
      if (s === 'LGA1700') {
        var s17 = serie(/^[HBZQW](\d)\d\d/);
        if (s17 === 6 && /Raptor/.test(a)) return { nivel: 'aviso', texto: 'Las placas de la serie 600 necesitan una BIOS actualizada para los Intel de 13.ª y 14.ª generación.' };
        return null;
      }
      if (s === 'LGA1851') {
        if (/Refresh/.test(a)) return { nivel: 'aviso', texto: 'Puede que la placa necesite actualizar la BIOS para los Core Ultra 200S Plus.' };
        return null;
      }
      if (s === 'LGA1200') {
        if (a === 'Rocket Lake' && /^(H410|B460)$/.test(ch)) return { nivel: 'error', texto: 'Las placas ' + placa.chipset + ' no aceptan procesadores Intel de 11.ª generación.' };
        if (a === 'Rocket Lake' && /^(H470|Z490|W480|Q470)$/.test(ch)) return { nivel: 'aviso', texto: 'Solo algunas placas ' + placa.chipset + ' aceptan Intel de 11.ª generación, con BIOS actualizada.' };
        return null;
      }
      if (s === 'LGA1151') {
        var nueva = /^(H310|B360|B365|H370|Z370|Z390|Q370|C246)$/.test(ch);
        var vieja = /^(H110|B150|H170|Z170|Q150|Q170|C232|C236|B250|H270|Z270|Q250|Q270)$/.test(ch);
        var cpuNueva = /Coffee/.test(a), cpuVieja = /Skylake|Kaby/.test(a);
        if (nueva && cpuVieja) return { nivel: 'error', texto: 'Las placas ' + placa.chipset + ' son para Intel de 8.ª y 9.ª generación: no aceptan 6.ª ni 7.ª.' };
        if (vieja && cpuNueva) return { nivel: 'error', texto: 'Las placas ' + placa.chipset + ' son para Intel de 6.ª y 7.ª generación: no aceptan 8.ª ni 9.ª, aunque el socket se vea igual.' };
        if (/^(H110|B150|H170|Z170|Q150|Q170)$/.test(ch) && /Kaby/.test(a)) return { nivel: 'aviso', texto: 'Puede que la placa necesite actualizar la BIOS para Intel de 7.ª generación.' };
        return null;
      }
      if (s === 'LGA1150') {
        var serie8 = /^(H81|B85|Q85|Q87|H87|Z87)$/.test(ch);
        if (serie8 && a === 'Broadwell') return { nivel: 'error', texto: 'Las placas ' + placa.chipset + ' no aceptan Intel de 5.ª generación.' };
        if (serie8 && /Refresh/.test(a)) return { nivel: 'aviso', texto: 'Puede que la placa necesite actualizar la BIOS para este procesador.' };
        return null;
      }
      if (s === 'LGA1155') {
        if (/^(H61|B65|H67|P67|Z68|Q65|Q67)$/.test(ch) && /Ivy/.test(a)) return { nivel: 'aviso', texto: 'Las placas ' + placa.chipset + ' necesitan una BIOS actualizada para Intel de 3.ª generación.' };
        return null;
      }
      return null;
    }
    function socketCompatible(cpuS, placaS) {
      return cpuS === placaS || (cpuS === 'FM2' && placaS === 'FM2+');
    }
    var FAMILIA_ANCLAJE = { LGA1150: 'LGA115x', LGA1151: 'LGA115x', LGA1155: 'LGA115x', LGA1156: 'LGA115x', LGA1200: 'LGA115x',
      LGA1700: 'LGA1700', LGA1851: 'LGA1700', LGA2011: 'LGA2011', 'LGA2011-3': 'LGA2011', LGA2066: 'LGA2011',
      TR4: 'TR4', sTRX4: 'TR4', sTR5: 'TR4', sWRX8: 'TR4', 'AM3+': 'AM3', FM2: 'AM3', 'FM2+': 'AM3' };
    function disipadorSirve(dis, socket) {
      if (dis.sockets.indexOf(socket) >= 0) return 'si';
      var fam = FAMILIA_ANCLAJE[socket];
      if (fam && dis.sockets.some(function (s) { return FAMILIA_ANCLAJE[s] === fam; })) return 'si';
      if (socket === 'AM5' && dis.sockets.indexOf('AM4') >= 0) return 'quizas';
      return 'no';
    }
    function placaCabe(formatoPlaca, formatosChasis) {
      if (formatosChasis.indexOf(formatoPlaca) >= 0) return true;
      if (formatoPlaca === 'itx-delgada' && formatosChasis.indexOf('itx') >= 0) return true;
      return false;
    }
    var NOMBRE_FORMATO = { atx: 'ATX', matx: 'micro-ATX', itx: 'mini-ITX', 'itx-delgada': 'mini-ITX delgada', eatx: 'E-ATX',
      'xl-atx': 'XL-ATX', 'mini-dtx': 'mini-DTX', dtx: 'DTX', 'flex-atx': 'Flex-ATX', hptx: 'HPTX', sfx: 'SFX', 'sfx-l': 'SFX-L', tfx: 'TFX' };
    function nf(f) { return NOMBRE_FORMATO[f] || f; }

    function compatibilidad(eq) {
      var r = resolver(eq);
      var out = [];
      function add(nivel, pieza, texto) { out.push({ nivel: nivel, pieza: pieza, texto: texto }); }
      var c = r.cpu, p = r.placa, ch = r.chasis, d = r.disipador, f = r.fuente, t = r.tarjeta;
      if (p) {
        if (c.socket && !socketCompatible(c.socket, p.socket)) add('error', 'placa', 'El procesador usa socket ' + c.socket + ' y la placa es ' + p.socket + ': no encajan.');
        else { var sc = soporteChipset(c, p); if (sc) add(sc.nivel, 'placa', sc.texto); }
        if (r.kit && p.ram && r.kit.tipo !== p.ram) add('error', 'ram', 'La placa usa memoria ' + p.ram + ' y la RAM elegida es ' + r.kit.tipo + '.');
        if (p.ranurasRam && r.modulos > p.ranurasRam) add('error', 'ram', 'Son ' + r.modulos + ' módulos de RAM y la placa tiene ' + p.ranurasRam + ' ranuras.');
        if (p.ramMaxGB && r.ramGB > p.ramMaxGB) add('error', 'ram', 'La placa acepta hasta ' + p.ramMaxGB + ' GB de RAM.');
        if (c.memoria && c.memoria.length && p.ram && c.memoria.indexOf(p.ram) < 0) add('error', 'placa', 'El procesador no acepta memoria ' + p.ram + '.');
        var m2 = r.disco ? /^m2/.test(r.disco.formato) : r.almacenamiento === 'nvme';
        if (m2 && p.m2 === 0) add('error', 'disco', 'La placa no tiene ranura M.2 para este disco.');
        if (r.disco && r.disco.tipo === 'nvme' && /PCIe 5/.test(r.disco.interfaz || '') && p.m2Gen && p.m2Gen < 5) add('aviso', 'disco', 'El disco es PCIe 5.0 y la placa llega a PCIe ' + p.m2Gen + '.0: funciona, pero más lento.');
        if (r.disco && r.disco.formato === 'm2-22110') add('aviso', 'disco', 'El disco es de 110 mm de largo: verifica que la placa tenga una ranura M.2 así de larga.');
        if (r.disco && r.disco.tipo === 'ssd-sata' && /^m2/.test(r.disco.formato)) add('aviso', 'disco', 'Es un M.2 SATA: verifica que la ranura M.2 de la placa acepte SATA.');
      }
      if (ch) {
        if (p && ch.placas && ch.placas.length && !placaCabe(p.formato, ch.placas)) add('error', 'chasis', 'La placa es ' + nf(p.formato) + ' y el chasis solo recibe ' + ch.placas.map(nf).join(', ') + '.');
        if (t && t.largoMm && ch.largoGraficaMm && t.largoMm > ch.largoGraficaMm) add('error', 'tarjeta', 'La tarjeta mide ' + t.largoMm + ' mm y en el chasis caben hasta ' + ch.largoGraficaMm + ' mm.');
        if (!t && r.gpu && r.gpu.tipo !== 'integrada' && ch.largoGraficaMm && listas.tarjetas) {
          var largos = listas.tarjetas.filter(function (x) { return x.grafica === r.gpu.id && x.largoMm; }).map(function (x) { return x.largoMm; }).sort(function (a, b) { return a - b; });
          if (largos.length && largos[Math.floor(largos.length / 2)] > ch.largoGraficaMm) add('aviso', 'tarjeta', 'Muchas versiones de esta tarjeta miden más de ' + ch.largoGraficaMm + ' mm, el máximo del chasis: elige una corta.');
        }
        if (f && ch.fuentes && ch.fuentes.indexOf(f.formato) < 0) {
          if ((f.formato === 'sfx' || f.formato === 'sfx-l') && ch.fuentes.indexOf('atx') >= 0) add('aviso', 'fuente', 'La fuente es SFX: cabe en un chasis ATX con un soporte adaptador.');
          else add('error', 'fuente', 'La fuente es ' + nf(f.formato) + ' y el chasis recibe ' + ch.fuentes.map(nf).join(', ') + '.');
        }
        if (f && f.largoMm && ch.largoFuenteMm && f.largoMm > ch.largoFuenteMm) add('error', 'fuente', 'La fuente mide ' + f.largoMm + ' mm y en el chasis caben hasta ' + ch.largoFuenteMm + ' mm.');
        if (f && ch.fuenteIncluidaW) add('aviso', 'fuente', 'Este chasis ya trae una fuente de ' + ch.fuenteIncluidaW + ' W.');
      }
      if (d) {
        if (c.socket) {
          var sirve = disipadorSirve(d, c.socket);
          if (sirve === 'no') add('error', 'disipador', 'El disipador no trae anclaje para el socket ' + c.socket + '.');
          if (sirve === 'quizas') add('aviso', 'disipador', 'El disipador dice AM4: la mayoría sirve en AM5 con el mismo anclaje, pero verifica con el fabricante.');
        }
        if (ch && d.tipo !== 'liquida' && d.altoMm) {
          var estimado = (ch.est || '').indexOf('alto') >= 0;
          if (ch.altoDisipadorMm && d.altoMm > ch.altoDisipadorMm) add(estimado ? 'aviso' : 'error', 'disipador', 'El disipador mide ' + d.altoMm + ' mm de alto y en el chasis caben ' + (estimado ? 'unos ' : 'hasta ') + ch.altoDisipadorMm + ' mm.');
          else if (!ch.altoDisipadorMm) add('aviso', 'disipador', 'No tenemos el alto máximo de disipador de este chasis: verifica que quepan ' + d.altoMm + ' mm.');
        }
        if (ch && d.tipo === 'liquida' && d.radiadorMm) {
          var mont = (partes.montajesPorTipo || {})[ch.tipo];
          if (mont === undefined) mont = null;
          if (mont && Math.max(mont.radiadorFrente || 0, mont.radiadorArriba || 0) < d.radiadorMm) add('aviso', 'disipador', 'Puede que un radiador de ' + d.radiadorMm + ' mm no quepa en este tipo de chasis: verifica en la ficha del fabricante.');
        }
      } else if (r.tipo === 'escritorio' && (p || ch) && !c.disipadorIncluido) {
        add('error', 'disipador', 'Este procesador no trae disipador: hay que elegir uno.');
      }
      if (f) fuenteEvaluar(eq).avisos.forEach(function (a) { add(a.nivel, 'fuente', a.texto); });
      return out;
    }

    // ------------------------------------------------------------ qué mejorar primero
    function medir(eq, objetivo) {
      if (objetivo.tipo === 'juego') {
        var j = juegoEvaluar(eq, objetivo.id, { calidad: objetivo.calidad });
        return { valor: j.noCorre ? 0 : j.fps, texto: j.noCorre ? 'No corre' : j.fps + ' FPS (' + j.etiqueta + ')' };
      }
      var p = programaEvaluar(eq, objetivo.id, { tamano: objetivo.tamano });
      return { valor: p.puntaje, texto: p.puntaje + '/100 (' + p.etiqueta + ')' };
    }
    function siguienteGrafica(gpu) {
      var actual = gpu ? indiceGpuJuegos(gpu) : 0;
      var meta = Math.max(actual * 1.3, 15);
      var opciones = DATOS.graficas.filter(function (g) { return g.tipo === 'escritorio' && indiceGpuJuegos(g) >= meta && (!gpu || (g.vramGB || 0) >= (gpu.vramGB || 0)); });
      opciones.sort(function (a, b) { return indiceGpuJuegos(a) - indiceGpuJuegos(b); });
      return opciones[0] || null;
    }
    function siguienteProcesador(cpu) {
      var lista = Object.keys(cpus).map(function (k) { return cpus[k]; }).filter(function (c) {
        return c.tipo === 'escritorio' && c.indicePorNucleo >= cpu.indicePorNucleo * 1.15 && c.indiceMultinucleo >= cpu.indiceMultinucleo;
      });
      var mismo = lista.filter(function (c) { return cpu.socket && c.socket === cpu.socket; });
      var usar = mismo.length ? mismo : lista.filter(function (c) { return DATOS.procesadores.some(function (d) { return d.id === c.id; }); });
      usar.sort(function (a, b) { return a.indicePorNucleo - b.indicePorNucleo || a.indiceMultinucleo - b.indiceMultinucleo; });
      return usar[0] ? { cpu: usar[0], cambiaPlaca: !mismo.length } : null;
    }
    function mejoras(eq, objetivo) {
      var r = resolver(eq);
      var antes = medir(eq, objetivo);
      // si el juego ya llega a lo que muestra la pantalla, los FPS de más no se ven: no cuentan como mejora
      var tope = objetivo.tipo === 'juego' && antes.valor >= Math.max(r.hz, 60) ? Math.max(r.hz, 60) : Infinity;
      var cand = [];
      // para sugerir, solo tamaños comunes en dos módulos (12 o 24 GB casi no se venden así)
      var tam = DATOS.ram.tamanosGB.filter(function (x) { return [4, 8, 16, 32, 64].indexOf(x) >= 0; });
      var masRam = tam.filter(function (x) { return x > r.ramGB; })[0];
      function base() { var e = copiar(eq); delete e.ram; return e; }
      // RAM: el tamaño siguiente y el que pide el juego o programa
      var pide = objetivo.tipo === 'juego' ? ramNecesaria(juegos[objetivo.id], objetivo.calidad || 'media', r.gpu && r.gpu.tipo === 'integrada')
        : (necesidades(programas[objetivo.id], NIVEL_PROGRAMA[objetivo.tamano || 'mediano']).n.ramGB || 0);
      var tamPide = tam.filter(function (x) { return x >= pide && x > r.ramGB; })[0];
      [masRam, tamPide].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).forEach(function (gb) {
        var e1 = base(); e1.ramGB = gb; e1.modulos = Math.max(2, r.modulos);
        cand.push({ tipo: 'ram', texto: 'Subir la RAM a ' + gb + ' GB' + (r.modulos < 2 ? ' en dos módulos' : ''), eq: e1 });
      });
      if (r.modulos < 2) { var e2 = base(); e2.ramGB = r.ramGB; e2.modulos = 2; cand.push({ tipo: 'modulos', texto: 'Poner la RAM en dos módulos (' + r.ramGB / 2 + ' + ' + r.ramGB / 2 + ' GB)', eq: e2 }); }
      if (r.almacenamiento === 'hdd') { var e3 = copiar(eq); delete e3.disco; e3.almacenamiento = 'ssd-sata'; cand.push({ tipo: 'ssd', texto: 'Cambiar el disco duro por un SSD', eq: e3 }); }
      if (r.tipo === 'escritorio') {
        var g = siguienteGrafica(r.gpu);
        if (g) { var e4 = copiar(eq); delete e4.tarjeta; e4.grafica = g.id; cand.push({ tipo: 'grafica', texto: 'Cambiar la tarjeta gráfica por una ' + g.nombre, eq: e4 }); }
        var pc = siguienteProcesador(r.cpu);
        if (pc) {
          var e5 = copiar(eq); e5.procesador = pc.cpu.id;
          if (pc.cambiaPlaca) delete e5.placa;
          cand.push({ tipo: 'procesador', texto: 'Cambiar el procesador por un ' + pc.cpu.nombre + (pc.cambiaPlaca ? ' (también cambia la placa base)' : ''), eq: e5 });
        }
      }
      var res = [];
      cand.forEach(function (c) {
        var d = medir(c.eq, objetivo);
        var va = Math.min(antes.valor, tope), vd = Math.min(d.valor, tope);
        var mejora = va > 0 ? vd / va - 1 : (vd > 0 ? 1 : 0);
        if (vd > va && mejora >= 0.03) res.push({ tipo: c.tipo, texto: c.texto, antes: antes.texto, despues: d.texto, mejora: Math.round(mejora * 100), equipo: c.eq });
      });
      res.sort(function (a, b) { return b.mejora - a.mejora; });
      var vistaRam = false;
      res = res.filter(function (x) { if (x.tipo !== 'ram') return true; if (vistaRam) return false; vistaRam = true; return true; });
      var notas = r.tipo === 'portatil' ? ['En un portátil casi siempre solo se pueden cambiar la RAM y el disco (y no en todos).'] : [];
      if (tope < Infinity) {
        notas.unshift('Este juego ya llega a lo que muestra tu pantalla de ' + r.hz + ' Hz: mejorar piezas casi no se notaría, salvo con una pantalla de más Hz.');
      }
      return { mejoras: res.slice(0, 3), notas: notas };
    }

    return {
      version: '1',
      agregarPiezas: agregarPiezas,
      procesador: function (id) { return cpus[id] || null; },
      grafica: function (id) { return gpus[id] || null; },
      pieza: parte,
      lista: function (cat) {
        if (cat === 'procesadores') return Object.keys(cpus).map(function (k) { return cpus[k]; });
        if (cat === 'graficas') return Object.keys(gpus).map(function (k) { return gpus[k]; });
        return listas[cat] || [];
      },
      juego: juegoEvaluar,
      programa: programaEvaluar,
      calidadRecomendada: calidadRecomendada,
      mejoras: mejoras,
      calor: calorPublico,
      fuente: fuenteEvaluar,
      compatibilidad: compatibilidad,
      indiceGpuJuegos: indiceGpuJuegos,
      // para que la página filtre las listas por lo que encaja
      ayudas: { socketCompatible: socketCompatible, disipadorSirve: disipadorSirve, placaCabe: placaCabe, nombreFormato: nf,
        montajes: montajes, lugarRadiador: lugarRadiador },
      CALIDADES: CALIDADES
    };
  }

  var API = { crear: crear, filasAObjetos: filasAObjetos };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.BeeSimMotor = API;
})(typeof window !== 'undefined' ? window : this);
