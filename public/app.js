const STARTS_AT = Date.parse('2026-12-20T17:00:00+05:30');
const GALAXY_DURATION = 2400;

const opening = document.getElementById('opening');
const invite = document.getElementById('invite');
const galaxy = document.getElementById('galaxy');
const galaxyCanvas = document.getElementById('galaxy-canvas');
const openButton = document.getElementById('open-invite');
const countdownEl = document.getElementById('countdown');
const phone = document.querySelector('.desktop-phone');
const phoneScreen = document.getElementById('phone-screen');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let openingRequested = false;

function countdown(now = Date.now()) {
  const remaining = Math.max(0, Math.floor((STARTS_AT - now) / 1000));
  return {
    days: Math.floor(remaining / 86400),
    hours: Math.floor(remaining / 3600) % 24,
    minutes: Math.floor(remaining / 60) % 60,
    seconds: remaining % 60,
    arrived: now >= STARTS_AT,
  };
}

function renderCountdown() {
  if (!countdownEl) return;
  const time = countdown();
  if (time.arrived) {
    countdownEl.innerHTML =
      '<p class="guest-copy" role="status" style="color:inherit;margin:24px auto 0">The celebration has arrived. Thank you for being part of this milestone.</p>';
    countdownEl.removeAttribute('role');
    return;
  }

  countdownEl.setAttribute(
    'aria-label',
    `${time.days} days, ${time.hours} hours, ${time.minutes} minutes and ${time.seconds} seconds until the birthday`,
  );
  countdownEl.innerHTML = ['days', 'hours', 'minutes', 'seconds']
    .map(
      (unit) =>
        `<div><strong>${String(time[unit]).padStart(2, '0')}</strong><span>${unit}</span></div>`,
    )
    .join('');
}

function scalePhone() {
  if (!phone || window.innerWidth < 1024) {
    if (phone) phone.style.setProperty('--phone-scale', '1');
    return;
  }
  const scale = Math.min(1, Math.max(0.35, (window.innerHeight - 64) / 880));
  phone.style.setProperty('--phone-scale', String(scale));
}

function showInvitation() {
  opening.hidden = true;
  opening.classList.remove('is-departing');
  galaxy.hidden = true;
  galaxy.classList.remove('is-leaving');
  phoneScreen.classList.remove('is-travelling');
  invite.hidden = false;
  const scroller = window.innerWidth >= 1024 ? phoneScreen : window;
  if (scroller === window) window.scrollTo({ top: 0, behavior: 'auto' });
  else phoneScreen.scrollTop = 0;
  document.getElementById('welcome-title')?.focus({ preventScroll: true });
  renderCountdown();
  startMusic();
}

function playGalaxyTransition() {
  galaxy.hidden = false;
  galaxy.classList.remove('is-leaving');
  opening.classList.add('is-departing');
  phoneScreen.classList.add('is-travelling');

  let completed = false;
  let frame = 0;
  let context = null;

  const finish = () => {
    if (completed) return;
    completed = true;
    cancelAnimationFrame(frame);
    galaxy.classList.add('is-leaving');
    window.setTimeout(showInvitation, 650);
  };

  const deadline = window.setTimeout(finish, GALAXY_DURATION + 120);

  try {
    context = galaxyCanvas.getContext('2d');
  } catch {
    context = null;
  }

  if (!context) {
    return () => {
      window.clearTimeout(deadline);
    };
  }

  let width = 0;
  let height = 0;
  let stars = [];
  let start;
  let last;

  const resize = () => {
    const bounds = (window.innerWidth >= 1024 ? phoneScreen : document.documentElement).getBoundingClientRect
      ? (window.innerWidth >= 1024 ? phoneScreen : { clientWidth: window.innerWidth, clientHeight: window.innerHeight })
      : phoneScreen;
    width = bounds.clientWidth || window.innerWidth;
    height = bounds.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    galaxyCanvas.width = Math.round(width * ratio);
    galaxyCanvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from(
      { length: Math.min(520, Math.max(260, Math.round((width * height) / 1100))) },
      () => ({
        x: (Math.random() - 0.5) * width * 2,
        y: (Math.random() - 0.5) * height * 2,
        z: 100 + Math.random() * 1200,
        warm: Math.random() < 0.22,
      }),
    );
  };

  resize();

  const draw = (now) => {
    if (completed) return;
    if (start === undefined) {
      start = now;
      last = now;
    }
    const progress = Math.min(1, (now - start) / GALAXY_DURATION);
    const delta = Math.min(34, now - last);
    last = now;
    const speed = 0.2 + 3.5 * Math.sin(progress * Math.PI);
    const focal = Math.min(width, height) * 0.78;
    const angle = progress * 0.16;

    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate(angle);

    for (const star of stars) {
      const previous = star.z;
      star.z -= delta * speed;
      const x = (star.x / star.z) * focal;
      const y = (star.y / star.z) * focal;
      if (star.z < 30 || Math.abs(x) > width || Math.abs(y) > height) {
        star.z = 1200;
        star.x = (Math.random() - 0.5) * width * 2;
        star.y = (Math.random() - 0.5) * height * 2;
        continue;
      }
      const tail = Math.min(36, 1 + progress * 28);
      const tx = (star.x / (previous + tail)) * focal;
      const ty = (star.y / (previous + tail)) * focal;
      const alpha = Math.min(0.85, 0.15 + (1 - star.z / 1300) * 0.7);
      context.strokeStyle = star.warm
        ? `rgba(240, 201, 176, ${alpha})`
        : `rgba(255, 220, 214, ${alpha})`;
      context.lineWidth = Math.max(0.5, 1.8 - star.z / 900);
      context.beginPath();
      context.moveTo(tx, ty);
      context.lineTo(x, y);
      context.stroke();
    }

    context.restore();
    if (progress >= 1) {
      window.clearTimeout(deadline);
      finish();
    } else {
      frame = requestAnimationFrame(draw);
    }
  };

  frame = requestAnimationFrame(draw);
}

