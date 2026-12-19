'use strict';
const { createHash } = require('node:crypto');
const hour = 3600000;

async function readFeed(url, parser, request) {
  let response;
  const signal = AbortSignal.timeout(12000);
  try {
    response = await request(url, { signal, headers: {
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
      'User-Agent': 'URUS-RSS/1.0'
    }});
    if (!response.ok) {
      await response.body?.cancel();
      const header = response.headers.get('retry-after');
      const retry = header && (/^\d+$/.test(header) ? Number(header)*1000 : Date.parse(header)-Date.now());
      return { reason: String(response.status), retry: Number.isFinite(retry) ? retry : 0 };
    }
    const parts = [];
    let bytes = 0;
    for await (const part of response.body) {
      bytes += part.length;
      if (bytes > 2097152) return { reason: 'oversize' };
      parts.push(part);
    }
    const xml = Buffer.concat(parts).toString('utf8');
    if (!/<(?:rss|feed|rdf:RDF)\b/i.test(xml) || /<html\b|<!ENTITY\s/i.test(xml)) return { reason: 'xml' };
    try {
      const result = await parser.parseString(xml);
      return Array.isArray(result?.items) ? { items: result.items } : { reason: 'xml' };
    } catch { return { reason: 'xml' }; }
  } catch { return { reason: signal.aborted ? 'timeout' : 'network' }; }
}

const clean = value => typeof value === 'string' ? value.replace(/[\x00-\x1f]+/g, ' ').trim() : '';

async function ingestRSS(pool, parser, feeds, keywords, request = fetch) {
  const stats = { inserted: 0, paused: 0, failed: 0 };
  const { rows } = await pool.query('SELECT category, retry_at > now() AS paused FROM public.market_feed_health');
  const paused = new Set(rows.filter(x => x.paused).map(x => x.category));
  for (const { url, category } of feeds) {
    if (paused.has(category)) { stats.paused++; continue; }
    const result = await readFeed(url, parser, request);
    if (result.reason) {
      stats.failed++;
      const base = ['403','404','410','xml','oversize'].includes(result.reason) ? 168 : 24;
      await pool.query(`INSERT INTO public.market_feed_health AS h(category,failures,reason,retry_at)
        VALUES($1,1,$2,now()+greatest($3::float8,$4::float8)*interval '1 hour')
        ON CONFLICT(category) DO UPDATE SET failures=h.failures+1, reason=excluded.reason,
        retry_at=now()+greatest($4::float8,least(720,$3::float8*power(2,least(h.failures,5))))*interval '1 hour'`,
        [category,result.reason,base,Math.min(8760,Math.max(0,result.retry || 0)/hour)]);
      continue;
    }
    await pool.query('DELETE FROM public.market_feed_health WHERE category=$1',[category]);
    for (const item of result.items.slice(0,5)) {
      const title = clean(item?.title).slice(0,500);
      if (!title) continue;
      const summary = clean(item.contentSnippet);
      const text = (title+' '+summary).toLowerCase();
      if (!keywords.some(k => k==='AI' ? /\bai\b/i.test(text) : text.includes(k.toLowerCase()))) continue;
      const date = new Date(clean(item.pubDate) || clean(item.isoDate));
      const day = Number.isFinite(date.getTime()) ? date.toISOString().slice(0,10) : 'today';
      const content = `[${category}] ${title}. ${summary.slice(0,200)}. Source: ${category}. Date: ${day}`;
      const key = createHash('sha256').update(category+'|'+(clean(item.guid)||clean(item.link)||title)).digest('hex');
      const write = await pool.query(`INSERT INTO public.market_intelligence(category,content,source,impact_level,rss_key)
        SELECT $1::text,$2::text,$1::text,4,$3::text
        WHERE NOT EXISTS (SELECT FROM public.market_intelligence WHERE content=$2)
        ON CONFLICT (rss_key) WHERE rss_key IS NOT NULL DO NOTHING`,[category,content,key]);
      stats.inserted += write.rowCount;
    }
  }
  return stats;
}
module.exports = ingestRSS;
