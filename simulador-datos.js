/*
 * simulador-datos.js: las piezas, juegos, programas y equipos de ejemplo del simulador.
 * Datos reunidos el 12 de diciembre de 2026. Las fuentes están en «fuentes», abajo.
 *
 * Los índices son propios (no se copian tablas de otros sitios):
 *   - procesadores: indicePorNucleo e indiceMultinucleo, con el AMD Ryzen 5 5600 = 100,
 *     calculados con los puntajes de PassMark (un hilo y CPU Mark).
 *   - gráficas: indice, con la NVIDIA GeForce RTX 3060 12 GB = 100, calculado con
 *     3DMark Time Spy Graphics de Notebookcheck. Si una pieza no tiene ese dato se marca
 *     «estimado: true» y se calcula con PassMark o con Tom's Hardware.
 *
 * Cómo agregar una pieza nueva
 *   1. Procesador: copia una línea de «procesadores» parecida y cambia:
 *        id (corto, sin espacios), nombre, tipo ('escritorio' o 'portatil'), anio,
 *        nucleos, hilos, nucleosRendimiento (en Intel con núcleos P y E, solo los P),
 *        indicePorNucleo = puntaje de un hilo de PassMark ÷ PERFIL_CPU_1 × 100,
 *        indiceMultinucleo = CPU Mark de PassMark ÷ PERFIL_CPU_N × 100,
 *        graficaIntegrada (id de una gráfica integrada de la lista, o null) y
 *        windows11 (true si Windows 11 lo acepta).
 *   2. Gráfica: copia una línea de «graficas» y cambia id, nombre, marca, tipo
 *        ('integrada', 'escritorio' o 'portatil'), anio, vramGB (null si es integrada),
 *        indice = 3DMark Time Spy Graphics ÷ PERFIL_GPU × 100, trazadoRayos,
 *        nivelDirectX y vulkan13.
 *   3. Guarda el archivo y corre las pruebas: node pruebas/motor.test.js
 *   Los valores de referencia de hoy están en «perfiles», abajo.
 *
 * Más piezas (procesadores y gráficas de escritorio, placas, chasis, fuentes, disipadores,
 * ventiladores, RAM, discos y versiones de tarjetas) están en simulador-piezas/ (ver su
 * LEEME-DATOS.txt).
 *
 * «modeloJuegos»: números del cálculo de FPS, ajustados con FPS publicados por Notebookcheck
 * (ver «nota» dentro). Se recalculan con las herramientas de BeeSystems (ajuste.py).
 */
