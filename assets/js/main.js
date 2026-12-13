/**
 * DRONESEM (Drones E&M SpA) — Propuesta 3 Interactive Controller
 * Zero-dependency static ES module powering:
 * - Floating capsule header, mobile drawer & active section scroll-spy
 * - Interactive Multiesensor Lab (pixel-aligned clip-path slider + mode switcher + lazy video)
 * - 12-Column Editorial Bento Services category filter
 * - 4-Phase Flight Protocol Console with synchronized video stage
 * - Responsive auto-sliding carousels (Clients & Instagram)
 * - Accessible Service Detail Modal (<dialog>) with aerial video preview
 * - Quick-Select Service Chips & WhatsApp / Email quote workflow
 */

(() => {
  'use strict';

  const WHATSAPP_NUMBER = '56923824687';
  const CONTACT_EMAIL = 'dronesemspa@gmail.com';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  // Enforce WebKit/iOS Safari muted + inline playback attributes before play()
  function prepareInlineVideo(videoEl) {
    if (!videoEl) return;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.playsInline = true;
    videoEl.setAttribute('muted', '');
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('webkit-playsinline', '');
    videoEl.setAttribute('x-webkit-airplay', 'deny');
  }

  /* ==================== 1. HEADER SCROLL, MOBILE DRAWER & SCROLL SPY ==================== */
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  function updateHeaderState() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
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

    window.addEventListener(
      'resize',
      () => {
        if (window.innerWidth > 768 && !mobileNav.hidden) {
          setMobileMenu(false);
        }
      },
      { passive: true }
    );
  }

  const dropdownToggles = Array.from(document.querySelectorAll('.nav-dropdown-toggle'));
  const supportsDropdownHover = window.matchMedia('(hover: hover) and (pointer: fine)');

  function setNavDropdown(toggle, open) {
    if (!toggle) return;
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.setAttribute('aria-expanded', String(open));
    if (menu) menu.hidden = !open;
  }

  function closeNavDropdowns(except = null) {
    dropdownToggles.forEach((toggle) => {
      if (toggle !== except) {
        setNavDropdown(toggle, false);
      }
    });
  }
  dropdownToggles.forEach((toggle) => {
    const dropdownItem = toggle.closest('.nav-item--dropdown');

    dropdownItem?.addEventListener('pointerenter', (event) => {
      if (!supportsDropdownHover.matches || event.pointerType === 'touch') return;
      closeNavDropdowns(toggle);
      setNavDropdown(toggle, true);
    });

    dropdownItem?.addEventListener('pointerleave', (event) => {
      if (!supportsDropdownHover.matches || event.pointerType === 'touch') return;
      if (dropdownItem.matches(':focus-within')) return;
      setNavDropdown(toggle, false);
    });

    dropdownItem?.addEventListener('focusin', () => {
      closeNavDropdowns(toggle);
      setNavDropdown(toggle, true);
    });

    dropdownItem?.addEventListener('focusout', (event) => {
      const focusStayedInside = dropdownItem.contains(event.relatedTarget);
      const pointerStayedInside = supportsDropdownHover.matches && dropdownItem.matches(':hover');
      if (!focusStayedInside && !pointerStayedInside) setNavDropdown(toggle, false);
    });

    toggle.addEventListener('click', (event) => {
      // Mouse users open desktop menus by hovering; preserve click for touch and keyboard.
      if (supportsDropdownHover.matches) {
        if (event.detail > 0) return;
        closeNavDropdowns(toggle);
        setNavDropdown(toggle, true);
        return;
      }
      const willOpen = toggle.getAttribute('aria-expanded') !== 'true';
      closeNavDropdowns(toggle);
      setNavDropdown(toggle, willOpen);
    });
  });
  document.querySelectorAll('.nav-dropdown-link').forEach((link) => {
    link.addEventListener('click', () => closeNavDropdowns());
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.nav-item--dropdown')) closeNavDropdowns();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeNavDropdowns();
  });

  const spySections = ['tecnologia', 'servicios', 'sobre-nosotros', 'normativa-dgac', 'clientes', 'blog', 'contacto']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function updateActiveNav() {
    if (!spySections.length) return;
    const triggerY = 185;
    let currentId = '';

    for (const sec of spySections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= triggerY) {
        currentId = sec.id;
      }
    }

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

  /* ==================== 2. INTERACTIVE MULTISENSOR LAB (CLIP-PATH SLIDER) ==================== */
  const SENSOR_MODES = {
    thermal: {
      baseImg: 'assets/images/p3/sensor-thermal-rgb.webp',
      baseAlt: 'Vista óptica aérea de aerogenerador y subestación eléctrica en terreno montañoso',
      overlayImg: 'assets/images/p3/sensor-thermal-ir.webp',
      overlayAlt: 'Vista termográfica radiométrica resaltando anomalías térmicas en góndola y transformadores',
      leftLabel: 'SENSOR IR · RADIOMÉTRICO',
      rightLabel: 'ÓPTICO RGB · 4K',
      badge: 'DIAGNÓSTICO TÉRMICO',
      title: 'Detección temprana de puntos calientes en energía e industria',
      desc: 'Identificamos sobrecargas en transformadores, fallas de aislamiento en subestaciones, desgaste mecánico en aerogeneradores y celdas fotovoltaicas defectuosas sin cortar el suministro eléctrico.',
      metrics: [
        { dt: 'Sensibilidad Térmica', dd: '< 50 mK', mono: true },
        { dt: 'Entregables Técnicos', dd: 'Informe IR + GeoTIFF', mono: false },
        { dt: 'Reducción de Riesgo', dd: '0% Exposición en Altura', mono: false }
      ],
      video: 'assets/video/service-termografia.mp4',
      poster: 'assets/images/services/termografia-aerea.webp',
      videoCaption: 'CAPTURA REAL · TERMOGRAFÍA AÉREA',
      serviceKey: 'termografia'
    },
  };

  function initSensorLab() {
    const labSection = document.getElementById('tecnologia');
    const viewport = document.getElementById('sensor-compare');
    const baseImg = document.getElementById('compare-img-base');
    const overlayImg = document.getElementById('compare-img-overlay');
    const divider = document.getElementById('compare-divider');
    const rangeInput = document.getElementById('compare-range');
    const labelLeft = document.getElementById('compare-label-left');
    const labelRight = document.getElementById('compare-label-right');
    const specBadge = document.getElementById('spec-badge');
    const specTitle = document.getElementById('spec-title');
    const specDesc = document.getElementById('spec-desc');
    const specMetrics = document.getElementById('spec-metrics');
    const specVideo = document.getElementById('spec-preview-video');
    const specVideoCaption = document.getElementById('spec-video-caption');
    const specOpenModal = document.getElementById('spec-open-modal');
    const modeButtons = Array.from(document.querySelectorAll('[data-sensor-mode]'));

    if (!viewport || !overlayImg || !divider || !rangeInput) return;

    let currentPercent = Number(rangeInput.value) || 52;
    let userInteracted = false;
    let labVisible = false;
    let activeModeKey = 'thermal';
    let videoInitialized = false;

    // Direct compositor updates with -webkit prefixes (Safari 15-18 + Chrome/Firefox)
    function applySplit(percent, fromUser = false) {
      const clamped = Math.min(94, Math.max(6, Number(percent)));
      currentPercent = clamped;
      if (fromUser) {
        userInteracted = true;
      }

      const width = viewport.clientWidth || viewport.getBoundingClientRect().width || 0;
      const xPx = Math.round((clamped / 100) * width);
      const clipVal = `inset(0 ${(100 - clamped).toFixed(2)}% 0 0)`;
      const transformVal = `translate3d(${xPx}px, 0, 0)`;

      overlayImg.style.webkitClipPath = clipVal;
      overlayImg.style.clipPath = clipVal;
      divider.style.webkitTransform = transformVal;
      divider.style.transform = transformVal;
      viewport.dataset.percent = String(Math.round(clamped));
      rangeInput.value = String(Math.round(clamped));
      rangeInput.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }

    function updateFromClientX(clientX) {
      const rect = viewport.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      applySplit(pct, true);
    }

    // Native keyboard & accessibility slider support
    rangeInput.addEventListener('input', (e) => {
      applySplit(e.target.value, true);
    });

    rangeInput.addEventListener('change', (e) => {
      applySplit(e.target.value, true);
    });

    // Direct pointer/touch drag on viewport (fixes iOS Safari range thumb-only limitation)
    let isDragging = false;
    viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      isDragging = true;
      updateFromClientX(e.clientX);
      if (typeof viewport.setPointerCapture === 'function') {
        try {
          viewport.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      updateFromClientX(e.clientX);
    });

    const stopDrag = () => {
      isDragging = false;
    };
    viewport.addEventListener('pointerup', stopDrag);
    viewport.addEventListener('pointercancel', stopDrag);

    viewport.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches.length === 1) {
          updateFromClientX(e.touches[0].clientX);
        }
      },
      { passive: true }
    );

    viewport.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches && e.touches.length === 1) {
          updateFromClientX(e.touches[0].clientX);
        }
      },
      { passive: true }
    );

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => applySplit(currentPercent, false));
      ro.observe(viewport);
    } else {
      window.addEventListener('resize', () => applySplit(currentPercent, false), { passive: true });
    }

    applySplit(currentPercent, false);

    // Expose tiny hook for motion.js initial reveal demo sweep
    window.DronesemSensorLab = {
      setPercent(pct) {
        applySplit(pct, false);
      },
      hasInteracted() {
        return userInteracted;
      }
    };

    function playSpecVideoIfAllowed() {
      if (!specVideo || prefersReducedMotion || saveData || !labVisible || document.hidden) return;
      prepareInlineVideo(specVideo);
      if (!videoInitialized) {
        videoInitialized = true;
        const initialSrc = specVideo.dataset.src || SENSOR_MODES[activeModeKey].video;
        specVideo.src = initialSrc;
        specVideo.load();
      }
      const p = specVideo.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }

    function switchSpecVideo(videoSrc, posterSrc) {
      if (!specVideo) return;
      prepareInlineVideo(specVideo);
      specVideo.poster = posterSrc;
      specVideo.dataset.src = videoSrc;

      if (prefersReducedMotion || saveData) {
        specVideo.pause();
        specVideo.removeAttribute('src');
        specVideo.load();
        return;
      }

      specVideo.classList.add('is-switching');
      videoInitialized = true;
      specVideo.src = videoSrc;
      specVideo.load();

      const finishFade = () => {
        specVideo.classList.remove('is-switching');
      };

      specVideo.addEventListener('loadeddata', finishFade, { once: true });
      specVideo.addEventListener('canplay', finishFade, { once: true });
      window.setTimeout(finishFade, 420);

      if (labVisible && !document.hidden) {
        const p = specVideo.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
    }

    function setSensorMode(modeKey) {
      const mode = SENSOR_MODES[modeKey];
      if (!mode || modeKey === activeModeKey) return;
      activeModeKey = modeKey;

      modeButtons.forEach((btn) => {
        const isActive = btn.dataset.sensorMode === modeKey;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });

      if (baseImg) {
        baseImg.src = mode.baseImg;
        baseImg.alt = mode.baseAlt;
      }
      if (overlayImg) {
        overlayImg.src = mode.overlayImg;
        overlayImg.alt = mode.overlayAlt;
      }
      if (labelLeft) labelLeft.textContent = mode.leftLabel;
      if (labelRight) labelRight.textContent = mode.rightLabel;
      if (specBadge) specBadge.textContent = mode.badge;
      if (specTitle) specTitle.textContent = mode.title;
      if (specDesc) specDesc.textContent = mode.desc;
      if (specVideoCaption) specVideoCaption.textContent = mode.videoCaption;
      if (specOpenModal) specOpenModal.dataset.openService = mode.serviceKey;

      if (specMetrics) {
        specMetrics.innerHTML = '';
        mode.metrics.forEach((item) => {
          const wrap = document.createElement('div');
          wrap.className = 'spec-metric-item';
          const dt = document.createElement('dt');
          dt.textContent = item.dt;
          const dd = document.createElement('dd');
          if (item.mono) dd.className = 'mono-num';
          dd.textContent = item.dd;
          wrap.appendChild(dt);
          wrap.appendChild(dd);
          specMetrics.appendChild(wrap);
        });
      }

      switchSpecVideo(mode.video, mode.poster);

      if (!prefersReducedMotion && window.gsap && specTitle && specDesc) {
        window.gsap.fromTo(
          [specBadge, specTitle, specDesc, specMetrics],
          { opacity: 0.45, y: 6 },
          { opacity: 1, y: 0, duration: 0.28, stagger: 0.03, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }
    }

    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        userInteracted = true;
        setSensorMode(btn.dataset.sensorMode);
      });
    });

    if (labSection && specVideo && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          labVisible = entries[0].isIntersecting;
          if (labVisible) {
            playSpecVideoIfAllowed();
          } else if (videoInitialized) {
            specVideo.pause();
          }
        },
        { rootMargin: '180px 0px', threshold: 0.05 }
      );
      io.observe(labSection);
    }

    document.addEventListener('visibilitychange', () => {
      if (!specVideo || !videoInitialized) return;
      if (document.hidden) {
        specVideo.pause();
      } else if (labVisible) {
        playSpecVideoIfAllowed();
      }
    });
  }

  initSensorLab();

  /* ==================== 3. BENTO SERVICES CATEGORY FILTER ==================== */
  function initServiceFilters() {
    const grid = document.getElementById('bento-services-grid');
    const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
    const cards = Array.from(document.querySelectorAll('#bento-services-grid .service-card'));
    if (!grid || !filterButtons.length || !cards.length) return;

    function applyFilter(category) {
      filterButtons.forEach((btn) => {
        const active = btn.dataset.filter === category;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      grid.classList.toggle('is-filtered', category !== 'all');

      const visibleCards = [];
      cards.forEach((card) => {
        const match = category === 'all' || card.dataset.category === category;
        card.classList.toggle('is-filtered-out', !match);
        if (match) {
          visibleCards.push(card);
        }
      });

      if (!prefersReducedMotion && window.gsap && visibleCards.length) {
        window.gsap.fromTo(
          visibleCards,
          { opacity: 0, y: 14, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.34,
            stagger: 0.04,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }
        );
      }

      if (window.ScrollTrigger) {
        window.requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.dataset.filter || 'all');
      });
    });

    document.querySelectorAll('[data-service-filter-link]').forEach((link) => {
      link.addEventListener('click', () => {
        applyFilter(link.dataset.serviceFilterLink || 'all');
        closeNavDropdowns();
      });
    });
  }

  initServiceFilters();

  /* ==================== 4. 4-PHASE FLIGHT PROTOCOL CONSOLE ==================== */
  const PROTOCOL_STAGES = [
    {
      badge: 'FASE 01 · APROBACIÓN AERONÁUTICA',
      detail:
        'Verificamos zonas restringidas, NOTAM vigentes, pólizas aprobadas por la Junta Aeronáutica Civil y trazamos grillas de vuelo con traslape óptimo antes de despegar.',
      tags: ['Permiso DGAC', 'Póliza JAC', 'Matriz de Riesgo'],
      video: 'assets/video/operacion-solar.mp4',
      poster: 'assets/images/services/fotogrametria-aerea.webp'
    },
    {
      badge: 'FASE 02 · CAPTURA EN TERRENO',
      detail:
        'Pilotos RPA con credenciales vigentes ejecutan misiones autónomas o asistidas con posicionamiento RTK/PPK y sensores calibrados en faenas mineras, solares y urbanas.',
      tags: ['Pilotos RPA DGAC', 'Sensores RGB / IR / LiDAR', 'Telemetría RTK'],
      video: 'assets/video/service-inspecciones.mp4',
      poster: 'assets/images/services/inspecciones-aereas.webp'
    },
    {
      badge: 'FASE 03 · PROCESAMIENTO DE INGENIERÍA',
      detail:
        'Nuestro equipo técnico procesa las capturas en estaciones dedicadas para generar nubes de puntos clasificadas, mapas radiométricos calibrados y reportes con hallazgos críticos.',
      tags: ['Ortomosaicos 4K', 'Nubes LAS / DEM', 'Auditoría Térmica'],
      video: 'assets/video/service-fotogrametria.mp4',
      poster: 'assets/images/services/termografia-aerea.webp'
    },
    {
      badge: 'FASE 04 · ENTREGA Y SOPORTE',
      detail:
        'Entregamos archivos listos para plataformas CAD/GIS y revisión gerencial, asegurando trazabilidad completa para auditorías operacionales y mantenimiento predictivo.',
      tags: ['CAD / GIS Ready', 'Informe Ejecutivo', 'Soporte Post-Misión'],
      video: 'assets/video/dronesem-hero.mp4',
      poster: 'assets/images/hero-drone.webp'
    }
  ];

  function initProtocolConsole() {
    const consoleRoot = document.querySelector('.protocol-console');
    const stepButtons = Array.from(document.querySelectorAll('[data-protocol-step]'));
    const videoEl = document.getElementById('protocol-video');
    const badgeEl = document.getElementById('protocol-stage-badge');
    const detailEl = document.getElementById('protocol-stage-detail');
    const tagsEl = document.getElementById('protocol-stage-tags');
    if (!consoleRoot || !stepButtons.length) return;

    let activeStep = 0;
    let isVisible = false;
    let videoLoaded = false;

    function playVideoIfAllowed() {
      if (!videoEl || prefersReducedMotion || saveData || !isVisible || document.hidden) return;
      prepareInlineVideo(videoEl);
      if (!videoLoaded) {
        videoLoaded = true;
        videoEl.src = videoEl.dataset.src || PROTOCOL_STAGES[activeStep].video;
        videoEl.load();
      }
      const p = videoEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }

    function setProtocolStep(stepIndex) {
      const idx = Number(stepIndex);
      const stage = PROTOCOL_STAGES[idx];
      if (!stage || idx === activeStep) return;
      activeStep = idx;

      stepButtons.forEach((btn) => {
        const isCurrent = Number(btn.dataset.protocolStep) === idx;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });

      if (badgeEl) badgeEl.textContent = stage.badge;
      if (detailEl) detailEl.textContent = stage.detail;
      if (tagsEl) {
        tagsEl.innerHTML = '';
        stage.tags.forEach((label) => {
          const span = document.createElement('span');
          span.className = 'dark-tag';
          span.textContent = label;
          tagsEl.appendChild(span);
        });
      }

      if (videoEl) {
        prepareInlineVideo(videoEl);
        videoEl.poster = stage.poster;
        videoEl.dataset.src = stage.video;

        if (!prefersReducedMotion && !saveData) {
          videoEl.classList.add('is-switching');
          videoLoaded = true;
          videoEl.src = stage.video;
          videoEl.load();

          const done = () => videoEl.classList.remove('is-switching');
          videoEl.addEventListener('loadeddata', done, { once: true });
          videoEl.addEventListener('canplay', done, { once: true });
          window.setTimeout(done, 420);

          if (isVisible && !document.hidden) {
            const p = videoEl.play();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {});
            }
          }
        }
      }

      if (!prefersReducedMotion && window.gsap && detailEl && tagsEl) {
        window.gsap.fromTo(
          [badgeEl, detailEl, tagsEl],
          { opacity: 0.45, y: 6 },
          { opacity: 1, y: 0, duration: 0.28, stagger: 0.03, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }
    }

    stepButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setProtocolStep(btn.dataset.protocolStep);
      });
    });

    if (videoEl && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
          if (isVisible) {
            playVideoIfAllowed();
          } else if (videoLoaded) {
            videoEl.pause();
          }
        },
        { rootMargin: '200px 0px', threshold: 0.05 }
      );
      io.observe(consoleRoot);
    }

    document.addEventListener('visibilitychange', () => {
      if (!videoEl || !videoLoaded) return;
      if (document.hidden) {
        videoEl.pause();
      } else if (isVisible) {
        playVideoIfAllowed();
      }
    });
  }

  initProtocolConsole();

  /* ==================== 5. AUTO-SLIDING CAROUSELS ==================== */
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
      this.isInView = true;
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

      if (!slideWidth) return;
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

      this.track.style.transition = animate ? '' : 'none';
      const offset = Math.round(this.currentIndex * this.stepPx);
      this.track.style.transform = `translate3d(-${offset}px, 0, 0)`;

      if (!animate) {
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
        if (!this.isPaused && this.isInView && !document.hidden) {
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

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            this.isInView = entries[0].isIntersecting;
          },
          { threshold: 0.05 }
        );
        io.observe(this.root);
      }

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

      window.addEventListener(
        'load',
        () => {
          this.measure();
        },
        { once: true }
      );
    }
  }

  document.querySelectorAll('[data-carousel]').forEach((el) => new ResponsiveCarousel(el));

  /* ==================== 6. QUICK-SELECT SERVICE CHIPS & CONTACT FORM ==================== */
  const serviceSelect = document.getElementById('cf-service');
  const quickChips = Array.from(document.querySelectorAll('[data-quick-service]'));

  function syncQuickChips(selectedValue) {
    quickChips.forEach((chip) => {
      const match = chip.dataset.quickService === selectedValue;
      chip.classList.toggle('is-selected', match);
      chip.setAttribute('aria-pressed', String(match));
    });
  }

  if (quickChips.length && serviceSelect) {
    quickChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('is-selected')));
      chip.addEventListener('click', () => {
        const val = chip.dataset.quickService;
        if (val) {
          serviceSelect.value = val;
          syncQuickChips(val);
        }
      });
    });

    serviceSelect.addEventListener('change', () => {
      syncQuickChips(serviceSelect.value);
    });
  }

  /* ==================== 7. SERVICE DETAIL MODAL (<dialog> + VIDEO) ==================== */
  const SERVICES_DATA = {
    inspecciones: {
      kicker: 'Infraestructura Crítica · AOC 1659 DGAC',
      title: 'Inspecciones Aéreas',
      image: 'assets/images/services/inspecciones-aereas.webp',
      video: 'assets/video/service-inspecciones.mp4',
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
      video: 'assets/video/service-seguridad.mp4',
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
      video: 'assets/video/service-fotogrametria.mp4',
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
      video: 'assets/video/service-termografia.mp4',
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
      video: 'assets/video/service-rescate.mp4',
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
  };

  const modal = document.getElementById('service-modal');
  const modalCloseBtn = document.getElementById('modal-close');
  const modalImage = document.getElementById('modal-image');
  const modalVideo = document.getElementById('modal-video');
  const modalVideoToggle = document.getElementById('modal-video-toggle');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalDeliverables = document.getElementById('modal-deliverables');
  const modalIndustries = document.getElementById('modal-industries');
  const modalWaCta = document.getElementById('modal-wa-cta');
  const modalContactCta = document.getElementById('modal-contact-cta');

  let lastTriggerBtn = null;
  let activeServiceKey = null;
  let isModalClosing = false;

  function syncModalVideoToggle(paused) {
    if (!modalVideoToggle) return;
    modalVideoToggle.setAttribute('aria-pressed', String(paused));
    modalVideoToggle.setAttribute('aria-label', paused ? 'Reproducir video del servicio' : 'Pausar video del servicio');
  }

  function stopModalVideo() {
    if (!modalVideo) return;
    modalVideo.pause();
    modalVideo.classList.remove('is-ready');
    modalVideo.removeAttribute('src');
    modalVideo.load();
    if (modalVideoToggle) {
      modalVideoToggle.hidden = true;
    }
  }

  function loadModalVideo(videoSrc) {
    if (!modalVideo) return;
    stopModalVideo();
    if (!videoSrc || prefersReducedMotion || saveData) return;

    prepareInlineVideo(modalVideo);
    modalVideo.src = videoSrc;
    modalVideo.load();

    const onReady = () => {
      modalVideo.classList.add('is-ready');
    };
    modalVideo.addEventListener('loadeddata', onReady, { once: true });
    modalVideo.addEventListener('canplay', onReady, { once: true });
    modalVideo.addEventListener('playing', onReady, { once: true });

    const playPromise = modalVideo.play();
    if (modalVideoToggle) {
      modalVideoToggle.hidden = false;
      syncModalVideoToggle(false);
    }
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        syncModalVideoToggle(true);
      });
    }
  }

  function openServiceModal(key, triggerBtn) {
    const data = SERVICES_DATA[key];
    if (!modal || !data) return;

    isModalClosing = false;
    modal.classList.remove('is-closing');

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

    document.documentElement.classList.add('modal-open');
    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }

    loadModalVideo(data.video);

    if (!prefersReducedMotion && window.gsap) {
      const items = modalDeliverables.querySelectorAll('li');
      window.gsap.fromTo(
        items,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.28, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }
  }

  function finishModalClose() {
    stopModalVideo();
    document.documentElement.classList.remove('modal-open');
    modal.classList.remove('is-closing');
    isModalClosing = false;
    if (typeof modal.close === 'function' && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    if (lastTriggerBtn) {
      lastTriggerBtn.focus();
      lastTriggerBtn = null;
    }
  }

  function closeServiceModal() {
    if (!modal || isModalClosing) return;
    if (prefersReducedMotion || !modal.open) {
      finishModalClose();
      return;
    }
    isModalClosing = true;
    modal.classList.add('is-closing');
    window.setTimeout(finishModalClose, 175);
  }

  if (modalVideoToggle && modalVideo) {
    modalVideoToggle.addEventListener('click', () => {
      if (modalVideo.paused) {
        modalVideo.play().catch(() => {});
        syncModalVideoToggle(false);
      } else {
        modalVideo.pause();
        syncModalVideoToggle(true);
      }
    });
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
    modal.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeServiceModal();
    });
  }

  if (modalContactCta) {
    modalContactCta.addEventListener('click', () => {
      const data = SERVICES_DATA[activeServiceKey];
      if (serviceSelect && data && data.formOption) {
        serviceSelect.value = data.formOption;
        syncQuickChips(data.formOption);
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

  /* ==================== 8. CONTACT FORM (WHATSAPP + MAILTO) ==================== */
  const contactForm = document.getElementById('contact-form');
  const sendEmailBtn = document.getElementById('send-email-btn');
  const formFeedback = document.getElementById('form-feedback');

  function showFeedback(text, isError = false) {
    if (!formFeedback) return;
    formFeedback.textContent = text;
    formFeedback.classList.toggle('is-error', isError);
    formFeedback.classList.toggle('is-success', !isError);
  }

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
        'Hola equipo de Dronesem,',
        '',
        `Nombre: ${data.name}`,
        data.company ? `Empresa: ${data.company}` : null,
        `Correo de contacto: ${data.email}`,
        `Servicio de interés: ${data.service}`,
        '',
        'Detalle del proyecto:',
        data.message
      ]
        .filter((line) => line !== null)
        .join('\n');

      showFeedback('Abriendo tu cliente de correo hacia dronesemspa@gmail.com...', false);
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
