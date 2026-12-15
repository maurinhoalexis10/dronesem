/**
 * DRONES E&M (dronesem.cl) — Controlador Multipágina Vanilla JS
 * - Menú lateral offcanvas y acordeones multinivel accesibles
 * - Carruseles responsivos (Clientes Destacados, Instagram @DRONESEM.SPA)
 * - Buscador global multipágina (32 páginas vigentes)
 * - Formulario de contacto validado (WhatsApp +569 23824688 y dronesmespa@gmail.com)
 * - Modal de artículos / detalles y burbuja WhatsApp cerrable
 */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '56923824688';
  const CONTACT_EMAIL = 'dronesmespa@gmail.com';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    startAutoplay() {
      if (!this.autoplayMs || prefersReducedMotion) return;
      this.stopAutoplay();
      this.timer = setInterval(() => {
        if (!this.paused && !document.hidden) this.goTo(this.index + 1);
      }, this.autoplayMs);
    }

    stopAutoplay() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }

    resetAutoplay() {
      if (this.autoplayMs) this.startAutoplay();
    }

    bind() {
      if (this.prevBtn) this.prevBtn.addEventListener('click', () => { this.goTo(this.index - 1); this.resetAutoplay(); });
      if (this.nextBtn) this.nextBtn.addEventListener('click', () => { this.goTo(this.index + 1); this.resetAutoplay(); });
      this.root.addEventListener('mouseenter', () => { this.paused = true; });
      this.root.addEventListener('mouseleave', () => { this.paused = false; });
      this.root.addEventListener('focusin', () => { this.paused = true; });
      this.root.addEventListener('focusout', () => { this.paused = false; });

      this.viewport.addEventListener('touchstart', (e) => {
        this.touchStartX = e.touches[0].clientX;
        this.touchDeltaX = 0;
        this.paused = true;
      }, { passive: true });
      this.viewport.addEventListener('touchmove', (e) => {
        this.touchDeltaX = e.touches[0].clientX - this.touchStartX;
      }, { passive: true });
      this.viewport.addEventListener('touchend', () => {
        if (Math.abs(this.touchDeltaX) > 42) this.goTo(this.index + (this.touchDeltaX < 0 ? 1 : -1));
        this.paused = false;
        this.resetAutoplay();
      }, { passive: true });

      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => this.measure(), 120);
      });
    }
  }

  document.querySelectorAll('[data-carousel]').forEach((el) => new EmCarousel(el));

  /* ==================== 3. MODAL DE DETALLE (BLOG / ARTÍCULOS) ==================== */
  const detailModal = document.getElementById('detail-modal');
  const modalClose = document.getElementById('modal-close');
  const modalImage = document.getElementById('modal-image');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalList = document.getElementById('modal-list');
  const modalWaCta = document.getElementById('modal-wa-cta');

  const BLOG_ARTICLES = {
    'blog-normativa-dgac': {
      kicker: 'Normativa Aeronáutica · Chile',
      title: 'Marco legal DGAC y permisos de vuelo para operaciones RPA',
      image: 'assets/images/services/inspecciones-aereas.webp',
      summary: 'En Chile toda operación aérea comercial con drones debe operar bajo registro oficial ante la DGAC, pilotos habilitados, seguro JAC vigente y autorización específica según la zona de sobrevuelo.',
      bullets: [
        'Certificación AOC 1659 conforme a DAN 119 Capítulo "D".',
        'Póliza de responsabilidad civil frente a terceros aprobada por la JAC.',
        'Evaluación de espacio aéreo y gestión de permisos antes de cada misión.',
        'Operación segura en zonas urbanas, industriales, costeras y remotas.'
      ],
      waMsg: 'Hola Drones E&M, quiero consultar sobre operaciones certificadas AOC 1659.'
    },
    'blog-fotogrametria-topografia': {
      kicker: 'Ingeniería y Topografía',
      title: 'Ventajas de la fotogrametría aérea con drones frente a métodos tradicionales',
      image: 'assets/images/services/fotogrametria-aerea.webp',
      summary: 'La integración de vuelos autónomos con apoyo geodésico RTK y puntos de control en terreno permite levantar decenas de hectáreas en pocas horas con precisión centimétrica.',
      bullets: [
        'Ortomosaicos georreferenciados en alta resolución.',
        'Modelos digitales de superficie (DSM) y terreno (DTM).',
        'Cálculo preciso de volúmenes, acopios y cortes de tierra.',
        'Entregables listos para AutoCAD, Civil 3D, QGIS y plataformas BIM.'
      ],
      waMsg: 'Hola Drones E&M, necesito cotizar un levantamiento fotogramétrico.'
    },
    'blog-termografia-solar': {
      kicker: 'Energía y Eficiencia',
      title: 'Detección temprana de anomalías térmicas en plantas solares e instalaciones',
      image: 'assets/images/services/termografia-aerea.webp',
      summary: 'Las cámaras termográficas radiométricas aerotransportadas detectan celdas sobrecalentadas, conexiones defectuosas y pérdidas térmicas sin detener la operación ni exponer al personal.',
      bullets: [
        'Identificación precisa de puntos calientes en paneles y tableros.',
        'Localización georreferenciada de cada hallazgo en plano técnico.',
        'Informes con imágenes térmicas y RGB comparadas lado a lado.',
        'Reducción significativa de tiempos de revisión en terreno.'
      ],
      waMsg: 'Hola Drones E&M, quiero cotizar una inspección termográfica con drones.'
    },
    'blog-seguridad-eventos': {
      kicker: 'Seguridad y Cobertura Aérea',
      title: 'Monitoreo aéreo en tiempo real para recintos deportivos, eventos y empresas',
      image: 'assets/images/services/seguridad-vigilancia.webp',
      summary: 'Desde instalaciones deportivas hasta parques industriales y predios extensos, el apoyo aéreo con transmisión en vivo y sensores ópticos amplía la visibilidad y capacidad de respuesta.',
      bullets: [
        'Transmisión de video en directo a central de control o producción.',
        'Cobertura aérea de recintos deportivos, eventos y actividades corporativas.',
        'Rondas preventivas diurnas y nocturnas con cámara térmica.',
        'Planificación de vuelos segura y ajustada a cada recinto.'
      ],
      waMsg: 'Hola Drones E&M, quiero consultar sobre vigilancia o cobertura aérea con drones.'
    }
  };

  function openDetailModal(item) {
    if (!detailModal || !item) return;
    if (modalImage) { modalImage.src = item.image; modalImage.alt = item.title; }
    if (modalKicker) modalKicker.textContent = item.kicker || 'Drones E&M';
    if (modalTitle) modalTitle.textContent = item.title;
    if (modalSummary) modalSummary.textContent = item.summary;
    if (modalList) {
      modalList.innerHTML = '';
      (item.bullets || []).forEach((line) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2';
        li.innerHTML = `<span class="text-brandRed font-bold mt-0.5">•</span><span>${line}</span>`;
        modalList.appendChild(li);
      });
    }
    if (modalWaCta) {
      modalWaCta.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(item.waMsg || 'Hola, quiero mas información')}`;
    }
    if (typeof detailModal.showModal === 'function') detailModal.showModal();
  }

  document.querySelectorAll('[data-article-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = BLOG_ARTICLES[btn.dataset.articleKey];
      if (data) openDetailModal(data);
    });
  });

  if (modalClose && detailModal) modalClose.addEventListener('click', () => detailModal.close());
  if (detailModal) {
    detailModal.addEventListener('click', (e) => {
      const rect = detailModal.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        detailModal.close();
      }
    });
  }

  /* ==================== 4. BUSCADOR GLOBAL MULTIPÁGINA ==================== */
  const searchModal = document.getElementById('search-modal');
  const openSearchBtn = document.getElementById('open-search-btn');
  const closeSearchBtn = document.getElementById('close-search-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  const SITE_INDEX = [
    { label: 'Inicio — Operaciones Aéreas con Drones en Chile', href: 'index.html', cat: 'Principal' },
    { label: 'Sobre Nosotros — Drones E&M SpA (Penco, Región del Bío-Bío)', href: 'sobre-nosotros.html', cat: 'Empresa' },
    { label: 'Nuestros Clientes — Canchas Covili y sectores atendidos', href: 'clientes.html', cat: 'Empresa' },
    { label: 'Blog y Artículos — Drones E&M', href: 'blog.html', cat: 'Empresa' },
    { label: 'Servicios con Drones — Catálogo completo', href: 'servicios.html', cat: 'Servicios' },
    { label: 'Inspecciones Aéreas con Drones', href: 'inspecciones-aereas.html', cat: 'Inspecciones' },
    { label: 'Inspección de Edificios Comerciales', href: 'edificios-comerciales.html', cat: 'Inspecciones' },
    { label: 'Minería y Control de Faenas con Drones', href: 'mineria.html', cat: 'Inspecciones' },
    { label: 'Inspección de Energía y Alta Tensión', href: 'energia-alta-tension.html', cat: 'Inspecciones' },
    { label: 'Inspección de Carreteras y Ferrocarriles', href: 'carreteras-ferrocarriles.html', cat: 'Inspecciones' },
    { label: 'Inspección de Infraestructura Crítica', href: 'infraestructura-critica.html', cat: 'Inspecciones' },
    { label: 'Tendido de Hilo Guía para Fibra Óptica', href: 'tendido-fibra-optica.html', cat: 'Infraestructura' },
    { label: 'Inspección de Torres de Telecomunicaciones', href: 'torres-telecomunicaciones.html', cat: 'Infraestructura' },
    { label: 'Inspección de Parques Eólicos', href: 'parques-eolicos.html', cat: 'Inspecciones' },
    { label: 'Inspección de Plantas Solares', href: 'plantas-solares.html', cat: 'Inspecciones' },
    { label: 'Izaje y Transporte Aéreo de Materiales', href: 'izaje-materiales.html', cat: 'Plantas Solares' },
    { label: 'Fotogrametría Aérea y Topografía con Drones', href: 'fotogrametria-aerea.html', cat: 'Servicios' },
    { label: 'Termografía Aérea Radiométrica', href: 'termografia-aerea.html', cat: 'Servicios' },
    { label: 'Seguridad y Vigilancia Aérea con Drones', href: 'seguridad-y-vigilancia.html', cat: 'Seguridad' },
    { label: 'Búsqueda y Rastreo de Vehículos', href: 'busqueda-vehiculos.html', cat: 'Seguridad' },
    { label: 'Seguridad Integral de Fronteras y Predios', href: 'seguridad-fronteras.html', cat: 'Seguridad' },
    { label: 'Peritaje e Investigación Aérea', href: 'peritaje-investigacion.html', cat: 'Seguridad' },
    { label: 'Búsqueda y Rescate en Emergencias', href: 'busqueda-y-rescate.html', cat: 'Seguridad' },
    { label: 'Filmaciones Aéreas y Audiovisual 4K', href: 'filmaciones-aereas.html', cat: 'Filmaciones' },
    { label: 'Producción Cinematográfica con Drones', href: 'produccion-cinematografica.html', cat: 'Filmaciones' },
    { label: 'Transmisión Aérea en Vivo (Eventos y Deporte)', href: 'transmision-en-vivo.html', cat: 'Filmaciones' },
    { label: 'Filmación Aérea de Bodas y Eventos', href: 'bodas.html', cat: 'Filmaciones' },
    { label: 'Agricultura de Precisión y Multiespectral NDVI', href: 'agricultura-de-precision.html', cat: 'Agricultura' },
    { label: 'Conteo de Plantas y Cultivos con Drones', href: 'conteo-plantas.html', cat: 'Agricultura' },
    { label: 'Fertilización y Fumigación con Drones', href: 'fertilizacion-fumigacion.html', cat: 'Agricultura' },
    { label: 'Arriendo de Drones y Pilotos RPA', href: 'arriendo-de-drones.html', cat: 'Servicios' },
    { label: 'Contacto, Dirección en Penco y Servicio Técnico', href: 'contacto.html', cat: 'Contacto' }
  ];

  function renderSearch(query) {
    if (!searchResults) return;
    const q = (query || '').trim().toLowerCase();
    const matches = SITE_INDEX.filter((item) =>
      !q || item.label.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q)
    );
    searchResults.innerHTML = '';
    if (!matches.length) {
      searchResults.innerHTML = '<li class="py-3 text-ink/70">No encontramos resultados. Escríbenos directo por WhatsApp (+569 23824688).</li>';
      return;
    }
    matches.slice(0, 12).forEach((item) => {
      const li = document.createElement('li');
      li.innerHTML = `<a href="${item.href}" class="flex items-center justify-between py-2.5 hover:text-brandRed transition-colors"><span class="font-medium">${item.label}</span><span class="text-[11px] uppercase tracking-wide text-brandRed font-bold ml-3 shrink-0">${item.cat}</span></a>`;
      searchResults.appendChild(li);
    });
  }

  if (openSearchBtn && searchModal) {
    openSearchBtn.addEventListener('click', () => {
      renderSearch('');
      if (typeof searchModal.showModal === 'function') searchModal.showModal();
      setTimeout(() => { if (searchInput) searchInput.focus(); }, 60);
    });
  }
  if (closeSearchBtn && searchModal) closeSearchBtn.addEventListener('click', () => searchModal.close());
  if (searchInput) searchInput.addEventListener('input', () => renderSearch(searchInput.value));
  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      const rect = searchModal.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        searchModal.close();
      }
    });
  }

  /* ==================== 5. FORMULARIO DE CONTACTO ==================== */
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = (contactForm.nombre?.value || '').trim();
      const email = (contactForm.email?.value || '').trim();
      const telefono = (contactForm.telefono?.value || '').trim();
      const servicio = (contactForm.servicio?.value || 'Consulta general').trim();
      const mensaje = (contactForm.mensaje?.value || '').trim();

      if (!nombre || !email || !mensaje) {
        formFeedback.textContent = 'Por favor completa tu nombre, correo electrónico y mensaje.';
        formFeedback.className = 'text-[13px] font-semibold text-brandRed';
        formFeedback.classList.remove('hidden');
        return;
      }

      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) {
        formFeedback.textContent = 'Ingresa un correo electrónico válido.';
        formFeedback.className = 'text-[13px] font-semibold text-brandRed';
        formFeedback.classList.remove('hidden');
        return;
      }

      const textoWa = `Hola Drones E&M, soy ${nombre}.\nServicio de interés: ${servicio}\nCorreo: ${email}${telefono ? '\nTeléfono: ' + telefono : ''}\nMensaje: ${mensaje}`;
      const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(textoWa)}`;
      const mailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Cotización Web — ' + servicio)}&body=${encodeURIComponent(textoWa)}`;

      formFeedback.innerHTML = `¡Solicitud lista! Puedes enviarla de inmediato por <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="underline font-bold text-brandRed">WhatsApp (+569 23824688)</a> o por <a href="${mailHref}" class="underline font-bold text-ink">correo (${CONTACT_EMAIL})</a>.`;
      formFeedback.className = 'text-[13px] font-medium text-ink bg-band/70 border border-ink/20 rounded-[5px] p-3.5';
      formFeedback.classList.remove('hidden');

      window.open(waHref, '_blank', 'noopener,noreferrer');
    });
  }

  /* ==================== 6. BURBUJA WHATSAPP CERRABLE ==================== */
  const waBubble = document.getElementById('wa-speech-bubble');
  const waBubbleClose = document.getElementById('wa-bubble-close');
  if (waBubble && waBubbleClose) {
    waBubbleClose.addEventListener('click', () => { waBubble.style.display = 'none'; });
  }

  /* ==================== 7. REVELADO SUAVE AL SCROLL ==================== */
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-motion');
    const targets = document.querySelectorAll('[data-aos]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    targets.forEach((t) => io.observe(t));
  }
})();
