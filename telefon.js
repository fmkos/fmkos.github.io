/* Gezilebilir telefon: FMKOS'un gerçek ekran görüntüleri üzerinde dokunma alanları. Sunucuya istek atmaz. */
(function () {
  'use strict';

  var BOOT_MS = 2600;
  var OPEN_MS = 380;
  var HINT_MS = 1300;
  var SWIPE_PX = 45;
  var IMG = 'img/ekran/';
  var THEMES = [
    { id: 'palmiye', name: 'Gün batımı' }, { id: 'okuyan', name: 'Kır bahçesi' },
    { id: 'cam', name: 'Cam' }, { id: 'agac', name: 'Ulu ağaç' }
  ];
  /* spots: [merkez x %, merkez y %, genişlik %, yükseklik %, ad, hedef]; switches: [x %, y %, genişlik %, ad, açık mı] */
  var SCREENS = {
    kilit: { theme: 'kilit', alt: 'FMKOS kilit ekranı', spots: [[50, 50, 100, 100, 'Kilidi aç', 'ev']] },
    ev: { theme: 'ev', alt: 'FMKOS ana ekranı', spots: [
      [50, 4, 100, 8, 'Denetim merkezini aç', 'denetim'],
      [86.8, 64, 22, 11, 'Temalar', 'temalar'], [13, 75, 22, 11, 'Ayarlar', 'ayarlar'],
      [13, 91, 22, 9, 'Telefon', 'telefon'], [37.6, 91, 22, 9, 'Mesajlar', 'mesaj'], [37.6, 64, 22, 11, 'Galeri: duvar kağıtları', 'duvar']] },
    denetim: { theme: 'denetim', alt: 'Türkçe denetim merkezi', spots: [] },
    telefon: { img: 'telefon', alt: 'Türkçe arama ekranı', spots: [] },
    mesaj: { img: 'mesaj', alt: 'Türkçe mesajlar', spots: [] },
    duvar: { img: 'duvar', alt: 'Duvar kağıdı seçimi', spots: [] },
    ayarlar: { img: 'ayarlar', alt: 'Ayarlar menüsü', spots: [
      [50, 29, 94, 6.2, 'Telefon hakkında', 'hakkinda'], [50, 35.4, 94, 6.2, 'Arka ekran', 'arka'],
      [50, 91, 94, 6, 'Bildirimler ve durum çubuğu', 'ada'], [50, 97, 94, 5.6, 'Ana ekran', 'anaekran']] },
    hakkinda: { img: 'hakkinda', alt: 'Telefon hakkında: FMKOS Prime', spots: [] },
    arka: { img: 'arka', alt: 'Arka ekran ayarları', spots: [[50, 23.9, 94, 6.4, 'Kişiselleştirme', 'arkaKisisel']] },
    arkaKisisel: { img: 'arka-kisisel', alt: 'Arka ekran kişiselleştirme', spots: [] },
    ada: { img: 'ada', alt: 'Dinamik Ada ayarları', spots: [], switches: [
      [84.7, 37.5, 9.5, 'Yeni mesajda titreşim', false], [86.8, 49.9, 9.5, 'Kilit açıkken içeriği göster', true],
      [84.7, 69.7, 9.5, 'Klavye kendiliğinden açılsın', false], [84.7, 77.1, 9.5, 'Yanıttan sonra bildirim kalsın', false]] },
    ekran: { img: 'ekran', alt: 'Ekran ve parlaklık ayarları', spots: [], switches: [
      [86.7, 55.4, 13, 'Döndürme önerisi', false], [86.7, 81.2, 13, 'Animasyonları azalt', false]] },
    anaekran: { img: 'anaekran', alt: 'Ana ekran ayarları', spots: [], switches: [
      [86.7, 41.9, 13, 'Sonsuz kaydırma', false], [86.7, 48.5, 13, 'Duvar kağıdı yakınlaştırma', false], [86.7, 55, 13, 'Alt uygulama isimleri', false],
      [86.7, 70, 13, 'Klasörleri otomatik kapat', false], [86.7, 76.5, 13, 'Klasik araçlar', false]] },
    gorsel: { img: 'gorsel', alt: 'Görsel stil: yumuşak cam ve buzlu cam', spots: [] }
  };

  var box = document.querySelector('[data-telefon]');
  if (!box) return;
  var glass = box.querySelector('.cam'), stage = box.querySelector('.dene-sahne');
  var tabs = Array.prototype.slice.call(box.querySelectorAll('[data-sec]'));
  var isStill = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var theme = THEMES[0].id, trail = [], bootTimer = null, isBooted = false;

  function make(tag, cls, label) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (label) el.setAttribute('aria-label', label);
    if (tag === 'button') el.type = 'button';
    return el;
  }
  function place(el, x, y, w, h) {
    el.style.left = (x - w / 2) + '%'; el.style.top = (y - h / 2) + '%';
    el.style.width = w + '%'; if (h) el.style.height = h + '%';
  }
  function source(id) {
    var s = SCREENS[id];
    return IMG + (s.theme ? theme + '-' + s.theme : s.img) + '.webp';
  }

  function addSwitch(layer, w) {
    var b = make('button', 'anahtar', w[3]);
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', String(w[4]));
    place(b, w[0], w[1], w[2] + 3, 0);
    b.appendChild(make('i'));
    b.addEventListener('click', function () { b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); });
    layer.appendChild(b);
  }

  function buildImage(id) {
    var info = SCREENS[id], layer = make('div', 'katman'), img = make('img');
    img.alt = info.alt; img.draggable = false; img.src = source(id);
    layer.appendChild(img);
    info.spots.forEach(function (s) {
      var b = make('button', 'nokta' + (s[2] === 100 ? ' tum' : ''), s[4]);
      place(b, s[0], s[1], s[2], s[3]);
      b.addEventListener('click', function () { open(s[5], s); });
      layer.appendChild(b);
    });
    (info.switches || []).forEach(function (w) { addSwitch(layer, w); });
    return { layer: layer, ready: img.decode ? img.decode().catch(function () {}) : Promise.resolve() };
  }

  /** Temalar: kartlar telefonla gelen temaların gerçek kilit ekranlarıdır; seçilince telefon değişir. */
  function buildThemes() {
    var layer = make('div', 'katman temalar'), title = make('b'), grid = make('div', 'tema-izgara'), row = make('div', 'tema-alt');
    title.textContent = 'Temalar';
    THEMES.forEach(function (t) {
      var b = make('button'), img = make('img'), name = make('span');
      img.src = IMG + t.id + '-kilit.webp'; img.alt = ''; name.textContent = t.name;
      b.setAttribute('aria-pressed', String(t.id === theme));
      b.append(img, name);
      b.addEventListener('click', function () { theme = t.id; trail = []; show('kilit', 'ac', [50, 50]); });
      grid.appendChild(b);
    });
    [['Duvar kağıdı', 'duvar'], ['Görsel stil', 'gorsel']].forEach(function (x) {
      var b = make('button'); b.textContent = x[0];
      b.addEventListener('click', function () { open(x[1]); });
      row.appendChild(b);
    });
    layer.append(title, grid, row);
    return { layer: layer, ready: Promise.resolve() };
  }

  var FRAMES = {
    ac: { fresh: [{ transform: 'scale(.18)', opacity: 0, borderRadius: '90px' }, { opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }] },
    ileri: { fresh: [{ transform: 'translateX(100%)' }, { transform: 'none' }], old: [{ transform: 'none' }, { transform: 'translateX(-28%)' }] },
    geri: { fresh: [{ transform: 'translateX(-28%)' }, { transform: 'none' }], old: [{ transform: 'none' }, { transform: 'translateX(100%)' }], isUnder: true },
    kapat: { old: [{ transform: 'none', opacity: 1 }, { transform: 'scale(.18)', opacity: 0, borderRadius: '90px' }], isUnder: true },
    yukari: { old: [{ transform: 'none' }, { transform: 'translateY(-100%)' }], isUnder: true },
    asagi: { fresh: [{ transform: 'translateY(-100%)' }, { transform: 'none' }] },
    belir: { fresh: [{ opacity: 0 }, { opacity: 1 }] }
  };
  function swap(layer, kind, origin) {
    var old = glass.lastElementChild, f = FRAMES[kind];
    Array.prototype.slice.call(glass.children, 0, -1).forEach(function (x) { x.remove(); });
    if (f.isUnder && old) glass.insertBefore(layer, old); else glass.appendChild(layer);
    if (!old) return;
    if (isStill || !layer.animate) { old.remove(); return; }
    var opts = { duration: OPEN_MS, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' };
    var point = origin ? origin[0] + '% ' + origin[1] + '%' : '50% 80%';
    layer.style.transformOrigin = point; old.style.transformOrigin = point;
    old.inert = true;
    if (f.fresh) layer.animate(f.fresh, opts);
    if (f.old) old.animate(f.old, opts);
    setTimeout(function () { old.remove(); }, OPEN_MS - 20);
  }

  function markTab(id) {
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.sec === id)); });
  }
  function show(id, kind, origin) {
    var built = id === 'temalar' ? buildThemes() : buildImage(id);
    clearTimeout(bootTimer);
    trail = trail.concat({ id: id, origin: origin });
    stage.classList.remove('arkada');
    markTab(id);
    built.ready.then(function () {
      // Hızlı dokunuşta eski ekran geç yüklenirse yenisinin üstüne binmesin.
      if (trail.length && trail[trail.length - 1].id === id) swap(built.layer, kind, origin);
    });
  }
  function current() { return trail.length ? trail[trail.length - 1].id : ''; }
  function open(id, spot) {
    var from = current();
    if (id === from) return;
    var kind = from === 'kilit' ? 'yukari' : id === 'denetim' ? 'asagi' : from === 'ev' ? 'ac' : 'ileri';
    show(id, kind, spot && [spot[0], spot[1]]);
  }
  function home() {
    var last = trail[trail.length - 1];
    if (!last || last.id === 'ev') return;
    trail = [];
    show('ev', last.id === 'kilit' || last.id === 'denetim' ? 'yukari' : 'kapat', last.origin);
  }
  function back() {
    var last = trail[trail.length - 1], prev = trail[trail.length - 2];
    if (!last || last.id === 'ev' || last.id === 'kilit') return;
    if (!prev || prev.id === 'ev' || prev.id === 'kilit') { home(); return; }
    trail = trail.slice(0, -2);
    show(prev.id, 'geri', prev.origin);
  }

  function boot() {
    var layer = make('div', 'katman acilis'), logo = make('img');
    clearTimeout(bootTimer);
    isBooted = true; trail = [];
    stage.classList.remove('arkada');
    markTab('');
    logo.src = 'img/acilis.webp'; logo.alt = 'FMKOS açılıyor';
    layer.appendChild(logo);
    swap(layer, 'belir');
    [theme + '-kilit', theme + '-ev', 'ayarlar'].forEach(function (n) { new Image().src = IMG + n + '.webp'; });
    bootTimer = setTimeout(function () { show('kilit', 'belir'); }, BOOT_MS);
  }

  function hint() {
    glass.classList.add('ipucu');
    setTimeout(function () { glass.classList.remove('ipucu'); }, HINT_MS);
  }

  function initGestures() {
    var start = null, isSwiped = false;
    glass.addEventListener('pointerdown', function (e) { start = [e.clientX, e.clientY]; isSwiped = false; });
    glass.addEventListener('pointerup', function (e) {
      if (!start) return;
      var dx = e.clientX - start[0], dy = e.clientY - start[1];
      start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
      isSwiped = true;
      if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) back(); } else if (dy < 0) home(); else if (current() === 'ev') open('denetim');
    });
    glass.addEventListener('click', function (e) {
      if (isSwiped) { isSwiped = false; e.stopPropagation(); e.preventDefault(); return; }
      var r = glass.getBoundingClientRect();
      var isBackArrow = (e.clientX - r.left) / r.width < 0.2 && (e.clientY - r.top) / r.height < 0.14;
      if (e.target.closest('button')) return;
      if (isBackArrow) back(); else hint();
    }, true);
  }

  /** Arka yüz: gerçek arama ekranının ardışık kareleri ve FMKOS Prime arka ekranı. */
  function initRear() {
    var frames = Array.prototype.slice.call(box.querySelectorAll('.arka-kare')), i = 0;
    if (isStill) return;
    setInterval(function () {
      if (!stage.classList.contains('arkada')) return;
      frames[i].classList.remove('on');
      i = (i + 1) % frames.length;
      frames[i].classList.add('on');
    }, 2200);
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      if (t.dataset.sec !== 'arkayuz') { if (stage.classList.contains('arkada')) trail = trail.slice(0, -1); open(t.dataset.sec); stage.classList.remove('arkada'); markTab(t.dataset.sec); return; }
      markTab('arkayuz');
      stage.classList.add('arkada');
    });
  });
  box.querySelector('[data-tus=geri]').addEventListener('click', back);
  box.querySelector('[data-tus=ev]').addEventListener('click', home);
  box.querySelector('[data-tus=ac]').addEventListener('click', boot);
  initGestures();
  initRear();
  if (!('IntersectionObserver' in window)) { boot(); return; }
  new IntersectionObserver(function (entries) {
    if (entries[entries.length - 1].isIntersecting && !isBooted) boot();
  }, { threshold: 0.35 }).observe(stage);
})();
