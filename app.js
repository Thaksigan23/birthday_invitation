const STARTS_AT = Date.parse('2026-12-20T17:00:00+05:30');
const GALAXY_DURATION = 2400;

const opening = document.getElementById('opening');
const invite = document.getElementById('invite');
const galaxy = document.getElementById('galaxy');
const galaxyCanvas = document.getElementById('galaxy-canvas');
const openButton = document.getElementById('open-invite');
const saveButton = document.getElementById('save-date');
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

function calendarEvent() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z/, 'Z');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Techloom//Kesavan 50th Birthday//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:kesavan-50th-20261220@techloom.ai',
    `DTSTAMP:${stamp}`,
    'DTSTART:20261220T113000Z',
    'SUMMARY:Kesavan — 50th Birthday',
    'LOCATION:15/1 Murukanoor, Vavuniya',
    'DESCRIPTION:Join us in celebrating Kesavan’s 50th birthday. All times are Sri Lanka time.',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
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

openButton.addEventListener('click', () => {
  if (openingRequested) return;
  openingRequested = true;
  openButton.disabled = true;

  if (reducedMotion) {
    showInvitation();
    return;
  }

  playGalaxyTransition();
});

saveButton.addEventListener('click', () => {
  const blob = new Blob([calendarEvent()], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kesavan-50th-birthday.ics';
  link.click();
  URL.revokeObjectURL(url);
});

const fireLayer = document.getElementById('birthday-fires');
const fireLayerPhone = document.getElementById('birthday-fires-phone');

function flameSvg(id) {
  return `
<svg viewBox="0 0 48 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#ff6a1a"/>
      <stop offset="45%" stop-color="#ffb347"/>
      <stop offset="100%" stop-color="#fff2b0"/>
    </linearGradient>
  </defs>
  <path d="M24 68c-8 0-14-5-14-12 0-10 7-16 10-24 1 6 4 9 8 9s6-4 6-10c6 8 10 16 10 25 0 7-6 12-20 12z" fill="url(#${id})"/>
  <path d="M24 64c-4.5 0-8-2.8-8-7 0-6 4-10 6-15 1 4 2.5 6 5 6s3.5-2.5 3.5-6.5c3.5 5 5.5 10 5.5 15.5 0 4.2-3.5 7-12 7z" fill="#fff6c8" opacity=".85"/>
  <rect x="21.5" y="66" width="5" height="6" rx="1.5" fill="#f3ebdd" opacity=".9"/>
</svg>`;
}

function spawnBirthdayFiresInto(layer, {flames = 14, sparks = 24, prefix = 'flame', compact = false} = {}) {
  if (!layer) return;
  layer.innerHTML = '';
  // Spread across the full width so the effect is obvious on phone + mobile.
  // Compact (phone): keep flames mostly at the sides so text stays clear.
  const slots = compact
    ? [10, 88, 18, 82]
    : [5, 12, 20, 28, 36, 44, 52, 60, 68, 76, 84, 92, 8, 88, 16, 80];

  for (let i = 0; i < flames; i += 1) {
    const flame = document.createElement('span');
    flame.className = 'birthday-flame';
    flame.innerHTML = flameSvg(`${prefix}-${i}`);
    const left = slots[i % slots.length];
    const size = (compact ? 22 : 34) + (i % 5) * (compact ? 3 : 7);
    const duration = 5.5 + (i % 6) * 0.9;
    const delay = -(i * 0.45);
    const drift = (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 12);
    flame.style.left = `${left}%`;
    flame.style.setProperty('--size', `${size}px`);
    flame.style.setProperty('--duration', `${duration}s`);
    flame.style.setProperty('--delay', `${delay}s`);
    flame.style.setProperty('--drift', `${drift}px`);
    flame.style.setProperty('--opacity', `${0.28 + (i % 4) * 0.06}`);
    layer.appendChild(flame);
  }

  for (let i = 0; i < sparks; i += 1) {
    const spark = document.createElement('span');
    spark.className = 'birthday-spark';
    const left = 4 + ((i * 11) % 92);
    const size = (compact ? 5 : 6) + (i % 4) * 2;
    const duration = 3.8 + (i % 8) * 0.55;
    const delay = -(i * 0.22);
    const drift = (i % 2 === 0 ? 1 : -1) * (16 + (i % 6) * 14);
    spark.style.left = `${left}%`;
    spark.style.setProperty('--size', `${size}px`);
    spark.style.setProperty('--duration', `${duration}s`);
    spark.style.setProperty('--delay', `${delay}s`);
    spark.style.setProperty('--drift', `${drift}px`);
    layer.appendChild(spark);
  }
}

function spawnBirthdayFires() {
  // Always spawn visibly — even if OS reduced-motion is on, keep a gentler set.
  const desktop = window.innerWidth >= 1024;
  const gentle = reducedMotion;
  // Stage (outside phone) can stay richer on desktop; skip on mobile to avoid doubling.
  const outer = desktop
    ? {flames: gentle ? 6 : 12, sparks: gentle ? 10 : 20, prefix: 'stage-flame'}
    : {flames: 0, sparks: 0, prefix: 'stage-flame'};
  // Inside the phone / mobile view: keep a minimal flying effect.
  const inner = {
    flames: gentle ? 3 : 4,
    sparks: gentle ? 4 : 6,
    prefix: 'phone-flame',
    compact: true,
  };

  spawnBirthdayFiresInto(fireLayer, outer);
  spawnBirthdayFiresInto(fireLayerPhone, inner);
}

const audio = document.getElementById('birthday-audio');
const musicToggle = document.getElementById('music-toggle');
const dockLinks = [...document.querySelectorAll('.invitation-mobile-dock a[data-section]')];
const MUSIC_START_SEC = 25;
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
spawnBirthdayFires();
setupDockObserver();
lockOpeningView();
window.addEventListener('resize', () => {
  scalePhone();
  spawnBirthdayFires();
  lockOpeningView();
});
renderCountdown();
setInterval(renderCountdown, 1000);
document.addEventListener('visibilitychange', renderCountdown);
