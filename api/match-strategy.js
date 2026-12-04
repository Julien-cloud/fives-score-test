const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const attempts = new Map();

function clientIp(req) { return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim(); }
function respond(res, status, payload) { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store, max-age=0'); return res.status(status).send(JSON.stringify(payload)); }
function sameOrigin(req) { const origin = String(req.headers.origin || ''), host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim(), proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim(); return Boolean(origin && host && origin === `${proto}://${host}`); }
function rateLimit(req, res) { const now = Date.now(), key = clientIp(req), existing = attempts.get(key), entry = !existing || existing.until <= now ? { count: 0, until: now + 60_000 } : existing; entry.count++; attempts.set(key, entry); if (entry.count <= 6) return true; res.setHeader('Retry-After', String(Math.ceil((entry.until - now) / 1000))); respond(res, 429, { error: 'Trop de propositions. Réessaie dans un instant.' }); return false; }
function validFormation(value) { if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length > 12) return false; return Object.entries(value).every(([id, point]) => uuid.test(id) && point && typeof point === 'object' && Number.isFinite(+point.x) && Number.isFinite(+point.y) && +point.x >= 0 && +point.x <= 100 && +point.y >= 0 && +point.y <= 100); }
async function rest(url, key, path, options = {}) { const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${path}`, { ...options, headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json', ...(options.headers || {}) }, signal: AbortSignal.timeout(10_000) }); const text = await response.text(); if (!response.ok) throw new Error(`HTTP ${response.status}`); return text ? JSON.parse(text) : null; }

module.exports = async function matchStrategy(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return respond(res, 405, { error: 'Méthode non autorisée.' }); }
  if (!rateLimit(req, res)) return;
  if (!sameOrigin(req) || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json') || Number(req.headers['content-length'] || 0) > 4096) return respond(res, 400, { error: 'Requête invalide.' });
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  const { match_id: matchId, strategist_id: strategistId, team, title, note, formation } = req.body || {};
  if (!url || !key || !uuid.test(String(matchId || '')) || !uuid.test(String(strategistId || '')) || !['A', 'B'].includes(team) || typeof title !== 'string' || !title.trim() || title.trim().length > 80 || typeof note !== 'string' || note.length > 600 || !validFormation(formation)) return respond(res, 400, { error: 'Proposition invalide.' });
  try {
    const [eligible, upcoming] = await Promise.all([
      rest(url, key, `participations?match_id=eq.${encodeURIComponent(matchId)}&player_id=eq.${encodeURIComponent(strategistId)}&team=eq.${team}&select=match_id&limit=1`),
      rest(url, key, `matches?id=eq.${encodeURIComponent(matchId)}&result=eq.P&select=id&limit=1`)
    ]);
    if (!eligible?.length || !upcoming?.length) return respond(res, 403, { error: 'Ce joueur ne peut pas proposer une stratégie pour ce match.' });
    const rows = await rest(url, key, 'match_strategies', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ match_id: matchId, strategist_id: strategistId, team, title: title.trim(), note: note.trim(), formation }) });
    return respond(res, 201, { strategy: rows?.[0] || null });
  } catch (error) {
    console.error('Match strategy rejected', error.message);
    return respond(res, 503, { error: 'Service stratégie momentanément indisponible.' });
  }
};
