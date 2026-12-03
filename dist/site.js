(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const walk = $('#walk'), stage = $('#stage'), header = $('#site-header');
  const menu = $('#mobile-nav'), menuButton = $('#menu-button');
  const progressBar = $('#scroll-progress-bar');
  const links = $$('.desktop-nav a');
  const images = $$('.scene-image');
  const sceneImagesWrap = $('.scene-images');
  const chapters = $$('.chapters button');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 640px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
  const ease = (x) => x * x * (3 - 2 * x);

  const scenes = [
    {
      kicker: 'Архитектурная прогулка',
      main: 'Дом',
      accent: 'у воды',
      caption: ['Берег Байкала', 'Частная резиденция', '186 м²'],
      pins: [
        {
          point: [66, 49],
          mobile: [72, 39],
          tag: 'Остекление',
          title: 'Панорамный портал',
          note: 'Тонкие тёмные рамы обращены к воде. С берега сквозь них просматривается весь объём гостиной и столовой.'
        },
        {
          point: [31, 44],
          mobile: [27, 36],
          tag: 'Камень',
          title: 'Консоль и ступени',
          note: 'Плиты пиленого известняка спускаются террасами прямо к прибрежным валунам Байкала.'
        }
      ]
    },
    {
      kicker: 'Архитектура дома',
      main: 'Линия',
      accent: 'фасада',
      caption: ['Входная галерея', 'Известняк и лиственница'],
      pins: [
        {
          point: [67, 29],
          mobile: [64, 26],
          tag: 'Кровля',
          title: 'Деревянный свес',
          note: 'Глубокий навес укрывает вход от дождя и летнего солнца. Доски потолка продолжаются из галереи внутрь дома.'
        },
        {
          point: [21, 52],
          mobile: [24, 42],
          tag: 'Кладка',
          title: 'Пиленый известняк',
          note: 'Массивный каменный пилон удерживает линию крыши и создаёт тактильный контраст с тёплым деревом.'
        }
      ]
    },
    {
      kicker: 'Внутреннее пространство',
      main: 'Свет',
      accent: 'внутри',
      caption: ['Гостиная-кухня', '62 м²'],
      pins: [
        {
          point: [56, 48],
          mobile: [63, 37],
          tag: 'Граница',
          title: 'Безпороговый выход',
          note: 'Раздвижная стеклянная стена соединяет общую комнату с террасой. Путь к воде проходит на одном уровне.'
        },
        {
          point: [17, 45],
          mobile: [22, 35],
          tag: 'Очаг',
          title: 'Каменный камин',
          note: 'Портал очага выполнен из того же известняка, что и фасад — архитектура звучит одинаково снаружи и внутри.'
        }
      ]
    },
    {
      kicker: 'Открытое пространство',
      main: 'Над',
      accent: 'водой',
      caption: ['Крытая терраса', '48 м²'],
      pins: [
        {
          point: [71, 56],
          mobile: [70, 43],
          tag: 'Терраса',
          title: 'Кромка площадки',
          note: 'Каменный пол выходит из-под навеса к соснам. С края площадки открывается панорама на противоположный берег.'
        },
        {
          point: [38, 22],
          mobile: [35, 22],
          tag: 'Потолок',
          title: 'Ритм лиственницы',
          note: 'Рейки из сибирской лиственницы защищены матовым маслом и повторяют тёплый оттенок стволов прибрежных сосен.'
        }
      ]
    }
  ];

  // --- Preloader Curtain ---
  const preloader = $('#preloader');
  let preloaderHidden = false;
  function hidePreloader() {
    if (preloaderHidden || !preloader) return;
    preloaderHidden = true;
    preloader.classList.add('is-done');
    window.setTimeout(() => preloader.setAttribute('hidden', ''), 900);
  }
  if (reduced.matches) {
    hidePreloader();
  } else {
    const heroImg = images[0];
    if (heroImg?.complete) window.setTimeout(hidePreloader, 350);
    else heroImg?.addEventListener('load', () => window.setTimeout(hidePreloader, 300), { once: true });
    window.setTimeout(hidePreloader, 1050);
  }

  // --- Header & Mobile Menu ---
  function setMenu(open) {
    menu.hidden = !open;
    header.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  header.addEventListener('click', (e) => { if (e.target.closest('a')) { stop(); setMenu(false); } });

  // --- Multi-Pin Hotspots ---
  const pinEls = [$('#pin-0'), $('#pin-1')];
  const play = $('#play'), playLabel = $('#play-label'), playIcon = play.querySelector('.play-glyph use');
  const playRing = $('#play-ring-fill');
  const ringCircumference = 2 * Math.PI * 38;

  let active = -1, progress = 0, playing = false, autoStamp = 0, autoBase = 0;
  let tourStart = 0, distance = 1;
  let sectionOffsets = [];
  let pointerX = 0, pointerY = 0, easedX = 0, easedY = 0;
  let targetMood = 0, currentMood = 0;
  let fadeAnimation, camera, cameraReady = false, raf = 0, lastPaint = '';
  let jump = null, lastNav = '';
  const startTime = performance.now();

  function setPin(index, open) {
    const el = pinEls[index];
    if (!el) return;
    const btn = $('.pin-btn', el);
    const note = $('.pin-note', el);
    note.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      pinEls.forEach((_, i) => { if (i !== index) setPin(i, false); });
    }
  }
  function closeAllPins() {
    pinEls.forEach((_, i) => setPin(i, false));
  }

  pinEls.forEach((el, idx) => {
    if (!el) return;
    $('.pin-btn', el).addEventListener('click', () => {
      stop();
      const note = $('.pin-note', el);
      setPin(idx, note.hidden);
    });
  });

  function updatePins() {
    const s = scenes[Math.max(0, active)];
    pinEls.forEach((el, idx) => {
      const data = s.pins[idx];
      if (!el || !data) return;
      const [x, y] = small.matches ? data.mobile : data.point;
      el.style.setProperty('--pin-x', x + '%');
      el.style.setProperty('--pin-y', y + '%');
      const note = $('.pin-note', el);
      note.classList.toggle('is-below', y < 38);
      $('.pin-tag', note).textContent = data.tag;
      $('strong', note).textContent = data.title;
      $('p', note).textContent = data.note;
      $('.pin-btn', el).setAttribute('aria-label', data.title + ' — узнать подробнее');
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.scene-pin')) closeAllPins();
    if (!header.contains(e.target)) setMenu(false);
  });

  // --- Lighting Mood Switcher ---
  const moodButtons = $$('.mood-btn');
  const moodSwitcher = $('.mood-switcher');
  moodButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      targetMood = Number(btn.dataset.mood);
      moodButtons.forEach((b, i) => {
        const isCurrent = i === idx;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-pressed', String(isCurrent));
      });
      moodSwitcher?.style.setProperty('--mood-idx', String(idx));
      sceneImagesWrap?.classList.toggle('mood-morning', targetMood < 0);
      sceneImagesWrap?.classList.toggle('mood-twilight', targetMood > 0);
      requestFrame();
    });
  });

  function updatePlay() {
    if (play.getAttribute('aria-pressed') !== String(playing)) {
      play.setAttribute('aria-pressed', String(playing));
      playIcon.setAttribute('href', playing ? '#i-pause' : '#i-play');
    }
    const label = playing ? 'Приостановить' : progress >= 2.98 ? 'Пройти ещё раз' : progress > 0.025 ? 'Продолжить прогулку' : 'Начать прогулку';
    if (playLabel.textContent !== label) playLabel.textContent = label;
    if (playRing) {
      const ratio = clamp(progress / 3, 0, 1);
      playRing.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
    }
  }

  function stop() {
    jump = null;
    if (playing) { playing = false; updatePlay(); }
  }

  function setScene(index) {
    const initial = active === -1;
    active = index;
    const s = scenes[index];
    $('#scene-kicker').textContent = s.kicker;
    const em = document.createElement('em');
    em.textContent = s.accent;
    $('#scene-title').replaceChildren(s.main + ' ', em);
    const caption = $('#scene-caption');
    caption.replaceChildren();
    s.caption.forEach((v, i) => {
      if (i) {
        const separator = document.createElement('span');
        separator.textContent = '/';
        separator.setAttribute('aria-hidden', 'true');
        caption.append(separator);
      }
      caption.append(document.createTextNode(v));
    });
    chapters.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    closeAllPins();
    updatePins();
    if (!initial && !reduced.matches && stage.animate) {
      fadeAnimation?.cancel();
      fadeAnimation = $('.scene-copy').animate(
        [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
    updatePlay();
  }

  function measure() {
    tourStart = walk.getBoundingClientRect().top + scrollY;
    distance = Math.max(1, walk.offsetHeight - stage.clientHeight);
    sectionOffsets = ['#about', '#materials', '#gallery', '#plan'].map(id => {
      const el = $(id);
      return { id, top: el ? el.getBoundingClientRect().top + scrollY : Infinity };
    });
    updatePins();
    lastPaint = '';
    requestFrame();
  }

  function requestFrame() { if (!raf) raf = requestAnimationFrame(draw); }
  function scrollAt(p) { window.scrollTo({ top: tourStart + (p * distance) / 3, behavior: 'auto' }); }

  function enterScene(index) {
    stop();
    closeAllPins();
    if (reduced.matches) { scrollAt(index); requestFrame(); return; }
    jump = { from: progress, to: index, start: performance.now(), duration: 540 + Math.abs(progress - index) * 210 };
    requestFrame();
  }

  chapters.forEach((b, i) => b.addEventListener('click', () => enterScene(i)));
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    jump = null;
    closeAllPins();
    if (progress >= 2.98) { progress = 0; scrollAt(0); }
    autoBase = progress;
    autoStamp = performance.now();
    playing = true;
    updatePlay();
    requestFrame();
  });

  // Listen for floorplan jump-to-scene requests
  window.addEventListener('tish:jump-scene', (e) => {
    const targetScene = clamp(Number(e.detail?.scene ?? 0), 0, 3);
    closeAllPins();
    scrollAt(targetScene);
    requestFrame();
  });

  ['wheel', 'touchstart', 'pointerdown'].forEach(event => {
    window.addEventListener(event, (e) => {
      if ((event === 'pointerdown' || event === 'touchstart') && e.target.closest('#play')) return;
      stop();
    }, { passive: true });
  });

  window.addEventListener('keydown', (e) => {
    if (['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(e.key) && e.target !== play) stop();
    if (stage.contains(document.activeElement) && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const next = clamp(active + (e.key === 'ArrowRight' ? 1 : -1), 0, 3);
      if (document.activeElement.closest('.chapters')) chapters[next].focus({ preventScroll: true });
      enterScene(next);
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced.matches) return;
    const r = stage.getBoundingClientRect();
    pointerX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointerY = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    requestFrame();
  });
  stage.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; requestFrame(); });

  function paintFallback(p) {
    const first = Math.min(3, Math.floor(p));
    const t = p - first;
    const mix = reduced.matches ? Number(t >= 0.56) : ease(clamp((t - 0.36) / 0.53));
    const origins = ['66% 53%', '51% 50%', '62% 48%', '52% 53%'];
    images.forEach((im, i) => {
      im.style.opacity = i === first ? 1 : i === first + 1 ? mix : 0;
      if (i === first || i === first + 1) {
        im.style.transformOrigin = origins[i];
        im.style.transform = reduced.matches ? 'none' : 'scale(' + (i === first ? 1 + t * 0.16 : 1) + ')';
      }
    });
  }

  // Parallax elements
  const widePhotoImg = $('.wide-photo-frame img');
  const bookletImg = $('#booklet-img');

  function updateParallax() {
    if (reduced.matches) return;
    const vh = window.innerHeight || 900;
    if (widePhotoImg) {
      const rect = widePhotoImg.parentElement.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const offset = ((rect.top + rect.height / 2) / vh - 0.5) * -28;
        widePhotoImg.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.06)`;
      }
    }
    if (bookletImg) {
      const rect = bookletImg.parentElement.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const offset = ((rect.top + rect.height / 2) / vh - 0.5) * -36;
        bookletImg.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.09)`;
      }
    }
  }

  function draw(now) {
    raf = 0;
    if (playing) {
      let next = clamp(autoBase + (now - autoStamp) / 7600, 0, 3);
      if (reduced.matches && next < 3) next = Math.max(autoBase, Math.floor(next));
      scrollAt(next);
      if (next >= 3) { playing = false; progress = 3; updatePlay(); }
    } else if (jump) {
      const t = clamp((now - jump.start) / jump.duration);
      scrollAt(jump.from + (jump.to - jump.from) * ease(t));
      if (t >= 1) jump = null;
    }

    progress = clamp(((window.scrollY - tourStart) * 3) / distance, 0, 3);
    const index = clamp(Math.floor(progress + 0.4), 0, 3);
    if (index !== active) setScene(index);

    const y = window.scrollY;
    const aboutTop = sectionOffsets[0]?.top ?? Infinity;
    const onStage = y < aboutTop;

    header.classList.toggle('solid', y >= aboutTop - header.offsetHeight - 4);
    if (progressBar) {
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressBar.style.width = clamp((y / docHeight) * 100, 0, 100).toFixed(2) + '%';
    }

    let location = '#walk';
    for (const sec of sectionOffsets) {
      if (y >= sec.top - header.offsetHeight - 28) location = sec.id;
    }
    if (location !== lastNav) {
      links.forEach(l => {
        if (l.getAttribute('href') === location) l.setAttribute('aria-current', 'location');
        else l.removeAttribute('aria-current');
      });
      lastNav = location;
    }

    if (onStage) {
      easedX += (pointerX - easedX) * 0.12;
      easedY += (pointerY - easedY) * 0.12;
      currentMood += (targetMood - currentMood) * 0.09;
      const elapsedSec = reduced.matches ? 0 : (now - startTime) * 0.001;
      const key = [
        progress.toFixed(5),
        easedX.toFixed(3),
        easedY.toFixed(3),
        currentMood.toFixed(3),
        cameraReady ? Math.round(elapsedSec * 24) : 0,
        cameraReady,
        reduced.matches
      ].join('/');

      if (key !== lastPaint) {
        lastPaint = key;
        if (cameraReady && !reduced.matches) camera.render(progress, easedX, easedY, currentMood, elapsedSec);
        else paintFallback(progress);
        chapters.forEach((b, i) => b.style.setProperty('--progress', (i < index ? 100 : i === index ? 14 + 86 * clamp(progress - i) : 0) + '%'));
        updatePlay();
      }
    } else {
      updateParallax();
    }

    const settling =
      playing ||
      jump ||
      (onStage && (
        Math.abs(easedX - pointerX) > 0.001 ||
        Math.abs(easedY - pointerY) > 0.001 ||
        Math.abs(currentMood - targetMood) > 0.002 ||
        (cameraReady && !reduced.matches && !document.hidden)
      ));

    if (settling) requestFrame();
  }

  function setupCamera() {
    const canvas = $('#camera');
    canvas.classList.remove('ready');
    cameraReady = false;
    camera?.destroy();
    camera = null;
    if (!reduced.matches && window.createHouseCamera && location.protocol !== 'file:') {
      try {
        camera = window.createHouseCamera(canvas, {
          onReady() {
            requestAnimationFrame(() => {
              if (camera && !reduced.matches) {
                cameraReady = true;
                canvas.classList.add('ready');
                lastPaint = '';
                hidePreloader();
                requestFrame();
              }
            });
          }
        });
      } catch {
        cameraReady = false;
      }
    }
    lastPaint = '';
    requestFrame();
  }

  $('#camera').addEventListener('webglcontextlost', () => {
    cameraReady = false;
    $('#camera').classList.remove('ready');
    lastPaint = '';
    requestFrame();
  });

  // --- Procedural Baikal Ambient Soundscape (Web Audio API) ---
  const soundToggle = $('#sound-toggle');
  let audioCtx = null, masterGain = null, soundPlaying = false, lfoTimer = 0;

  function initSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audioCtx = new Ctx();
    const bufferSize = audioCtx.sampleRate * 4;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    source.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    source.start();
    lfo.start();
    return true;
  }

  soundToggle?.addEventListener('click', async () => {
    if (!audioCtx && !initSound()) return;
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    soundPlaying = !soundPlaying;
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(soundPlaying ? 0.16 : 0.0001, now + 0.55);
    soundToggle.classList.toggle('is-playing', soundPlaying);
    soundToggle.setAttribute('aria-pressed', String(soundPlaying));
    soundToggle.setAttribute('aria-label', soundPlaying ? 'Выключить звук берега Байкала' : 'Включить звук берега Байкала');
    window.clearTimeout(lfoTimer);
  });

  // --- Scroll Reveals & Metric Counters ---
  function animateCounter(el) {
    const target = Number(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    if (!Number.isFinite(target) || reduced.matches) return;
    const duration = 1100;
    const start = performance.now();
    function tick(now) {
      const p = clamp((now - start) / duration);
      const val = target * (1 - Math.pow(1 - p, 3));
      el.textContent = decimals ? val.toFixed(decimals).replace('.', ',') : String(Math.round(val));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = decimals ? target.toFixed(decimals).replace('.', ',') : String(target);
    }
    requestAnimationFrame(tick);
  }

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        $$('[data-count]', entry.target).forEach(animateCounter);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  // --- Interactive Materials Stage & Accordion ---
  const materialData = {
    limestone: {
      img: 'assets/facade.webp',
      alt: 'Фактура пиленого известняка на фасаде дома',
      pos: '14% 48%',
      scale: 1.48,
      badge: '01 / Известняк',
      origin: 'Пиленый дагестанский известняк',
      finish: 'Колотый край и матовая пропитка',
      use: 'Монолит фасада и очаг гостиной'
    },
    larch: {
      img: 'assets/terrace.webp',
      alt: 'Деревянная подшивка потолка из сибирской лиственницы',
      pos: '50% 10%',
      scale: 1.55,
      badge: '02 / Сибирская лиственница',
      origin: 'Отборная сибирская лиственница',
      finish: 'Термообработка и тёплое масло',
      use: 'Подшивка потолка и свеса террасы'
    },
    glass: {
      img: 'assets/living.webp',
      alt: 'Панорамное безпороговое остекление гостиной с видом на Байкал',
      pos: '72% 48%',
      scale: 1.32,
      badge: '03 / Панорамное стекло',
      origin: 'Трёхкамерный мультифункциональный пакет',
      finish: 'Просветлённое стекло без оттенка',
      use: 'Раздвижные порталы к озеру'
    },
    graphite: {
      img: 'assets/shore.webp',
      alt: 'Тёмные патинированные профили остекления и кромка кровли',
      pos: '66% 50%',
      scale: 1.5,
      badge: '04 / Патинированный графит',
      origin: 'Анодированный алюминий и сталь',
      finish: 'Глубокий матовый тёмно-графитовый тон',
      use: 'Профили витражей и отливы кровли'
    }
  };

  const materialStage = $('#material-stage');
  const materialVisual = $('.material-visual');
  const materialImg = $('#material-img');
  const materialItems = $$('.material-item');

  function selectMaterial(key) {
    const data = materialData[key];
    if (!data) return;
    materialItems.forEach(item => {
      const open = item.dataset.material === key;
      item.classList.toggle('is-open', open);
      $('.material-trigger', item).setAttribute('aria-expanded', String(open));
    });
    if (materialImg && materialImg.getAttribute('src') !== data.img) {
      materialVisual.classList.add('is-switching');
      window.setTimeout(() => {
        materialImg.src = data.img;
        materialImg.alt = data.alt;
        materialImg.style.setProperty('--mat-pos', data.pos);
        materialImg.style.setProperty('--mat-scale', String(data.scale));
        materialVisual.classList.remove('is-switching');
      }, 170);
    } else if (materialImg) {
      materialImg.style.setProperty('--mat-pos', data.pos);
      materialImg.style.setProperty('--mat-scale', String(data.scale));
    }
    $('#material-badge').textContent = data.badge;
    $('#spec-origin').textContent = data.origin;
    $('#spec-finish').textContent = data.finish;
    $('#spec-use').textContent = data.use;
  }

  materialItems.forEach(item => {
    $('.material-trigger', item).addEventListener('click', () => selectMaterial(item.dataset.material));
  });

  if (materialStage && finePointer.matches && !reduced.matches) {
    materialStage.addEventListener('pointermove', (e) => {
      const r = materialStage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      materialStage.style.setProperty('--rx', ((0.5 - ny) * 5).toFixed(2) + 'deg');
      materialStage.style.setProperty('--ry', ((nx - 0.5) * 6).toFixed(2) + 'deg');
      materialStage.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      materialStage.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
    });
    materialStage.addEventListener('pointerleave', () => {
      materialStage.style.setProperty('--rx', '0deg');
      materialStage.style.setProperty('--ry', '0deg');
    });
  }

  // --- Dark Gallery & Lightbox ---
  const galleryItems = [
    {
      src: 'assets/shore.webp',
      title: 'Со стороны Байкала',
      orient: 'Юго-запад · Линия воды',
      area: '186 м²',
      desc: 'Скульптурный объём из известняка и широкого деревянного свеса опирается на ступенчатый каменный берег.'
    },
    {
      src: 'assets/facade.webp',
      title: 'Входная галерея',
      orient: 'Северо-запад · Сосновый бор',
      area: '48 м² входная зона',
      desc: 'Глубокий козырёк из сибирской лиственницы объединяет уличный настил и интерьер гостиной в единый ритм.'
    },
    {
      src: 'assets/living.webp',
      title: 'Гостиная и камин',
      orient: 'Север · Панорама на озеро',
      area: '62 м²',
      desc: 'Тёплое дерево потолка, каменный очаг и раздвижной витраж без порога направляют взгляд к горному горизонту.'
    },
    {
      src: 'assets/terrace.webp',
      title: 'Крытая терраса',
      orient: 'Запад · Закатный свет',
      area: '48 м²',
      desc: 'Каменные плиты выходят под кроны сосен — идеальная точка для вечерних наблюдений за водой.'
    }
  ];

  let activeGallery = 0;
  let activeLightbox = 0;
  const galleryStage = $('.gallery-stage');
  const galleryMainImg = $('#gallery-main-img');
  const galleryThumbs = $$('.gallery-thumb');

  function setGallery(idx) {
    activeGallery = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeGallery];
    galleryThumbs.forEach((btn, i) => {
      const sel = i === activeGallery;
      btn.classList.toggle('is-active', sel);
      btn.setAttribute('aria-selected', String(sel));
    });
    $('#gallery-counter').textContent = String(activeGallery + 1).padStart(2, '0') + ' / 04';
    $('#gallery-orient').textContent = item.orient;
    $('#gallery-area').textContent = item.area;
    $('#gallery-item-title').textContent = item.title;
    $('#gallery-item-desc').textContent = item.desc;

    if (galleryMainImg) {
      galleryStage?.classList.add('is-switching');
      window.setTimeout(() => {
        galleryMainImg.src = item.src;
        galleryMainImg.alt = item.title;
        galleryStage?.classList.remove('is-switching');
      }, 170);
    }
  }

  galleryThumbs.forEach((btn, i) => btn.addEventListener('click', () => setGallery(i)));

  const lightbox = $('#lightbox');
  const lbImg = $('#lb-img');

  function renderLightbox(idx) {
    activeLightbox = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeLightbox];
    lbImg.src = item.src;
    lbImg.alt = item.title;
    $('#lb-count').textContent = String(activeLightbox + 1).padStart(2, '0') + ' / 04';
    $('#lb-title').textContent = item.title;
    $('#lb-desc').textContent = item.desc;
  }

  function openLightbox(idx) {
    stop();
    renderLightbox(idx);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lightbox)?.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  $('#gallery-expand')?.addEventListener('click', () => openLightbox(activeGallery));
  $$('[data-lightbox-index]').forEach(btn => {
    btn.addEventListener('click', () => openLightbox(Number(btn.dataset.lightboxIndex)));
  });
  $$('[data-lb-close]').forEach(btn => btn.addEventListener('click', closeLightbox));
  $('#lb-prev')?.addEventListener('click', () => renderLightbox(activeLightbox - 1));
  $('#lb-next')?.addEventListener('click', () => renderLightbox(activeLightbox + 1));

  // --- Private Consultation Drawer ---
  const drawer = $('#inquiry-drawer');
  const inquiryForm = $('#inquiry-form');
  const inquirySuccess = $('#inquiry-success');
  const inquiryError = $('#inq-error');
  let selectedTopic = 'Индивидуальный проект';

  function openDrawer() {
    stop();
    setMenu(false);
    drawer.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#inq-name')?.focus();
  }
  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    document.body.style.overflow = '';
  }

  $('#open-inquiry')?.addEventListener('click', openDrawer);
  $$('[data-open-inquiry]').forEach(btn => btn.addEventListener('click', openDrawer));
  $$('[data-drawer-close]').forEach(btn => btn.addEventListener('click', closeDrawer));

  $$('.chip', drawer).forEach(chip => {
    chip.addEventListener('click', () => {
      selectedTopic = chip.dataset.topic || chip.textContent;
      $$('.chip', drawer).forEach(c => c.classList.toggle('is-selected', c === chip));
    });
  });

  inquiryForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#inq-name').value.trim();
    const contact = $('#inq-contact').value.trim();
    if (!name || contact.length < 4) {
      inquiryError.textContent = 'Пожалуйста, укажите имя и способ связи (телефон, Telegram или e-mail).';
      inquiryError.hidden = false;
      return;
    }
    inquiryError.hidden = true;
    $('#success-summary').textContent = `${name}, запрос по формату «${selectedTopic}» зафиксирован. Мы свяжемся по контакту ${contact}.`;
    inquiryForm.hidden = true;
    inquirySuccess.hidden = false;
  });

  $('#copy-email')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard?.writeText('hello@tish.arch');
      btn.textContent = 'Скопировано: hello@tish.arch';
      window.setTimeout(() => { btn.textContent = 'hello@tish.arch'; }, 2200);
    } catch {
      btn.textContent = 'hello@tish.arch';
    }
  });

  // Global keyboard handler for overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!lightbox.hidden) { closeLightbox(); return; }
      if (!drawer.hidden) { closeDrawer(); return; }
      if (!menu.hidden) { setMenu(false); menuButton.focus(); return; }
      closeAllPins();
      stop();
    }
    if (!lightbox.hidden) {
      if (e.key === 'ArrowLeft') renderLightbox(activeLightbox - 1);
      if (e.key === 'ArrowRight') renderLightbox(activeLightbox + 1);
    }
  });

  // --- Custom Magnetic Cursor (Desktop Fine Pointer Only) ---
  const cursor = $('#cursor');
  const cursorLabel = $('.cursor-label');
  if (cursor && finePointer.matches && !reduced.matches) {
    let cx = -100, cy = -100, tx = -100, ty = -100, cursorRaf = 0;
    const dot = $('.cursor-dot', cursor);
    const ring = $('.cursor-ring', cursor);

    function tickCursor() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      ring.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        cursorRaf = requestAnimationFrame(tickCursor);
      } else {
        cursorRaf = 0;
      }
    }

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.add('is-active');
      const labeled = e.target.closest('[data-cursor]');
      if (labeled) {
        cursorLabel.textContent = labeled.dataset.cursor;
        cursor.classList.add('has-label');
      } else {
        cursor.classList.remove('has-label');
      }
      if (!cursorRaf) cursorRaf = requestAnimationFrame(tickCursor);
    }, { passive: true });

    document.addEventListener('pointerleave', () => cursor.classList.remove('is-active'));

    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 10;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 8;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else requestFrame(); });
  reduced.addEventListener('change', () => { stop(); setupCamera(); });
  small.addEventListener('change', () => { setMenu(false); measure(); });
  if (window.ResizeObserver) new ResizeObserver(measure).observe($('main'));
  window.addEventListener('load', measure);

  measure();
  setupCamera();
})();
