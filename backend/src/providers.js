// AI services a person can connect with their own key. All of them speak the same "OpenAI" chat format.
// `prefer` picks the first model; the rest of the list comes from the service itself, because model names change often.
const P = (id, name, free, base, site, prefer, extra = {}) => ({ id, name, free, base, site, prefer, ...extra });
export const PROVIDERS = [
  P('google', 'Google AI Studio', true, 'https://generativelanguage.googleapis.com/v1beta/openai', 'https://aistudio.google.com/apikey', [/^gemini-flash-latest$/, /^gemini-flash-lite-latest$/, /flash-lite/, /flash/], { only: /flash|gemma/, note: 'Best to start with. Log in with your Google account.' }),
  P('groq', 'Groq', true, 'https://api.groq.com/openai/v1', 'https://console.groq.com/keys', [/gpt-oss-120b/, /llama.*70b/, /qwen/, /gpt-oss/], { note: 'Very fast answers.' }),
  P('openrouter', 'OpenRouter', true, 'https://openrouter.ai/api/v1', 'https://openrouter.ai/settings/keys', [/glm-latest:free$/, /gemma.*:free$/, /^openrouter\/free$/], { only: /:free$|^openrouter\/free$/, check: '/key', note: 'Many free models with one key.' }),
  P('openai', 'OpenAI (ChatGPT)', false, 'https://api.openai.com/v1', 'https://platform.openai.com/api-keys', [/^gpt-[\d.]+-(luna|mini)$/, /^gpt-/], { only: /^gpt-/ }),
  P('anthropic', 'Anthropic (Claude)', false, 'https://api.anthropic.com/v1', 'https://platform.claude.com/settings/keys', [/haiku/, /sonnet/], { keyHeader: true }),
  P('mistral', 'Mistral', false, 'https://api.mistral.ai/v1', 'https://console.mistral.ai/api-keys', [/^mistral-small-latest$/, /^mistral-medium-latest$/, /small/]),
  P('deepseek', 'DeepSeek', false, 'https://api.deepseek.com', 'https://platform.deepseek.com/api_keys', [/flash|chat/]),
  P('cerebras', 'Cerebras', false, 'https://api.cerebras.ai/v1', 'https://cloud.cerebras.ai', [/gpt-oss/]),
  P('xai', 'xAI (Grok)', false, 'https://api.x.ai/v1', 'https://console.x.ai', [/fast|mini/, /grok/]),
];
export const provider = id => PROVIDERS.find(p => p.id === id);
export const baseOf = p => process.env.AI_TEST_BASE || p.base; // the tests use a pretend service

/** Models that can look at a picture. A name that is missing here only means that the page is sent as words. */
const SEES = /gemini|gemma-?[3-9]|gpt-(4o|4\.1|[5-9])|claude|pixtral|ministral|mistral-(small|medium|large)|qwen-?3\.[5-9]|-vl\b|vision|llama-4|muse-spark|grok-[4-9]|particle|^openrouter\/free$/i, HALF_BLIND = /gemini.*embedding|gpt-oss/i;
export const sees = model => SEES.test(model) && !HALF_BLIND.test(model);

const NOT_CHAT = /embed|tts|image|audio|whisper|guard|live|veo|imagen|lyria|robotics|computer|moderation|transcri|realtime|search|codex|sora|dall|orpheus|aqa|banana|research|ocr|instruct-|toolcall|voxtral|omni|safety/i;
/** Asks the service which models this key may use. Returns null when the service refuses the key. Uses none of the person's quota. */
export async function modelsFor(p, key) {
  const headers = p.keyHeader ? { 'x-api-key': key, 'anthropic-version': '2023-06-01' } : { authorization: `Bearer ${key}` };
  const get = path => fetch(baseOf(p) + path, { headers, signal: AbortSignal.timeout(15000), redirect: 'error' });
  const refused = r => [400, 401, 403].includes(r.status);
  if (p.check) { const r = await get(p.check); if (refused(r)) return null; if (!r.ok) throw new Error('check ' + r.status); }
  const r = await get('/models'); if (refused(r)) return null; if (!r.ok) throw new Error('models ' + r.status);
  const ids = ((await r.json()).data || []).map(m => String(m.id || '').replace(/^models\//, '')).filter(x => x && x.length < 120 && !NOT_CHAT.test(x) && (!p.only || p.only.test(x)));
  const sorted = [...new Set(ids)].sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  return [...new Set([...p.prefer.map(re => sorted.find(x => re.test(x))).filter(Boolean), ...sorted])].slice(0, 60);
}
