(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const walk = $('#walk'), stage = $('#stage'), header = $('#site-header');
  const menu = $('#mobile-nav'), menuButton = $('#menu-button');
  const links = [...document.querySelectorAll('.desktop-nav a')];
  const images = [...document.querySelectorAll('.scene-image')];
  const chapters = [...document.querySelectorAll('.chapters button')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const small = window.matchMedia('(max-width: 640px)');
  const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const scenes = [
    {kicker:'Архитектурная прогулка', main:'Дом', accent:'у воды', caption:['Берег Байкала','Частная резиденция','186 м²'], point:[66,49], mobile:[72,39], title:'Остекление фасада', note:'Панорамные окна обращены к воде. С берега сквозь них видны гостиная и столовая.'},
    {kicker:'Архитектура дома', main:'Линия', accent:'фасада', caption:['Входная галерея','Известняк и лиственница'], point:[67,29], mobile:[64,26], title:'Деревянный свес', note:'Глубокий навес укрывает вход от дождя. Доски потолка продолжаются из галереи внутрь дома.'},
    {kicker:'Внутреннее пространство', main:'Свет', accent:'внутри', caption:['Гостиная-кухня','62 м²'], point:[56,48], mobile:[63,37], title:'Выход в сад', note:'Раздвижная стеклянная дверь соединяет общую комнату с террасой. Путь к воде проходит на одном уровне.'},
    {kicker:'Открытое пространство', main:'Над', accent:'водой', caption:['Крытая терраса','48 м²'], point:[71,56], mobile:[70,43], title:'Кромка террасы', note:'Каменный пол выходит из-под навеса к соснам. С края площадки открывается вид на противоположный берег.'}
  ];

  const pin = $('#pin'), pinButton = $('.pin-btn'), pinNote = $('#pin-note');
  const play = $('#play'), playLabel = $('#play-label'), playIcon = play.querySelector('use');
  let active = -1, progress = 0, playing = false, autoStamp = 0, autoBase = 0;
  let tourStart = 0, distance = 1, aboutTop = 0, planTop = 0, stageHeight = 1;
  let pointerX = 0, pointerY = 0, easedX = 0, easedY = 0;
  let fadeAnimation, camera, cameraReady = false, raf = 0, lastPaint = '';
  let jump = null;
  let lastNav = '';

  function setMenu(open) {
    menu.hidden = !open;
    header.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  header.addEventListener('click', (e) => { if (e.target.closest('a')) { stop(); setMenu(false); } });
  document.addEventListener('click', (e) => {
    if (!pin.contains(e.target)) setPin(false);
    if (!header.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!menu.hidden) { setMenu(false); menuButton.focus(); }
      else if (!pinNote.hidden) { setPin(false); pinButton.focus(); }
      stop();
    }
  });

  function setPin(open) {
    pinNote.hidden = !open;
    pinButton.setAttribute('aria-expanded', String(open));
  }
  pinButton.addEventListener('click', () => { stop(); setPin(pinNote.hidden); });
  function pinPosition() {
    const s = scenes[Math.max(0, active)];
    const [x,y] = small.matches ? s.mobile : s.point;
    pin.style.setProperty('--pin-x', x + '%');
    pin.style.setProperty('--pin-y', y + '%');
  }
  function updatePlay() {
    if (play.getAttribute('aria-pressed') !== String(playing)) {
      play.setAttribute('aria-pressed', String(playing));
      playIcon.setAttribute('href', playing ? '#i-pause' : '#i-play');
    }
    const label = playing ? 'Приостановить' : progress >= 2.98 ? 'Пройти ещё раз' : progress > .025 ? 'Продолжить прогулку' : 'Начать прогулку';
    if (playLabel.textContent !== label) playLabel.textContent = label;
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
    s.caption.forEach((v,i) => {
      if (i) {
        const separator = document.createElement('span');
        separator.textContent = '/'; separator.setAttribute('aria-hidden','true');
        caption.append(separator);
      }
      caption.append(document.createTextNode(v));
    });
    chapters.forEach((button,i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    setPin(false);
    pinNote.querySelector('strong').textContent = s.title;
    pinNote.querySelector('p').textContent = s.note;
    pinButton.setAttribute('aria-label', s.title + ' — узнать подробнее');
    pinPosition();
    if (!initial && !reduced.matches && stage.animate) {
      fadeAnimation?.cancel();
      fadeAnimation = $('.scene-copy').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});
    }
    updatePlay();
  }

  function measure() {
    tourStart = walk.getBoundingClientRect().top + scrollY;
    stageHeight = stage.clientHeight;
    distance = Math.max(1, walk.offsetHeight - stageHeight);
    aboutTop = $('#about').getBoundingClientRect().top + scrollY;
    planTop = $('#plan').getBoundingClientRect().top + scrollY;
    pinPosition();
    lastPaint = '';
    requestFrame();
  }
  function requestFrame() { if (!raf) raf = requestAnimationFrame(draw); }
  function scrollAt(p) { window.scrollTo(0, tourStart + p * distance / 3); }
  function enterScene(index) {
    stop(); setPin(false);
    if (reduced.matches) { scrollAt(index); requestFrame(); return; }
    jump = { from: progress, to: index, start: performance.now(), duration: 540 + Math.abs(progress - index) * 210 };
    requestFrame();
  }
  chapters.forEach((b, i) => b.addEventListener('click', () => enterScene(i)));
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    jump = null; setPin(false);
    if (progress >= 2.98) { progress = 0; scrollAt(0); }
    autoBase = progress; autoStamp = performance.now(); playing = true;
    updatePlay(); requestFrame();
  });
  ['wheel','touchstart','pointerdown'].forEach(event => {
    window.addEventListener(event, (e) => {
      if (event === 'pointerdown' && e.target.closest('#play')) return;
      if (event === 'touchstart' && e.target.closest('#play')) return;
      stop();
    }, {passive:true});
  });
  window.addEventListener('keydown', (e) => {
    if (['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key) && e.target !== play) stop();
    if (stage.contains(document.activeElement) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const next = clamp(active + (e.key === 'ArrowRight' ? 1 : -1), 0, 3);
      if (document.activeElement.closest('.chapters')) chapters[next].focus({preventScroll:true});
      enterScene(next);
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced.matches) return;
    const r = stage.getBoundingClientRect();
    pointerX = clamp((e.clientX-r.left)/r.width*2-1,-1,1);
    pointerY = clamp((e.clientY-r.top)/r.height*2-1,-1,1);
    requestFrame();
  });
  stage.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; requestFrame(); });
  function paintFallback(p) {
    const first = Math.min(3, Math.floor(p));
    const t = p - first;
    const mix = reduced.matches ? Number(t >= .56) : ease(clamp((t-.36)/.53));
    const origins = ['66% 53%','51% 50%','62% 48%','52% 53%'];
    images.forEach((im,i) => {
      im.style.opacity = i === first ? 1 : i === first + 1 ? mix : 0;
      if (i === first || i === first + 1) {
        im.style.transformOrigin = origins[i];
        im.style.transform = reduced.matches ? 'none' : 'scale('+(i === first ? 1+t*.16 : 1)+')';
      }
    });
  }
  function draw(now) {
    raf = 0;
    if (playing) {
      let next = clamp(autoBase + (now-autoStamp)/7300,0,3);
      if (reduced.matches && next < 3) next = Math.max(autoBase, Math.floor(next));
      scrollAt(next);
      if (next >= 3) { playing = false; progress = 3; updatePlay(); }
    } else if (jump) {
      const t = clamp((now-jump.start)/jump.duration);
      scrollAt(jump.from + (jump.to-jump.from)*ease(t));
      if (t >= 1) jump = null;
    }
    progress = clamp((window.scrollY - tourStart)*3/distance,0,3);
    const index = clamp(Math.floor(progress + .40),0,3);
    if (index !== active) setScene(index);
    const y = window.scrollY, onStage = y < aboutTop;
    header.classList.toggle('solid', y >= aboutTop - header.offsetHeight - 4);
    const location = y >= planTop - header.offsetHeight - 4 ? '#plan' : y >= aboutTop - header.offsetHeight - 4 ? '#about' : '#walk';
    if (location !== lastNav) {
      for (const l of links) { if (l.getAttribute('href') === location) l.setAttribute('aria-current','location'); else l.removeAttribute('aria-current'); }
      lastNav = location;
    }
    if (onStage) {
      easedX += (pointerX-easedX)*.12; easedY += (pointerY-easedY)*.12;
      const key = [progress.toFixed(5), easedX.toFixed(3), easedY.toFixed(3),cameraReady,reduced.matches].join('/');
      if (key !== lastPaint) {
        lastPaint = key;
        if (cameraReady && !reduced.matches) camera.render(progress, easedX, easedY);
        else paintFallback(progress);
        chapters.forEach((b,i) => b.style.setProperty('--progress', (i < index ? 100 : i === index ? 14 + 86*clamp(progress-i) : 0) + '%'));
        updatePlay();
      }
    }
    if (playing || jump || (onStage && (Math.abs(easedX-pointerX)>.001 || Math.abs(easedY-pointerY)>.001))) requestFrame();
  }
  function setupCamera() {
    const canvas = $('#camera');
    canvas.classList.remove('ready');
    cameraReady = false;
    camera?.destroy(); camera = null;
    if (!reduced.matches && window.createHouseCamera && location.protocol !== 'file:') {
      try {
        camera = window.createHouseCamera(canvas, {onReady() {
          requestAnimationFrame(() => { if (camera && !reduced.matches) { cameraReady = true; canvas.classList.add('ready'); lastPaint=''; requestFrame(); } });
        }});
      } catch { cameraReady = false; }
    }
    lastPaint = ''; requestFrame();
  }
  $('#camera').addEventListener('webglcontextlost', () => {
    cameraReady = false; $('#camera').classList.remove('ready'); lastPaint=''; requestFrame();
  });
  window.addEventListener('scroll', requestFrame, {passive:true});
  window.addEventListener('resize', measure, {passive:true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else requestFrame(); });
  reduced.addEventListener('change', () => { stop(); setupCamera(); });
  small.addEventListener('change', () => { setMenu(false); measure(); });
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.querySelector('main'));
  window.addEventListener('load', measure);
  measure(); setupCamera();
})();
