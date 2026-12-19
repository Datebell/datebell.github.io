// Fragments stay in the browser. Never insert decoded strings into HTML or URL paths.
export function parse(hash, art) {
  if (!hash.startsWith('#') || hash.length > 24576) return null;
  const args = new URLSearchParams(hash.slice(1));
  const invite = args.get('invite'),
    key = args.get('event');
  if ([invite, key].some((x) => x !== null && !/^[a-f0-9]{32}$/.test(x))) return null;
  const open = 'thuengwela://groups?';
  if (invite && !args.has('copy')) return { open: open + 'invite=' + invite, invite };
  try {
    const { name, date, at, lead, cover, mapUrl } = JSON.parse(args.get('copy'));
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || /[\u0000-\u001f\u007f]/u.test(name))
      return null;
    if (
      typeof date !== 'string' ||
      !/^(19|20|21)\d\d-\d\d-\d\d$/.test(date) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      return null;
    if (cover !== null && (typeof cover !== 'string' || !Object.hasOwn(art, cover))) return null;
    if (![0, 5, 15, 30, 60, 120, 1440, 10080].includes(lead)) return null;
    if (
      at === null
        ? lead !== 0
        : !Number.isSafeInteger(at) ||
          at % 60000 !== 0 ||
          Math.abs(at - Date.parse(date + 'T12:00:00Z')) > 93600000
    )
      return null;
    if (
      mapUrl !== undefined &&
      (typeof mapUrl !== 'string' ||
        mapUrl.length > 2048 ||
        /[\s\\\u0000-\u001f]/.test(mapUrl) ||
        !/^https:\/\/(?:(?:maps\.apple\.com|maps\.apple|maps\.app\.goo\.gl|maps\.google\.com)\/|(?:(?:www\.)?google\.com|goo\.gl)\/maps(?:[/?]|$))/.test(
          mapUrl,
        ))
    )
      return null;
    const event = {
      name,
      date,
      at,
      lead,
      cover,
      ...(mapUrl ? { mapUrl } : {}),
    };
    return {
      event,
      invite,
      open:
        open +
        (invite
          ? 'invite=' + invite + (key ? '&event=' + key : '')
          : 'copy=' + encodeURIComponent(JSON.stringify(event))),
    };
  } catch {
    return null;
  }
}
const stamp = (d) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
// Fold by UTF-8 octets without cutting a Thai codepoint.
function fold(line) {
  let n = 0,
    out = '';
  for (const ch of line) {
    const bytes = new TextEncoder().encode(ch).length;
    if (n + bytes > 75) {
      out += '\r\n ';
      n = 1;
    }
    n += bytes;
    out += ch;
  }
  return out;
}
export function calendar({ name, date, at, mapUrl }, uid, now = new Date()) {
  const day = at === null;
  const start = day ? date.replaceAll('-', '') : stamp(new Date(at));
  const end = day ? stamp(new Date(Date.parse(date) + 86400000)).slice(0, 8) : stamp(new Date(at + 3600000));
  const param = day ? ';VALUE=DATE:' : ':';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Datebell//Together//EN',
    'BEGIN:VEVENT',
    'UID:' + uid + '@datebell.github.io',
    'DTSTAMP:' + stamp(now),
    'SUMMARY:' + name.replace(/[\\,;]/g, (c) => '\\' + c),
    ...(mapUrl ? ['LOCATION:' + mapUrl.replace(/[\\,;]/g, (c) => '\\' + c)] : []),
    'DTSTART' + param + start,
    'DTEND' + param + end,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  const google = new URL('https://calendar.google.com/calendar/render');
  google.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: name,
    ...(mapUrl ? { location: mapUrl } : {}),
    dates: start + '/' + end,
  }).toString();
  return { ics: lines.map(fold).join('\r\n'), google: String(google) };
}