(function (raiz) {
  'use strict';

  var DATOS = {
    fecha: '2026-12-12',
    referencias: { procesador: 'AMD Ryzen 5 5600 = 100', grafica: 'NVIDIA GeForce RTX 3060 12 GB = 100' },
    fuentes: {
      'passmark-cpu': { nombre: 'PassMark CPU Benchmarks (puntaje de un hilo, CPU Mark, núcleos e hilos)', url: 'https://www.cpubenchmark.net/' },
      'passmark-gpu': { nombre: 'PassMark Videocard Benchmarks (memoria de video; G3D Mark para estimar)', url: 'https://www.videocardbenchmark.net/' },
      'notebookcheck-cpu': { nombre: 'Notebookcheck: lista de procesadores (gráficos integrados de portátiles y fechas)', url: 'https://www.notebookcheck.net/Mobile-Processors-Benchmark-List.2436.0.html' },
      'notebookcheck-gpu': { nombre: 'Notebookcheck: lista de tarjetas gráficas (3DMark Time Spy Graphics, DirectX y fechas)', url: 'https://www.notebookcheck.net/Mobile-Graphics-Cards-Benchmark-List.844.0.html' },
      'notebookcheck-juegos': { nombre: 'Notebookcheck: FPS medidos por juego y tarjeta (para calibrar)', url: 'https://www.notebookcheck.net/Computer-Games-on-Laptop-Graphics-Cards.13849.0.html' },
      tomshardware: { nombre: 'Tom\'s Hardware: GPU Benchmarks Hierarchy (FPS promedio en 1080p, 1440p y 4K; actualizada el 18 de noviembre de 2026)', url: 'https://www.tomshardware.com/reviews/gpu-hierarchy,4388.html' },
      wikipedia: { nombre: 'Wikipedia: tablas de modelos Intel (Alder Lake, Raptor Lake, Comet Lake) y AMD Ryzen', url: 'https://en.wikipedia.org/wiki/List_of_AMD_Ryzen_processors' },
      windows11: { nombre: 'Microsoft: procesadores compatibles con Windows 11 (Intel 8.ª generación y AMD Ryzen 2000 en adelante)', url: 'https://learn.microsoft.com/en-us/windows-hardware/design/minimum/supported/windows-11-supported-intel-processors' },
      epic: { nombre: 'Epic Games: requisitos de Fortnite en PC', url: 'https://www.epicgames.com/help/fortnite-battle-royale-c-202300000001636/technical-support-c-202300000001719/what-are-the-system-requirements-for-fortnite-on-pc-a202300000012731' },
      'riot-valorant': { nombre: 'Riot Games: requisitos de Valorant', url: 'https://support.riotgames.com/en-us/valorant/support-tools/minimum-recommended-pc-specs' },
      'riot-lol': { nombre: 'Riot Games: requisitos de League of Legends', url: 'https://support.riotgames.com/en-us/league-of-legends/performance/minimum-and-recommended-system-requirements-league-of-legends' },
      'steam-cs2': { nombre: 'Steam: Counter-Strike 2', url: 'https://store.steampowered.com/app/730/' },
      minecraft: { nombre: 'Mojang: requisitos de Minecraft Java Edition', url: 'https://www.minecraft.net/en-us/article/minecraft-java-edition-system-requirements' },
      roblox: { nombre: 'Roblox: requisitos de hardware y sistema', url: 'https://en.help.roblox.com/hc/en-us/articles/203312800-Computer-Hardware-Operating-System-Requirements' },
      'steam-gtav': { nombre: 'Steam: Grand Theft Auto V Enhanced', url: 'https://store.steampowered.com/app/3240220/' },
      'steam-warzone': { nombre: 'Steam: Call of Duty: Warzone', url: 'https://store.steampowered.com/app/1962663/' },
      'steam-fc26': { nombre: 'Steam: EA Sports FC 26', url: 'https://store.steampowered.com/app/3405690/' },
      'steam-apex': { nombre: 'Steam: Apex Legends', url: 'https://store.steampowered.com/app/1172470/' },
      'steam-cyberpunk': { nombre: 'Steam: Cyberpunk 2077', url: 'https://store.steampowered.com/app/1091500/' },
      'steam-rdr2': { nombre: 'Steam: Red Dead Redemption 2', url: 'https://store.steampowered.com/app/1174180/' },
      microsoft365: { nombre: 'Microsoft: requisitos de Microsoft 365', url: 'https://support.microsoft.com/en-us/office/system-requirements/system-requirements-for-microsoft-365-for-home-use' },
      autocad: { nombre: 'Autodesk: requisitos de AutoCAD 2027', url: 'https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/System-requirements-for-AutoCAD-2027-including-Specialized-Toolsets.html' },
      revit: { nombre: 'Autodesk: requisitos de Revit 2027', url: 'https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/System-requirements-for-Revit-2027-products.html' },
      civil3d: { nombre: 'Autodesk: requisitos de Civil 3D 2027', url: 'https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/System-requirements-for-Autodesk-Civil-3D-2027.html' },
      '3dsmax': { nombre: 'Autodesk: requisitos de 3ds Max 2027', url: 'https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/System-requirements-for-Autodesk-3ds-Max-2027.html' },
      sketchup: { nombre: 'Trimble: requisitos de SketchUp', url: 'https://help.sketchup.com/en/sketchup/system-requirements' },
      lumion: { nombre: 'Lumion: requisitos de Lumion 2026', url: 'https://lumion.com/requirements' },
      enscape: { nombre: 'Chaos: requisitos de Enscape', url: 'https://documentation.chaos.com/space/ENSCAPE/842039327/System+Requirements' },
      photoshop: { nombre: 'Adobe: requisitos de Photoshop', url: 'https://helpx.adobe.com/photoshop/desktop/get-started/technical-requirements-installation/adobe-photoshop-on-desktop-technical-requirements.html' },
      premiere: { nombre: 'Adobe: requisitos de Premiere Pro', url: 'https://helpx.adobe.com/premiere/desktop/get-started/technical-requirements/adobe-premiere-pro-technical-requirements.html' },
      aftereffects: { nombre: 'Adobe: requisitos de After Effects', url: 'https://helpx.adobe.com/after-effects/desktop/get-started/technical-requirements/system-requirements.html' },
      davinci: { nombre: 'Blackmagic Design: notas de DaVinci Resolve 20.3.1', url: 'https://www.blackmagicdesign.com/us/support/content/readme/ea408484da59422794a6764f0cb7f11f' },
      blender: { nombre: 'Blender: requisitos', url: 'https://www.blender.org/download/requirements/' }
    },
    fuentesPorCampo: {
      procesadores: { indicePorNucleo: 'passmark-cpu', indiceMultinucleo: 'passmark-cpu', nucleos: 'passmark-cpu', hilos: 'passmark-cpu', nucleosRendimiento: 'passmark-cpu', anio: 'notebookcheck-cpu (si no lo trae: passmark-cpu)', graficaIntegrada: 'notebookcheck-cpu en portátiles; wikipedia en escritorio', windows11: 'windows11' },
      graficas: { indice: 'notebookcheck-gpu (si dice «estimado»: passmark-gpu o tomshardware)', vramGB: 'passmark-gpu', anio: 'notebookcheck-gpu (si no lo trae: passmark-gpu)', nivelDirectX: 'notebookcheck-gpu', trazadoRayos: 'arquitectura de la gráfica (notebookcheck-gpu)', vulkan13: 'blender (lista de gráficas compatibles)' },
      juegos: 'cada juego indica su «fuente»; los índices de sus requisitos salen de passmark-cpu y passmark-gpu',
      programas: 'cada programa indica su «fuente»'
    },
    procesadores: [
      { id: 'r3-3200g', nombre: 'AMD Ryzen 3 3200G', marca: 'AMD', tipo: 'escritorio', anio: 2019, nucleos: 4, hilos: 4, nucleosRendimiento: 4, indicePorNucleo: 67, indiceMultinucleo: 32, graficaIntegrada: 'vega8', windows11: true },
      { id: 'r5-2600', nombre: 'AMD Ryzen 5 2600', marca: 'AMD', tipo: 'escritorio', anio: 2018, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 69, indiceMultinucleo: 61, graficaIntegrada: null, windows11: true },
      { id: 'r5-3600', nombre: 'AMD Ryzen 5 3600', marca: 'AMD', tipo: 'escritorio', anio: 2019, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 79, indiceMultinucleo: 82, graficaIntegrada: null, windows11: true },
      { id: 'r5-5500', nombre: 'AMD Ryzen 5 5500', marca: 'AMD', tipo: 'escritorio', anio: 2022, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 94, indiceMultinucleo: 90, graficaIntegrada: null, windows11: true },
      { id: 'r5-5600g', nombre: 'AMD Ryzen 5 5600G', marca: 'AMD', tipo: 'escritorio', anio: 2021, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 98, indiceMultinucleo: 91, graficaIntegrada: 'vega8', windows11: true },
      { id: 'r7-5800x3d', nombre: 'AMD Ryzen 7 5800X3D', marca: 'AMD', tipo: 'escritorio', anio: 2022, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 99, indiceMultinucleo: 132, graficaIntegrada: null, windows11: true },
      { id: 'r5-5600', nombre: 'AMD Ryzen 5 5600', marca: 'AMD', tipo: 'escritorio', anio: 2022, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 100, indiceMultinucleo: 100, graficaIntegrada: null, windows11: true },
      { id: 'r7-5700x', nombre: 'AMD Ryzen 7 5700X', marca: 'AMD', tipo: 'escritorio', anio: 2022, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 104, indiceMultinucleo: 123, graficaIntegrada: null, windows11: true },
      { id: 'r7-7800x3d', nombre: 'AMD Ryzen 7 7800X3D', marca: 'AMD', tipo: 'escritorio', anio: 2023, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 116, indiceMultinucleo: 160, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r5-8600g', nombre: 'AMD Ryzen 5 8600G', marca: 'AMD', tipo: 'escritorio', anio: 2024, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 119, indiceMultinucleo: 117, graficaIntegrada: 'r780m', windows11: true },
      { id: 'r5-7600', nombre: 'AMD Ryzen 5 7600', marca: 'AMD', tipo: 'escritorio', anio: 2023, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 120, indiceMultinucleo: 125, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r5-9600x', nombre: 'AMD Ryzen 5 9600X', marca: 'AMD', tipo: 'escritorio', anio: 2024, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 140, indiceMultinucleo: 140, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r7-9700x', nombre: 'AMD Ryzen 7 9700X', marca: 'AMD', tipo: 'escritorio', anio: 2024, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 143, indiceMultinucleo: 172, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r7-9850x3d', nombre: 'AMD Ryzen 7 9850X3D', marca: 'AMD', tipo: 'escritorio', anio: 2026, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 145, indiceMultinucleo: 192, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r9-9950x', nombre: 'AMD Ryzen 9 9950X', marca: 'AMD', tipo: 'escritorio', anio: 2024, nucleos: 16, hilos: 32, nucleosRendimiento: 16, indicePorNucleo: 145, indiceMultinucleo: 306, graficaIntegrada: 'r610m', windows11: true },
      { id: 'i5-4590', nombre: 'Intel Core i5-4590', marca: 'Intel', tipo: 'escritorio', anio: 2014, nucleos: 4, hilos: 4, nucleosRendimiento: 4, indicePorNucleo: 64, indiceMultinucleo: 25, graficaIntegrada: 'hd4600', windows11: false },
      { id: 'i5-6500', nombre: 'Intel Core i5-6500', marca: 'Intel', tipo: 'escritorio', anio: 2015, nucleos: 4, hilos: 4, nucleosRendimiento: 4, indicePorNucleo: 64, indiceMultinucleo: 26, graficaIntegrada: 'uhd630', windows11: false },
      { id: 'i7-4790', nombre: 'Intel Core i7-4790', marca: 'Intel', tipo: 'escritorio', anio: 2014, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 68, indiceMultinucleo: 34, graficaIntegrada: 'hd4600', windows11: false },
      { id: 'i5-8400', nombre: 'Intel Core i5-8400', marca: 'Intel', tipo: 'escritorio', anio: 2017, nucleos: 6, hilos: 6, nucleosRendimiento: 6, indicePorNucleo: 73, indiceMultinucleo: 43, graficaIntegrada: 'uhd630', windows11: true },
      { id: 'i5-9400f', nombre: 'Intel Core i5-9400F', marca: 'Intel', tipo: 'escritorio', anio: 2019, nucleos: 6, hilos: 6, nucleosRendimiento: 6, indicePorNucleo: 74, indiceMultinucleo: 44, graficaIntegrada: null, windows11: true },
      { id: 'i7-7700', nombre: 'Intel Core i7-7700', marca: 'Intel', tipo: 'escritorio', anio: 2017, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 75, indiceMultinucleo: 40, graficaIntegrada: 'uhd630', windows11: false },
      { id: 'i3-10100', nombre: 'Intel Core i3-10100', marca: 'Intel', tipo: 'escritorio', anio: 2020, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 79, indiceMultinucleo: 39, graficaIntegrada: 'uhd630', windows11: true },
      { id: 'i5-10400', nombre: 'Intel Core i5-10400', marca: 'Intel', tipo: 'escritorio', anio: 2020, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 79, indiceMultinucleo: 56, graficaIntegrada: 'uhd630', windows11: true },
      { id: 'i3-12100f', nombre: 'Intel Core i3-12100F', marca: 'Intel', tipo: 'escritorio', anio: 2022, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 105, indiceMultinucleo: 65, graficaIntegrada: null, windows11: true },
      { id: 'i5-12400', nombre: 'Intel Core i5-12400', marca: 'Intel', tipo: 'escritorio', anio: 2022, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 107, indiceMultinucleo: 88, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'i5-14400', nombre: 'Intel Core i5-14400', marca: 'Intel', tipo: 'escritorio', anio: 2024, nucleos: 10, hilos: 16, nucleosRendimiento: 6, indicePorNucleo: 115, indiceMultinucleo: 116, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'i7-12700', nombre: 'Intel Core i7-12700', marca: 'Intel', tipo: 'escritorio', anio: 2022, nucleos: 12, hilos: 20, nucleosRendimiento: 8, indicePorNucleo: 118, indiceMultinucleo: 138, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'i7-14700', nombre: 'Intel Core i7-14700', marca: 'Intel', tipo: 'escritorio', anio: 2024, nucleos: 20, hilos: 28, nucleosRendimiento: 8, indicePorNucleo: 130, indiceMultinucleo: 187, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'i9-14900k', nombre: 'Intel Core i9-14900K', marca: 'Intel', tipo: 'escritorio', anio: 2023, nucleos: 24, hilos: 32, nucleosRendimiento: 8, indicePorNucleo: 144, indiceMultinucleo: 271, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'ultra5-250kplus', nombre: 'Intel Core Ultra 5 250K Plus', marca: 'Intel', tipo: 'escritorio', anio: 2026, nucleos: 18, hilos: 18, nucleosRendimiento: 6, indicePorNucleo: 146, indiceMultinucleo: 240, graficaIntegrada: 'intel-arl', windows11: true },
      { id: 'ultra7-265k', nombre: 'Intel Core Ultra 7 265K', marca: 'Intel', tipo: 'escritorio', anio: 2025, nucleos: 20, hilos: 20, nucleosRendimiento: 8, indicePorNucleo: 151, indiceMultinucleo: 273, graficaIntegrada: 'intel-arl', windows11: true },
      { id: 'ultra7-270kplus', nombre: 'Intel Core Ultra 7 270K Plus', marca: 'Intel', tipo: 'escritorio', anio: 2026, nucleos: 24, hilos: 24, nucleosRendimiento: 8, indicePorNucleo: 156, indiceMultinucleo: 319, graficaIntegrada: 'intel-arl', windows11: true },
      { id: 'r5-3500u', nombre: 'AMD Ryzen 5 3500U', marca: 'AMD', tipo: 'portatil', anio: 2019, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 58, indiceMultinucleo: 31, graficaIntegrada: 'vega8', windows11: true },
      { id: 'r5-5500u', nombre: 'AMD Ryzen 5 5500U', marca: 'AMD', tipo: 'portatil', anio: 2021, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 73, indiceMultinucleo: 58, graficaIntegrada: 'vega8', windows11: true },
      { id: 'r5-7520u', nombre: 'AMD Ryzen 5 7520U', marca: 'AMD', tipo: 'portatil', anio: 2022, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 73, indiceMultinucleo: 41, graficaIntegrada: 'r610m', windows11: true },
      { id: 'r5-7530u', nombre: 'AMD Ryzen 5 7530U', marca: 'AMD', tipo: 'portatil', anio: 2023, nucleos: 6, hilos: 12, nucleosRendimiento: 6, indicePorNucleo: 91, indiceMultinucleo: 69, graficaIntegrada: 'vega8', windows11: true },
      { id: 'r7-7735hs', nombre: 'AMD Ryzen 7 7735HS', marca: 'AMD', tipo: 'portatil', anio: 2023, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 99, indiceMultinucleo: 103, graficaIntegrada: 'r680m', windows11: true },
      { id: 'r7-8845hs', nombre: 'AMD Ryzen 7 8845HS', marca: 'AMD', tipo: 'portatil', anio: 2023, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 114, indiceMultinucleo: 131, graficaIntegrada: 'r780m', windows11: true },
      { id: 'rai9-hx370', nombre: 'AMD Ryzen AI 9 HX 370', marca: 'AMD', tipo: 'portatil', anio: 2024, nucleos: 12, hilos: 24, nucleosRendimiento: 12, indicePorNucleo: 121, indiceMultinucleo: 163, graficaIntegrada: 'r890m', windows11: true },
      { id: 'rai7-450', nombre: 'AMD Ryzen AI 7 450', marca: 'AMD', tipo: 'portatil', anio: 2026, nucleos: 8, hilos: 16, nucleosRendimiento: 8, indicePorNucleo: 122, indiceMultinucleo: 123, graficaIntegrada: 'r860m', windows11: true },
      { id: 'i5-7200u', nombre: 'Intel Core i5-7200U', marca: 'Intel', tipo: 'portatil', anio: 2016, nucleos: 2, hilos: 4, nucleosRendimiento: 2, indicePorNucleo: 53, indiceMultinucleo: 16, graficaIntegrada: 'uhd620', windows11: false },
      { id: 'i5-8250u', nombre: 'Intel Core i5-8250U', marca: 'Intel', tipo: 'portatil', anio: 2017, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 57, indiceMultinucleo: 27, graficaIntegrada: 'uhd620', windows11: true },
      { id: 'i5-1135g7', nombre: 'Intel Core i5-1135G7', marca: 'Intel', tipo: 'portatil', anio: 2020, nucleos: 4, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 80, indiceMultinucleo: 43, graficaIntegrada: 'irisxe', windows11: true },
      { id: 'i5-1235u', nombre: 'Intel Core i5-1235U', marca: 'Intel', tipo: 'portatil', anio: 2022, nucleos: 10, hilos: 12, nucleosRendimiento: 2, indicePorNucleo: 93, indiceMultinucleo: 58, graficaIntegrada: 'irisxe', windows11: true },
      { id: 'i5-12450h', nombre: 'Intel Core i5-12450H', marca: 'Intel', tipo: 'portatil', anio: 2022, nucleos: 8, hilos: 12, nucleosRendimiento: 4, indicePorNucleo: 100, indiceMultinucleo: 74, graficaIntegrada: 'uhd-h', windows11: true },
      { id: 'ultra5-125h', nombre: 'Intel Core Ultra 5 125H', marca: 'Intel', tipo: 'portatil', anio: 2023, nucleos: 14, hilos: 18, nucleosRendimiento: 4, indicePorNucleo: 102, indiceMultinucleo: 92, graficaIntegrada: 'arc-mtl', windows11: true },
      { id: 'i5-13420h', nombre: 'Intel Core i5-13420H', marca: 'Intel', tipo: 'portatil', anio: 2023, nucleos: 8, hilos: 12, nucleosRendimiento: 4, indicePorNucleo: 103, indiceMultinucleo: 78, graficaIntegrada: 'uhd-h', windows11: true },
      { id: 'i7-12700h', nombre: 'Intel Core i7-12700H', marca: 'Intel', tipo: 'portatil', anio: 2022, nucleos: 14, hilos: 20, nucleosRendimiento: 6, indicePorNucleo: 107, indiceMultinucleo: 116, graficaIntegrada: 'irisxe', windows11: true },
      { id: 'ultra7-258v', nombre: 'Intel Core Ultra 7 258V', marca: 'Intel', tipo: 'portatil', anio: 2024, nucleos: 8, hilos: 8, nucleosRendimiento: 4, indicePorNucleo: 123, indiceMultinucleo: 88, graficaIntegrada: 'arc140v', windows11: true },
      { id: 'ultra5-338h', nombre: 'Intel Core Ultra 5 338H', marca: 'Intel', tipo: 'portatil', anio: 2026, nucleos: 12, hilos: 12, nucleosRendimiento: 4, indicePorNucleo: 123, indiceMultinucleo: 130, graficaIntegrada: 'arc-b390', windows11: true },
      { id: 'ultrax7-358h', nombre: 'Intel Core Ultra X7 358H', marca: 'Intel', tipo: 'portatil', anio: 2026, nucleos: 16, hilos: 16, nucleosRendimiento: 4, indicePorNucleo: 125, indiceMultinucleo: 156, graficaIntegrada: 'arc-b390', windows11: true },
      { id: 'i9-14900hx', nombre: 'Intel Core i9-14900HX', marca: 'Intel', tipo: 'portatil', anio: 2024, nucleos: 24, hilos: 32, nucleosRendimiento: 8, indicePorNucleo: 128, indiceMultinucleo: 202, graficaIntegrada: 'uhd770', windows11: true },
      { id: 'ultra7-255h', nombre: 'Intel Core Ultra 7 255H', marca: 'Intel', tipo: 'portatil', anio: 2025, nucleos: 16, hilos: 16, nucleosRendimiento: 6, indicePorNucleo: 132, indiceMultinucleo: 143, graficaIntegrada: 'arc-mtl', windows11: true }
    ],
    graficas: [
      { id: 'hd4600', nombre: 'Intel HD Graphics 4600', marca: 'Intel', tipo: 'integrada', anio: 2013, vramGB: null, indice: 1.3, trazadoRayos: false, nivelDirectX: 11.1, vulkan13: false, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.', estimado: 'passmark' },
      { id: 'uhd620', nombre: 'Intel UHD Graphics 620', marca: 'Intel', tipo: 'integrada', anio: 2017, vramGB: null, indice: 4.4, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'uhd630', nombre: 'Intel UHD Graphics 630', marca: 'Intel', tipo: 'integrada', anio: 2017, vramGB: null, indice: 4.8, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'r610m', nombre: 'AMD Radeon 610M (Ryzen 7000 / 9000)', marca: 'AMD', tipo: 'integrada', anio: 2022, vramGB: null, indice: 6, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'uhd770', nombre: 'Intel UHD Graphics 730 / 770', marca: 'Intel', tipo: 'integrada', anio: 2022, vramGB: null, indice: 8.6, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'uhd-h', nombre: 'Intel UHD Graphics (portátil serie H, 12.ª y 13.ª gen.)', marca: 'Intel', tipo: 'integrada', anio: 2020, vramGB: null, indice: 9.3, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'vega8', nombre: 'AMD Radeon Vega 7 / Vega 8', marca: 'AMD', tipo: 'integrada', anio: 2020, vramGB: null, indice: 13.6, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'irisxe', nombre: 'Intel Iris Xe Graphics', marca: 'Intel', tipo: 'integrada', anio: 2020, vramGB: null, indice: 13.8, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'intel-arl', nombre: 'Intel Graphics (Core Ultra 200S escritorio)', marca: 'Intel', tipo: 'integrada', anio: 2025, vramGB: null, indice: 22.2, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'r680m', nombre: 'AMD Radeon 660M / 680M', marca: 'AMD', tipo: 'integrada', anio: 2022, vramGB: null, indice: 26.8, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'r860m', nombre: 'AMD Radeon 860M', marca: 'AMD', tipo: 'integrada', anio: 2024, vramGB: null, indice: 29.9, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'r780m', nombre: 'AMD Radeon 760M / 780M', marca: 'AMD', tipo: 'integrada', anio: 2023, vramGB: null, indice: 32.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'arc-mtl', nombre: 'Intel Arc Graphics (Core Ultra 100H / 200H)', marca: 'Intel', tipo: 'integrada', anio: 2023, vramGB: null, indice: 38.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'r890m', nombre: 'AMD Radeon 860M / 890M', marca: 'AMD', tipo: 'integrada', anio: 2024, vramGB: null, indice: 39.9, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'arc140v', nombre: 'Intel Arc 140V', marca: 'Intel', tipo: 'integrada', anio: 2024, vramGB: null, indice: 47.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'arc-b390', nombre: 'Intel Arc B390 / B370', marca: 'Intel', tipo: 'integrada', anio: 2026, vramGB: null, indice: 77.3, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Usa parte de la RAM como memoria de video; rinde menos con un solo módulo de RAM.' },
      { id: 'gt1030', nombre: 'NVIDIA GeForce GT 1030', marca: 'NVIDIA', tipo: 'escritorio', anio: 2017, vramGB: 2, indice: 12.7, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true },
      { id: 'gtx1050ti', nombre: 'NVIDIA GeForce GTX 1050 Ti', marca: 'NVIDIA', tipo: 'escritorio', anio: 2016, vramGB: 4, indice: 26.9, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true },
      { id: 'gtx1650', nombre: 'NVIDIA GeForce GTX 1650', marca: 'NVIDIA', tipo: 'escritorio', anio: 2019, vramGB: 4, indice: 41.1, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true },
      { id: 'rx580', nombre: 'AMD Radeon RX 580 8 GB', marca: 'AMD', tipo: 'escritorio', anio: 2017, vramGB: 8, indice: 46.6, trazadoRayos: false, nivelDirectX: 12, vulkan13: true },
      { id: 'gtx1060', nombre: 'NVIDIA GeForce GTX 1060 6 GB', marca: 'NVIDIA', tipo: 'escritorio', anio: 2016, vramGB: 6, indice: 48.9, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true },
      { id: 'gtx1660s', nombre: 'NVIDIA GeForce GTX 1660 Super', marca: 'NVIDIA', tipo: 'escritorio', anio: 2019, vramGB: 6, indice: 69.5, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true },
      { id: 'rtx3050', nombre: 'NVIDIA GeForce RTX 3050 8 GB', marca: 'NVIDIA', tipo: 'escritorio', anio: 2022, vramGB: 8, indice: 71.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx2060', nombre: 'NVIDIA GeForce RTX 2060', marca: 'NVIDIA', tipo: 'escritorio', anio: 2019, vramGB: 6, indice: 90.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx6600', nombre: 'AMD Radeon RX 6600', marca: 'AMD', tipo: 'escritorio', anio: 2021, vramGB: 8, indice: 93, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx3060', nombre: 'NVIDIA GeForce RTX 3060 12 GB', marca: 'NVIDIA', tipo: 'escritorio', anio: 2021, vramGB: 12, indice: 100, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx7600', nombre: 'AMD Radeon RX 7600', marca: 'AMD', tipo: 'escritorio', anio: 2023, vramGB: 8, indice: 111, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5050', nombre: 'NVIDIA GeForce RTX 5050', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 8, indice: 116.2, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, estimado: 'tomshardware' },
      { id: 'rtx4060', nombre: 'NVIDIA GeForce RTX 4060', marca: 'NVIDIA', tipo: 'escritorio', anio: 2023, vramGB: 8, indice: 121.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx3060ti', nombre: 'NVIDIA GeForce RTX 3060 Ti', marca: 'NVIDIA', tipo: 'escritorio', anio: 2020, vramGB: 8, indice: 136.3, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'arc-a750', nombre: 'Intel Arc A750', marca: 'Intel', tipo: 'escritorio', anio: 2022, vramGB: 8, indice: 144.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx6700xt', nombre: 'AMD Radeon RX 6700 XT', marca: 'AMD', tipo: 'escritorio', anio: 2021, vramGB: 12, indice: 146.9, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx3070', nombre: 'NVIDIA GeForce RTX 3070', marca: 'NVIDIA', tipo: 'escritorio', anio: 2020, vramGB: 8, indice: 151.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx4060ti', nombre: 'NVIDIA GeForce RTX 4060 Ti 8 GB', marca: 'NVIDIA', tipo: 'escritorio', anio: 2023, vramGB: 8, indice: 155.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5060', nombre: 'NVIDIA GeForce RTX 5060', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 8, indice: 160.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'arc-b580', nombre: 'Intel Arc B580', marca: 'Intel', tipo: 'escritorio', anio: 2024, vramGB: 12, indice: 171.6, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5060ti', nombre: 'NVIDIA GeForce RTX 5060 Ti 16 GB', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 182.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx9060xt', nombre: 'AMD Radeon RX 9060 XT 16 GB', marca: 'AMD', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 189.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx3080', nombre: 'NVIDIA GeForce RTX 3080', marca: 'NVIDIA', tipo: 'escritorio', anio: 2020, vramGB: 10, indice: 204.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx4070', nombre: 'NVIDIA GeForce RTX 4070', marca: 'NVIDIA', tipo: 'escritorio', anio: 2023, vramGB: 12, indice: 207.8, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx7800xt', nombre: 'AMD Radeon RX 7800 XT', marca: 'AMD', tipo: 'escritorio', anio: 2023, vramGB: 16, indice: 230.3, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx4070s', nombre: 'NVIDIA GeForce RTX 4070 Super', marca: 'NVIDIA', tipo: 'escritorio', anio: 2024, vramGB: 12, indice: 244.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5070', nombre: 'NVIDIA GeForce RTX 5070', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 12, indice: 259.5, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx9070', nombre: 'AMD Radeon RX 9070', marca: 'AMD', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 312.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5070ti', nombre: 'NVIDIA GeForce RTX 5070 Ti', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 321.2, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx9070xt', nombre: 'AMD Radeon RX 9070 XT', marca: 'AMD', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 350, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rx7900xtx', nombre: 'AMD Radeon RX 7900 XTX', marca: 'AMD', tipo: 'escritorio', anio: 2022, vramGB: 24, indice: 369.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5080', nombre: 'NVIDIA GeForce RTX 5080', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 16, indice: 376.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx4090', nombre: 'NVIDIA GeForce RTX 4090', marca: 'NVIDIA', tipo: 'escritorio', anio: 2022, vramGB: 24, indice: 427.5, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx5090', nombre: 'NVIDIA GeForce RTX 5090', marca: 'NVIDIA', tipo: 'escritorio', anio: 2025, vramGB: 32, indice: 529.6, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true },
      { id: 'rtx2050m', nombre: 'NVIDIA GeForce RTX 2050 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2021, vramGB: 4, indice: 37.5, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'gtx1650m', nombre: 'NVIDIA GeForce GTX 1650 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2019, vramGB: 4, indice: 40.7, trazadoRayos: false, nivelDirectX: 12.1, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx3050m', nombre: 'NVIDIA GeForce RTX 3050 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2021, vramGB: 4, indice: 52.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx4050m', nombre: 'NVIDIA GeForce RTX 4050 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2023, vramGB: 6, indice: 94.7, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx3060m', nombre: 'NVIDIA GeForce RTX 3060 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2021, vramGB: 6, indice: 95.8, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx5050m', nombre: 'NVIDIA GeForce RTX 5050 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2025, vramGB: 8, indice: 104.2, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx4060m', nombre: 'NVIDIA GeForce RTX 4060 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2023, vramGB: 8, indice: 120.5, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx4070m', nombre: 'NVIDIA GeForce RTX 4070 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2023, vramGB: 8, indice: 139.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx5060m', nombre: 'NVIDIA GeForce RTX 5060 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2025, vramGB: 8, indice: 140.5, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx5070m', nombre: 'NVIDIA GeForce RTX 5070 (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2025, vramGB: 8, indice: 158.1, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' },
      { id: 'rtx5070tim', nombre: 'NVIDIA GeForce RTX 5070 Ti (portátil)', marca: 'NVIDIA', tipo: 'portatil', anio: 2025, vramGB: 12, indice: 198.4, trazadoRayos: true, nivelDirectX: 12.2, vulkan13: true, nota: 'Varía según el portátil.' }
    ],
    ram: {
      tamanosGB: [4, 8, 12, 16, 24, 32, 64],
      modulos: [1, 2]
    },
    almacenamiento: [
      { id: 'hdd', nombre: 'Disco duro (HDD)' },
      { id: 'ssd-sata', nombre: 'SSD SATA' },
      { id: 'nvme', nombre: 'SSD NVMe' }
    ],
    pantalla: {
      resoluciones: [
        { id: '720p', nombre: '720p (1280 × 720)', ancho: 1280, alto: 720 },
        { id: '1080p', nombre: '1080p (1920 × 1080)', ancho: 1920, alto: 1080 },
        { id: '1440p', nombre: '1440p (2560 × 1440)', ancho: 2560, alto: 1440 },
        { id: '4k', nombre: '4K (3840 × 2160)', ancho: 3840, alto: 2160 }
      ],
      frecuenciasHz: [60, 75, 144, 165, 240]
    },
    juegos: [
      {
        id: 'fortnite',
        nombre: 'Fortnite',
        competitivo: true,
        usaNucleos: 6,
        minimo: { procesador: 'Intel Core i3-3225', indicePorNucleo: 52, grafica: 'Intel HD 4000 o AMD Radeon Vega 8', indiceGrafica: 0.6, ramGB: 8 },
        recomendado: { procesador: 'Intel Core i5-7300U o AMD Ryzen 3 3300U', indicePorNucleo: 56, grafica: 'NVIDIA GTX 960 o AMD R9 280 (2 GB)', indiceGrafica: 26.8, ramGB: 16, vramGB: 2, ssd: 'nvme' },
        alto: { procesador: 'Intel Core i7-8700 o AMD Ryzen 7 3700X', indicePorNucleo: 81, grafica: 'NVIDIA RTX 3070 o AMD RX 6700 XT (8 GB)', indiceGrafica: 156.9, ramGB: 16, vramGB: 8, ssd: 'nvme', nombreNivel: 'Calidad épica' },
        fuente: 'epic'
      },
      {
        id: 'valorant',
        nombre: 'Valorant',
        competitivo: true,
        usaNucleos: 4,
        minimo: { procesador: 'Intel Core i3-540 o AMD Athlon 200GE', indicePorNucleo: 39, grafica: 'Intel HD 4000 o AMD Radeon R5 220', indiceGrafica: 0.2, ramGB: 4, vramGB: 1, fpsObjetivo: 30 },
        recomendado: { procesador: 'Intel Core i3-4150 o AMD Ryzen 3 1200', indicePorNucleo: 59, grafica: 'NVIDIA GT 730 o AMD Radeon R7 240', indiceGrafica: 1.9, ramGB: 4, vramGB: 1, fpsObjetivo: 60 },
        alto: { procesador: 'Intel Core i5-9400F o AMD Ryzen 5 2600X', indicePorNucleo: 73, grafica: 'NVIDIA GTX 1050 Ti, AMD R7 370 o Intel Arc A310', indiceGrafica: 19.9, ramGB: 4, vramGB: 1, fpsObjetivo: 144, nombreNivel: 'Alto rendimiento' },
        fuente: 'riot-valorant'
      },
      {
        id: 'lol',
        nombre: 'League of Legends',
        competitivo: true,
        usaNucleos: 4,
        minimo: { procesador: 'Intel Core i3-530 o AMD FX-4100', indicePorNucleo: 36, grafica: 'GeForce serie 400, AMD HD 6570 o Intel HD 4600', indiceGrafica: 1.1, ramGB: 2, vramGB: 1, directX: 11 },
        recomendado: { procesador: 'Intel Core i5-8250 o AMD Ryzen 3 1200', indicePorNucleo: 57, grafica: 'NVIDIA GTX 560, AMD HD 6950 o Intel UHD 630', indiceGrafica: 3.3, ramGB: 4, vramGB: 2, ssd: 'sata', directX: 11 },
        fuente: 'riot-lol'
      },
      {
        id: 'cs2',
        nombre: 'Counter-Strike 2',
        competitivo: true,
        usaNucleos: 6,
        minimo: { procesador: '4 hilos; Intel Core i5-750 o superior', indicePorNucleo: 38, grafica: 'Tarjeta de 1 GB compatible con DirectX 11', indiceGrafica: 11.9, ramGB: 8, vramGB: 1, hilos: 4, directX: 11, equivalenciaPropia: true },
        recomendado: null,
        fuente: 'steam-cs2'
      },
      {
        id: 'minecraft',
        nombre: 'Minecraft (Java Edition)',
        competitivo: false,
        usaNucleos: 4,
        minimo: { procesador: '4 núcleos; Intel Core i3-10100 o AMD Ryzen 3 3100', indicePorNucleo: 74, grafica: 'Compatible con Vulkan 1.3, 2 GB de VRAM (integrada con 12 GB de RAM)', indiceGrafica: 13.8, ramGB: 8, vramGB: 2, nucleos: 4, vulkan13: true, ramConIntegradaGB: 12, fpsObjetivo: 30, equivalenciaPropia: true },
        recomendado: { procesador: 'Intel Core i5-12400 o AMD Ryzen 5 5600', indicePorNucleo: 100, grafica: 'Gráfica con 6 GB de VRAM', indiceGrafica: 69.5, ramGB: 16, vramGB: 6, fpsObjetivo: 60, equivalenciaPropia: true },
        fuente: 'minecraft'
      },
      {
        id: 'roblox',
        nombre: 'Roblox',
        competitivo: false,
        usaNucleos: 4,
        minimo: { procesador: 'Procesador de 2005 o más nuevo, 1,6 GHz', indicePorNucleo: 36, grafica: 'Compatible con DirectX 10', indiceGrafica: 0.6, ramGB: 1, directX: 10, equivalenciaPropia: true },
        recomendado: null,
        fuente: 'roblox'
      },
      {
        id: 'gtav',
        nombre: 'GTA V (Enhanced)',
        competitivo: false,
        usaNucleos: 6,
        minimo: { procesador: 'Intel Core i7-4770 o AMD FX-9590', indicePorNucleo: 56, grafica: 'NVIDIA GTX 1630 o AMD RX 6400 (4 GB)', indiceGrafica: 23, ramGB: 8, vramGB: 4, ssd: 'sata' },
        recomendado: { procesador: 'Intel Core i5-9600K o AMD Ryzen 5 3600', indicePorNucleo: 79, grafica: 'NVIDIA RTX 3060 o AMD RX 6600 XT (8 GB)', indiceGrafica: 109.8, ramGB: 16, vramGB: 8, ssd: 'sata' },
        fuente: 'steam-gtav'
      },
      {
        id: 'warzone',
        nombre: 'Call of Duty: Warzone',
        competitivo: true,
        usaNucleos: 8,
        minimo: { procesador: 'Intel Core i3-6100, Core i5-2500K o AMD Ryzen 3 1200', indicePorNucleo: 52, grafica: 'NVIDIA GTX 960 o AMD RX 470', indiceGrafica: 31, ramGB: 8, directX: 12 },
        recomendado: { procesador: 'Intel Core i5-6600K, Core i7-4770 o AMD Ryzen 5 1400', indicePorNucleo: 58, grafica: 'NVIDIA GTX 1060 o AMD RX 580', indiceGrafica: 50.9, ramGB: 12, directX: 12 },
        fuente: 'steam-warzone'
      },
      {
        id: 'fc26',
        nombre: 'EA Sports FC 26',
        competitivo: false,
        usaNucleos: 6,
        minimo: { procesador: 'AMD Ryzen 5 1600 o Intel Core i5-6600K', indicePorNucleo: 63, grafica: 'AMD RX 570 o NVIDIA GTX 1050 Ti', indiceGrafica: 32.6, ramGB: 8, directX: 12 },
        recomendado: { procesador: 'AMD Ryzen 7 2700X o Intel Core i7-6700', indicePorNucleo: 70, grafica: 'AMD RX 5600 XT o NVIDIA GTX 1660', indiceGrafica: 75.1, ramGB: 12, directX: 12 },
        fuente: 'steam-fc26'
      },
      {
        id: 'apex',
        nombre: 'Apex Legends',
        competitivo: true,
        usaNucleos: 6,
        minimo: { procesador: 'AMD FX-4350 o Intel Core i3-6300', indicePorNucleo: 48, grafica: 'AMD HD 7790 (2 GB) o NVIDIA GTX 950', indiceGrafica: 11.9, ramGB: 6, vramGB: 2, directX: 12 },
        recomendado: { procesador: 'Ryzen 5 o equivalente', indicePorNucleo: 63, grafica: 'AMD R9 290 o NVIDIA GTX 970', indiceGrafica: 45.7, ramGB: 8, directX: 12 },
        fuente: 'steam-apex'
      },
      {
        id: 'cyberpunk',
        nombre: 'Cyberpunk 2077',
        competitivo: false,
        usaNucleos: 8,
        minimo: { procesador: 'Intel Core i7-6700 o AMD Ryzen 5 1600', indicePorNucleo: 63, grafica: 'NVIDIA GTX 1060 6 GB, AMD RX 580 8 GB o Intel Arc A380', indiceGrafica: 32.4, ramGB: 12, vramGB: 6, ssd: 'sata', directX: 12 },
        recomendado: { procesador: 'Intel Core i7-12700 o AMD Ryzen 7 7800X3D', indicePorNucleo: 116, grafica: 'NVIDIA RTX 2060 Super, AMD RX 5700 XT o Intel Arc A770', indiceGrafica: 91.6, ramGB: 16, vramGB: 8, ssd: 'sata', directX: 12 },
        fuente: 'steam-cyberpunk'
      },
      {
        id: 'rdr2',
        nombre: 'Red Dead Redemption 2',
        competitivo: false,
        usaNucleos: 8,
        minimo: { procesador: 'Intel Core i5-2500K o AMD FX-6300', indicePorNucleo: 46, grafica: 'NVIDIA GTX 770 (2 GB) o AMD R9 280 (3 GB)', indiceGrafica: 26.8, ramGB: 8, vramGB: 2 },
        recomendado: { procesador: 'Intel Core i7-4770K o AMD Ryzen 5 1500X', indicePorNucleo: 65, grafica: 'NVIDIA GTX 1060 6 GB o AMD RX 480 4 GB', indiceGrafica: 48.8, ramGB: 12, vramGB: 4 },
        fuente: 'steam-rdr2'
      }
    ],
    programas: [
      {
        id: 'office',
        nombre: 'Office y navegador',
        version: 'Microsoft 365',
        piezaClave: 'ram',
        render: false,
        minimo: { texto: '2 núcleos a 1,6 GHz, 4 GB de RAM, gráfica con DirectX 10', ramGB: 4, nucleos: 2 },
        recomendado: { texto: 'Nuestra recomendación: 8 GB de RAM y SSD', ramGB: 8, equivalenciaPropia: true },
        exige: { windows64: false },
        fuente: 'microsoft365',
        ficha: 'productos/office.html'
      },
      {
        id: 'autocad',
        nombre: 'AutoCAD',
        version: '2027',
        piezaClave: 'cpuPorNucleo',
        render: false,
        minimo: { texto: '2,5–2,9 GHz y 8 hilos; 16 GB de RAM; gráfica de 2 GB con DirectX 11', ramGB: 16, vramGB: 2, hilos: 8, indicePorNucleo: 57, equivalenciaPropia: true },
        recomendado: { texto: '3 GHz base y 4 GHz turbo; 32 GB de RAM; gráfica de 8 GB con DirectX 12', ramGB: 32, vramGB: 8, indicePorNucleo: 107, equivalenciaPropia: true },
        pesado: { texto: 'Nubes de puntos y 3D grande: 32 GB o más y 12 GB de VRAM', ramGB: 32, vramGB: 12 },
        exige: { windows64: true },
        fuente: 'autocad',
        ficha: 'productos/autocad.html'
      },
      {
        id: 'revit',
        nombre: 'Revit',
        version: '2027',
        piezaClave: 'cpuPorNucleo',
        render: false,
        minimo: { texto: '2 GHz o más; 16 GB de RAM; DirectX 11 con 4 GB de VRAM', ramGB: 16, vramGB: 4, indicePorNucleo: 57, equivalenciaPropia: true },
        recomendado: { texto: 'El mayor reloj por núcleo posible; 32 GB de RAM; 6 GB de VRAM', ramGB: 32, vramGB: 6, indicePorNucleo: 107, equivalenciaPropia: true },
        pesado: { texto: 'Nivel «Performance»: 64 GB de RAM y 8 GB de VRAM', ramGB: 64, vramGB: 8 },
        exige: { windows64: true, windows11: true },
        fuente: 'revit',
        ficha: 'productos/revit.html'
      },
      {
        id: 'civil3d',
        nombre: 'Civil 3D',
        version: '2027',
        piezaClave: 'cpuPorNucleo',
        render: false,
        minimo: { texto: '2,5–2,9 GHz; 16 GB de RAM; gráfica de 2 GB con DirectX 11', ramGB: 16, vramGB: 2, indicePorNucleo: 57, equivalenciaPropia: true },
        recomendado: { texto: '3 GHz base y 4 GHz turbo; 32 GB de RAM; gráfica de 8 GB con DirectX 12', ramGB: 32, vramGB: 8, indicePorNucleo: 107, equivalenciaPropia: true },
        pesado: { texto: 'Proyectos grandes y 4K: 12 GB de VRAM o más', ramGB: 32, vramGB: 12 },
        exige: { windows64: true, windows11: true },
        fuente: 'civil3d',
        ficha: 'productos/civil3d.html'
      },
      {
        id: 'sketchup',
        nombre: 'SketchUp',
        version: '2026',
        piezaClave: 'cpuPorNucleo',
        render: false,
        minimo: { texto: '2 GHz o más; 8 GB de RAM; OpenGL 3.1 o DirectX 12', ramGB: 8, indicePorNucleo: 53, equivalenciaPropia: true },
        recomendado: { texto: 'Materiales realistas (PBR): gráfica moderna con 8 GB de VRAM', ramGB: 16, vramGB: 8, indicePorNucleo: 107, equivalenciaPropia: true },
        exige: { windows64: true },
        fuente: 'sketchup',
        ficha: 'productos/sketchup.html'
      },
      {
        id: 'lumion',
        nombre: 'Lumion',
        version: '2026',
        piezaClave: 'grafica',
        render: true,
        minimo: { texto: 'G3D Mark 8.000 y 6 GB de VRAM; CPU de un hilo 2.200; 16 GB de RAM', ramGB: 16, vramGB: 6, indiceGrafica: 44.7, indicePorNucleo: 68 },
        recomendado: { texto: 'G3D Mark 14.000 y 10 GB de VRAM; CPU de un hilo 2.600; 32 GB de RAM', ramGB: 32, vramGB: 10, indiceGrafica: 97.4, indicePorNucleo: 80 },
        pesado: { texto: 'Nivel alto: G3D Mark 22.000, 16 GB de VRAM, CPU 3.000, 64 GB de RAM', ramGB: 64, vramGB: 16, indiceGrafica: 182.8, indicePorNucleo: 92 },
        exige: { windows64: true, graficaDedicada: true },
        fuente: 'lumion',
        ficha: 'productos/lumion.html'
      },
      {
        id: 'enscape',
        nombre: 'Enscape',
        version: '4',
        piezaClave: 'grafica',
        render: true,
        minimo: { texto: 'Gráfica con 4 GB de VRAM y Vulkan 1.2 (GTX 10, RX 5000, Arc A310 o más nuevas)', vramGB: 4, indiceGrafica: 26.9, equivalenciaPropia: true },
        recomendado: { texto: '8 GB de VRAM (por ejemplo RTX 3070 Ti o RX 6800)', vramGB: 8, indiceGrafica: 183.3 },
        pesado: { texto: 'Realidad virtual: 12 GB de VRAM (por ejemplo RTX 4070 Ti o RX 7900 XT)', vramGB: 12, indiceGrafica: 270.3 },
        exige: { windows64: true },
        fuente: 'enscape',
        ficha: 'productos/enscape.html',
        nota: 'Corre dentro de Revit, SketchUp u otro programa: la RAM y el procesador son los de ese programa.'
      },
      {
        id: '3dsmax',
        nombre: '3ds Max',
        version: '2027',
        piezaClave: 'cpuMultinucleo',
        render: true,
        minimo: { texto: 'Procesador de 64 bits multinúcleo; 4 GB de RAM (8 GB recomendados)', ramGB: 8, indiceMultinucleo: 27, equivalenciaPropia: true },
        recomendado: { texto: 'Nuestra recomendación: 8 núcleos, 32 GB de RAM y 8 GB de VRAM', ramGB: 32, vramGB: 8, nucleos: 8, indiceMultinucleo: 123, equivalenciaPropia: true },
        exige: { windows64: true, windows11: true },
        fuente: '3dsmax',
        ficha: 'productos/3dsmax.html'
      },
      {
        id: 'photoshop',
        nombre: 'Photoshop',
        version: '2026 (28.x)',
        piezaClave: 'ram',
        render: false,
        minimo: { texto: 'Multinúcleo con AVX2; 8 GB de RAM; 1,5 GB de VRAM', ramGB: 8, vramGB: 1.5 },
        recomendado: { texto: '16 GB de RAM o más; 2 GB de VRAM (4 GB en pantallas 4K)', ramGB: 16, vramGB: 2 },
        exige: { windows64: true },
        fuente: 'photoshop',
        ficha: 'productos/photoshop.html'
      },
      {
        id: 'premiere',
        nombre: 'Premiere Pro',
        version: '2026',
        piezaClave: 'cpuMultinucleo',
        render: true,
        minimo: { texto: 'Intel de 6.ª gen. o Ryzen 1000 con AVX2; 8 GB de RAM; 4 GB de VRAM', ramGB: 8, vramGB: 4, anioProcesador: 2015 },
        recomendado: { texto: 'Intel de 11.ª gen. o Ryzen 3000; 16 GB (HD) o 32 GB (4K); 8 GB de VRAM', ramGB: 16, vramGB: 8, anioProcesador: 2019 },
        pesado: { texto: 'Video 4K o más: 32 GB de RAM y 8 GB de VRAM', ramGB: 32, vramGB: 8 },
        exige: { windows64: true },
        fuente: 'premiere',
        ficha: 'productos/premiere.html'
      },
      {
        id: 'aftereffects',
        nombre: 'After Effects',
        version: '2026 (27.0)',
        piezaClave: 'ram',
        render: true,
        minimo: { texto: 'Intel de 6.ª gen. o Ryzen 1000 con AVX2; 16 GB de RAM; 4 GB de VRAM', ramGB: 16, vramGB: 4, anioProcesador: 2015 },
        recomendado: { texto: 'Intel de 11.ª gen. o Ryzen 3000; 32 GB para 4K; 8 GB de VRAM', ramGB: 32, vramGB: 8, anioProcesador: 2019 },
        exige: { windows64: true },
        fuente: 'aftereffects',
        ficha: 'productos/aftereffects.html'
      },
      {
        id: 'davinci',
        nombre: 'DaVinci Resolve',
        version: '20',
        piezaClave: 'grafica',
        render: true,
        minimo: { texto: '16 GB de RAM; gráfica integrada o dedicada con 4 GB de VRAM (OpenCL 1.2 o CUDA)', ramGB: 16, vramGB: 4 },
        recomendado: { texto: 'Con Fusion: 32 GB de RAM', ramGB: 32, vramGB: 8, equivalenciaPropia: true },
        exige: { windows64: true },
        fuente: 'davinci',
        ficha: null
      },
      {
        id: 'blender',
        nombre: 'Blender',
        version: '5',
        piezaClave: 'grafica',
        render: true,
        minimo: { texto: '4 núcleos con SSE4.2; 8 GB de RAM; 2 GB de VRAM con Vulkan 1.3', ramGB: 8, vramGB: 2, nucleos: 4, vulkan13: true },
        recomendado: { texto: '8 núcleos; 32 GB de RAM; 8 GB de VRAM', ramGB: 32, vramGB: 8, nucleos: 8 },
        exige: { windows64: true, vulkan13: true },
        fuente: 'blender',
        ficha: null
      }
    ],
    equiposEjemplo: [
      { id: 'oficina', nombre: 'Oficina básica', tipo: 'escritorio', procesador: 'i3-10100', grafica: 'uhd630', ramGB: 8, modulos: 1, almacenamiento: 'ssd-sata', pantalla: '1080p', hz: 60 },
      { id: 'portatil-oficina', nombre: 'Portátil de oficina', tipo: 'portatil', procesador: 'i5-1235u', grafica: 'irisxe', ramGB: 8, modulos: 1, almacenamiento: 'nvme', pantalla: '1080p', hz: 60 },
      { id: 'gamer-entrada', nombre: 'PC gamer de entrada', tipo: 'escritorio', procesador: 'r5-5500', grafica: 'rx6600', ramGB: 16, modulos: 2, almacenamiento: 'ssd-sata', pantalla: '1080p', hz: 75 },
      { id: 'gamer-medio', nombre: 'PC gamer medio', tipo: 'escritorio', procesador: 'r5-7600', grafica: 'rtx5060', ramGB: 16, modulos: 2, almacenamiento: 'nvme', pantalla: '1080p', hz: 165 },
      { id: 'estacion-arq', nombre: 'Estación para Revit y Lumion', tipo: 'escritorio', procesador: 'ultra7-265k', grafica: 'rtx5070ti', ramGB: 64, modulos: 2, almacenamiento: 'nvme', pantalla: '4k', hz: 60 },
      { id: 'tope', nombre: 'Tope de gama', tipo: 'escritorio', procesador: 'r7-9850x3d', grafica: 'rtx5090', ramGB: 64, modulos: 2, almacenamiento: 'nvme', pantalla: '4k', hz: 144 }
    ],
    perfiles: { nota: 'Valores de referencia usados para los índices (fuente y fecha arriba).', PERFIL_CPU_1: 3254, PERFIL_CPU_N: 21489, PERFIL_GPU: 8578 },
    modeloJuegos: {
      nota: 'Ajustado con FPS publicados por Notebookcheck (listas del 12 de diciembre de 2026). k = FPS de una gráfica de índice 100 en 1080p por calidad; a = cuánto crecen los FPS con el índice; cpu = FPS que permite un procesador de índice por núcleo 100; resolucion = FPS relativos a 1080p.',
      arcDedicada: 0.75,
      arcIntegrada: 0.75,
      juegos: {
        cs2: {
          a: { baja: 0.674, media: 0.727, alta: 0.926, ultra: 0.979 },
          k: { baja: 203.5, media: 180.3, alta: 139.9, ultra: 112 },
          cpu: 263,
          resolucion: { '720p': 1.53, '1080p': 1, '1440p': 0.74, '4k': 0.38 },
          fuente: 'notebookcheck',
          puntos: 75
        },
        cyberpunk: {
          a: { baja: 0.943, media: 0.951, alta: 0.981, ultra: 0.944 },
          k: { baja: 103.5, media: 85.8, alta: 72.7, ultra: 61.3 },
          cpu: 198,
          resolucion: { '720p': 1.91, '1080p': 1, '1440p': 0.63, '4k': 0.28 },
          fuente: 'notebookcheck',
          puntos: 145
        },
        valorant: {
          a: { baja: 0.553, media: 0.553, alta: 0.553, ultra: 0.553 },
          k: { baja: 361.1, media: 262.6, alta: 249.2, ultra: 249.2 },
          cpu: 535,
          resolucion: { '720p': 1.15, '1080p': 1, '1440p': 0.91, '4k': 0.53 },
          fuente: 'notebookcheck',
          puntos: 22
        },
        rdr2: {
          a: { baja: 0.881, media: 0.881, alta: 0.881, ultra: 0.881 },
          k: { baja: 214.5, media: 107.2, alta: 74.9, ultra: 50.5 },
          cpu: 119,
          resolucion: { '720p': 1.34, '1080p': 1, '1440p': 0.81, '4k': 0.54 },
          fuente: 'notebookcheck',
          puntos: 40
        },
        apex: {
          a: { baja: 0.935, media: 0.935, alta: 0.935, ultra: 0.935 },
          k: { baja: 502.9, media: 208.2, alta: 165.7, ultra: 157.4 },
          cpu: 137,
          resolucion: { '720p': 1.66, '1080p': 1, '1440p': 0.7, '4k': 0.38 },
          fuente: 'notebookcheck',
          puntos: 28
        },
        fortnite: {
          a: { baja: 0.801, media: 0.801, alta: 0.801, ultra: 0.801 },
          k: { baja: 457.9, media: 243.1, alta: 162.2, ultra: 135 },
          cpu: 243,
          resolucion: { '720p': 1.59, '1080p': 1, '1440p': 0.72, '4k': 0.29 },
          fuente: 'notebookcheck',
          puntos: 21
        },
        gtav: {
          a: { baja: 0.908, media: 0.908, alta: 0.953, ultra: 1.02 },
          k: { baja: 536, media: 485.5, alta: 170.8, ultra: 88.5 },
          cpu: 156,
          resolucion: { '720p': 1.46, '1080p': 1, '1440p': 0.76, '4k': 0.74 },
          fuente: 'notebookcheck',
          puntos: 76
        },
        lol: {
          a: { baja: 0.901, media: 0.901, alta: 0.901, ultra: 0.901 },
          k: { baja: 3427.6, media: 2930.4, alta: 1720.1, ultra: 1601.2 },
          cpu: 400,
          resolucion: { '720p': 1.59, '1080p': 1, '1440p': 0.72, '4k': 0.38 },
          fuente: 'notebookcheck y propia',
          puntos: 2,
          nota: 'Una sola medición publicada (Intel UHD 630); un procesador de índice 100 permite unos 400 FPS.'
        },
        fc26: {
          a: { baja: 0.819, media: 0.819, alta: 0.819, ultra: 0.819 },
          k: { baja: 191.3, media: 147.9, alta: 110.1, ultra: 102.2 },
          cpu: 161,
          resolucion: { '720p': 1.32, '1080p': 1, '1440p': 0.82, '4k': 0.45 },
          fuente: 'notebookcheck',
          puntos: 20
        },
        warzone: {
          a: { baja: 0.859, media: 0.844, alta: 0.822, ultra: 1.035 },
          k: { baja: 130.3, media: 114.8, alta: 85.3, ultra: 25.3 },
          cpu: 275,
          resolucion: { '720p': 1.77, '1080p': 1, '1440p': 0.67, '4k': 0.38 },
          fuente: 'notebookcheck',
          puntos: 86
        },
        minecraft: {
          a: { baja: 0.901, media: 0.901, alta: 0.901, ultra: 0.901 },
          k: { baja: 166, media: 141.9, alta: 83.3, ultra: 45.5 },
          cpu: 250,
          resolucion: { '720p': 1.59, '1080p': 1, '1440p': 0.72, '4k': 0.38 },
          fuente: 'propia',
          nota: 'Sin FPS publicados comparables: la gráfica recomendada por Mojang da 60 FPS en calidad alta.',
          puntos: 0
        },
        roblox: {
          a: { baja: 0.901, media: 0.901, alta: 0.901, ultra: 0.901 },
          k: { baja: 1002, media: 856.7, alta: 502.9, ultra: 274.8 },
          cpu: 240,
          resolucion: { '720p': 1.59, '1080p': 1, '1440p': 0.72, '4k': 0.38 },
          fuente: 'propia',
          nota: 'Sin FPS publicados comparables: Intel UHD 620 da unos 60 FPS en calidad baja; el juego llega hasta 240 FPS.',
          puntos: 0
        }
      }
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATOS;
  } else {
    raiz.BeeSimDatos = DATOS;
  }
})(typeof window !== 'undefined' ? window : this);
