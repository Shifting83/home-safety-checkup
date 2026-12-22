import { linkGlossaryTerms } from './glossary-links.js';
// Local observations run on arrival. A visitor starts each external service separately.
const get = id => document.getElementById(id);
const unavailable = 'No clear result. Try again later or open “What does good look like?” for another way to check.';
const options = {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'};

async function request(url, extra = {}, read = response => response) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {...options, ...extra, signal:controller.signal});
    return await read(response);
  } finally { clearTimeout(timeout); }
}
function readJson(response) {
  if (!response.ok) throw new Error('Lookup unavailable');
  return response.json();
}
function needsAttention(message) {
  return { message, needsAttention: true };
}

function result(id, value) {
  const element = get(id);
  element.classList.toggle('attention-result', value.needsAttention === true);
  if (value.needsAttention) {
    const label = document.createElement('strong');
    label.textContent = 'Needs attention';
    element.replaceChildren(label, document.createTextNode(value.message));
  } else {
    element.textContent = value;
  }
  linkGlossaryTerms(element);
}

export async function checkConnection() {
  const control = get('refresh-local');
  if (control.disabled) return;
  control.disabled = true;
  const hosted = ['http:', 'https:'].includes(location.protocol);
  result('protocol-result', location.protocol === 'https:' ? 'Looks good. Your connection to this page is private (HTTPS).' :
    hosted ? needsAttention('Use the HTTPS address. This connection is unencrypted.') : 'You opened a local copy.');
  const scale = document.querySelector('.response-scale');
  scale.querySelector('[aria-current]')?.removeAttribute('aria-current');
  result('reach-result', hosted ? 'Checking…' : 'Open the hosted site to check reachability.');
  result('clock-result', hosted ? 'Checking…' : 'No server time available in a local file.');
  try {
    if (!hosted) return;
    const started = performance.now();
    const response = await request('./index.html?time=' + Date.now(), {method:'HEAD', mode:'same-origin'});
    if (!response.ok) throw new Error('Site check unavailable');
    const elapsed = Math.round(performance.now() - started);
    const level = elapsed < 300 ? 'quick' : elapsed < 1000 ? 'moderate' : 'slow';
    const band = scale.querySelector('[data-level="' + level + '"]');
    band.setAttribute('aria-current', 'true');
    const label = band.querySelector('strong').textContent;
    result('reach-result', label + ' response. Homecheck answered in ' + elapsed + ' milliseconds.');
    const date = Date.parse(response.headers.get('Date'));
    const age = Number(response.headers.get('Age') || 0);
    if (!Number.isFinite(date) || !Number.isFinite(age) || age < 0) {
      result('clock-result', 'The server did not provide a usable time.');
    } else {
      const minutes = Math.abs(Date.now() - date - age * 1000) / 60000;
      result('clock-result', minutes < 5 ? 'Looks good. Your clock is within five minutes of Homecheck’s clock.' :
        needsAttention('The clocks differ by about ' + Math.round(minutes) + ' minutes. Check automatic date and time on your device.'));
    }
  } catch {
    result('reach-result', 'Could not confirm a response from this site. Try again when connected.');
    result('clock-result', 'No fresh server time was available.');
  } finally {
    control.disabled = false;
    result('local-status', 'Checked at ' + new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}) + '.');
  }
}

async function browserVersion() {
  const agent = navigator.userAgent;
  let installed, published, name;
  if (/Firefox\/(\d+)/.test(agent) && !/Android|Mobile/.test(agent)) {
    name = 'Firefox';
    installed = Number(agent.match(/Firefox\/(\d+)/)[1]);
    const data = await request('https://product-details.mozilla.org/1.0/firefox_versions.json', {}, readJson);
    published = parseInt(data.LATEST_FIREFOX_VERSION, 10);
  } else {
    const brand = navigator.userAgentData?.brands.find(item => item.brand === 'Google Chrome');
    const platform = {Windows:'win', macOS:'mac', Linux:'linux', Android:'android'}[navigator.userAgentData?.platform];
    if (!brand || !platform) return 'Check manually. Open your browser’s update screen to see whether an update is available.';
    name = 'Chrome';
    installed = parseInt(brand.version, 10);
    const endpoint = 'https://versionhistory.googleapis.com/v1/chrome/platforms/' + platform + '/channels/stable/versions?pageSize=1&orderBy=version%20desc';
    const data = await request(endpoint, {}, readJson);
    published = parseInt(data.versions?.[0]?.version, 10);
  }
  if (!Number.isInteger(installed) || !Number.isInteger(published)) throw new Error('Missing version');
  if (installed < published) {
    return needsAttention('Check for an update. You have ' + name + ' ' + installed + '. The latest standard release is ' + published + '. Open the browser’s update screen to see what’s available for your device.');
  }
  return 'Your main version looks current. Open the browser’s update screen to check for smaller fixes.';
}

async function publicRecord() {
  const {ip} = await request('https://api.ipify.org?format=json', {}, readJson);
  if (typeof ip !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) || ip.split('.').some(part => Number(part) > 255)) throw new Error('Missing IPv4');
  const data = await request('https://internetdb.shodan.io/' + ip, {}, response => response.status === 404 ? null : readJson(response));
  if (data === null) return 'Shodan has no record for this public address. That leaves current exposure unknown.';
  if (data.ip !== ip || !Array.isArray(data.ports)) throw new Error('Invalid record');
  const count = data.ports.length;
  return count ? 'Worth a look. Shodan previously recorded ' + count + (count === 1 ? ' service' : ' services') + ' at this address. This historical record can belong to a shared connection. Review what you intentionally share on the remote-access card.' :
    'Shodan lists no services for this address. Current exposure is still unknown.';
}

async function filterCheck() {
  const probe = url => request(url, {mode:'no-cors'});
  await probe('https://www.cloudflare.com/cdn-cgi/trace');
  try {
    await probe('https://malware.testcategory.com/');
    return 'No clear result. The test site answered, but a filter’s block page also counts as an answer. Check your filter’s activity log.';
  } catch {
    await probe('https://www.cloudflare.com/cdn-cgi/trace');
    return 'Possibly blocked. The test address didn’t load while Cloudflare was reachable. Check your filter’s activity log to confirm why.';
  }
}

for (const [id, check] of Object.entries({browser:browserVersion, exposure:publicRecord, filter:filterCheck})) {
  const control = get(id + '-check');
  control.addEventListener('click', async () => {
    control.disabled = true;
    result(id + '-result', 'Checking…');
    try { result(id + '-result', await check()); }
    catch { result(id + '-result', unavailable); }
    finally { control.disabled = false; }
  });
}
linkGlossaryTerms(document.querySelector('.auto-panel'));
get('refresh-local').addEventListener('click', checkConnection);
checkConnection();
