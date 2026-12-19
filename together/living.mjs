// Keep the original cover ID on the wire and in saved data. Scene selection
// never inspects the person's title, contacts or notes. Also compiled for the web.
                                              
// Keep the other covers visibly distinct wherever people saved one.
export const animatedCovers                     = [
  'balloon',
  'birthday',
  'concert',
  'heart',
  'book',
  'road',
  'beach',
];
export const scenes = [
  'day',
  'birthday',
  'concert',
  'love',
  'study',
  'car',
  'beach',
  'birthday-today',
  'car-today',
  'beach-today',
]         ;
                                            

export function sceneFor(cover         , today         )        {
  switch (cover) {
    case 'birthday':
      return today ? 'birthday-today' : 'birthday';
    case 'concert':
    case 'music':
      return 'concert';
    case 'wedding':
    case 'heart':
      return 'love';
    case 'book':
    case 'grad':
      return 'study';
    case 'road':
      return today ? 'car-today' : 'car';
    case 'beach':
      return today ? 'beach-today' : 'beach';
    default:
      return 'day';
  }
}

export function countdownClock(at               , now        ) {
  if (at === null) return null;
  const seconds = Math.ceil((at - now) / 1000);
  if (seconds <= 0 || seconds >= 86400) return null;
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}
