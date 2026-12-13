/* Conexión de BeeSystems con Supabase (Mi cuenta, Referidos y Admin).
   Aquí va SOLO la clave pública («publishable»): está hecha para ir dentro de la página.
   Los datos los protegen las reglas de la base de datos (RLS), no esta clave.
   NUNCA pongas aquí la clave secreta (sb_secret_…) ni la «service_role». */
(function () {
  var SB_URL = "https://bnyddejacvbakjnfpazu.supabase.co";
  var SB_KEY = "sb_publishable_LJ7uBqwk-tQD-4Jug9dNDg_FYMINA9I";
  var client = null;
  /* Crea la conexión una sola vez; si la librería de Supabase no cargó, devuelve null
     y la página muestra «No se pudo conectar». */
  window.beeClient = function () {
    if (client) return client;
    if (!window.supabase || !window.supabase.createClient) return null;
    client = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return client;
  };
})();
