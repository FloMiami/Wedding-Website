function instant(value) {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
      !Number.isFinite(Date.parse(value))) {
    throw new Error('Calendar times must be ISO timestamps with an explicit offset');
  }
  return new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[;,]/g, '\\$&');
}

function fold(line) {
  let result = '';
  let length = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (length + size > 75) {
      result += '\r\n ';
      length = 1;
    }
    result += character;
    length += size;
  }
  return result;
}

export function calendarFile({ start, end }, couple, details, stamp = new Date()) {
  const from = instant(start);
  const to = instant(end);
  if (to <= from) throw new Error('Calendar end must follow the start');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//Event//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:wedding-${from}@invitation.local`, `DTSTAMP:${instant(stamp.toISOString().replace(/\.\d{3}/g, ''))}`,
    `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${escapeText(couple.join(' & ') + ' — Wedding')}`,
    `LOCATION:${escapeText([details.venue, details.address].filter(Boolean).join(', '))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
