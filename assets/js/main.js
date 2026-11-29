/**
 * DRONESEM (Drones E&M SpA) — Main Interactive Controller
 * Lightweight, zero-dependency ES module for navigation, auto-sliding carousels,
 * accessible service detail modals, and direct WhatsApp/email quote workflows.
 */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '56947595443';
  const CONTACT_EMAIL = 'contacto@dronesem.cl';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==================== 1. HEADER SCROLL & MOBILE DRAWER ==================== */
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 28);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  function setMobileMenu(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    mobileNav.hidden = !open;
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!isOpen);
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMobileMenu(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && !mobileNav.hidden) {
        setMobileMenu(false);
      }
    }, { passive: true });
  }

  // Accurate Scroll-Position Active Navigation Spy
  const spySections = ['sobre-nosotros', 'servicios', 'contacto']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateActiveNav() {
    if (!spySections.length) return;
    const triggerY = 180;
    let currentId = '';

    for (const sec of spySections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= triggerY) {
        currentId = sec.id;
      }
    }

    // Near very bottom of page, keep Contacto highlighted if visible
    const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
    if (nearBottom) {
      currentId = 'contacto';
    }

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', Boolean(currentId) && link.getAttribute('href') === `#${currentId}`);
    });
  }

  window.addEventListener('scroll', updateActiveNav, { passive: true });
  updateActiveNav();

  /* ==================== 2. AUTO-SLIDING CAROUSELS ==================== */
  class ResponsiveCarousel {
    constructor(root) {
      this.root = root;
      this.viewport = root.querySelector('.carousel-viewport');
      this.track = root.querySelector('.carousel-track');
      this.slides = Array.from(root.querySelectorAll('.carousel-slide'));
      this.prevBtn = root.querySelector('.carousel-arrow.prev');
      this.nextBtn = root.querySelector('.carousel-arrow.next');
      this.dotsContainer = root.querySelector('.carousel-dots');
      this.autoplayMs = Number(root.dataset.autoplay) || 4000;

      this.currentIndex = 0;
      this.maxIndex = 0;
      this.stepPx = 0;
      this.timer = null;
      this.isPaused = false;
      this.touchStartX = 0;
      this.touchDeltaX = 0;

      if (!this.viewport || !this.track || !this.slides.length) return;
      this.bindEvents();
      this.measure();
      this.startAutoplay();
    }

    measure() {
      const firstSlide = this.slides[0];
      const slideWidth = firstSlide.getBoundingClientRect().width;
      const trackStyle = window.getComputedStyle(this.track);
      const gap = parseFloat(trackStyle.columnGap || trackStyle.gap) || 0;
      const viewportWidth = this.viewport.getBoundingClientRect().width;

      this.stepPx = slideWidth + gap;
      const visibleCount = Math.max(1, Math.round((viewportWidth + gap) / this.stepPx));
      this.maxIndex = Math.max(0, this.slides.length - visibleCount);
      if (this.currentIndex > this.maxIndex) {
        this.currentIndex = this.maxIndex;
      }

      this.renderDots();
      this.goTo(this.currentIndex, false);
    }

    renderDots() {
      if (!this.dotsContainer) return;
      const count = this.maxIndex + 1;
      this.dotsContainer.innerHTML = '';

      for (let i = 0; i < count; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'carousel-dot';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-label', `Ir a la vista ${i + 1} de ${count}`);
        btn.setAttribute('aria-selected', String(i === this.currentIndex));
        btn.addEventListener('click', () => {
          this.goTo(i);
          this.resetAutoplay();
        });
        this.dotsContainer.appendChild(btn);
      }
    }

    goTo(index, animate = true) {
      const clamped = this.maxIndex === 0 ? 0 : ((index % (this.maxIndex + 1)) + (this.maxIndex + 1)) % (this.maxIndex + 1);
      this.currentIndex = clamped;

      if (!animate) {
        this.track.style.transition = 'none';
      } else {
        this.track.style.transition = '';
      }

      const offset = Math.round(this.currentIndex * this.stepPx);
      this.track.style.transform = `translate3d(-${offset}px, 0, 0)`;

      if (!animate) {
        // Force style flush so subsequent transitions animate cleanly
        void this.track.offsetHeight;
        this.track.style.transition = '';
      }

      if (this.dotsContainer) {
        Array.from(this.dotsContainer.children).forEach((dot, idx) => {
          dot.setAttribute('aria-selected', String(idx === this.currentIndex));
        });
      }
    }

    next() {
      this.goTo(this.currentIndex + 1);
    }

    prev() {
      this.goTo(this.currentIndex - 1);
    }

    startAutoplay() {
      if (prefersReducedMotion || this.autoplayMs <= 0 || this.maxIndex === 0) return;
      this.stopAutoplay();
      this.timer = window.setInterval(() => {
        if (!this.isPaused && !document.hidden) {
          this.next();
        }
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

    bindEvents() {
      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', () => {
          this.prev();
          this.resetAutoplay();
        });
      }
      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', () => {
          this.next();
          this.resetAutoplay();
        });
      }

      this.root.addEventListener('mouseenter', () => {
        this.isPaused = true;
      });
      this.root.addEventListener('mouseleave', () => {
        this.isPaused = false;
      });
      this.root.addEventListener('focusin', () => {
        this.isPaused = true;
      });
      this.root.addEventListener('focusout', (e) => {
        if (!this.root.contains(e.relatedTarget)) {
          this.isPaused = false;
        }
      });

      // Touch Swipe Support
      this.viewport.addEventListener(
        'touchstart',
        (e) => {
          this.touchStartX = e.touches[0].clientX;
          this.touchDeltaX = 0;
          this.isPaused = true;
        },
        { passive: true }
      );

      this.viewport.addEventListener(
        'touchmove',
        (e) => {
          this.touchDeltaX = e.touches[0].clientX - this.touchStartX;
        },
        { passive: true }
      );

      this.viewport.addEventListener(
        'touchend',
        () => {
          if (Math.abs(this.touchDeltaX) > 40) {
            if (this.touchDeltaX < 0) this.next();
            else this.prev();
          }
          this.isPaused = false;
          this.resetAutoplay();
        },
        { passive: true }
      );

      let resizeTimer = null;
      window.addEventListener(
        'resize',
        () => {
          window.clearTimeout(resizeTimer);
          resizeTimer = window.setTimeout(() => {
            this.measure();
            this.startAutoplay();
          }, 120);
        },
        { passive: true }
      );
    }
  }

  document.querySelectorAll('[data-carousel]').forEach((el) => new ResponsiveCarousel(el));

  /* ==================== 3. SERVICE DETAIL MODAL ==================== */
  const SERVICES_DATA = {
    inspecciones: {
      kicker: 'Infraestructura Crítica · AOC 1659 DGAC',
      title: 'Inspecciones Aéreas',
      image: 'assets/images/services/inspecciones-aereas.webp',
      alt: 'Inspección aérea con drones de infraestructura energética y torres en Chile',
      formOption: 'Inspecciones Aéreas',
      summary:
        'Evaluamos estructuras críticas y activos industriales en altura con cámaras ópticas de alto zoom y telemetría de precisión, eliminando riesgos para personal y evitando detenciones operacionales costosas.',
      deliverables: [
        'Inspección visual en ultra alta resolución de torres, aerogeneradores, puentes y techumbres.',
        'Detección temprana de corrosión, fisuras estructurales, pernos sueltos o desgaste.',
        'Reporte fotográfico georreferenciado con clasificación de hallazgos críticos.',
        'Ejecución bajo permisos DGAC y estrictos protocolos de seguridad industrial.'
      ],
      industries: ['Energía', 'Minería', 'Construcción', 'Infraestructura Pública']
    },
    seguridad: {
      kicker: 'Vigilancia y Monitoreo en Tiempo Real',
      title: 'Seguridad y Vigilancia',
      image: 'assets/images/services/seguridad-vigilancia.webp',
      alt: 'Vigilancia aérea nocturna con drones en recintos industriales y urbanos',
      formOption: 'Seguridad y Vigilancia',
      summary:
        'Rondas aéreas automatizadas, control perimetral de grandes extensiones y filmación aérea con transmisión en vivo hacia centros de control para prevención y respuesta oportuna.',
      deliverables: [
        'Monitoreo aéreo en tiempo real diurno y nocturno con cámaras ópticas y térmicas.',
        'Cobertura perimetral rápida en parques industriales, faenas, condominios y municipios.',
        'Filmación aérea profesional y seguimiento de activos estratégicos.',
        'Integración con protocolos de seguridad privada y operadores RPA certificados.'
      ],
      industries: ['Seguridad Industrial', 'Municipios', 'Logística', 'Condominios']
    },
    fotogrametria: {
      kicker: 'RGB · LiDAR · Análisis Multiespectral',
      title: 'Fotogrametría Aérea',
      image: 'assets/images/services/fotogrametria-aerea.webp',
      alt: 'Levantamiento topográfico y fotogrametría aérea con drones en Chile',
      formOption: 'Fotogrametría Aérea',
      summary:
        'Levantamientos topográficos avanzados con precisión centimétrica integrando sensores RGB, LiDAR y multiespectrales, reduciendo tiempos de captura en terreno frente a topografía tradicional.',
      deliverables: [
        'Ortomosaicos georreferenciados en alta resolución y apoyo RTK/PPK.',
        'Modelos Digitales de Elevación (DEM/DSM), curvas de nivel y nubes de puntos 3D.',
        'Cubicación de acopios, movimiento de tierras y avance periódico de obras.',
        'Mapas multiespectrales (NDVI) para agricultura de precisión y estudios ambientales.'
      ],
      industries: ['Minería', 'Construcción', 'Agricultura', 'Medio Ambiente']
    },
    termografia: {
      kicker: 'Diagnóstico Radiométrico Aéreo',
      title: 'Termografía Aérea',
      image: 'assets/images/services/termografia-aerea.webp',
      alt: 'Inspección térmica aérea sobre paneles fotovoltaicos e instalaciones eléctricas',
      formOption: 'Termografía Aérea',
      summary:
        'Inspección térmica radiométrica con drones de grado industrial para localizar puntos calientes, fallas de aislamiento y anomalías eléctricas antes de que generen fallas mayores.',
      deliverables: [
        'Auditoría termográfica completa de plantas fotovoltaicas e inversores.',
        'Detección de puntos calientes en subestaciones y líneas de alta y media tensión.',
        'Evaluación de eficiencia energética en cubiertas, ductos y envolventes industriales.',
        'Informe radiométrico georreferenciado con severidad térmica por componente.'
      ],
      industries: ['Energía Solar', 'Transmisión Eléctrica', 'Industria', 'Edificación']
    },
    rescate: {
      kicker: 'Apoyo Aéreo Especializado SAR',
      title: 'Búsqueda y Rescate',
      image: 'assets/images/services/busqueda-rescate.webp',
      alt: 'Operación de búsqueda y rescate en zona de montaña con apoyo aéreo de drones',
      formOption: 'Búsqueda y Rescate',
      summary:
        'Despliegue rápido de aeronaves RPA equipadas con cámaras térmicas y zoom óptico de largo alcance para rastreo en cordillera, zonas agrestes o emergencias con baja visibilidad.',
      deliverables: [
        'Barrido aéreo de grandes cuadrantes en menor tiempo y con menor exposición humana.',
        'Detección térmica de personas en condiciones nocturnas o vegetación densa.',
        'Transmisión de coordenadas GPS precisas en tiempo real a brigadas en tierra.',
        'Evaluación inmediata de zonas afectadas por emergencias o deslizamientos.'
      ],
      industries: ['Emergencias', 'Alta Montaña', 'Municipios', 'Faenas Remotas']
    },
    cableado: {
      kicker: 'Tendido Hilo Guía con Drones',
      title: 'Cableado con dron',
      image: 'assets/images/services/cableado-dron.webp',
      alt: 'Tendido de hilo guía con dron en líneas de distribución y transmisión eléctrica',
      formOption: 'Cableado con dron',
      summary:
        'Tendido aéreo seguro y eficiente de hilo guía en líneas de distribución y transmisión eléctrica, sorteando quebradas, ríos, carreteras o zonas boscosas sin impacto ambiental innecesario.',
      deliverables: [
        'Lanzamiento controlado de hilo guía entre torres y postes de difícil acceso.',
        'Reducción drástica de tiempos de ejecución y exposición de cuadrillas en altura.',
        'Menor intervención de vegetación y terrenos protegidos.',
        'Planificación aeronáutica dedicada bajo normativa DGAC vigente.'
      ],
      industries: ['Transmisión Eléctrica', 'Distribución', 'Telecomunicaciones', 'Ingeniería']
    },
    tecnico: {
      kicker: 'Soporte Técnico y Arriendo RPA',
      title: 'Servicio técnico',
      image: 'assets/images/services/servicio-tecnico.webp',
      alt: 'Mantenimiento técnico especializado y calibración de drones industriales',
      formOption: 'Servicio técnico y Arriendo',
      summary:
        'Diagnóstico, mantención preventiva, calibración de sensores y soporte técnico especializado para flotas profesionales, junto con arriendo de drones industriales y pilotos RPA certificados.',
      deliverables: [
        'Mantenimiento preventivo, diagnóstico electrónico y actualización de firmware.',
        'Calibración de IMU, brújula, gimbals y sensores multiespectrales/térmicos.',
        'Arriendo de drones profesionales industriales con o sin piloto RPA certificado.',
        'Asesoría técnica en configuración y cumplimiento de registro ante la DGAC.'
      ],
      industries: ['Empresas Operadoras', 'Minería', 'Ingeniería', 'Contratistas']
    },
    academia: {
      kicker: 'Formación Aeronáutica RPA DGAC',
      title: 'Academia de Drones',
      image: 'assets/images/services/academia-drones.webp',
      alt: 'Entrenamiento profesional de pilotos RPA en la Academia de Drones de Dronesem',
      formOption: 'Academia de Drones',
      summary:
        'Capacitación profesional teórica y práctica orientada a empresas y futuros pilotos, entregando formación rigurosa para la obtención de certificación de operador RPA ante la DGAC.',
      deliverables: [
        'Preparación integral para credencial y certificación de operador RPA DGAC.',
        'Instrucción práctica de vuelo seguro en terreno con equipos profesionales.',
        'Capacitación corporativa a medida para equipos de ingeniería y operaciones.',
        'Énfasis en normativa aeronáutica chilena, gestión de riesgo y seguridad operacional.'
      ],
      industries: ['Profesionales', 'Equipos Corporativos', 'Ingeniería', 'Instituciones']
    }
  };

  const modal = document.getElementById('service-modal');
  const modalCloseBtn = document.getElementById('modal-close');
  const modalImage = document.getElementById('modal-image');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalDeliverables = document.getElementById('modal-deliverables');
  const modalIndustries = document.getElementById('modal-industries');
  const modalWaCta = document.getElementById('modal-wa-cta');
  const modalContactCta = document.getElementById('modal-contact-cta');
  const serviceSelect = document.getElementById('cf-service');

  let lastTriggerBtn = null;
  let activeServiceKey = null;

  function openServiceModal(key, triggerBtn) {
    const data = SERVICES_DATA[key];
    if (!modal || !data) return;

    activeServiceKey = key;
    lastTriggerBtn = triggerBtn || null;

    modalImage.src = data.image;
    modalImage.alt = data.alt;
    modalKicker.textContent = data.kicker;
    modalTitle.textContent = data.title;
    modalSummary.textContent = data.summary;

    modalDeliverables.innerHTML = '';
    data.deliverables.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      modalDeliverables.appendChild(li);
    });

    modalIndustries.innerHTML = '';
    data.industries.forEach((tag) => {
      const span = document.createElement('span');
      span.className = 'modal-tag';
      span.textContent = tag;
      modalIndustries.appendChild(span);
    });

    const waText = `Hola, quiero mas información sobre ${data.title}`;
    modalWaCta.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
  }

  function closeServiceModal() {
    if (!modal) return;
    if (typeof modal.close === 'function') {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    if (lastTriggerBtn) {
      lastTriggerBtn.focus();
      lastTriggerBtn = null;
    }
  }

  document.querySelectorAll('[data-open-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openServiceModal(btn.dataset.openService, btn);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeServiceModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeServiceModal();
      }
    });
  }

  if (modalContactCta) {
    modalContactCta.addEventListener('click', () => {
      const data = SERVICES_DATA[activeServiceKey];
      if (serviceSelect && data && data.formOption) {
        serviceSelect.value = data.formOption;
      }
      closeServiceModal();
      const contactSection = document.getElementById('contacto');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
      const nameField = document.getElementById('cf-name');
      if (nameField) {
        window.setTimeout(() => nameField.focus(), 350);
      }
    });
  }

  /* ==================== 4. CONTACT FORM (WHATSAPP + MAILTO) ==================== */
  const contactForm = document.getElementById('contact-form');
  const sendEmailBtn = document.getElementById('send-email-btn');
  const formFeedback = document.getElementById('form-feedback');

  function getValidatedFormData() {
    if (!contactForm) return null;
    const name = contactForm.querySelector('#cf-name').value.trim();
    const company = contactForm.querySelector('#cf-company').value.trim();
    const email = contactForm.querySelector('#cf-email').value.trim();
    const service = contactForm.querySelector('#cf-service').value;
    const message = contactForm.querySelector('#cf-message').value.trim();

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !email || !message) {
      showFeedback('Por favor completa nombre, correo electrónico y detalle de tu proyecto.', true);
      return null;
    }

    if (!emailOk) {
      showFeedback('Ingresa un correo electrónico válido para poder responderte.', true);
      return null;
    }

    return { name, company, email, service, message };
  }

  function showFeedback(text, isError = false) {
    if (!formFeedback) return;
    formFeedback.textContent = text;
    formFeedback.classList.toggle('is-error', isError);
    formFeedback.classList.toggle('is-success', !isError);
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = getValidatedFormData();
      if (!data) return;

      const lines = [
        'Hola, quiero más información sobre servicios de Dronesem.',
        `Nombre: ${data.name}`,
        data.company ? `Empresa: ${data.company}` : null,
        `Correo: ${data.email}`,
        `Servicio: ${data.service}`,
        `Detalle: ${data.message}`
      ].filter(Boolean);

      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
      showFeedback('Abriendo WhatsApp con el resumen de tu solicitud...', false);
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  if (sendEmailBtn) {
    sendEmailBtn.addEventListener('click', () => {
      const data = getValidatedFormData();
      if (!data) return;

      const subject = `Cotización ${data.service} — ${data.name}${data.company ? ` (${data.company})` : ''}`;
      const body = [
        `Hola equipo de Dronesem,`,
        ``,
        `Nombre: ${data.name}`,
        data.company ? `Empresa: ${data.company}` : null,
        `Correo de contacto: ${data.email}`,
        `Servicio de interés: ${data.service}`,
        ``,
        `Detalle del proyecto:`,
        data.message
      ]
        .filter((line) => line !== null)
        .join('\n');

      showFeedback('Abriendo tu cliente de correo hacia contacto@dronesem.cl...', false);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
