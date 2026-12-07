const units = {
  chars: ['символов', 'симв.'],
  words: ['слов', 'слов'],
  sentences: ['предложений', 'предл.'],
  paragraphs: ['абзацев', 'абз.']
};
export function lengthOptions(multiline = false) {
  const keys = multiline ? Object.keys(units) : ['chars', 'words'];
  return keys.map(key => [key, units[key][0]]);
}
export const lengthUnitLabel = unit => units[unit][1];
const segmenters = new Map();
function segments(text, granularity) {
  if (!segmenters.has(granularity)) segmenters.set(granularity, new Intl.Segmenter('ru', {granularity}));
  return segmenters.get(granularity).segment(text);
}
export function countLength(value, unit = 'chars') {
  const text = String(value ?? '');
  if (unit === 'chars') return [...text].length;
  if (unit === 'paragraphs') return text.split(/\r\n|[\r\n\u2029]/u).filter(line => line.trim()).length;
  if (unit === 'words') return [...segments(text, 'word')].filter(s => s.isWordLike).length;
  if (unit === 'sentences') return [...segments(text, 'sentence')].filter(s => /[\p{L}\p{N}\p{S}]/u.test(s.segment)).length;
  throw new RangeError('Неизвестная единица длины');
}
export function lengthError(value, min, max, minUnit = 'chars', maxUnit = minUnit) {
  if (min !== '' && min != null && countLength(value, minUnit) < Number(min)) return 'Введите не менее ' + min + ' ' + units[minUnit][0] + '.';
  if (max !== '' && max != null && countLength(value, maxUnit) > Number(max)) return 'Введите не более ' + max + ' ' + units[maxUnit][0] + '.';
  return '';
}
export function essayCounter(value, d) {
  const lo = d.minUnit || 'words', hi = d.maxUnit || 'words';
  const low = d.min !== '' && d.min != null, high = d.max !== '' && d.max != null;
  if (lo === hi && low && high) return countLength(value, lo) + ' ' + lengthUnitLabel(lo) + ' · ' + d.min + '–' + d.max;
  const parts = [];
  if (low) parts.push(countLength(value, lo) + ' ' + lengthUnitLabel(lo) + ' · мин. ' + d.min);
  if (high) parts.push(countLength(value, hi) + ' ' + lengthUnitLabel(hi) + ' · макс. ' + d.max);
  return parts.join(' / ');
}
