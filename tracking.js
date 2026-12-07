window.__trackingStandalone = true;
(async () => {
  const TOPIC = 'https://ntfy.sh/jaikar_portfolio_live_alerts_99';
  const preview = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const params = new URLSearchParams(location.search);
  const test = params.get('notify') === '1';
  if (params.get('owner') === '1') { try { localStorage.setItem('jaikar_owner', '1'); } catch {} }
  let owner = false; try { owner = localStorage.getItem('jaikar_owner') === '1'; } catch {}
  const setStatus = (state, extra = {}) => { window.__visitAlertStatus = { state, preview, ...extra }; document.documentElement.dataset.ntfyStatus = state; document.dispatchEvent(new CustomEvent('ntfy-status', { detail: window.__visitAlertStatus })); };
  setStatus('starting');
  if (owner && !test) { setStatus('skipped-owner'); return; }
  if (preview && !test) { setStatus('skipped-local-preview'); return; }
  const last = Number(localStorage.getItem('jaikar_last_ping') || 0);
  if (Date.now() - last < 30000 && !test) { setStatus('cooldown'); return; }

  let id = localStorage.getItem('jaikar_vid'); const returning = !!id;
  if (!id) { id = 'UID-' + Math.random().toString(36).slice(2, 11); localStorage.setItem('jaikar_vid', id); }
  const visits = Number(localStorage.getItem('jaikar_visits') || 0) + 1; localStorage.setItem('jaikar_visits', String(visits));

  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Other OS';
  const browser = /Edg\//i.test(ua) ? 'Edge' : /Firefox\//i.test(ua) ? 'Firefox' : /Chrome\//i.test(ua) ? 'Chrome' : /Safari\//i.test(ua) ? 'Safari' : 'Other Browser';
  const device = /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Mobile' : 'Desktop / Laptop';
  let platformDetail = '', model = '';
  try {
    if (navigator.userAgentData) {
      const h = await navigator.userAgentData.getHighEntropyValues(['platform', 'platformVersion', 'model', 'mobile']);
      platformDetail = [h.platform, h.platformVersion ? 'v' + h.platformVersion : ''].filter(Boolean).join(' ');
      model = h.model || '';
    }
  } catch {}
  let gpu = 'Unknown';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (gl) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); if (ext) gpu = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || gpu; }
  } catch {}
  const cores = navigator.hardwareConcurrency || 'Unknown';
  const ram = navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB' : 'Unknown';
  let source = 'Direct / Bookmark'; if (document.referrer) { try { source = new URL(document.referrer).hostname; } catch { source = 'External link'; } }
  const lookup = async (url) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 4500); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw Error('lookup failed'); return await r.json(); } finally { clearTimeout(t); } };
  let loc = { city: 'Unknown city', region: '', country: 'Unknown country', isp: 'Unknown / blocked network', ip: 'Hidden', tz: '' };
  try { const d = await lookup('https://get.geojs.io/v1/ip/geo.json'); loc = { city: d.city || loc.city, region: d.region || '', country: d.country || loc.country, isp: d.organization || d.isp || loc.isp, ip: d.ip || loc.ip, tz: d.timezone || '' }; }
  catch { try { const d = await lookup('https://ipwho.is/'); if (d.success !== false) loc = { city: d.city || loc.city, region: d.region || '', country: d.country || loc.country, isp: d.connection?.isp || d.connection?.org || loc.isp, ip: d.ip || loc.ip, tz: d.timezone?.id || '' }; } catch {} }

  const now = new Date();
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || loc.tz || 'Unknown';
  const whenLocal = now.toLocaleString('en-US', { timeZone: tzName === 'Unknown' ? undefined : tzName, dateStyle: 'full', timeStyle: 'medium' });
  const whenUTC = now.toUTCString();

  const send = async (title, body, tags) => {
    const endpoint = new URL(TOPIC);
    endpoint.searchParams.set('title', title);
    endpoint.searchParams.set('tags', tags);
    endpoint.searchParams.set('priority', 'default');
    endpoint.searchParams.set('click', location.href);
    const go = () => fetch(endpoint, { method: 'POST', body, keepalive: true, mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=UTF-8' } });
    let r = await go();
    if (!r.ok) { await new Promise(res => setTimeout(res, 700)); r = await go(); }
    return r.ok;
  };

  const body = [
    `Status: ${returning ? 'Returning visitor' : 'New visitor'} · Visit #${visits}`,
    `When (visitor local): ${whenLocal}`,
    `When (UTC): ${whenUTC}`,
    `Location: ${loc.city}${loc.region ? ', ' + loc.region : ''}, ${loc.country}`,
    `Network: ${loc.isp}`,
    `Public IP: ${loc.ip}`,
    `Device: ${device}${model ? ' · ' + model : ''} · ${os}${platformDetail ? ' (' + platformDetail + ')' : ''} · ${browser}`,
    `Processor / GPU: ${gpu}`,
    `CPU cores: ${cores} · RAM: ${ram}`,
    `Screen: ${screen.width}×${screen.height} · Window: ${innerWidth}×${innerHeight} · DPR ${devicePixelRatio} · ${navigator.language}`,
    `Timezone: ${tzName}`,
    `Connection: ${navigator.connection?.effectiveType || 'Unknown'}`,
    `Source: ${source}`,
    `Visitor ID: ${id}`,
    `Page: ${location.pathname}`,
    `Environment: ${preview ? 'Local preview test' : 'Live website'}`
  ].join('\n');
  try {
    const ok = await send(preview ? 'Portfolio Preview Test' : returning ? 'Returning Visitor on Portfolio!' : 'New Visitor on Portfolio!', body, returning ? 'eyes' : 'rocket');
    setStatus(ok ? 'delivered' : 'failed');
    if (ok) localStorage.setItem('jaikar_last_ping', String(Date.now()));
  } catch (e) { setStatus('network-error', { message: e.message }); }

  // What they view: section tracking + exit summary + key click alerts
  const seen = new Map(); let current = 'Top of page';
  const label = (el) => el.getAttribute('aria-label') || el.querySelector('h1,h2')?.textContent?.trim()?.slice(0, 60) || el.id || el.className?.toString().slice(0, 40) || 'Section';
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { const name = label(e.target); current = name; if (!seen.has(name)) seen.set(name, Date.now()); }
  }, { threshold: 0.35 });
  document.querySelectorAll('section, header, footer').forEach(el => io.observe(el));
  const started = Date.now(); let summarySent = false;
  const sendSummary = () => {
    if (summarySent || preview) return; summarySent = true;
    const secs = Math.round((Date.now() - started) / 1000);
    const list = [...seen.keys()];
    if (!list.length && secs < 5) return;
    send('Visitor left the portfolio', [`Time on page: ${Math.floor(secs / 60)}m ${secs % 60}s`, `Last section: ${current}`, `Sections viewed (${list.length}):`, ...list.map(s => '• ' + s), `Visitor ID: ${id}`].join('\n'), 'wave').catch(() => {});
  };
  addEventListener('pagehide', sendSummary);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sendSummary(); });
  let lastClickPing = 0;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a,button'); if (!a) return;
    const href = a.getAttribute('href') || ''; const text = (a.textContent || '').trim().slice(0, 50);
    const hot = /resume/i.test(href + text) ? 'Resume' : /mailto:|contact|hire/i.test(href + text) ? 'Contact' : /\.pdf/i.test(href) ? 'Case study PDF' : '';
    if (hot && Date.now() - lastClickPing > 15000) {
      lastClickPing = Date.now();
      send(`Visitor clicked: ${hot}`, [`What: ${text || hot}`, `Link: ${href}`, `While viewing: ${current}`, `From: ${loc.city}, ${loc.country} · ${device} · ${os}`, `Visitor ID: ${id}`].join('\n'), 'bell').catch(() => {});
    }
  }, true);
})();
