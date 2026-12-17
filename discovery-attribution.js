(function () {
  'use strict';
  var KEY = 'understudy-discovery-v1';
  var MAX_AGE = 30 * 60 * 1000;
  var pages = ['/', '/index.html', '/work-with-me.html', '/pricing.html', '/start-a-build.html', '/work.html', '/systems.html', '/book.html', '/consult.html', '/business-automation-atlanta.html', '/website-development-atlanta.html'];
  var sources = ['chatgpt', 'google', 'bing', 'perplexity', 'google-business', 'direct'];
  var path = window.location.pathname;
  if (pages.indexOf(path) === -1) return;
  var params = new URLSearchParams(window.location.search);
  var rawSource = (params.get('utm_source') || '').toLowerCase();
  var aliases = { 'chatgpt.com': 'chatgpt', 'google-business-profile': 'google-business' };
  var source = aliases[rawSource] || rawSource;
  if (sources.indexOf(source) === -1 || source === 'direct') source = '';
  var referrer = '';
  try { referrer = new URL(document.referrer).hostname.toLowerCase(); } catch (error) {}
  if (!source) {
    var hosts = { 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'google.com': 'google', 'www.google.com': 'google', 'bing.com': 'bing', 'www.bing.com': 'bing', 'perplexity.ai': 'perplexity', 'www.perplexity.ai': 'perplexity' };
    source = hosts[referrer] || '';
  }
  var previous = null;
  try { previous = JSON.parse(sessionStorage.getItem(KEY)); } catch (error) {}
  var now = Date.now();
  if (!previous || sources.indexOf(previous.source) === -1 || pages.indexOf(previous.landing) === -1 || !Number.isFinite(previous.at) || previous.at > now || now - previous.at > MAX_AGE) previous = null;
  // Keep only a coarse source and an allowlisted public page. Never retain
  // arbitrary query strings, full referrer URLs, names, emails or identifiers.
  var value = source && previous && previous.source === source ? previous
    : source ? { source: source, landing: path, at: now }
    : previous || { source: 'direct', landing: path, at: now };
  try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch (error) {}

  function campaignParams() {
    return {
      utm_source: value.source,
      utm_medium: value.source === 'direct' ? 'website' : value.source === 'google-business' ? 'local' : 'referral',
      utm_campaign: 'atlanta-services',
      utm_content: value.landing === '/' ? 'home' : value.landing.slice(1).replace(/\.html$/, '')
    };
  }
  function decorateLinks() {
    document.querySelectorAll('a[href]').forEach(function (link) {
      var url;
      try { url = new URL(link.getAttribute('href'), window.location.href); } catch (error) { return; }
      if (url.origin !== window.location.origin || (url.pathname !== '/book.html' && url.pathname !== '/consult.html' && url.pathname !== '/start-a-build.html')) return;
      var tags = campaignParams();
      Object.keys(tags).forEach(function (key) { if (!url.searchParams.has(key)) url.searchParams.set(key, tags[key]); });
      link.setAttribute('href', url.pathname + url.search + url.hash);
    });
  }
  window.UnderstudyDiscovery = {
    // Source is best-effort visitor-supplied attribution, not verified identity.
    enrichSummary: function (summary) { return String(summary || '') + '\nInquiry source (best effort): ' + value.source + '; landing page: ' + value.landing; },
    bookingParams: campaignParams
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorateLinks);
  else decorateLinks();
})();

