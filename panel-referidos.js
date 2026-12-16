/* Panel de referidos: lo usan «Mi cuenta» y «Referidos», para que siempre muestren lo mismo.
   Recibe los datos que entrega beeCuenta.datos() (config.js) y devuelve el HTML. */
(function () {
  var money = function (n) { return "$" + Math.round(n).toLocaleString("es-CO") + " COP"; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fdate = function (f) { return f ? new Date(f + "T12:00:00").toLocaleDateString("es-CO") : "—"; };

  window.beePanelReferidos = function (d) {
    var refs = d.referidos, com = d.comision, code = d.cliente.codigo;
    var tot = refs.reduce(function (a, x) { return a + x.primero; }, 0);
    var link = new URL("index.html?ref=" + encodeURIComponent(code), location.href).href;
    var share = "https://wa.me/?text=" + encodeURIComponent("Te recomiendo BeeSystems, soporte remoto para Windows con descuento. Crea tu cuenta con mi código " + code + ": " + link);
    var tbl = refs.length ? '<div class="tbl"><table><thead><tr><th>Referido</th><th>Desde</th><th class="r">Primer servicio</th><th class="r">Tu comisión</th></tr></thead><tbody>' + refs.map(function (x) { return "<tr><td>" + esc(x.nombre) + "</td><td>" + fdate(x.desde) + '</td><td class="r">' + (x.primero ? money(x.primero) : "—") + '</td><td class="r"><b>' + money(x.comision) + "</b></td></tr>"; }).join("") + "</tbody></table></div>"
      : '<p class="empty">Todavía no tienes referidos. Comparte tu enlace para empezar a ganar.</p>';
    return '<div class="stats"><div class="st"><span>Referidos</span><b>' + refs.length + '</b></div><div class="st"><span>Primeros servicios de tus referidos</span><b>' + money(tot) + '</b></div><div class="st hl"><span>Tu comisión acumulada (20%)</span><b>' + money(com.ganada) + '</b><small style="display:block;color:#ecdcbc;font-size:.85rem;margin-top:2px">Pagada: ' + money(com.pagada) + " · Pendiente: " + money(com.pendiente) + "</small></div></div>" +
      '<div class="box"><h3>Tu enlace de referido</h3><p>Tu código: <span class="code">' + esc(code) + '</span></p><div class="crow"><input id="refLink" readonly value="' + esc(link) + '" aria-label="Tu enlace de referido"><button type="button" class="btn" data-ref-copiar>Copiar</button><a class="btn wa" href="' + share + '" target="_blank" rel="noopener"><svg class="i"><use href="#wa"/></svg>Compartir</a></div></div>' +
      '<div class="box"><h3>Mis referidos</h3>' + tbl + '<p class="fine">Tu comisión es el 20% del primer servicio de cada referido, con un tope de $40.000 COP. Ver <a href="politicas.html#referidos">políticas</a>.</p></div>';
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ref-copiar]"); if (!b) return;
    var inp = document.getElementById("refLink"); inp.select();
    (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).catch(function () { document.execCommand("copy"); });
    b.textContent = "¡Copiado!"; setTimeout(function () { b.textContent = "Copiar"; }, 1600);
  });
})();
