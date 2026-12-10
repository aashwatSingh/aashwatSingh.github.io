// Text helpers shared by the checker, the drafter and the parsers. No DOM, so Node can run them too.

const STOP = new Set(`a an and are as at be been but by can could did do does for from had has have he her his how i i'm i've
i'd if in into is it its it's just me more most my no not of on or our out so than that the their them then there these they
this those to too up us very was we were what when where which who why will with would you your yours about after also any
been being both each few here like many much only other over same some such through under until via well while yet am
want wanted looking work works working team teams role roles position job jobs opening openings company new hiring
quick chat next week see background fits fit building build line note thing things way ways get got make made`.split(/\s+/));

/** Words a person would count: whitespace-separated tokens that hold a letter or a digit. */
export function countWords(text) {
  return (String(text || '').match(/\S+/g) || []).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

/** Paragraphs: blocks separated by a blank line, with inner line breaks folded into spaces. */
export function paragraphs(text) {
  return String(text || '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
}

/** Sentences, split after . ! ? when the next word starts a new sentence. URLs and decimals stay whole. */
export function sentences(text) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (!flat) return [];
  return flat.split(/(?<=[.!?])["'”’)]?\s+(?=["'“‘(]?[\p{Lu}\p{N}])/u).map((s) => s.trim()).filter(Boolean);
}

/** Lowercase, straight quotes, plain dashes, single spaces, no markdown emphasis. For "is this the same text" tests. */
export function normalize(text) {
  return String(text || '')
    .replace(/[*_`]+/g, '')
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.\s]+$/, '')
    .toLowerCase();
}

const URL_RE = /\bhttps?:\/\/[^\s<>()"']+|\bwww\.[^\s<>()"']+|\b[\w.-]+\.(?:com|io|dev|ai|app|org|net|co|me)\/[^\s<>()"']*/gi;

export function urls(text) {
  return (String(text || '').match(URL_RE) || []).map((u) => u.replace(/[.,;:!?]+$/, ''));
}

export function withoutUrls(text) {
  return String(text || '').replace(URL_RE, ' ').replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, ' ');
}

/** A rough stem so "payments", "payment" and "paying" meet. Good enough for overlap scores. */
export function stem(word) {
  let w = word;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('es') && /(ss|x|ch|sh)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

/** Meaningful words (no stopwords, no bare numbers), stemmed. Keeps c++, c#, .net and node.js whole. */
export function keywords(text) {
  const out = new Set();
  const flat = withoutUrls(text).toLowerCase().replace(/[‘’]/g, "'");
  for (const m of flat.matchAll(/[a-z][a-z0-9+#.'/-]*[a-z0-9+#]|[a-z]/g)) {
    const raw = m[0].replace(/'s$/, '');
    for (const part of raw.includes('/') && !/^(ci\/cd|a\/b)$/.test(raw) ? raw.split('/') : [raw]) {
      const w = part.replace(/^[.-]+|[.-]+$/g, '');
      if (w.length < 2 || STOP.has(w) || /^\d/.test(w)) continue;
      out.add(stem(w));
    }
  }
  return out;
}

export function overlap(a, b) {
  const out = [];
  for (const w of a) if (b.has(w)) out.push(w);
  return out;
}

/** True when a field still holds a template placeholder or nothing useful. */
export function isPlaceholder(value) {
  const v = String(value || '').trim();
  return !v || /\[[^\]]*\]/.test(v) || /^(tbd|unknown|n\/?a|none|todo|-+)$/i.test(v);
}

export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "a" or "an" for a following word (by sound, roughly). */
export function article(word) {
  const w = String(word || '').trim();
  if (/^(hour|honest|honor)/i.test(w)) return 'an';
  if (/^(uni|use|usa|eu|one)/i.test(w)) return 'a';
  if (/^[A-Z]{2,}/.test(w)) return /^[AEFHILMNORSX]/.test(w) ? 'an' : 'a';
  return /^[aeiou]/i.test(w) ? 'an' : 'a';
}

/** Lowercase the first letter unless the word is an acronym or a name-like token (AWS, iOS, React). */
export function lowerFirst(text) {
  const s = String(text || '');
  const first = s.split(/\s/)[0] || '';
  if (/^[A-Z][a-z]/.test(first) && !/^(React|Python|Java|Kafka|Go|Rust|Swift|Excel|Tableau|Figma)\b/.test(first)) {
    return s[0].toLowerCase() + s.slice(1);
  }
  return s;
}
