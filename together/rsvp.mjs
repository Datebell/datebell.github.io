// Only an opaque event token is shared. This origin never receives a group invite.
export const endpoint = 'https://asia-southeast1-datebell-114c6.cloudfunctions.net/smartPoll';
const tag = new URLSearchParams(location.hash.slice(1));
const poll = tag.get('p');
if (/^[a-f0-9]{48}$/.test(poll ?? '')) location.replace(endpoint + '#' + poll);
export const token = tag.get('e');
const get = (id) => document.getElementById(id);
let data,
  pending = false;
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
function save(k, v) {
  try {
    localStorage.setItem(k, v);
    return localStorage.getItem(k) === v;
  } catch {
    return false;
  }
}
const nickKey = 'datebell.guest.nickname.v1';
let remembered = false,
  secret;
const t = (th, en) => (document.documentElement.lang === 'th' ? th : en);
async function request(action, fields = {}) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
      body: JSON.stringify({ action, token, secret, ...fields }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    return result;
  } finally {
    clearTimeout(timer);
  }
}
function notice(text) {
  get('notice').textContent = text;
  get('notice').hidden = false;
}
export async function loadEvent() {
  if (!/^[0-9a-f]{32}$/.test(token ?? '')) return null;
  const key = 'datebell.rsvp.link.' + token;
  secret = read(key);
  if (!/^[0-9a-f]{48}$/.test(secret ?? ''))
    secret = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');

  notice(t('กำลังเปิดนัด…', 'Opening plan…'));
  try {
    data = await request('eventView');
    // Reuse this browser's answer if the organizer replaces the link.
    const scope = 'datebell.rsvp.plan.' + data.scope;
    const previous = read(scope);
    if (previous !== secret && /^[0-9a-f]{48}$/.test(previous ?? '')) {
      secret = previous;
      data = await request('eventView');
    }
    remembered = save(scope, secret);
    if (remembered) save(key, secret);
    get('notice').hidden = true;
    get('nick').value = data.mine?.name ?? read(nickKey) ?? '';
    get('show').checked = !!data.mine?.show;
    return data.event;
  } catch (e) {
    const missing = e.message === 'missing';
    notice(
      missing
        ? t(
            'ลิงก์หมดอายุหรือนัดถูกยกเลิก ขอให้เพื่อนส่งลิงก์ใหม่',
            'This link expired or the plan was cancelled. Ask for a new link.',
          )
        : t('เปิดนัดไม่ได้ ลองอีกครั้ง', 'Couldn’t load the plan. Please retry.'),
    );
    if (!missing) {
      get('retry').hidden = false;
      get('retry').textContent = t('ลองอีกครั้ง', 'Try again');
      get('retry').onclick = () => location.reload();
    }
    return null;
  }
}
export function drawGuest() {
  if (!data) return;
  const mine = data.mine;
  const edited = () => {
    if (!mine?.choice) return;
    get('status').textContent = t('แตะคำตอบอีกครั้งเพื่อบันทึก', 'Tap a reply to save your changes.');
  };
  get('nick').oninput = get('show').onchange = edited;
  get('rsvp').hidden = false;
  const preview = !mine?.choice;
  get('open').hidden = mine?.choice === 'no' || data.closed || (preview && data.event.at === null);
  get('open').classList.toggle('preview', preview);
  get('cal').hidden = data.closed;
  get('days').style.fontSize = '18px';
  get('intro').textContent = t('เพื่อนชวนคุณ', 'You’re invited');
  get('open').querySelector('span').textContent = preview
    ? t('ดูเวลานี้ใน Datebell', 'Check this time in Datebell')
    : t('ตั้งเตือนใน Datebell', 'Set a reminder in Datebell');
  get('note').textContent =
    get('open').hidden || preview
      ? ''
      : t(
          'บันทึกเป็นสำเนา ถ้านัดเปลี่ยนให้เปิดลิงก์นี้อีกครั้ง',
          'This saves a copy. Reopen this link for changes.',
        );
  get('guests').textContent =
    (data.going ? t('ไปด้วย ' + data.going + ' คน', data.going + ' going') : '') +
    (data.names.length ? ' · ' + data.names.join(', ') : '');
  get('question').textContent = data.closed
    ? t('นัดนี้ผ่านไปแล้ว', 'This plan has ended')
    : mine && !mine.choice
      ? t('เวลาเปลี่ยน ยังไปได้ไหม?', 'The time changed. Still going?')
      : t('ไปด้วยกันไหม?', 'Can you make it?');
  get('response').hidden = data.closed || !get('refresh').hidden;
  get('nick').placeholder = t('ชื่อเล่น', 'Nickname');
  get('nick').setAttribute('aria-label', get('nick').placeholder);
  get('show-label').textContent = t(
    'ให้คนที่มีลิงก์เห็นชื่อเมื่อฉันตอบว่าไป',
    'Show my name to link holders if I’m going',
  );
  get('privacy').textContent =
    t('สมาชิกกลุ่มเห็นชื่อและคำตอบของคุณ', 'Group members see your nickname and reply.') +
    ' ' +
    (remembered
      ? t('แก้ได้ในเบราว์เซอร์นี้', 'Edit in this browser.')
      : t('เบราว์เซอร์นี้จำคำตอบไม่ได้', 'This browser cannot remember replies.'));
  for (const [choice, label] of [
    ['going', t('ไปด้วย', 'Going')],
    ['maybe', t('ยังไม่แน่', 'Maybe')],
    ['no', t('ไม่ไป', 'Can’t go')],
  ]) {
    const b = get(choice);
    b.textContent = (mine?.choice === choice ? '✓ ' : '') + label;
    b.setAttribute('aria-pressed', String(mine?.choice === choice));
    b.onclick = () => submit(choice);
  }
}
async function submit(choice) {
  if (pending) return;
  const nick = get('nick').value.trim();
  if (!nick) {
    get('status').textContent = t('ใส่ชื่อเล่นก่อนนะ', 'Add a nickname first.');
    get('nick').focus();
    return;
  }
  const box = get('response');
  pending = box.disabled = true;
  get('status').textContent = t('กำลังบันทึก…', 'Saving…');
  try {
    data = await request('eventReply', {
      nick,
      choice,
      when: data.event.at ?? data.event.date,
      show: get('show').checked,
    });
    save(nickKey, nick);
    get('show').checked = !!data.mine.show;
    drawGuest();
    get('status').textContent = t('ส่งคำตอบแล้ว', 'Reply saved.');
  } catch (e) {
    const refresh = ['missing', 'moved', 'closed'].includes(e.message);
    get('status').textContent = refresh
      ? t('นัดเปลี่ยนแล้ว เปิดใหม่ก่อนตอบ', 'This plan changed. Refresh before replying.')
      : e.message === 'full'
        ? t('รับคำตอบครบแล้ว', 'This plan is full.')
        : t('ยังไม่ได้ส่ง ลองอีกครั้ง', 'Not sent. Try again.');
    if (refresh) {
      get('lang').hidden = true;
      box.hidden = true;
      get('open').hidden = get('cal').hidden = true;
      get('refresh').hidden = false;
      get('refresh').textContent = t('โหลดนัดใหม่', 'Refresh plan');
      get('refresh').onclick = () => location.reload();
    }
  } finally {
    pending = box.disabled = false;
  }
}
