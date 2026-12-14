/**
 * DRONES E&M (dronesem.cl) — Multi-Page Vanilla JS Controller
 * - Menú móvil y acordeones accesibles
 * - Carruseles responsivos (Academy, Tienda, Clientes Destacados, Blog, Instagram)
 * - Filtros y ordenamiento en vivo (Catálogo Cursos y Tienda)
 * - Bolsa de cotización persistente entre páginas (localStorage) con envío a WhatsApp
 * - Buscador global multipágina
 * - Formulario de contacto validado (WhatsApp + correo / listo para Formspree)
 * - Modales de artículos / opciones y burbuja WhatsApp cerrable
 */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '56947595443';
  const CONTACT_EMAIL = 'contacto@dronesem.cl';
  const CART_KEY = 'dronesem_quote_cart_v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formatCLP = (num) => '$' + Number(num || 0).toLocaleString('es-CL') + ' CLP';

  /* ==================== 1. MENÚ LATERAL OFFCANVAS Y ACORDEONES ==================== */
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileMenuBackdrop = document.getElementById('mobile-menu-backdrop');
  const openMenuBtn = document.getElementById('mobile-menu-open');
  const closeMenuBtn = document.getElementById('mobile-menu-close');

  function setMobileMenu(open) {
    if (!mobileMenu) return;
    mobileMenu.classList.toggle('hidden', !open);
    mobileMenu.classList.toggle('block', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (openMenuBtn) openMenuBtn.setAttribute('aria-expanded', String(open));
  }

  if (openMenuBtn) openMenuBtn.addEventListener('click', () => setMobileMenu(true));
  if (closeMenuBtn) closeMenuBtn.addEventListener('click', () => setMobileMenu(false));
  if (mobileMenuBackdrop) mobileMenuBackdrop.addEventListener('click', () => setMobileMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu && !mobileMenu.classList.contains('hidden')) {
      setMobileMenu(false);
    }
  });
  document.querySelectorAll('.mobile-close-link').forEach((el) => {
    el.addEventListener('click', () => setMobileMenu(false));
  });

  document.querySelectorAll('.mobile-acc-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const body = btn.nextElementSibling;
      const icon = btn.querySelector('svg');
      if (!body) return;
      const isHidden = body.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', String(!isHidden));
      if (icon) icon.style.transform = isHidden ? '' : 'rotate(180deg)';
    });
  });

  /* ==================== 2. CARRUSELES RESPONSIVOS ==================== */
  class EmCarousel {
    constructor(root) {
      this.root = root;
      this.viewport = root.querySelector('.em-carousel-viewport');
      this.track = root.querySelector('.em-carousel-track');
      this.slides = Array.from(root.querySelectorAll('.em-carousel-slide'));
      this.prevBtn = root.querySelector('.em-prev');
      this.nextBtn = root.querySelector('.em-next');
      this.dotsWrap = root.querySelector('.em-dots');
      this.autoplayMs = Number(root.dataset.autoplay) || 0;

      this.index = 0;
      this.maxIndex = 0;
      this.stepPx = 0;
      this.timer = null;
      this.paused = false;
      this.touchStartX = 0;
      this.touchDeltaX = 0;

      if (!this.viewport || !this.track || !this.slides.length) return;
      this.bind();
      this.measure();
      this.startAutoplay();
    }

    measure() {
      const slideW = this.slides[0].getBoundingClientRect().width;
      const gap = parseFloat(window.getComputedStyle(this.track).columnGap || window.getComputedStyle(this.track).gap) || 0;
      const viewW = this.viewport.getBoundingClientRect().width;
      this.stepPx = slideW + gap;
      const visible = Math.max(1, Math.round((viewW + gap) / Math.max(1, this.stepPx)));
      this.maxIndex = Math.max(0, this.slides.length - visible);
      if (this.index > this.maxIndex) this.index = this.maxIndex;
      this.renderDots();
      this.goTo(this.index, false);
    }

    renderDots() {
      if (!this.dotsWrap) return;
      const total = this.maxIndex + 1;
      this.dotsWrap.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'em-carousel-dot';
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `Vista ${i + 1} de ${total}`);
        dot.setAttribute('aria-selected', String(i === this.index));
        dot.addEventListener('click', () => {
          this.goTo(i);
          this.resetAutoplay();
        });
        this.dotsWrap.appendChild(dot);
      }
    }

    goTo(target, animate = true) {
      const count = this.maxIndex + 1;
      this.index = count <= 1 ? 0 : ((target % count) + count) % count;
      if (!animate) this.track.style.transition = 'none';
      this.track.style.transform = `translate3d(-${Math.round(this.index * this.stepPx)}px, 0, 0)`;
      if (!animate) {
        void this.track.offsetHeight;
        this.track.style.transition = '';
      }
      if (this.dotsWrap) {
        Array.from(this.dotsWrap.children).forEach((d, idx) => {
          d.setAttribute('aria-selected', String(idx === this.index));
        });
      }
    }

    next() { this.goTo(this.index + 1); }
    prev() { this.goTo(this.index - 1); }

    startAutoplay() {
      if (prefersReducedMotion || this.autoplayMs <= 0 || this.maxIndex === 0) return;
      this.stopAutoplay();
      this.timer = window.setInterval(() => {
        if (!this.paused && !document.hidden) this.next();
      }, this.autoplayMs);
    }

    stopAutoplay() {
      if (this.timer) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    }

    resetAutoplay() {
      this.stopAutoplay();
      this.startAutoplay();
    }

    bind() {
      if (this.prevBtn) this.prevBtn.addEventListener('click', () => { this.prev(); this.resetAutoplay(); });
      if (this.nextBtn) this.nextBtn.addEventListener('click', () => { this.next(); this.resetAutoplay(); });

      this.root.addEventListener('mouseenter', () => { this.paused = true; });
      this.root.addEventListener('mouseleave', () => { this.paused = false; });
      this.root.addEventListener('focusin', () => { this.paused = true; });
      this.root.addEventListener('focusout', (e) => {
        if (!this.root.contains(e.relatedTarget)) this.paused = false;
      });

      this.viewport.addEventListener('touchstart', (e) => {
        this.touchStartX = e.touches[0].clientX;
        this.touchDeltaX = 0;
        this.paused = true;
      }, { passive: true });
      this.viewport.addEventListener('touchmove', (e) => {
        this.touchDeltaX = e.touches[0].clientX - this.touchStartX;
      }, { passive: true });
      this.viewport.addEventListener('touchend', () => {
        if (Math.abs(this.touchDeltaX) > 40) {
          if (this.touchDeltaX < 0) this.next();
          else this.prev();
        }
        this.paused = false;
        this.resetAutoplay();
      }, { passive: true });

      let rTimer = null;
      window.addEventListener('resize', () => {
        window.clearTimeout(rTimer);
        rTimer = window.setTimeout(() => {
          this.measure();
          this.startAutoplay();
        }, 120);
      }, { passive: true });
    }
  }

  document.querySelectorAll('[data-carousel]').forEach((el) => new EmCarousel(el));

  /* ==================== 3. BOLSA DE COTIZACIÓN PERSISTENTE (LOCALSTORAGE) ==================== */
  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const openCartBtn = document.getElementById('open-cart-btn');
  const closeCartBtn = document.getElementById('close-cart-btn');
  const cartItemsWrap = document.getElementById('cart-items');
  const cartTotalEl = document.getElementById('cart-total');
  const cartBadge = document.getElementById('cart-count-badge');
  const cartSendWa = document.getElementById('cart-send-wa');

  let cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (Array.isArray(saved)) cart = saved;
  } catch (_) {}

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (_) {}
  }

  function openCart() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('hidden');
    renderCart();
  }

  function closeCart() {
    if (!cartDrawer) return;
    cartDrawer.classList.add('hidden');
  }

  function renderCart() {
    if (!cartItemsWrap || !cartTotalEl || !cartBadge) return;
    const totalQty = cart.reduce((acc, it) => acc + it.qty, 0);
    const totalPrice = cart.reduce((acc, it) => acc + it.qty * it.price, 0);

    cartBadge.textContent = String(totalQty);
    cartBadge.classList.toggle('hidden', totalQty === 0);
    cartTotalEl.textContent = formatCLP(totalPrice);

    if (!cart.length) {
      cartItemsWrap.innerHTML = '<p class="text-navy/65 text-center py-10">Aún no has agregado cursos ni equipos a tu cotización.</p>';
      return;
    }

    cartItemsWrap.innerHTML = cart
      .map(
        (it, idx) => `
      <div class="flex items-start justify-between gap-3 p-3 rounded-ref border border-navy/10 bg-band/30">
        <div>
          <p class="font-bold text-navy leading-snug">${it.name}</p>
          <p class="text-[12px] text-navy/70 mt-0.5">${it.qty} × ${formatCLP(it.price)}</p>
        </div>
        <button type="button" data-remove-cart="${idx}" class="text-navy/50 hover:text-red-600 font-bold text-lg px-1" aria-label="Eliminar ítem">×</button>
      </div>`
      )
      .join('');

    cartItemsWrap.querySelectorAll('[data-remove-cart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cart.splice(Number(btn.dataset.removeCart), 1);
        saveCart();
        renderCart();
      });
    });
  }

  document.querySelectorAll('[data-cart-item]').forEach((box) => {
    const minus = box.querySelector('.qty-minus');
    const plus = box.querySelector('.qty-plus');
    const valEl = box.querySelector('.qty-val');
    const addBtn = box.querySelector('.add-to-cart-btn');
    let qty = 1;

    if (minus) minus.addEventListener('click', () => { qty = Math.max(1, qty - 1); if (valEl) valEl.textContent = String(qty); });
    if (plus) plus.addEventListener('click', () => { qty = Math.min(99, qty + 1); if (valEl) valEl.textContent = String(qty); });
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const name = box.dataset.name;
        const price = Number(box.dataset.price || 0);
        const existing = cart.find((c) => c.name === name);
        if (existing) existing.qty += qty;
        else cart.push({ name, price, qty });
        saveCart();
        openCart();
      });
    }
  });

  if (openCartBtn) openCartBtn.addEventListener('click', openCart);
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);
  renderCart();

  if (cartSendWa) {
    cartSendWa.addEventListener('click', () => {
      if (!cart.length) {
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola, quiero mas información')}`, '_blank', 'noopener,noreferrer');
        return;
      }
      const lines = [
        'Hola Drones E&M, solicito cotización por los siguientes ítems:',
        ...cart.map((it) => `- ${it.qty}x ${it.name} (${formatCLP(it.price * it.qty)})`),
        `Total referencial: ${formatCLP(cart.reduce((s, it) => s + it.qty * it.price, 0))}`
      ];
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
    });
  }

  /* ==================== 4. FILTROS DE CATÁLOGO (CURSOS / TIENDA) ==================== */
  const filterDrawer = document.getElementById('filter-drawer');
  const openFilterBtn = document.getElementById('open-filter-btn');
  const closeFilterBtn = document.getElementById('close-filter-btn');
  const filterBackdrop = document.getElementById('filter-backdrop');
  const applyFiltersBtn = document.getElementById('apply-filters-btn');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const catalogGrid = document.getElementById('catalog-grid');
  const catalogCount = document.getElementById('catalog-count');
  const sortSelect = document.getElementById('filter-sort');

  function setFilterDrawer(open) {
    if (!filterDrawer) return;
    filterDrawer.classList.toggle('hidden', !open);
  }

  if (openFilterBtn) openFilterBtn.addEventListener('click', () => setFilterDrawer(true));
  if (closeFilterBtn) closeFilterBtn.addEventListener('click', () => setFilterDrawer(false));
  if (filterBackdrop) filterBackdrop.addEventListener('click', () => setFilterDrawer(false));

  function applyCatalogFilter() {
    if (!catalogGrid) return;
    const cards = Array.from(catalogGrid.querySelectorAll('[data-catalog-card]'));
    const checkedCats = Array.from(document.querySelectorAll('.filter-cat-checkbox:checked')).map((c) => c.value);
    const sortMode = sortSelect ? sortSelect.value : 'default';

    // Sort
    cards.sort((a, b) => {
      const pa = Number(a.dataset.price || 0);
      const pb = Number(b.dataset.price || 0);
      const na = (a.dataset.title || '').toLowerCase();
      const nb = (b.dataset.title || '').toLowerCase();
      const ia = Number(a.dataset.order || 0);
      const ib = Number(b.dataset.order || 0);
      if (sortMode === 'price-asc') return pa - pb;
      if (sortMode === 'price-desc') return pb - pa;
      if (sortMode === 'name-asc') return na.localeCompare(nb);
      if (sortMode === 'name-desc') return nb.localeCompare(na);
      return ia - ib;
    });

    let visible = 0;
    cards.forEach((card) => {
      catalogGrid.appendChild(card);
      const cat = card.dataset.category || '';
      const show = !checkedCats.length || checkedCats.includes(cat);
      card.classList.toggle('hidden', !show);
      if (show) visible++;
    });

    if (catalogCount) {
      catalogCount.textContent = visible
        ? `1-${visible} de ${visible} productos`
        : '0 productos encontrados';
    }
  }

  // Apply URL ?cat=... filter automatically if linked from navbar dropdowns!
  if (catalogGrid) {
    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('cat');
    if (urlCat) {
      document.querySelectorAll('.filter-cat-checkbox').forEach((cb) => {
        cb.checked = cb.value === urlCat;
      });
      applyCatalogFilter();
    }
  }

  if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener('click', () => {
      applyCatalogFilter();
      setFilterDrawer(false);
    });
  }
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      document.querySelectorAll('.filter-cat-checkbox').forEach((cb) => { cb.checked = false; });
      if (sortSelect) sortSelect.value = 'default';
      applyCatalogFilter();
      setFilterDrawer(false);
    });
  }

  /* ==================== 5. BUSCADOR MULTIPÁGINA ==================== */
  const searchModal = document.getElementById('search-modal');
  const openSearchBtn = document.getElementById('open-search-btn');
  const closeSearchBtn = document.getElementById('close-search-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  const SITE_PAGES = [
    { label: 'Inicio — Drones E&M', cat: 'Principal', href: 'index.html' },
    { label: 'Sobre Nosotros — Misión, Visión y AOC 1659', cat: 'Empresa', href: 'sobre-nosotros.html' },
    { label: 'Grandes Clientes y Sectores', cat: 'Clientes', href: 'clientes.html' },
    { label: 'Blog y Post | Drones E&M', cat: 'Blog', href: 'blog.html' },
    { label: 'Todos los Servicios con Drones', cat: 'Servicios', href: 'servicios.html' },
    { label: 'Inspecciones Aéreas', cat: 'Inspecciones', href: 'inspecciones-aereas.html' },
    { label: 'Edificios Comerciales — Inspección Estructural', cat: 'Inspecciones', href: 'edificios-comerciales.html' },
    { label: 'Minería y Explotación en Minas', cat: 'Inspecciones', href: 'mineria.html' },
    { label: 'Energía y Alta Tensión', cat: 'Inspecciones', href: 'energia-alta-tension.html' },
    { label: 'Tendido de Hilo Guía y Cableado con Drones', cat: 'Energía', href: 'cableado-con-dron.html' },
    { label: 'Carreteras y Ferrocarriles', cat: 'Inspecciones', href: 'carreteras-ferrocarriles.html' },
    { label: 'Infraestructura Crítica con Drones', cat: 'Inspecciones', href: 'infraestructura-critica.html' },
    { label: 'Tendido de Hilo Guía para Fibra Óptica', cat: 'Infraestructura', href: 'tendido-fibra-optica.html' },
    { label: 'Torres de Telecomunicaciones', cat: 'Infraestructura', href: 'torres-telecomunicaciones.html' },
    { label: 'Parques Eólicos — Inspección de Aerogeneradores', cat: 'Inspecciones', href: 'parques-eolicos.html' },
    { label: 'Plantas Solares — Termografía Fotovoltaica', cat: 'Inspecciones', href: 'plantas-solares.html' },
    { label: 'Izaje de Materiales con Drones', cat: 'Carga', href: 'izaje-materiales.html' },
    { label: 'Fotogrametría Aérea (RGB y LiDAR)', cat: 'Fotogrametría', href: 'fotogrametria-aerea.html' },
    { label: 'Termografía Aérea', cat: 'Fotogrametría', href: 'termografia-aerea.html' },
    { label: 'Seguridad y Vigilancia con Drones', cat: 'Seguridad', href: 'seguridad-y-vigilancia.html' },
    { label: 'Búsqueda de Vehículos y Maquinaria Robada', cat: 'Seguridad', href: 'busqueda-vehiculos.html' },
    { label: 'Seguridad Integral de Fronteras', cat: 'Seguridad', href: 'seguridad-fronteras.html' },
    { label: 'Peritaje e Investigación Privada con Drones', cat: 'Seguridad', href: 'peritaje-investigacion.html' },
    { label: 'Búsqueda y Rescate en Emergencias', cat: 'Seguridad', href: 'busqueda-y-rescate.html' },
    { label: 'Filmaciones Aéreas', cat: 'Filmaciones', href: 'filmaciones-aereas.html' },
    { label: 'Producción Cinematográfica con Drones', cat: 'Filmaciones', href: 'produccion-cinematografica.html' },
    { label: 'Transmisión en Vivo con Drones', cat: 'Filmaciones', href: 'transmision-en-vivo.html' },
    { label: 'Filmaciones Aéreas para Bodas y Matrimonios', cat: 'Filmaciones', href: 'bodas.html' },
    { label: 'Agricultura de Precisión Multiespectral', cat: 'Agricultura', href: 'agricultura-de-precision.html' },
    { label: 'Conteo de Plantas con IA y Drones', cat: 'Agricultura', href: 'conteo-plantas.html' },
    { label: 'Fertilización y Fumigación con Drones', cat: 'Agricultura', href: 'fertilizacion-fumigacion.html' },
    { label: 'Arriendo de Drones Profesionales', cat: 'Servicio', href: 'arriendo-de-drones.html' },
    { label: 'Academia de Drones — Cursos de Drones', cat: 'Academy', href: 'cursos.html' },
    { label: 'Catálogo de Cursos RPA DGAC', cat: 'Academy', href: 'cursos-catalogo.html' },
    { label: 'Tienda Drones E&M — Equipos, Motores, Frames, Baterías', cat: 'Tienda', href: 'tienda.html' },
    { label: 'Contacto — Mándanos un Mensaje', cat: 'Contacto', href: 'contacto.html' }
  ];

  function renderSearch(q = '') {
    if (!searchResults) return;
    const term = q.trim().toLowerCase();
    const matches = SITE_PAGES.filter((it) => !term || it.label.toLowerCase().includes(term) || it.cat.toLowerCase().includes(term));
    if (!matches.length) {
      searchResults.innerHTML = '<li class="py-4 text-center text-navy/60">No se encontraron páginas para tu búsqueda.</li>';
      return;
    }
    searchResults.innerHTML = matches
      .map(
        (m) => `
      <li>
        <a href="${m.href}" class="w-full py-2.5 px-2 flex items-center justify-between hover:bg-band/50 rounded-ref">
          <span class="font-semibold text-navy">${m.label}</span>
          <span class="text-[11px] font-bold uppercase text-ocean">${m.cat}</span>
        </a>
      </li>`
      )
      .join('');
  }

  if (openSearchBtn && searchModal) {
    openSearchBtn.addEventListener('click', () => {
      searchModal.showModal();
      renderSearch('');
      if (searchInput) { searchInput.value = ''; searchInput.focus(); }
    });
  }
  if (closeSearchBtn && searchModal) closeSearchBtn.addEventListener('click', () => searchModal.close());
  if (searchModal) searchModal.addEventListener('click', (e) => { if (e.target === searchModal) searchModal.close(); });
  if (searchInput) searchInput.addEventListener('input', (e) => renderSearch(e.target.value));

  /* ==================== 6. MODAL DE ARTÍCULO / OPCIONES DE CURSO ==================== */
  const MODAL_DB = {
    'curso-pack': {
      kicker: 'Drones E&M — Academy',
      title: 'Obtención Credencial Operador RPA — Modalidad Semipresencial',
      image: 'assets/images/services/academia-drones.webp',
      summary: 'Programa teórico online + práctico presencial en terreno orientado a la obtención de la credencial de operador RPA ante la DGAC en Chile.',
      bullets: [
        'Módulo teórico en normativa aeronáutica DAN 151 / DAN 91, meteorología y seguridad.',
        'Práctica presencial de mecánica, calibración y maniobras de vuelo.',
        'Valor referencial desde $160.000 CLP (consulta próximas fechas).'
      ]
    },
    'art-aoc': {
      kicker: 'Blog Drones E&M · Normativa DGAC',
      title: '¿Qué es la certificación AOC 1659 y por qué es crucial en Chile?',
      image: 'assets/images/hero-drone.webp',
      summary: 'El Certificado de Operador Aéreo (AOC) otorgado por la DGAC conforme a la DAN 119 Capítulo "D" acredita legalmente a la empresa para realizar trabajos aéreos comerciales en territorio nacional.',
      bullets: [
        'Cumplimiento integral de registros DGAC, seguros JAC y pilotos habilitados.',
        'Requisito fundamental para operar en minería, energía, obras civiles e instituciones públicas.',
        'Reduce riesgos legales y operacionales en proyectos críticos.'
      ]
    },
    'art-licencia': {
      kicker: 'Blog Drones E&M · Academia RPA',
      title: '¿Cómo Obtener la Licencia de Drones en Chile?',
      image: 'assets/images/services/academia-drones.webp',
      summary: 'Guía práctica para acreditar tus conocimientos teóricos y prácticos ante la Dirección General de Aeronáutica Civil (DGAC) y volar drones legalmente en Chile.',
      bullets: [
        'Capacitación en normativa vigente DAN 151 y DAN 91.',
        'Registro de aeronave RPA y contratación de seguro ante la JAC.',
        'Solicitud de autorización de vuelo específica antes de cada misión.'
      ]
    },
    'art-sanciones': {
      kicker: 'Blog Drones E&M · Seguridad Aeronáutica',
      title: '¿Cuáles son las sanciones por volar sin Credencial DGAC?',
      image: 'assets/images/services/inspecciones-aereas.webp',
      summary: 'El incumplimiento de la normativa aeronáutica chilena expone a operadores y mandantes a sanciones administrativas y penales.',
      bullets: [
        'Multas desde las 50 hasta las 500 UTM según la gravedad de la infracción.',
        'Posible presidio menor al poner en riesgo personas o espacio aéreo controlado.',
        'Trabaja siempre con operadores certificados AOC 1659 como Drones E&M.'
      ]
    }
  };

  const detailModal = document.getElementById('detail-modal');
  const modalClose = document.getElementById('modal-close');
  const modalImage = document.getElementById('modal-image');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalList = document.getElementById('modal-list');
  const modalWaCta = document.getElementById('modal-wa-cta');

  function openModal(key) {
    const item = MODAL_DB[key];
    if (!detailModal || !item) return;
    modalImage.src = item.image;
    modalImage.alt = item.title;
    modalKicker.textContent = item.kicker;
    modalTitle.textContent = item.title;
    modalSummary.textContent = item.summary;
    modalList.innerHTML = item.bullets
      .map((b) => `<li class="flex items-start gap-2"><span class="text-ocean font-bold">•</span><span>${b}</span></li>`)
      .join('');
    modalWaCta.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola, quiero mas información sobre ${item.title}`)}`;
    if (typeof detailModal.showModal === 'function') detailModal.showModal();
  }

  document.querySelectorAll('[data-open-modal]').forEach((b) => {
    b.addEventListener('click', () => openModal(b.dataset.openModal));
  });
  if (modalClose && detailModal) modalClose.addEventListener('click', () => detailModal.close());
  if (detailModal) detailModal.addEventListener('click', (e) => { if (e.target === detailModal) detailModal.close(); });

  /* ==================== 7. FORMULARIO DE CONTACTO (CONTACTO.HTML) ==================== */
  const contactForm = document.getElementById('contact-form');
  const feedbackEl = document.getElementById('form-feedback');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (contactForm.querySelector('#cf-email')?.value || '').trim();
      const name = (contactForm.querySelector('#cf-name')?.value || '').trim();
      const phone = (contactForm.querySelector('#cf-phone')?.value || '').trim();
      const message = (contactForm.querySelector('#cf-message')?.value || '').trim();

      if (!email || !name || !message) {
        if (feedbackEl) {
          feedbackEl.textContent = 'Por favor completa los campos obligatorios (E-mail, Nombre y Mensaje).';
          feedbackEl.className = 'text-[13px] font-semibold text-red-600 mt-3';
        }
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (feedbackEl) {
          feedbackEl.textContent = 'Por favor ingresa un E-mail válido.';
          feedbackEl.className = 'text-[13px] font-semibold text-red-600 mt-3';
        }
        return;
      }

      const bodyLines = [
        'Hola Drones E&M, te escribo desde el formulario de contacto:',
        `Nombre: ${name}`,
        `E-mail: ${email}`,
        phone ? `Teléfono: ${phone}` : null,
        `Mensaje: ${message}`
      ].filter(Boolean);

      if (feedbackEl) {
        feedbackEl.textContent = '¡Mensaje preparado! Abriendo canal directo con Drones E&M...';
        feedbackEl.className = 'text-[13px] font-semibold text-emerald-700 mt-3';
      }

      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(bodyLines.join('\n'))}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  /* ==================== 8. BURBUJA WHATSAPP CERRABLE & ESC ==================== */
  const waBubble = document.getElementById('wa-speech-bubble');
  const waBubbleClose = document.getElementById('wa-bubble-close');
  if (waBubble && waBubbleClose) {
    waBubbleClose.addEventListener('click', () => waBubble.classList.add('hidden'));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setMobileMenu(false);
      closeCart();
      setFilterDrawer(false);
    }
  });

  /* ==================== 9. SCROLL REVEAL (AOS-STYLE) ==================== */
  const aosNodes = Array.from(document.querySelectorAll('[data-aos]'));
  if (!prefersReducedMotion && 'IntersectionObserver' in window && aosNodes.length) {
    document.documentElement.classList.add('has-motion');
    const obs = new IntersectionObserver(
      (entries, o) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            o.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );
    aosNodes.forEach((n) => {
      if (n.getBoundingClientRect().top < window.innerHeight * 0.94) n.classList.add('is-visible');
      else obs.observe(n);
    });
  } else {
    aosNodes.forEach((n) => n.classList.add('is-visible'));
  }
})();
