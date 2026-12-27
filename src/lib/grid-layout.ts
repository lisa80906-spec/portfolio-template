/**
 * Раскладка сетки кейсов (12 колонок на ширине от 1024 px).
 * Используется и при сборке, и в браузере после фильтрации — поэтому без зависимостей.
 *
 * На вход — по одному флагу на карточку: есть ли у неё превью картинок.
 *  1 карточка  → во всю ширину, крупная
 *  3 карточки, у всех превью или ни у кого → крупная слева (7, на две строки) + две справа (5)
 *  иначе карточки идут парами 7+5, 5+7… (пара без картинок — 6+6); нечётная последняя — во всю ширину.
 *  Если в паре превью только у одной, обе встают во всю ширину: так у карточки
 *  без картинок не появляется пустота посередине (порядок карточек не меняется).
 */
export interface CardLayout {
  span: number;
  rows: number;
  big: boolean;
  accent: boolean;
}

export function layoutFor(previews: boolean[], i: number): CardLayout {
  const n = previews.length;
  const accent = i === 0;
  if (n === 1) return { span: 12, rows: 1, big: true, accent };
  const same = previews.every((p) => p === previews[0]);
  if (n === 3 && same) {
    return i === 0 ? { span: 7, rows: 2, big: true, accent } : { span: 5, rows: 1, big: false, accent };
  }
  const pair = Math.floor(i / 2);
  const first = pair * 2;
  const mate = first + 1;
  if (mate >= n || previews[first] !== previews[mate]) return { span: 12, rows: 1, big: false, accent };
  // пара без картинок — поровну: высота текста у соседей ближе, пустоты меньше
  if (n === 2 || !previews[first]) return { span: 6, rows: 1, big: false, accent };
  const wideFirst = pair % 2 === 0;
  const isFirst = i === first;
  return { span: wideFirst === isFirst ? 7 : 5, rows: 1, big: false, accent };
}
