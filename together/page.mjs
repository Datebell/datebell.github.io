import { trailColumns, trailRows, trailFrame, trailTicks } from './motion.mjs';
import { art, hikers } from './art.mjs';
import { animatedCovers, countdownClock, sceneFor } from './living.mjs';
import { parse, calendar } from './date.mjs';
import { token, loadEvent, drawGuest } from './rsvp.mjs';
const get = (id) => document.getElementById(id);
document.documentElement.lang = navigator.language.startsWith('th') ? 'th' : 'en';
window.addEventListener('hashchange', () => location.reload());
const snapshot = token ? await loadEvent() : null;
const result = parse(snapshot ? '#copy=' + encodeURIComponent(JSON.stringify(snapshot)) : location.hash, art);
let th = navigator.language.startsWith('th');
const tr = (a, b) => (th ? a : b);
const civil = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const night = matchMedia('(prefers-color-scheme:dark)'),
  reduced = matchMedia('(prefers-reduced-motion:reduce)');
// A trail plan uses the Together scene. Standalone countdown copies keep their cover.
const living = !!result?.event?.cover && !(snapshot && result.event.cover === 'peaks');
let refreshCountdown;
function livingScene(event) {
  const host = get('art'),
    image = get('cover'),
    movie = document.createElement('video');
  const count = document.createElement('strong'),
    toggle = document.createElement('button');
  host.className = 'living';
  movie.muted = movie.loop = movie.playsInline = true;
  movie.preload = 'none';
  movie.setAttribute('aria-hidden', 'true');
  toggle.id = 'motion';
  toggle.type = 'button';
  host.append(movie, count, toggle);
  let scene,
    paused = reduced.matches,
    timeout;
  function motion() {
    toggle.textContent = paused ? '▶' : 'Ⅱ';
    toggle.setAttribute(
      'aria-label',
      paused ? tr('เล่นภาพเคลื่อนไหว', 'Play animation') : tr('หยุดภาพเคลื่อนไหว', 'Pause animation'),
    );
    if (document.hidden || paused) {
      movie.pause();
      return;
    }
    if (!movie.hasAttribute('src')) movie.src = scene + '.mp4';
    movie.play().catch(() => {
      if (movie.paused && !document.hidden && !paused) {
        paused = true;
        motion();
      }
    });
  }
  toggle.onclick = () => {
    paused = !paused;
    motion();
  };
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    motion();
  });
  movie.onerror = () => {
    movie.hidden = true;
    toggle.hidden = true;
  };
  const date = new Date(event.at ?? event.date + 'T12:00:00');
  function tick() {
    clearTimeout(timeout);
    if (document.hidden) return;
    const now = new Date(),
      left = Math.round((civil(date) - civil(now)) / 86400000);
    const next = sceneFor(event.cover, left === 0);
    if (next !== scene) {
      scene = next;
      host.classList.toggle('night', scene === 'concert');
      image.src = scene + '.jpg';
      movie.pause();
      movie.removeAttribute('src');
      movie.load();
      movie.hidden = toggle.hidden = false;
      motion();
    }
    const clock = countdownClock(event.at, now.getTime());
    if (clock || left <= 1) {
      count.textContent =
        clock ??
        (left < 0 ? tr('ผ่านแล้ว', 'Past') : left === 0 ? tr('วันนี้', 'Today') : tr('พรุ่งนี้', 'Tomorrow'));
    } else {
      const n = document.createElement('b'),
        unit = document.createElement('small');
      n.textContent = String(left);
      if (left > 99) n.style.fontSize = left > 999 ? '10cqw' : '15cqw';
      unit.textContent = tr('วัน', 'days');
      count.replaceChildren(n, ' ', unit);
    }
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const timerStarts =
      event.at !== null && event.at - now.getTime() >= 86400000 ? event.at - 86400000 + 1000 : Infinity;
    timeout = setTimeout(
      tick,
      clock
        ? 1000 - now.getMilliseconds()
        : Math.min(60000, Math.max(200, Math.min(midnight, timerStarts) - now.getTime())),
    );
  }
  refreshCountdown = () => {
    tick();
    motion();
  };
  document.addEventListener('visibilitychange', refreshCountdown);
  tick();
}
function backdrop() {
  get('cover').src = night.matches ? 'night.svg' : 'day.svg';
}
if (living && animatedCovers.includes(result.event.cover)) livingScene(result.event);
else if (living) {
  get('art').className = 'single';
  get('cover').src = 'cover-' + result.event.cover + '.png';
} else if (result) {
  backdrop();
  night.addEventListener('change', backdrop);
  {
    const sprites = hikers.map(({ x, foot, size, id }) => {
      const el = document.createElement('div'),
        img = new Image();
      el.className = 'walker';
      el.style.width = (size / 390) * 100 + '%';
      el.style.left = ((x - size / 2) / 390) * 100 + '%';
      el.style.top = ((foot - size * 0.86) / 232) * 100 + '%';
      img.alt = '';
      img.style.width = trailColumns * 100 + '%';
      img.style.height = trailRows * 100 + '%';
      img.src = 'hiker-' + id + '.png';
      el.append(img);
      get('art').append(el);
      return { img, id };
    });
    let clock,
      elapsed = 0;
    function show(tick) {
      for (const { img, id } of sprites) {
        const n = trailFrame(tick, id);
        img.style.transform =
          'translate(' +
          (-(n % trailColumns) * 100) / trailColumns +
          '%,' +
          (-Math.floor(n / trailColumns) * 100) / trailRows +
          '%)';
      }
    }
    show(0);
    function play() {
      cancelAnimationFrame(clock);
      if (reduced.matches) {
        elapsed = 0;
        show(0);
        return;
      }
      if (document.hidden) return;
      let last,
        previous = -1;
      const step = (t) => {
        if (last !== undefined) elapsed += t - last;
        last = t;
        const tick = Math.floor((elapsed * 60) / 1000) % trailTicks;
        if (tick !== previous) {
          show(tick);
          previous = tick;
        }
        clock = requestAnimationFrame(step);
      };
      clock = requestAnimationFrame(step);
    }
    document.addEventListener('visibilitychange', play);
    reduced.addEventListener('change', play);
    play();
  }
}
// Small calendar tiles that show the invitation's own day, drawn here (no third-party logo files).
function label(el, icon, text) {
  const span = document.createElement('span');
  span.textContent = text;
  el.innerHTML = icon;
  el.append(span);
  el.insertAdjacentHTML('beforeend', el.id === 'open' ? arrow : chevron);
}
const arrow =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const chevron =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="opacity:.6"><path d="m9 6 6 6-6 6"/></svg>';
const appleTile = (weekday, day) =>
  `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="7" fill="#fff" stroke="#d9dde0"/><text x="15" y="10.5" text-anchor="middle" font-size="7" font-weight="700" fill="#e5342f" font-family="-apple-system,system-ui,sans-serif">${weekday}</text><text x="15" y="24.5" text-anchor="middle" font-size="14" font-weight="500" fill="#111" font-family="-apple-system,system-ui,sans-serif">${day}</text></svg>`;
