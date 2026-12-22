import { checks, stages } from './checks.js';
import { guides } from './guides.js';

const byId = id => document.getElementById(id);
const storeKey = 'homecheck.progress.v1';
const validIds = new Set(checks.map(check => check.id));
let state = { answers: {}, current: checks[0].id };
let persistent = true;
try {
  const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
  if (saved && typeof saved === 'object') {
    for (const [id, value] of Object.entries(saved.answers || {})) {
      if (validIds.has(id) && ['done', 'skipped'].includes(value)) state.answers[id] = value;
    }
    if (validIds.has(saved.current) || saved.current === 'overview') state.current = saved.current;
  }
} catch { /* An unreadable save starts a fresh session. */ }

function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); }
  catch { persistent = false; }
}
function button(label, className, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = label;
  element.addEventListener('click', action);
  return element;
}
function link([label, url]) {
  return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a>';
}
function openCard(id) {
  state.current = id;
  save();
  render();
  byId('workspace').focus();
}
function mark(check, value) {
  state.answers[check.id] = value;
  const remaining = checks.filter(item => !state.answers[item.id]);
  const next = remaining.find(item => checks.indexOf(item) > checks.indexOf(check)) || remaining[0];
  openCard(next?.id || 'overview');
  byId('announcement').textContent = check.title + (value === 'done' ? ' marked done.' : ' skipped for now.');
}
const status = id => ({done:'Done', skipped:'Skipped'})[state.answers[id]] || 'To do';

function renderSidebar(current) {
  const done = checks.filter(check => state.answers[check.id] === 'done').length;
  const skipped = checks.filter(check => state.answers[check.id] === 'skipped').length;
  byId('count').textContent = done + ' of ' + checks.length + ' done · ' + skipped + ' skipped';
  byId('progress').max = checks.length;
  byId('progress').value = done;
  byId('stages').replaceChildren(...stages.map((stage, index) => {
    const items = checks.filter(item => item.stage === index);
    const li = document.createElement('li');
    if (current?.stage === index) li.className = 'active';
    const btn = button('', 'stage', () => {
      const first = items.find(item => !state.answers[item.id]) || items.find(item => state.answers[item.id] === 'skipped') || items[0];
      openCard(first.id);
    });
    btn.innerHTML = '<span class="num">' + (index + 1) + '</span><span><strong>' + stage.name + '</strong><small>' + stage.topic + '</small></span>';
    if (current?.stage === index) btn.setAttribute('aria-current', 'step');
    li.append(btn);
    return li;
  }));
}

async function runConnection(control, result) {
  if (location.protocol === 'file:') {
    result.textContent = 'This copy is open as a local file. Open the hosted checkup to test a website connection.';
    return;
  }
  control.disabled = true;
  result.textContent = 'Checking…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  let reachable;
  try {
    const response = await fetch('./index.html', {cache:'no-store', signal:controller.signal});
    reachable = response.ok ? 'This site answered.' : 'This site returned an error.';
  } catch { reachable = 'Could not confirm a response from this site.'; }
  finally { clearTimeout(timeout); control.disabled = false; }
  const https = location.protocol === 'https:' ? 'This page uses HTTPS.' : 'This page uses HTTP.';
  result.textContent = https + ' ' + reachable;
}
function renderHelp(id) {
  const details = document.createElement('details');
  details.className = 'howto';
  const summary = document.createElement('summary');
  summary.textContent = 'Show me how';
  details.append(summary);
  for (const guide of guides[id]) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = guide.title;
    const instruction = document.createElement('p');
    instruction.textContent = guide.text;
    const resource = document.createElement('a');
    resource.href = guide.url;
    resource.target = '_blank';
    resource.rel = 'noopener noreferrer';
    resource.textContent = guide.label + ' ↗';
    section.append(heading, instruction, resource);
    details.append(section);
  }
  return details;
}
function renderCard(check) {
  const box = byId('workspace');
  const index = checks.indexOf(check);
  box.innerHTML = '<article class="card"><div class="cardhead"><span class="tag">' + stages[check.stage].name + '</span><span>Check ' + (index + 1) + ' of ' + checks.length + '</span></div><h2>' + check.title + '</h2><h3 class="why-title">Why this matters</h3><p class="why">' + check.why + '</p><ol class="instructions">' + check.steps.map(step => '<li>' + step + '</li>').join('') + '</ol><div id="tool"></div><div class="finish"><strong>How you’ll know</strong><p>' + check.done + '</p></div><div id="actions"></div></article><div id="under"></div>';
  byId('tool').before(renderHelp(check.id));
  if (check.tool === 'connection') {
    const result = document.createElement('p');
    result.setAttribute('role','status');
    const control = button('Run connection check','outline',() => runConnection(control, result));
    byId('tool').append(control, result);
  }
  byId('actions').append(
    button('Mark done & continue', 'primary', () => mark(check, 'done')),
    button('Skip for now', 'quiet', () => mark(check, 'skipped'))
  );
  if (index > 0) byId('under').append(button('← Previous check', 'quiet', () => openCard(checks[index - 1].id)));
  if (check.source || check.link) {
    const resources = document.createElement('div');
    resources.className = 'sources';
    resources.innerHTML = [check.source, check.link].filter(Boolean).map(link).join(' ');
    byId('under').append(resources);
  }
  if (state.answers[check.id]) {
    const undo = button('Set back to “To do”', 'quiet', () => {
      delete state.answers[check.id];
      openCard(check.id);
    });
    const existing = document.createElement('p');
    existing.className = 'previous';
    existing.append('Saved status: ' + status(check.id) + ' · ', undo);
    box.append(existing);
  }
}
function renderOverview() {
  const box = byId('workspace');
  const finished = checks.every(check => state.answers[check.id]);
  const skipped = checks.filter(check => state.answers[check.id] === 'skipped').length;
  const title = finished ? 'Your checkup review' : 'All checks';
  const intro = finished ? (skipped ? 'You reached the end. Revisit the skipped cards whenever you’re ready.' : 'You completed every card. Select one to repeat a check.') : 'Select a card to revisit it.';
  box.innerHTML = '<div class="overview"><h2>' + title + '</h2><p>' + intro + '</p></div>';
  for (const [index, stage] of stages.entries()) {
    const section = document.createElement('section');
    section.className = 'group';
    section.innerHTML = '<h3>' + stage.name + '</h3>';
    for (const check of checks.filter(item => item.stage === index)) {
      const row = button('', 'row', () => openCard(check.id));
      row.innerHTML = '<strong>' + check.title + '</strong><span class="badge ' + (state.answers[check.id] || '') + '">' + status(check.id) + '</span>';
      section.append(row);
    }
    box.append(section);
  }
}
function render() {
  const current = checks.find(item => item.id === state.current);
  renderSidebar(current);
  if (current) renderCard(current); else renderOverview();
  if (!persistent) byId('count').append(' · Progress lasts for this visit only.');
}
byId('overview').onclick = () => openCard('overview');
byId('privacy').onclick = () => byId('privacyDialog').showModal();
byId('closeDialog').onclick = () => byId('privacyDialog').close();
save();
render();
