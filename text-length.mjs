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
const hasBound = value => value !== '' && value != null;
export function hasEssayLimit(d) {
  return d.limitLength ?? (hasBound(d.min) || hasBound(d.max));
}
export function essayLengthUnit(d) {
  return d.lengthUnit || (hasBound(d.min) && d.minUnit) || d.maxUnit || d.minUnit || 'words';
}
export function essayCounter(value, d) {
  const unit = essayLengthUnit(d);
  const count = countLength(value, unit) + ' ' + lengthUnitLabel(unit);
  if (hasBound(d.min) && hasBound(d.max)) return count + ' · ' + d.min + '–' + d.max;
  if (hasBound(d.min)) return count + ' · мин. ' + d.min;
  if (hasBound(d.max)) return count + ' · макс. ' + d.max;
  return count;
}
