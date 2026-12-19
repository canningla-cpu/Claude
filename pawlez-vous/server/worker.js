// Pawlez-vous server (Cloudflare Worker)
// Holds LaurCan's Anthropic API key so testers can use the Safari app without a key or a Claude account.
//
// Secrets to add in Cloudflare (Settings > Variables and Secrets, type "Secret"):
//   ANTHROPIC_API_KEY  your key from platform.claude.com
//   ACCESS_CODE        the code testers type into the app
// Optional plain variable:
//   DAILY_LIMIT        max translations per day across everyone (default 300)

const ALLOWED_ORIGINS = ['https://canningla-cpu.github.io'];
const ALLOWED_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5'];
const MAX_TOKENS = 2500;
const MAX_IMAGES = 6;
const MAX_BODY_BYTES = 8 * 1024 * 1024;

let day = '', count = 0; // rough per-instance daily counter; your Anthropic spend limit is the real cap

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-access-code',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
const reply = (status, message, origin) =>
  new Response(JSON.stringify({ type: 'error', error: { type: 'proxy', message } }), {
    status, headers: { 'content-type': 'application/json', ...cors(origin) }
  });

function sameCode(a, b) {
  a = String(a || '').trim().toLowerCase(); b = String(b || '').trim().toLowerCase();
  if (!a || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return reply(405, 'Use POST.', origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return reply(403, 'Not allowed from this site.', origin);
    if (!env.ANTHROPIC_API_KEY || !env.ACCESS_CODE) return reply(500, 'Server is missing its secrets.', origin);
    if (!sameCode(request.headers.get('x-access-code'), env.ACCESS_CODE)) return reply(401, 'Access code not accepted.', origin);

    const len = Number(request.headers.get('content-length') || 0);
    if (len > MAX_BODY_BYTES) return reply(413, 'Request too large.', origin);

    let body;
    try { body = await request.json(); } catch { return reply(400, 'Bad request.', origin); }
    if (!ALLOWED_MODELS.includes(body.model)) return reply(400, 'Model not allowed.', origin);
    const msgs = Array.isArray(body.messages) ? body.messages : [];
    const images = msgs.reduce((n, m) => n + (Array.isArray(m.content) ? m.content.filter(c => c && c.type === 'image').length : 0), 0);
    if (msgs.length !== 1 || images > MAX_IMAGES) return reply(400, 'Request not allowed.', origin);

    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; count = 0; }
    if (++count > Number(env.DAILY_LIMIT || 300)) return reply(429, 'Daily limit reached. Try again tomorrow.', origin);

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: body.model, max_tokens: Math.min(Number(body.max_tokens) || 1000, MAX_TOKENS), messages: msgs })
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') || 'application/json', ...cors(origin) }
    });
  }
};
