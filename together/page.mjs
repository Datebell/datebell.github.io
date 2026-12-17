import { trailColumns, trailRows, trailFrame, trailTicks } from './motion.mjs';
import { art, hikers } from './art.mjs';
import { parse, calendar } from './date.mjs';
const get = (id) => document.getElementById(id),
  result = parse(location.hash, art);
let th = navigator.language.startsWith('th');
const tr = (a, b) => (th ? a : b);
const civil = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const night = matchMedia('(prefers-color-scheme:dark)'),
  reduced = matchMedia('(prefers-reduced-motion:reduce)');
const trail = !result?.event?.cover || ['travel', 'peaks', 'beach', 'road'].includes(result.event.cover);
function backdrop() {
  get('cover').src = trail
    ? (result?.event?.cover === 'beach' ? 'coast-' : '') + (night.matches ? 'night.svg' : 'day.svg')
    : 'cover-' + result.event.cover + '.png';
}
if (result) {
  backdrop();
  night.addEventListener('change', backdrop);
  if (trail) {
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
  } else get('art').className = 'single';
}
function draw() {
  document.documentElement.lang = th ? 'th' : 'en';
  get('lang').textContent = tr('English', 'ไทย');
  get('ig').innerHTML = tr('ติดตาม <b>@datebell.app</b> บน Instagram', 'Follow <b>@datebell.app</b> on Instagram');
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
  get('open').href = open;
  get('open').textContent = invite
    ? tr('ดูกลุ่มใน Datebell', 'Preview group in Datebell')
    : tr('เปิดใน Datebell', 'Open in Datebell');
  const note = invite ? tr('ลิงก์เข้ากลุ่มมีอายุ 7 วัน', 'Group invites last 7 days.') : '';
  get('note').textContent = note;
  if (!event) return;
  const all = event.at === null,
    when = new Date(event.at ?? event.date + 'T12:00:00');
  const days = Math.round((civil(when) - civil(new Date())) / 86400000);
  const locale = th ? 'th-TH' : 'en-GB';
  const date = document.createElement('span');
  date.textContent = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(when);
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
  get('ics').textContent = tr('เพิ่มลง Apple Calendar', 'Add to Apple Calendar');
  get('google').textContent = tr('เพิ่มลง Google Calendar', 'Add to Google Calendar');
  get('duration').textContent =
    tr('บันทึกลงปฏิทินครั้งเดียว', 'One-time calendar copy') + (all ? '' : tr(' · 1 ชม.', ' · 1 hour'));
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
window.addEventListener('hashchange', () => location.reload());
draw();
