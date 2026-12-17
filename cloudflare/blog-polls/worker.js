const allowed = new Set(['https://www.howtogowild.com','https://howtogowild.com']);
const slug = /^[a-z0-9-]{1,80}$/;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
    if (allowed.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
    const reply = (data, status=200) => new Response(JSON.stringify(data), {status, headers});
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/polls\/([a-z0-9-]{1,80})$/);
    if (!match) return reply({error:'Poll not found'},404);
    if (origin && !allowed.has(origin)) return reply({error:'Origin not allowed'},403);
    if (request.method === 'OPTIONS') {
      return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}});
    }
    if (!['GET','POST'].includes(request.method)) return reply({error:'Method not allowed'},405);
    const poll = match[1];
    try {
      const db = env.POLL_DB;
      let selected = null;
      if (request.method === 'POST') {
        if (!allowed.has(origin)) return reply({error:'Origin not allowed'},403);
        if (Number(request.headers.get('Content-Length') || '0') > 1024) return reply({error:'Request too large'},413);
        if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return reply({error:'Expected JSON'},415);
        const raw = await request.text();
        if (raw.length > 1024) return reply({error:'Request too large'},413);
        let data;
        try { data = JSON.parse(raw); } catch { return reply({error:'Invalid JSON'},400); }
        if (!data || typeof data.option !== 'string' || !slug.test(data.option) || typeof data.voter !== 'string' || !uuid.test(data.voter)) return reply({error:'Invalid vote'},400);
        const valid = await db.prepare('SELECT option_id FROM poll_options WHERE poll_id=? AND option_id=?').bind(poll,data.option).first();
        if (!valid) return reply({error:'Invalid poll option'},400);
        await db.prepare('INSERT OR IGNORE INTO poll_votes(poll_id,voter_id,option_id) VALUES(?,?,?)').bind(poll,data.voter.toLowerCase(),data.option).run();
        selected = (await db.prepare('SELECT option_id FROM poll_votes WHERE poll_id=? AND voter_id=?').bind(poll,data.voter.toLowerCase()).first()).option_id;
      }
      const {results} = await db.prepare('SELECT option_id AS id,label,votes FROM poll_options WHERE poll_id=? ORDER BY position,option_id').bind(poll).all();
      if (!results.length) return reply({error:'Poll not found'},404);
      return reply({poll,options:results,total:results.reduce((n,o)=>n+o.votes,0),selected});
    } catch { return reply({error:'Poll unavailable. Please try again.'},503); }
  }
};