const googleTile = (day) =>
  `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="7" fill="#fff" stroke="#d9dde0"/><rect x="5" y="5" width="20" height="20" rx="3" fill="#fff" stroke="#4285f4" stroke-width="2"/><path d="M5 9h20" stroke="#4285f4" stroke-width="3"/><path d="M20 25h5v-5z" fill="#34a853"/><text x="15" y="21.5" text-anchor="middle" font-size="10" font-weight="700" fill="#4285f4" font-family="system-ui,sans-serif">${day}</text></svg>`;
function draw() {
  if (token && !snapshot && !get('notice').hidden) {
    get('lang').hidden = true;
    return;
  }
  document.documentElement.lang = th ? 'th' : 'en';
  get('lang').textContent = tr('English', 'ไทย');
  get('need').textContent = tr('ยังไม่มี Datebell?', 'Need Datebell?');
  get('caltitle').textContent = tr('เพิ่มลงปฏิทิน', 'Add to calendar');
  get('calendar-hint').textContent = tr(
    'ถ้าเลื่อนนัด เวลาในปฏิทินจะไม่เปลี่ยนตาม',
    'If plans change, your calendar keeps the original time.',
  );
  document.querySelector('main').hidden = false;
  const { event, invite, open } = result ?? {};
  get('event').hidden = get('cal').hidden = !event;
  get('open').hidden = !result;
  get('intro').textContent = tr('เพื่อนชวนคุณ', 'You’re invited');
  const title = document.querySelector('h1');
  if (!result) {
    get('art').hidden = true;
    title.textContent = tr('เปิดลิงก์นี้ไม่ได้', 'This link is incomplete');
    get('intro').textContent = '';
    get('note').textContent = tr('ขอลิงก์ใหม่จากเพื่อนนะ', 'Ask your friend for a new link.');
    return;
  }
  title.textContent = event?.name ?? tr('เข้ากลุ่มใน Datebell', 'Join a group in Datebell');
  get('open').href = snapshot ? open + '&suggest=1' : open;
  label(
    get('open'),
    '',
    living
      ? invite
        ? tr('นับถอยหลังด้วยกัน', 'Count down together')
        : tr('บันทึกใน Datebell', 'Save in Datebell')
      : invite
        ? tr('ดูกลุ่มใน Datebell', 'Preview group in Datebell')
        : tr('เปิดใน Datebell', 'Open in Datebell'),
  );
  const note = invite ? tr('ลิงก์เข้ากลุ่มมีอายุ 7 วัน', 'Group invites last 7 days.') : '';
  get('note').textContent =
    living && !invite
      ? tr('สำเนานี้จะไม่เปลี่ยนตามหากเลื่อนนัด', 'This copy keeps the original date.')
      : note;
  refreshCountdown?.();
  if (!event) return;
  if (event.mapUrl) {
    get('map').hidden = false;
    get('map').href = event.mapUrl;
    get('map').textContent = tr('เปิดแผนที่', 'Open map');
  }
  const all = event.at === null,
    when = new Date(event.at ?? event.date + 'T12:00:00');
  const days = Math.round((civil(when) - civil(new Date())) / 86400000);
  const locale = th ? 'th-TH' : 'en-GB';
  const date = document.createElement('span');
  date.textContent = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  }).format(when);
  get('when').replaceChildren(date);
  if (!all) {
    const time = document.createElement('span');
    time.textContent = new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(when) + tr(' น.', '');
    get('when').append(' · ', time);
  }
  get('days').textContent =
    days > 0
      ? tr(`อีก ${days} วัน`, `${days} ${days === 1 ? 'day' : 'days'} to go`)
      : days === 0
        ? tr('วันนี้', 'Today')
        : tr('ผ่านแล้ว', 'Past');
  const day = String(when.getDate());
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(when).toUpperCase();
  label(get('ics'), appleTile(weekday, day), 'Apple Calendar');
  label(get('google'), googleTile(day), 'Google Calendar');
  if (snapshot) drawGuest();
}
if (result?.event) {
  // A stable UID for repeat downloads of this snapshot, unrelated to the private ID.
  const bytes = new TextEncoder().encode(JSON.stringify(result.event));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const uid = Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
  const { ics, google } = calendar(result.event, uid);
  get('ics').href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  get('google').href = google;
}
get('lang').onclick = () => {
  th = !th;
  draw();
};
draw();