// Anonymous totals only. Each request is three fixed labels, never a URL, ID or field.
(() => {
  'use strict';
  const SITE = 'https://understudy.consulting';
  if (typeof location === 'undefined' || typeof navigator === 'undefined' || location.origin !== SITE || window.self !== window.top) return;

  const pages = new Map([['/', 'classes'], ['/index.html', 'classes']]);
  for (const name of [
    'work-with-me', 'mentoring', 'pricing', 'business-automation-atlanta',
    'website-development-atlanta', 'work', 'systems', 'book', 'consult',
    'start-a-build', 'founders'
  ]) pages.set('/' + name + '.html', name);
  const page = pages.get(location.pathname);
  if (!page || typeof window.fetch !== 'function') return;

  function optedOut() {
    return navigator.globalPrivacyControl === true || navigator.webdriver === true ||
      [navigator.doNotTrack, navigator.msDoNotTrack, window.doNotTrack]
        .some(v => /^(1|yes|true)$/i.test(String(v))) ||
      /bot\b|crawler|spider|headless|lighthouse|pagespeed|facebookexternalhit|preview|slurp/i.test(navigator.userAgent);
  }
  if (optedOut()) return;

  const endpoint = 'https://sorry2befrank-insights.frankeppsjr.chatgpt.site/understudy-event';
  const lastActive = 'understudy-counts-last-active';
  const timeout = 30 * 60 * 1000;

  // Exact matches only. Unknown tags fall through to the coarse referrer category.
  const sources = new Map();
  for (const [category, aliases] of [
    ['hub', ['sorry2befrank.vercel.app']],
    ['google', ['google.com', 'www.google.com']],
    ['bing', ['bing.com', 'www.bing.com']],
    ['chatgpt', ['chatgpt.com', 'www.chatgpt.com', 'chat.openai.com']],
    ['perplexity', ['perplexity.ai', 'www.perplexity.ai']],
    ['google-business', ['google-business-profile', 'gbp', 'maps.google.com']],
    ['instagram', ['ig', 'instagram.com', 'www.instagram.com', 'l.instagram.com']],
    ['facebook', ['fb', 'facebook_group', 'facebook.com', 'www.facebook.com', 'm.facebook.com', 'l.facebook.com', 'lm.facebook.com']],
    ['linkedin', ['linkedin.com', 'www.linkedin.com', 'lnkd.in']],
    ['tiktok', ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com']],
    ['youtube', ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']],
    ['outreach', ['email', 'newsletter', 'mail.google.com']],
    ['direct', []], ['referral', []]
  ]) {
    sources.set(category, category);
    for (const alias of aliases) sources.set(alias, category);
  }

  function source() {
    const tag = new URLSearchParams(location.search).get('utm_source');
    const campaign = tag && sources.get(tag.toLowerCase());
    if (campaign) return campaign;
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === SITE) return 'direct';
      if (ref.origin === 'https://sorry2befrank.vercel.app') return 'hub';
      if (ref.protocol !== 'https:' || ref.port || !ref.hostname.includes('.')) return 'referral';
      const category = sources.get(ref.hostname);
      return category && category !== 'hub' ? category : 'referral';
    } catch { return 'direct'; }
  }

  // One rolling timestamp per tab. When storage fails, count views but no visits.
  // A stale click must not suppress the next landing after 30 minutes of inactivity.
  function activity(isView) {
    try {
      const now = Date.now();
      const previous = Number(sessionStorage.getItem(lastActive));
      const active = previous > 0 && previous <= now && now - previous < timeout;
      if (isView || active) sessionStorage.setItem(lastActive, String(now));
      return isView && !active && sessionStorage.getItem(lastActive) === String(now);
    } catch { return false; }
  }

  function send(kind, value) {
    try {
      window.fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' },
        body: kind + '|' + page + '|' + value,
        credentials: 'omit', referrerPolicy: 'strict-origin', keepalive: true,
        redirect: 'error', cache: 'no-store'
      }).catch(() => {});
    } catch { /* Never delay navigation or affect the site's own forms. */ }
  }

  const bookings = new Map([['diagnosis', 'book'], ['consultation', 'consult'], ['build', 'start-a-build']]);
  const sections = new Set(['#workflows', '#deliverables', '#screens', '#inventory', '#local-service']);
  function action(element) {
    if (!element || element.disabled) return;
    const book = bookings.get(element.getAttribute('data-book'));
    if (book) return book;
    if (element.hasAttribute('data-cal-link')) return 'cal';
    const href = element.getAttribute('href');
    if (!href) return;
    let url;
    try { url = new URL(href, location.href); } catch { return; }
    if (url.protocol === 'mailto:') return 'email';
    if (url.protocol !== 'https:') return;
    if (url.origin === SITE) {
      if (url.pathname === location.pathname && url.hash) {
        if (page === 'mentoring' && url.hash === '#invite') return 'invite';
        if (sections.has(url.hash)) return 'section';
        return;
      }
      return pages.get(url.pathname);
    }
    switch (url.origin) {
      case 'https://buy.stripe.com': {
        const course = element.getAttribute('data-class');
        if (course === 'basics' || course === 'workshop') return course;
        break;
      }
      case 'https://cal.com':
      case 'https://app.cal.com': return 'cal';
      case 'https://sorry2befrank.github.io':
        if (url.pathname === '/portfolio/') return 'portfolio';
        if (url.pathname === '/understudy-audit/audit-app.html') return 'audit';
        break;
      case 'https://github.com':
        if (url.pathname === '/sorry2befrank/portfolio/blob/main/work/client-work.md') return 'case-study';
        break;
      case 'https://voyage.understudy.consulting': return 'voyage';
      case 'https://threemountaintops.world': return 'three-mountaintops';
      case 'https://scout.understudy.consulting': return 'scout';
    }
  }

  function click(event) {
    if (!event.isTrusted || optedOut()) return;
    if (event.button !== (event.type === 'auxclick' ? 1 : 0)) return;
    const element = event.target.closest?.('a[href], button');
    const label = action(element);
    if (label) {
      activity(false);
      send('click', label);
    }
  }

  // Count submit intent once, including keyboard submission. Never inspect form data.
  function submit(event) {
    if (!event.isTrusted || optedOut()) return;
    const id = event.target.id;
    const label = page === 'mentoring' && id === 'invite-form' ? 'invite-submit'
      : page === 'founders' && id === 'seed-form' ? 'seed-submit' : '';
    if (label) {
      activity(false);
      send('click', label);
    }
  }

  function view() {
    if (!optedOut()) send('view', activity(true) ? source() : '-');
  }
  function start() {
    if (optedOut() || document.prerendering) return;
    view();
    const options = { capture: true, passive: true };
    document.addEventListener('click', click, options);
    document.addEventListener('auxclick', click, options);
    document.addEventListener('submit', submit, options);
    window.addEventListener('pageshow', e => { if (e.persisted) view(); });
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
  else start();
})();
