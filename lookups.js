// These forms run only on submission. Inputs have no name, so a native form
// submission cannot put them into a URL even if scripting is interrupted.
const options = { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error' };

async function website(value) {
  let host;
  try {
    const url = new URL(/^[a-z][\w+.-]*:\/\//i.test(value) ? value : 'https://' + value);
    host = url.hostname.replace(/\.$/, '');
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(host)) throw Error();
  } catch {
    return {text: 'Enter a website domain or an http or https link without login details.'};
  }
  const response = await fetch('https://security.cloudflare-dns.com/dns-query?type=A&name=' + encodeURIComponent(host),
    {...options, headers: {Accept: 'application/dns-json'}, signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw Error();
  const data = await response.json();
  const addresses = (data.Answer || []).filter(record => record.type === 1);
  if (data.Status !== 0 || !addresses.length) return {text: 'No clear result for ' + host + '. Check the spelling or try again later.'};
  if (addresses.some(record => record.data === '0.0.0.0')) {
    return {warning:true, text:'Flagged: the filter returned a blocked address for ' + host + '. Avoid opening the link.'};
  }
  return {
    clearDomain: true,
    text: 'Cloudflare found no warning for ' + host + '. This check covers the domain only. A page on it could still be unsafe.'
  };
}

async function email(value) {
  const response = await fetch('https://api.xposedornot.com/v1/check-email/' + encodeURIComponent(value.trim()),
    {...options, signal: AbortSignal.timeout(10000)});
  if (!response.ok && response.status !== 404) throw Error();
  const data = await response.json();
  if (data.Error === 'Not found') return {text:'No match in XposedOrNot’s records. Its list covers known breaches only.'};
  if (!response.ok || !Array.isArray(data.breaches)) throw Error();
  const names = data.breaches.flat();
  if (!names.length || !names.every(name => typeof name === 'string' && name.length)) throw Error();
  return {warning:true, text:'Found in known breach records, including ' + names.slice(0,3).join(', ') + '. Change any reused passwords and turn on two-step verification.'};
}

async function password(value) {
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value));
  const hash = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2,'0')).join('').toUpperCase();
  const response = await fetch('https://api.pwnedpasswords.com/range/' + hash.slice(0,5),
    {...options, headers:{'Add-Padding':'true'}, signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw Error();
  const rows = (await response.text()).trim().split(/\r?\n/);
  if (!rows.every(row => /^[A-F0-9]{35}:\d+$/i.test(row))) throw Error();
  const found = rows.some(row => row.slice(0,35).toUpperCase() === hash.slice(5) && Number(row.slice(36)) > 0);
  return found ? {warning:true, text:'This password appears in known leaks. Replace it everywhere you use it.'}
    : {text:'No match in known leaks. Choose a long, unique password even when there is no match.'};
}

for (const [id, check] of Object.entries({site:website, email, password})) {
  const form = document.getElementById(id + '-lookup');
  const input = form.querySelector('input');
  const buttons = form.querySelectorAll('button');
  const result = form.querySelector('[role=status]');
  for (const button of buttons) button.disabled = false;
  form.addEventListener('input', () => { result.textContent = ''; result.classList.remove('attention-result', 'clear-result'); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (input.readOnly) return;
    input.readOnly = true;
    for (const button of buttons) button.disabled = true;
    result.classList.remove('attention-result', 'clear-result');
    result.textContent = 'Checking…';
    try {
      const pending = check(input.value);
      if (id === 'password') input.value = '';
      const answer = await pending;
      result.classList.toggle('attention-result', !!answer.warning);
      if (answer.clearDomain) {
        const heading = document.createElement('strong');
        heading.textContent = 'This site appears safe in this check.';
        const guide = document.createElement('a');
        guide.href = './safe-practices.html';
        guide.textContent = 'Follow safe browsing practices';
        result.classList.add('clear-result');
        result.replaceChildren(heading, answer.text + ' ', guide);
      } else {
        result.textContent = answer.text;
      }
    } catch {
      result.textContent = 'Could not complete this check. Try again later.';
    } finally {
      input.readOnly = false;
      for (const button of buttons) button.disabled = false;
    }
  });
}
document.getElementById('test-site').addEventListener('click', () => {
  document.getElementById('trust-site').value = 'malware.testcategory.com';
  document.getElementById('site-lookup').requestSubmit();
});
