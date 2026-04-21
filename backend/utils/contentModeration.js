const DEFAULT_BANNED_WORDS = [
  'damn',
  'hell',
  'shit',
  'crap',
  'bastard',
  'idiot',
  'stupid',
  'fool',
  'ass',
  'slut',
  'bitch'
];

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findBannedWords(text, customList = []) {
  const haystack = normalizeText(text);
  if (!haystack) return [];
  const words = [...new Set([...(customList || []), ...DEFAULT_BANNED_WORDS].map((w) => normalizeText(w)).filter(Boolean))];
  return words.filter((word) => word && haystack.includes(word));
}

function buildModerationResult(payload) {
  const fields = [payload.title, payload.description, payload.topic, payload.content];
  const combined = fields.filter(Boolean).join(' ');
  const matches = findBannedWords(combined, payload.customWords || []);

  return {
    isBlocked: matches.length > 0,
    matches,
  };
}

module.exports = {
  buildModerationResult,
  findBannedWords,
};