const clickAudio = new Audio('audio/ui-click.wav');
clickAudio.preload = 'auto';
clickAudio.volume = 0.45;

function playClickSound() {
  try {
    const tap = clickAudio.cloneNode();
    tap.volume = clickAudio.volume;
    tap.play().catch(() => {});
  } catch {
    // Ignore autoplay restrictions until the guest interacts.
  }
}

function setupClickSounds() {
  const targets = document.querySelectorAll(
    '.opening-button, .guest-button, .music-control, .invitation-mobile-dock a',
  );
  targets.forEach((el) => {
    el.addEventListener(
      'pointerdown',
      () => {
        playClickSound();
      },
      {passive: true},
    );
  });
}

const AUTO_OPEN_MS = 10000;
let autoOpenTimer = 0;

function openInvitation() {
  if (openingRequested) return;
  openingRequested = true;
  if (autoOpenTimer) {
    window.clearTimeout(autoOpenTimer);
    autoOpenTimer = 0;
  }
  if (openButton) openButton.disabled = true;

  if (reducedMotion) {
    showInvitation();
    return;
  }

  playGalaxyTransition();
}

openButton?.addEventListener('click', openInvitation);
autoOpenTimer = window.setTimeout(openInvitation, AUTO_OPEN_MS);

const butterflyLayer = document.getElementById('birthday-butterflies');
const butterflyLayerPhone = document.getElementById('birthday-butterflies-phone');

function butterflySvg() {
  return `
<svg viewBox="0 0 60 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g class="butterfly-left">
    <path d="M30 25C12-5-5 1 9 23-2 35 16 49 30 27Z" fill="#ffffff"/>
    <path d="M28 24C16 9 8 9 14 22m14 5C17 28 12 35 18 37" fill="none" stroke="#e23a52" stroke-width="1"/>
  </g>
  <g class="butterfly-right">
    <path d="M30 25C48-5 65 1 51 23c11 12-7 26-21 4Z" fill="#e23a52"/>
    <path d="M32 24C44 9 52 9 46 22m-14 5c11 1 16 8 10 10" fill="none" stroke="#ffffff" stroke-width="1"/>
  </g>
  <path d="M30 32V20m0 1-5-7m5 7 5-7" fill="none" stroke="#050505" stroke-width="1.5"/>
</svg>`;
}

function spawnButterfliesInto(layer, {count = 10, compact = false} = {}) {
  if (!layer) return;
  layer.innerHTML = '';
  if (count <= 0) return;

  const lefts = compact
    ? [8, 88, 16, 78, 28, 68, 12, 84, 40, 60]
    : [4, 86, 18, 68, 35, 93, 8, 53, 79, 25, 44, 61, 12, 89];

  for (let i = 0; i < count; i += 1) {
    const butterfly = document.createElement('span');
    butterfly.className = `cream-butterfly butterfly-${i}`;
    butterfly.setAttribute('aria-hidden', 'true');
    butterfly.innerHTML = butterflySvg();
    const size = (compact ? 34 : 42) + (i % 4) * 8;
    butterfly.style.left = `${lefts[i % lefts.length]}%`;
    butterfly.style.top = `${10 + ((i * 15) % 72)}%`;
    butterfly.style.width = `${size}px`;
    butterfly.style.height = `${size}px`;
    butterfly.style.setProperty('--flight-duration', `${9 + (i % 5)}s`);
    butterfly.style.setProperty('--flight-delay', `${-(i * 1.1)}s`);
    // Wide roaming paths like the blue wedding invite.
    butterfly.style.setProperty('--travel-x', `${i % 2 === 0 ? -18 : 16}vw`);
    butterfly.style.setProperty('--travel-y', `${i % 3 === 0 ? -14 : 10}vh`);
    butterfly.style.setProperty('--escape-x', `${i % 2 === 0 ? -22 : 22}vw`);
    layer.appendChild(butterfly);
  }
}

