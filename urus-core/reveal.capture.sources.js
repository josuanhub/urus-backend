'use strict';

const inbox = /^(info|hello|contact|sales|office|business|inquiries|enquiries|team)([.+_-][a-z0-9]+)?$/i;

function site(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
    if (!/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)) return null;
    url.hash = '';
    url.search = '';
    return url;
  } catch {
    return null;
  }
}
const domainOf = url => url.hostname.toLowerCase().replace(/^www\./, '');
const plain = input => String(input || '').replace(/\s+/g, ' ').trim();

function publishedEmail(html, domain) {
  const emails = Array.from(html.matchAll(/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi), match => match[0].toLowerCase());
  return emails.find(email => {
    const [local, host] = email.split('@');
    return inbox.test(local) && host === domain;
  }) || null;
}

function servesLocation(content, batch) {
  const text = plain(content).toLowerCase();
  const city = batch.city.toLowerCase();
  // Require a locally published city/state pair, not just a search result.
  for (const match of text.matchAll(/\b[a-z]{2}\b/g)) {
    if (match[0] === batch.state.toLowerCase() &&
        text.slice(Math.max(0, match.index - city.length - 8), match.index)
          .replace(/[\s,|·–-]+$/g, '').endsWith(city)) return true;
  }
  return false;
}

async function discover(batch, run = require('./tools').run) {
  if (batch.mode === 'mock') {
    return ['faro', 'nexo', 'orbe'].slice(0, batch.limit_count).map(label => ({
      name: label + ' (simulada)', domain: label + '.example', origin: 'https://' + label + '.example',
      source: 'https://' + label + '.example/contact', email: 'info@' + label + '.example'
    }));
  }
  const siteFilter = batch.target_domain ? ' site:' + batch.target_domain : '';
  const search = await run('web_search', {
    query: `${batch.niche} in ${batch.city}, ${batch.state}, United States official business websites contact${siteFilter}`,
    max_results: batch.limit_count
  });
  if (!search.ok) throw Error('search_failed');

  const found = new Map();
  for (const result of search.data.results) {
    const url = site(result.url);
    if (!url || found.has(domainOf(url)) || (batch.target_domain && domainOf(url) !== batch.target_domain)) continue;
    const domain = domainOf(url);
    const page = await run('web_scrape', { url: url.href, mode: 'html' });
    if (!page.ok) continue;
    const home = page.data.html || '';
    const contact = Array.from(home.matchAll(/href=["']([^"']+)["']/gi), match => {
      try { return site(new URL(match[1], url).href); } catch { return null; }
    }).find(link => link && link.origin === url.origin && /\/contact(?:[-_/]|$)/i.test(link.pathname) && link.href !== url.href);
    const next = contact && await run('web_scrape', { url: contact.href, mode: 'html' });
    const contactHtml = next?.ok ? next.data.html || '' : '';
    const contactText = plain((home + ' ' + contactHtml).replace(/<[^>]*>/g, ' '));
    if (!servesLocation(contactText, batch)) continue;
    const disallows = /(?:no|not accept|do not send|prohibit(?:ed|s)?)\s+(?:unsolicited|solicitation|commercial solicitations|marketing emails|automated (?:collection|scraping))/i.test(contactText);
    const direct = publishedEmail(home, domain);
    const email = disallows ? null : (direct || publishedEmail(contactHtml, domain));
    const name = plain(page.data.title || result.title).slice(0, 140);
    if (!name) continue;
    found.set(domain, {
      name, domain, origin: url.origin, email, source: !direct && email && next?.ok ? contact.href : url.href
    });
  }
  return [...found.values()];
}

module.exports = { discover };
