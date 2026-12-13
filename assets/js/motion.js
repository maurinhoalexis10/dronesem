/**
 * DRONESEM (Drones E&M SpA) — Propuesta 3 Motion, Multi-Feed Video & LiDAR Engine
 * Pure static vanilla JS + vendored GSAP/ScrollTrigger (zero Node.js / zero frameworks).
 * Crafted for 60fps compositor-only motion, accessible reduced-motion handling,
 * and effortless static deployment on DonWeb or Vercel.
 */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });
  }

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

  /* ==================== 1. HERO BACKGROUND AERIAL VIDEO ==================== */
  function initHeroVideo() {
    const heroSection = document.getElementById('inicio');
    const heroVideo = document.getElementById('hero-video');
    if (!heroVideo || !heroSection) return;

    prepareInlineVideo(heroVideo);
    const shouldPause = prefersReducedMotion || saveData;
    let inViewport = true;

    function markReady() {
      heroVideo.classList.add('is-ready');
    }

    function tryPlay() {
      if (shouldPause || !inViewport || document.hidden) return;
      prepareInlineVideo(heroVideo);
      const promise = heroVideo.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Graceful retry on first user interaction (iOS Safari Low Power / autoplay deferral)
          const resumeOnce = () => {
            if (!shouldPause && inViewport && !document.hidden) {
              heroVideo.play().then(markReady).catch(() => {});
            }
          };
          window.addEventListener('touchstart', resumeOnce, { once: true, passive: true });
          window.addEventListener('pointerdown', resumeOnce, { once: true, passive: true });
        });
      }
    }

    if (heroVideo.readyState >= 2) {
      markReady();
    } else {
      heroVideo.addEventListener('loadeddata', markReady, { once: true });
      heroVideo.addEventListener('canplay', markReady, { once: true });
      heroVideo.addEventListener('playing', markReady, { once: true });
    }

    if (shouldPause) {
      heroVideo.pause();
    } else {
      tryPlay();
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          inViewport = entries[0].isIntersecting;
          if (!inViewport) {
            heroVideo.pause();
          } else {
            tryPlay();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(heroSection);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        heroVideo.pause();
      } else {
        tryPlay();
      }
    });
  }

  /* ==================== 2. AEROSPACE 3D LIDAR TERRAIN + CONSTELLATION CANVAS ==================== */
  function initLidarCanvas() {
    if (prefersReducedMotion) return;
    const canvas = document.getElementById('hero-lidar-canvas');
    const heroSection = document.getElementById('inicio');
    if (!canvas || !heroSection) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function mulberry32(seed) {
      let a = seed >>> 0;
      return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const rng = mulberry32(1659);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let running = false;
    let lastTime = 0;
    let elapsed = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const nodes = [];

    function setupCanvas() {
      const rect = heroSection.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect.width));
      height = Math.max(440, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 16 : 30;
      if (nodes.length !== targetCount) {
        nodes.length = 0;
        for (let i = 0; i < targetCount; i++) {
          const angle = rng() * Math.PI * 2;
          const speed = 9 + rng() * 14;
          nodes.push({
            x: rng() * width,
            y: rng() * height * 0.78,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 1.2 + rng() * 1.4,
            phase: rng() * Math.PI * 2
          });
        }
      }
    }

    function drawPerspectiveTerrain(t) {
      const horizonY = height * 0.62;
      const depthRows = width < 768 ? 7 : 10;
      const cols = width < 768 ? 10 : 16;
      const scrollPhase = (t * 0.36) % 1;

      ctx.save();
      ctx.lineWidth = 0.75;

      // Subtle horizon LiDAR contour isolines sweeping toward camera
      for (let r = 0; r < depthRows; r++) {
        const zNorm = (r + scrollPhase) / depthRows;
        const pScale = zNorm * zNorm;
        const yBase = horizonY + pScale * (height - horizonY + 34);
        const alpha = Math.sin(zNorm * Math.PI) * 0.16;
        if (alpha <= 0.008) continue;

        ctx.strokeStyle = `rgba(56, 163, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const xNorm = c / cols;
          const x = (xNorm - 0.5) * width * (0.68 + pScale * 0.72) + width * 0.5;
          const elevation =
            (Math.sin(xNorm * 8.5 + t * 0.7 + r * 0.55) * 9 +
              Math.cos(xNorm * 15 - t * 0.45) * 4) *
            pScale;
          const y = yBase - elevation;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Faint perspective longitude rays anchored at center horizon
      const vpX = width * 0.54;
      ctx.strokeStyle = 'rgba(11, 102, 255, 0.10)';
      for (let c = 0; c <= cols; c += 2) {
        const xNorm = c / cols;
        const bottomX = (xNorm - 0.5) * width * 1.45 + width * 0.5;
        ctx.beginPath();
        ctx.moveTo(vpX + (xNorm - 0.5) * width * 0.42, horizonY);
        ctx.lineTo(bottomX, height + 20);
        ctx.stroke();
      }

      ctx.restore();
    }

    function stepAndDraw(now) {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      drawPerspectiveTerrain(elapsed);

      const linkRadius = width < 768 ? 110 : 150;
      const cell = linkRadius;
      const cols = Math.max(1, Math.ceil(width / cell));
      const grid = new Map();

      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];

        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 24000 && dist2 > 64) {
            const pull = 2400 / (dist2 + 1200);
            p.vx += dx * pull * dt;
            p.vy += dy * pull * dt;
          }
        }

        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 30) {
          p.vx *= 0.96;
          p.vy *= 0.96;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += dt * 1.55;

        if (p.x < -16) p.x = width + 16;
        else if (p.x > width + 16) p.x = -16;
        if (p.y < -16) p.y = height * 0.8 + 16;
        else if (p.y > height * 0.8 + 16) p.y = -16;

        const cx = Math.floor(p.x / cell);
        const cy = Math.floor(p.y / cell);
        const key = cx + cy * cols;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push(i);
      }

      ctx.lineWidth = 0.8;
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        const cx = Math.floor(p.x / cell);
        const cy = Math.floor(p.y / cell);

        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            const bucket = grid.get(cx + ox + (cy + oy) * cols);
            if (!bucket) continue;
            for (let b = 0; b < bucket.length; b++) {
              const j = bucket[b];
              if (j <= i) continue;
              const q = nodes[j];
              const d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d < linkRadius) {
                const alpha = (1 - d / linkRadius) * 0.22;
                ctx.strokeStyle = `rgba(56, 163, 255, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(q.x, q.y);
                ctx.stroke();
              }
            }
          }
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        const pulse = 0.42 + 0.34 * Math.sin(p.phase);
        ctx.fillStyle = `rgba(147, 197, 253, ${pulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(stepAndDraw);
    }

    function start() {
      if (running || document.hidden) return;
      running = true;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(stepAndDraw);
    }

    function stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    setupCanvas();

    if (hasFinePointer) {
      heroSection.addEventListener(
        'pointermove',
        (e) => {
          const rect = heroSection.getBoundingClientRect();
          pointer.x = e.clientX - rect.left;
          pointer.y = e.clientY - rect.top;
          pointer.active = true;
        },
        { passive: true }
      );
      heroSection.addEventListener('pointerleave', () => {
        pointer.active = false;
      });
    }

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => setupCanvas());
      ro.observe(heroSection);
    } else {
      window.addEventListener('resize', setupCanvas, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) start();
          else stop();
        },
        { threshold: 0.02 }
      );
      io.observe(heroSection);
    } else {
      start();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
  }

  /* ==================== 3. SERVICE CARDS: LAZY HOVER VIDEO + POINTER SPOTLIGHT ==================== */
  function initServiceCardInteractions() {
    if (!hasFinePointer || prefersReducedMotion) return;

    const cards = document.querySelectorAll('.service-card');
    cards.forEach((card) => {
      const videoSrc = card.dataset.video;
      const glow = card.querySelector('.service-card-glow');
      let hoverTimer = null;
      let videoEl = null;

      let xTo = null;
      let yTo = null;
      if (glow && hasGSAP) {
        xTo = window.gsap.quickTo(glow, 'x', { duration: 0.28, ease: 'power3.out' });
        yTo = window.gsap.quickTo(glow, 'y', { duration: 0.28, ease: 'power3.out' });
      }

      card.addEventListener('pointerenter', (e) => {
        if (xTo && yTo) {
          const rect = card.getBoundingClientRect();
          xTo(e.clientX - rect.left);
          yTo(e.clientY - rect.top);
        }

        if (!videoSrc || saveData) return;

        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          if (!videoEl) {
            videoEl = document.createElement('video');
            videoEl.className = 'service-card-video';
            videoEl.loop = true;
            videoEl.preload = 'metadata';
            videoEl.setAttribute('aria-hidden', 'true');
            videoEl.setAttribute('disablepictureinpicture', '');
            prepareInlineVideo(videoEl);
            videoEl.src = videoSrc;
            const bgImg = card.querySelector('.service-card-bg');
            if (bgImg && bgImg.nextSibling) {
              card.insertBefore(videoEl, bgImg.nextSibling);
            } else {
              card.prepend(videoEl);
            }
          }

          const onPlaying = () => {
            card.classList.add('is-video-playing');
          };

          if (videoEl.readyState >= 2) {
            onPlaying();
          } else {
            videoEl.addEventListener('loadeddata', onPlaying, { once: true });
            videoEl.addEventListener('canplay', onPlaying, { once: true });
          }

          const p = videoEl.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        }, 110);
      });

      if (xTo && yTo) {
        card.addEventListener(
          'pointermove',
          (e) => {
            const rect = card.getBoundingClientRect();
            xTo(e.clientX - rect.left);
            yTo(e.clientY - rect.top);
          },
          { passive: true }
        );
      }

      card.addEventListener('pointerleave', () => {
        window.clearTimeout(hoverTimer);
        card.classList.remove('is-video-playing');
        if (videoEl) {
          videoEl.pause();
        }
      });
    });
  }

  /* ==================== 4. TOP AEROSPACE SCROLL PROGRESS BEAM ==================== */
  function initScrollProgress() {
    const bar = document.getElementById('scroll-progress-bar');
    if (!bar) return;

    if (hasGSAP && !prefersReducedMotion) {
      window.gsap.to(bar, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true
        }
      });
      return;
    }

    function updateProgress() {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  /* ==================== 5. KINETIC TYPOGRAPHY + HERO CHOREOGRAPHY + COUNTERS ==================== */
  function splitHeroWords(el) {
    const rawText = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (!rawText) return [];
    el.setAttribute('aria-label', rawText);
    el.classList.add('is-split');
    el.innerHTML = '';

    const words = rawText.split(' ');
    const spans = [];

    words.forEach((word, index) => {
      const mask = document.createElement('span');
      mask.className = 'kinetic-word-mask';
      mask.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('span');
      inner.className = 'kinetic-word';
      inner.textContent = word;

      mask.appendChild(inner);
      el.appendChild(mask);
      spans.push(inner);

      if (index < words.length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });

    return spans;
  }

  function animateHeroCounters() {
    const counters = document.querySelectorAll('[data-count-to]');
    if (!counters.length || prefersReducedMotion || !hasGSAP) return;

    counters.forEach((el, idx) => {
      const target = Number(el.dataset.countTo);
      if (!Number.isFinite(target)) return;
      const proxy = { val: target > 100 ? Math.round(target * 0.72) : 0 };
      window.gsap.to(proxy, {
        val: target,
        duration: target > 100 ? 1.05 : 0.82,
        delay: 0.42 + idx * 0.06,
        ease: 'power3.out',
        onUpdate: () => {
          el.textContent = String(Math.round(proxy.val));
        }
      });
    });
  }

  function initHeroChoreography() {
    if (prefersReducedMotion || !hasGSAP) return;
    const gsap = window.gsap;

    const heroTitle = document.querySelector('[data-kinetic="hero"]');
    const heroLead = document.querySelector('[data-hero-item="lead"]');
    const heroActions = document.querySelector('[data-hero-item="actions"]');
    const metricCells = document.querySelectorAll('.hero-metrics .metric-cell');
    const heroMedia = document.querySelector('.hero-media');
    const heroSection = document.getElementById('inicio');

    const runHeroEnter = () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (heroTitle) {
        const words = splitHeroWords(heroTitle);
        if (words.length) {
          tl.fromTo(
            words,
            { yPercent: 108, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.68,
              stagger: 0.048,
              ease: 'expo.out',
              clearProps: 'transform,opacity'
            },
            0
          );
        }
      }

      if (heroLead) {
        tl.fromTo(
          heroLead,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.52, clearProps: 'transform,opacity' },
          0.18
        );
      }

      if (heroActions) {
        tl.fromTo(
          heroActions,
          { y: 12, scale: 0.98, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.48, clearProps: 'transform,opacity' },
          0.26
        );
      }

      if (metricCells.length) {
        const offsets = [0, 0.05, 0.095, 0.13];
        metricCells.forEach((cell, idx) => {
          tl.fromTo(
            cell,
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.45, clearProps: 'transform,opacity' },
            0.34 + (offsets[idx] ?? idx * 0.04)
          );
        });
      }

      animateHeroCounters();
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(runHeroEnter);
    } else {
      runHeroEnter();
    }

    if (heroMedia && heroSection) {
      gsap.to(heroMedia, {
        yPercent: 8,
        scale: 1.04,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });
    }
  }

  /* ==================== 6. SCROLL-TRIGGERED SECTION CHOREOGRAPHY ==================== */
  function initScrollChoreography() {
    if (prefersReducedMotion || !hasGSAP) return;

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    // 1. Section headings (top-to-bottom DOM order)
    document.querySelectorAll('[data-reveal="heading"]').forEach((heading) => {
      gsap.fromTo(
        heading,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: heading,
            start: 'top 87%',
            once: true
          }
        }
      );
    });

    // 2. Interactive Sensor Lab entrance + gentle one-time demo slider sweep
    const sensorLab = document.querySelector('[data-reveal="sensor-lab"]');
    if (sensorLab) {
      gsap.fromTo(
        sensorLab,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: sensorLab,
            start: 'top 84%',
            once: true,
            onEnter: () => {
              const api = window.DronesemSensorLab;
              if (!api || api.hasInteracted()) return;
              const sweep = { p: 52 };
              gsap
                .timeline({ delay: 0.25 })
                .to(sweep, {
                  p: 36,
                  duration: 0.55,
                  ease: 'power2.inOut',
                  onUpdate: () => {
                    if (!api.hasInteracted()) api.setPercent(sweep.p);
                  }
                })
                .to(sweep, {
                  p: 62,
                  duration: 0.65,
                  ease: 'power2.inOut',
                  onUpdate: () => {
                    if (!api.hasInteracted()) api.setPercent(sweep.p);
                  }
                })
                .to(sweep, {
                  p: 52,
                  duration: 0.5,
                  ease: 'power3.out',
                  onUpdate: () => {
                    if (!api.hasInteracted()) api.setPercent(sweep.p);
                  }
                });
            }
          }
        }
      );
    }

    // 3. Editorial Bento Service Cards batch reveal (Safari fast-scroll safe)
    const serviceCards = gsap.utils.toArray('.service-card');
    if (serviceCards.length) {
      gsap.set(serviceCards, { y: 24, opacity: 0 });
      const revealBatch = (batch) => {
        gsap.to(batch, {
          y: 0,
          opacity: 1,
          duration: 0.54,
          stagger: 0.055,
          ease: 'power3.out',
          overwrite: true,
          clearProps: 'transform,opacity'
        });
      };
      ScrollTrigger.batch(serviceCards, {
        start: 'top 92%',
        once: true,
        onEnter: revealBatch,
        onEnterBack: revealBatch
      });
    }

    // 4. Dark Obsidian Command Hardware Card + Capability Chips
    const capabilityChips = document.querySelectorAll('.capability-chips li');
    if (capabilityChips.length) {
      gsap.fromTo(
        capabilityChips,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.capability-chips',
            start: 'top 86%',
            once: true
          }
        }
      );
    }

    const aocPanel = document.querySelector('[data-reveal="aoc-panel"]');
    if (aocPanel) {
      gsap.fromTo(
        aocPanel,
        { y: 22, opacity: 0, scale: 0.985 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.62,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: aocPanel,
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    // 5. 4-Phase Flight Protocol Console
    const protocolConsole = document.querySelector('[data-reveal="protocol"]');
    if (protocolConsole) {
      gsap.fromTo(
        protocolConsole,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: protocolConsole,
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    // 6. DGAC Compliance Shield
    const dgacCard = document.querySelector('[data-reveal="dgac"]');
    if (dgacCard) {
      const reqItems = dgacCard.querySelectorAll('.dgac-req-item');
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: dgacCard,
          start: 'top 85%',
          once: true
        }
      });

      tl.fromTo(
        dgacCard,
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.56, ease: 'power3.out', clearProps: 'transform,opacity' },
        0
      );

      if (reqItems.length) {
        tl.fromTo(
          reqItems,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.055,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          },
          0.14
        );
      }
    }

    // 7. Carousels (Clients & Instagram)
    document.querySelectorAll('[data-reveal="carousel"]').forEach((shell) => {
      gsap.fromTo(
        shell,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.54,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: shell,
            start: 'top 87%',
            once: true
          }
        }
      );
    });

    // 8. Contact Info & Quick-Service Form
    const contactInfo = document.querySelector('[data-reveal="contact-info"]');
    if (contactInfo) {
      gsap.fromTo(
        contactInfo,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.54,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: contactInfo,
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    const contactForm = document.querySelector('[data-reveal="contact-form"]');
    if (contactForm) {
      gsap.fromTo(
        contactForm,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          delay: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: contactForm,
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    // 9. Footer Columns
    const footerCols = document.querySelectorAll('.footer-grid > *');
    if (footerCols.length) {
      gsap.fromTo(
        footerCols,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.46,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.site-footer',
            start: 'top 90%',
            once: true
          }
        }
      );
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }

  /* ==================== BOOTSTRAP ==================== */
  initHeroVideo();
  initLidarCanvas();
  initServiceCardInteractions();
  initScrollProgress();
  initHeroChoreography();
  initScrollChoreography();
})();