function spawnButterflies() {
  const desktop = window.innerWidth >= 1024;
  // Always show a clear flying set; skip only when OS reduced-motion is on.
  if (reducedMotion) {
    spawnButterfliesInto(butterflyLayer, {count: 0});
    spawnButterfliesInto(butterflyLayerPhone, {count: 0});
    return;
  }
  const outer = desktop ? 14 : 0;
  const inner = desktop ? 10 : 12;
  spawnButterfliesInto(butterflyLayer, {count: outer});
  spawnButterfliesInto(butterflyLayerPhone, {count: inner, compact: true});
}

function setupButterflyScatter() {
  const scatter = (event) => {
    document.querySelectorAll('.cream-butterfly:not(.is-fleeing)').forEach((butterfly) => {
      const rect = butterfly.getBoundingClientRect();
      const dx = event.clientX - rect.x - rect.width / 2;
      const dy = event.clientY - rect.y - rect.height / 2;
      if (Math.hypot(dx, dy) < 48) {
        butterfly.classList.add('is-fleeing');
        window.setTimeout(() => butterfly.classList.remove('is-fleeing'), 4200);
      }
    });
  };
  window.addEventListener('pointerdown', scatter, {passive: true});
}

const audio = document.getElementById('birthday-audio');
const musicToggle = document.getElementById('music-toggle');
const dockLinks = [...document.querySelectorAll('.invitation-mobile-dock a[data-section]')];
const MUSIC_START_SEC = 0;
let pausedByGuest = false;

function setMusicPlaying(isPlaying) {
  if (!musicToggle) return;
  musicToggle.classList.toggle('is-playing', isPlaying);
  musicToggle.setAttribute('aria-pressed', String(isPlaying));
  musicToggle.setAttribute(
    'aria-label',
    isPlaying ? 'Pause birthday music' : 'Play birthday music',
  );
  musicToggle.title = isPlaying ? 'Pause music' : 'Play music';
}

function cueMusicFromStart() {
  if (!audio) return;
  const apply = () => {
    try {
      if (Number.isFinite(audio.duration) && audio.duration > MUSIC_START_SEC) {
        audio.currentTime = MUSIC_START_SEC;
      }
    } catch {
      // ReadyState may still be too early on some browsers.
    }
  };
  if (audio.readyState >= 1) apply();
  else audio.addEventListener('loadedmetadata', apply, { once: true });
}

function startMusic() {
  if (!audio || pausedByGuest) return;
  audio.volume = 0.35;
  // Force a fresh load so a cached old track cannot keep playing.
  if (!audio.dataset.cued) {
    audio.dataset.cued = '1';
    audio.load();
  }
  cueMusicFromStart();
  audio.play().then(() => cueMusicFromStart()).catch(() => {});
}

async function toggleMusic() {
  if (!audio) return;
  if (!audio.paused) {
    pausedByGuest = true;
    audio.pause();
    return;
  }
  pausedByGuest = false;
  // Only jump to 25s when starting fresh (at/before the cue point).
  if (audio.currentTime < MUSIC_START_SEC) cueMusicFromStart();
  try {
    await audio.play();
  } catch {
    // Autoplay may still be blocked until another tap.
  }
}

function setupDockObserver() {
  if (!dockLinks.length) return;
  const ids = dockLinks.map((link) => link.dataset.section);
  const root = window.innerWidth >= 1024 ? phoneScreen : null;
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const activeId = visible[0].target.id;
      dockLinks.forEach((link) => {
        const on = link.dataset.section === activeId;
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    },
    { root, rootMargin: '-10% 0px -45% 0px', threshold: [0, 0.2, 0.5] },
  );
  ids.forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

musicToggle?.addEventListener('click', toggleMusic);
audio?.addEventListener('playing', () => setMusicPlaying(true));
audio?.addEventListener('pause', () => setMusicPlaying(false));
audio?.addEventListener('ended', () => {
  // Loop from the 25s mark instead of the beginning.
  if (pausedByGuest) return;
  cueMusicFromStart();
  audio.play().catch(() => {});
});

function lockOpeningView() {
  if (!opening || opening.hidden) return;
  if (phoneScreen) phoneScreen.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'auto' });
  // Avoid hash targets (e.g. #welcome) pulling the start screen out of place.
  if (location.hash && location.hash !== '#') {
    history.replaceState(null, '', location.pathname + location.search);
  }
}

scalePhone();
spawnButterflies();
setupButterflyScatter();
setupClickSounds();
setupDockObserver();
lockOpeningView();
window.addEventListener('resize', () => {
  scalePhone();
  spawnButterflies();
  lockOpeningView();
});
renderCountdown();
setInterval(renderCountdown, 1000);
document.addEventListener('visibilitychange', renderCountdown);
