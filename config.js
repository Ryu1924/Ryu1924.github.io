/* Conexión de BeeSystems con la hoja de clientes (Mi cuenta y Referidos).
   La página le pregunta a un programa de Google unido a la hoja; ese programa
   entrega a cada cliente solo lo suyo. La hoja es privada y su enlace NUNCA va aquí. */
(function () {
  /* Dirección del programa: la que termina en /exec */
  var DIRECCION = "https://script.google.com/macros/s/AKfycbxqOal4A_CU2Gym1F-VIBBNUWGpGAltFdJcU3wwhHRV5T9a-qZfpvoauJEDoCNyfw0-/exec";
  var CLAVE = "bee_sesion", memoria = null;

  function leer() { try { return localStorage.getItem(CLAVE) || memoria; } catch (e) { return memoria; } }
  function guardar(s) {
    memoria = s;
    try { if (s) localStorage.setItem(CLAVE, s); else localStorage.removeItem(CLAVE); } catch (e) {}
  }
  function error(mensaje, tipo) { var e = new Error(mensaje); e.tipo = tipo || ""; return e; }

  async function pedir(accion, datos) {
    if (!DIRECCION) throw error("No se pudo conectar. Escríbenos por WhatsApp.", "red");
    var corte = new AbortController(), reloj = setTimeout(function () { corte.abort(); }, 40000), r;
    try {
      var resp = await fetch(DIRECCION, {
        method: "POST", credentials: "omit", signal: corte.signal,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ accion: accion }, datos))
      });
      r = await resp.json();
    } catch (e) {
      throw error("No se pudo conectar. Revisa tu internet e inténtalo de nuevo.", "red");
    } finally { clearTimeout(reloj); }
    if (!r || !r.ok) {
      if (r && r.tipo === "sesion") guardar(null);
      throw error((r && r.error) || "Ocurrió un error. Inténtalo de nuevo.", r && r.tipo);
    }
    return r;
  }

  window.beeCuenta = {
    haySesion: function () { return !!leer(); },
    /* d = { modo: "crear" o "entrar", correo, nombre, ref } */
    pedirCodigo: function (d) { return pedir("pedirCodigo", d); },
    entrar: async function (correo, codigo) { guardar((await pedir("entrar", { correo: correo, codigo: codigo })).sesion); },
    datos: function () { return pedir("cuenta", { sesion: leer() }); },
    salir: function () { guardar(null); },
    /* Avisa cuando la sesión se abre o se cierra en otra pestaña */
    alCambiar: function (f) { window.addEventListener("storage", function (e) { if (e.key === CLAVE || e.key === null) { memoria = null; f(); } }); }
  };
})();
