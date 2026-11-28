// BLACK FRIDAY 2026 (27 al 29 de noviembre). Precio oferta en los productos de la lista.
// Se apaga solo el lunes 30-11-2026 a las 00:00 (hora de Chile) y todo vuelve al precio normal.
// Para agregar un producto: sumar su nombre de la dirección (lo que va después de /producto/) y el % de descuento.
// Para sacarlo antes: borrar este bloque completo, hasta "FIN BLACK FRIDAY".
(function(){
  var OFERTAS = {
    'chaleco-de-lana-rita': 40,
    'bermuda-de-jeans-posillipo': 20,
    'enterito-de-jeans-spinne': 25,
    'jeans-hamal': 20,
    'pantalon-de-buzo-marble': 40,
    'vestido-canguro-terrano': 40,
    'blusa-de-encaje-torrone': 40,
    'chaqueta-de-jeans-belle': 20,
    'chaqueta-militar-casperino': 40,
    'chaqueta-de-lino-marvel': 30,
    'blazer-santa-trinita': 20,
    'chaleco-sangiovese': 40,
    'chaqueta-kimono-chilled': 20,
    'jardinera-de-jeans-materdei': 20,
    'vestido-largo-monclaire': 10,
    'pantalon-vintage-ventura': 30,
    'pantalon-militar-fiffidi': 30,
    'jeans-pescador-larch': 10
  };
  if (Date.now() >= Date.parse('2026-11-30T00:00:00-03:00')) return;
  var plata = function(n){ return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var rebajar = function(p, d){ return Math.round(p * (100 - d) / 1000) * 10; };
  var limpio = function(h){ return (h || '').replace(/\.html$|\/$/, ''); };
  var css = document.createElement('style');
  css.textContent =
    '.ficha .precio s,.precio-grande s{color:var(--texto-2);font-weight:400;margin-right:.4em}' +
    '.precio-black{color:#0e0e0e;font-weight:700}' +
    '.ficha-foto{position:relative}' +
    '.sello-black{position:absolute;left:10px;top:10px;z-index:2;background:#0e0e0e;color:#d4a92a;font:600 12px/1 Oswald,"Arial Narrow",sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:7px 9px}' +
    '.rotulo-black{display:inline-block;width:fit-content;justify-self:start;align-self:flex-start;background:#0e0e0e;color:#d4a92a;font:600 13px/1 Oswald,"Arial Narrow",sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:7px 10px;margin:0 0 6px}';
  document.head.appendChild(css);

  // tarjetas de producto (inicio, Todo, "también te puede gustar")
  document.querySelectorAll('a.ficha').forEach(function(f){
    var d = OFERTAS[limpio((f.getAttribute('href') || '').split('/producto/')[1])];
    var antes = +f.dataset.precio;
    if (!d || !antes) return;
    var ahora = rebajar(antes, d);
    f.dataset.precio = ahora;
    var pr = f.querySelector('.precio');
    if (pr) pr.innerHTML = '<s>' + plata(antes) + '</s><span class="precio-black">' + plata(ahora) + '</span>';
    var foto = f.querySelector('.ficha-foto');
    if (foto) foto.insertAdjacentHTML('beforeend', '<span class="sello-black">Black −' + d + '%</span>');
  });

  // página del producto
  var d = OFERTAS[limpio(location.pathname.split('/producto/')[1])];
  var grande = document.querySelector('.precio-grande');
  if (!d || !grande) return;
  var nodo = Array.prototype.filter.call(grande.childNodes, function(n){ return n.nodeType === 3 && /\d/.test(n.nodeValue); })[0];
  if (!nodo) return;
  var antes = +nodo.nodeValue.replace(/\D/g, '');
  var ahora = rebajar(antes, d);
  var span = document.createElement('span');
  span.innerHTML = '<s>' + plata(antes) + '</s><span class="precio-black">' + plata(ahora) + '</span>';
  grande.replaceChild(span, nodo);
  grande.insertAdjacentHTML('beforebegin', '<p class="rotulo-black">Black Friday · ' + d + '% dcto</p>');
  var pedir = document.getElementById('pedir');
  if (pedir && pedir.dataset.base) {
    pedir.dataset.base = pedir.dataset.base.replace(plata(antes), plata(ahora) + ' (precio Black Friday)');
    var t = document.querySelector('#form-compra input[name=talla]:checked');
    var texto = pedir.dataset.base + (t ? ' Talla: ' + (t.value === 'TU' ? 'única' : t.value) + '.' : '');
    pedir.href = pedir.href.split('?')[0] + '?text=' + encodeURIComponent(texto);
  }
})();
// FIN BLACK FRIDAY

// Mejoras con JavaScript. Todo el contenido funciona sin él.
(function(){
  document.documentElement.classList.add('js');
  // menú móvil: se cierra al elegir algo, al cambiar de sección o al tocar fuera
  var menu = document.querySelector('.menu');
  if (menu) {
    document.querySelectorAll('.nav a').forEach(function(a){ a.addEventListener('click', function(){ menu.open = false; }); });
    window.addEventListener('hashchange', function(){ menu.open = false; });
    document.addEventListener('click', function(ev){ if (menu.open && !menu.contains(ev.target) && !ev.target.closest('.nav')) menu.open = false; });
    window.addEventListener('pageshow', function(){ menu.open = false; });
  }
  // imágenes diferidas: fundido al cargar
  document.querySelectorAll('img[loading=lazy]').forEach(function(img){
    if (img.complete) { img.classList.add('cargada'); return; }
    img.addEventListener('load', function(){ img.classList.add('cargada'); }, {once:true});
    img.addEventListener('error', function(){ img.classList.add('cargada'); }, {once:true});
  });
  var bolsa = 0;
  try { bolsa = parseInt(localStorage.getItem('bolsa') || '0', 10) || 0; } catch (e) {}
  var cuenta = document.getElementById('bolsa-cuenta');
  function pintarBolsa(){ if (cuenta) { cuenta.textContent = bolsa; cuenta.hidden = bolsa === 0; } }
  pintarBolsa();

  // boletín
  // Los correos se guardan en una planilla de Google (ver programa/boletin-google-sheets.gs).
  var DESTINO_BOLETIN = '';
  var f = document.getElementById('form-boletin');
  if (f) f.addEventListener('submit', function(e){
    e.preventDefault();
    var listo = function(){ document.getElementById('gracias').hidden = false; f.hidden = true; };
    if (DESTINO_BOLETIN.indexOf('https://') !== 0) { listo(); return; }
    var boton = f.querySelector('button[type=submit]');
    if (boton) boton.disabled = true;
    var datos = new URLSearchParams({ correo: f.correo.value.trim(), pagina: location.pathname });
    fetch(DESTINO_BOLETIN, { method: 'POST', mode: 'no-cors', body: datos }).then(listo, function(){
      if (boton) boton.disabled = false;
      alert('No pudimos guardar tu correo. Intenta de nuevo o escríbenos por WhatsApp.');
    });
  });

  // ficha: color cambia la foto, agregar a la bolsa
  var compra = document.getElementById('form-compra');
  if (compra) {
    compra.querySelectorAll('input[name=color]').forEach(function(r){
      r.addEventListener('change', function(){
        document.getElementById('color-nombre').textContent = r.value;
        var fig = document.getElementById(r.dataset.foto);
        if (fig) fig.scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});
      });
    });
    var pedir = document.getElementById('pedir');
    if (pedir) {
      var alCambiar = function(){
        var t = compra.querySelector('input[name=talla]:checked');
        var texto = pedir.dataset.base + (t ? ' Talla: ' + (t.value === 'TU' ? 'única' : t.value) + '.' : '');
        pedir.href = pedir.href.split('?')[0] + '?text=' + encodeURIComponent(texto);
      };
      compra.querySelectorAll('input[name=talla]').forEach(function(r){ r.addEventListener('change', alCambiar); });
    }
    compra.addEventListener('submit', function(e){
      e.preventDefault();
      if (pedir) return;
      var talla = compra.querySelector('input[name=talla]:checked');
      if (!talla) { compra.querySelector('input[name=talla]').focus(); return; }
      bolsa += 1; try { localStorage.setItem('bolsa', String(bolsa)); } catch (err) {}
      pintarBolsa();
      var icono = document.getElementById('bolsa');
      if (icono) { icono.classList.remove('rebote'); void icono.offsetWidth; icono.classList.add('rebote'); }
      var viejo = document.querySelector('.aviso-carrito'); if (viejo) viejo.remove();
      var c = compra.querySelector('input[name=color]:checked'), color = c ? c.value : '';
      var aviso = document.createElement('div');
      aviso.className = 'aviso-carrito'; aviso.setAttribute('role', 'status');
      aviso.innerHTML = 'Agregado: ' + (talla.value === 'TU' ? 'talla única' : 'talla ' + talla.value) + (color ? ', ' + color.toLowerCase() : '') + '. <a href="#">Ver la bolsa</a>';
      document.body.appendChild(aviso);
      setTimeout(function(){ aviso.classList.add('irse'); setTimeout(function(){ aviso.remove(); }, 400); }, 4000);
    });

    // galería: lupa que sigue al cursor (escritorio) y lightbox al hacer clic
    var luz = document.getElementById('luz'), luzImg = document.getElementById('luz-img');
    document.querySelectorAll('.galeria figure').forEach(function(fig){
      var img = fig.querySelector('img');
      fig.addEventListener('mousemove', function(ev){
        if (!window.matchMedia('(hover:hover) and (min-width:900px)').matches) return;
        var r = fig.getBoundingClientRect();
        img.style.transformOrigin = ((ev.clientX - r.left) / r.width * 100) + '% ' + ((ev.clientY - r.top) / r.height * 100) + '%';
        fig.classList.add('lupa');
      });
      fig.addEventListener('mouseleave', function(){ fig.classList.remove('lupa'); img.style.transformOrigin = ''; });
      fig.addEventListener('click', function(){
        if (!luz || typeof luz.showModal !== 'function') return;
        luzImg.src = img.currentSrc || img.src; luzImg.alt = img.alt; luz.showModal();
      });
    });
    if (luz) {
      document.getElementById('luz-cerrar').addEventListener('click', function(){ luz.close(); });
      luz.addEventListener('click', function(ev){ if (ev.target === luz) luz.close(); });
    }
  }

  // categoría: chips, filtro de categoría y orden
  var grilla = document.getElementById('grilla');
  if (grilla) {
    var fichas = Array.prototype.slice.call(grilla.querySelectorAll('.ficha'));
    var titulo = document.getElementById('cat-titulo'), cuentaCat = document.getElementById('cat-cuenta'), vacio = document.getElementById('vacio');
    var chips = document.querySelectorAll('#chips .chip');
    function aplicar(){
      var cat = decodeURIComponent(location.hash.slice(1));
      var activa = null;
      chips.forEach(function(c){ var es = (c.dataset.cat && slug(c.dataset.cat) === cat); if (es) activa = c.dataset.cat; c.setAttribute('aria-current', es || (!cat && !c.dataset.cat) ? 'true' : 'false'); });
      function marcadasDe(n){ return Array.prototype.map.call(document.querySelectorAll('input[name=' + n + ']:checked'), function(i){ return i.value; }); }
      function cruza(lista, valores){ return !lista.length || valores.some(function(v){ return lista.indexOf(v) >= 0; }); }
      var marcadas = marcadasDe('cat'), tallas = marcadasDe('talla'), colores = marcadasDe('color');
      var n = 0;
      fichas.forEach(function(f){
        var ok = (!activa || f.dataset.categoria === activa) && (!marcadas.length || marcadas.indexOf(f.dataset.categoria) >= 0)
          && cruza(tallas, (f.dataset.tallas || '').split(' ')) && cruza(colores, (f.dataset.colores || '').split('|'));
        f.hidden = !ok; if (ok) n++;
      });
      if (titulo) titulo.textContent = activa || 'Todo';
      if (cuentaCat) cuentaCat.textContent = n + (n === 1 ? ' producto' : ' productos');
      if (vacio) vacio.hidden = n > 0;
    }
    function slug(s){ return s.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
    window.addEventListener('hashchange', aplicar);
    document.querySelectorAll('input[name=cat], input[name=talla], input[name=color]').forEach(function(i){ i.addEventListener('change', aplicar); });
    var orden = document.getElementById('orden');
    if (orden) orden.addEventListener('change', function(){
      var v = orden.value;
      var lista = fichas.slice();
      if (v !== 'nuevo') lista.sort(function(a,b){ var pa = +a.dataset.precio || Infinity, pb = +b.dataset.precio || Infinity; return v === 'menor' ? pa - pb : (pb === Infinity ? -1 : pa === Infinity ? 1 : pb - pa); });
      lista.forEach(function(f){ grilla.appendChild(f); });
    });
    aplicar();
  }
})();
