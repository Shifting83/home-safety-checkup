// Local observations run on arrival. A visitor starts each external service separately.
const get = id => document.getElementById(id);
const unavailable = 'Could not verify this check. Your browser, connection, or the service may have blocked the request.';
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
function result(id, value) { get(id).textContent = value; }

export async function checkConnection() {
  const control = get('refresh-local');
  if (control.disabled) return;
  control.disabled = true;
  const hosted = ['http:', 'https:'].includes(location.protocol);
  result('protocol-result', location.protocol === 'https:' ? 'This page uses HTTPS. Traffic between your browser and this site is encrypted.' :
    hosted ? 'This page uses HTTP. Use the HTTPS address for the published checkup.' : 'You opened a local copy.');
  result('reach-result', hosted ? 'Checking…' : 'Open the hosted site to check reachability.');
  result('clock-result', hosted ? 'Checking…' : 'No server time available in a local file.');
  try {
    if (!hosted) return;
    const started = performance.now();
    const response = await request('./index.html?time=' + Date.now(), {method:'HEAD', mode:'same-origin'});
    if (!response.ok) throw new Error('Site check unavailable');
    result('reach-result', 'This site answered in about ' + Math.round(performance.now() - started) + ' ms.');
    const date = Date.parse(response.headers.get('Date'));
    const age = Number(response.headers.get('Age') || 0);
    if (!Number.isFinite(date) || !Number.isFinite(age) || age < 0) {
      result('clock-result', 'The server did not provide a usable time.');
    } else {
      const minutes = Math.abs(Date.now() - date - age * 1000) / 60000;
      result('clock-result', minutes < 5 ? 'Your device and the site’s server agree within five minutes.' :
        'The clocks differ by about ' + Math.round(minutes) + ' minutes. Check automatic date and time on your device.');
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
    if (!brand || !platform) return 'Open your browser’s About or update screen. Automatic comparison supports Google Chrome on selected platforms and desktop Firefox.';
    name = 'Chrome';
    installed = parseInt(brand.version, 10);
    const endpoint = 'https://versionhistory.googleapis.com/v1/chrome/platforms/' + platform + '/channels/stable/versions?pageSize=1&orderBy=version%20desc';
    const data = await request(endpoint, {}, readJson);
    published = parseInt(data.versions?.[0]?.version, 10);
  }
  if (!Number.isInteger(installed) || !Number.isInteger(published)) throw new Error('Missing version');
  return name + ' reports major version ' + installed + '. The standard stable release lists ' + published + '. ' +
    (installed < published ? 'Check your browser’s update screen. Managed or extended-support releases may follow a different schedule.' : 'Use the browser’s update screen to verify the latest patches.');
}

async function publicRecord() {
  const {ip} = await request('https://api.ipify.org?format=json', {}, readJson);
  if (typeof ip !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip) || ip.split('.').some(part => Number(part) > 255)) throw new Error('Missing IPv4');
  const data = await request('https://internetdb.shodan.io/' + ip, {}, response => response.status === 404 ? null : readJson(response));
  if (data === null) return 'Shodan has no record for this public address. That leaves current exposure unknown.';
  if (data.ip !== ip || !Array.isArray(data.ports)) throw new Error('Invalid record');
  const count = data.ports.length;
  return count ? 'Shodan recorded ' + count + (count === 1 ? ' service' : ' services') + ' at this address. This historical record can belong to a shared connection. Review what you intentionally share on the remote-access card.' :
    'Shodan lists no services for this address. Current exposure is still unknown.';
}

async function filterCheck() {
  const probe = url => request(url, {mode:'no-cors'});
  await probe('https://www.cloudflare.com/cdn-cgi/trace');
  try {
    await probe('https://malware.testcategory.com/');
    return 'The browser received a response for the harmless test address. A filter can also return a block page. Check your provider’s filter settings to confirm coverage.';
  } catch {
    await probe('https://www.cloudflare.com/cdn-cgi/trace');
    return 'The harmless test address could not load while Cloudflare answered. A filter may be blocking it. This single test cannot confirm protection on other sites or devices.';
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
get('refresh-local').addEventListener('click', checkConnection);
checkConnection();
