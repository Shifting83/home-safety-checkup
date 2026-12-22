import { linkGlossaryTerms } from './glossary-links.js';
import { checks, stages } from './checks.js';
import { checkConnection } from './automatic.js';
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

function renderScore() {
  const done = check => state.answers[check.id] === 'done';
  const points = items => items.reduce((total, check) => total + check.points, 0);
  byId('score-earned').textContent = points(checks.filter(done));
  byId('score-max').textContent = points(checks);
  byId('score-areas').replaceChildren(...stages.map((stage, index) => {
    const items = checks.filter(check => check.stage === index);
    const earned = points(items.filter(done));
    const max = points(items);
    const row = document.createElement('div');
    row.className = 'score-area';
    const label = document.createElement('span');
    label.textContent = stage.topic;
    const amount = document.createElement('small');
    amount.textContent = earned + ' / ' + max;
    const bar = document.createElement('progress');
    bar.setAttribute('aria-label', stage.topic + ' points');
    bar.max = max;
    bar.value = earned;
    row.append(label, amount, bar);
    return row;
  }));
  const remaining = checks.filter(check => !done(check)).sort((a, b) => b.points - a.points);
  const actions = byId('score-actions');
  actions.replaceChildren();
  byId('score-next-title').textContent = remaining.length ? 'Best next steps' : 'All ' + checks.length + ' checks complete';
  if (!remaining.length) {
    actions.textContent = 'You’ve earned every point. Revisit the checks when you replace a device or change an account.';
  }
  for (const check of remaining.slice(0, 3)) {
    const action = button(check.title, 'score-action', () => openCard(check.id));
    const gain = document.createElement('span');
    gain.textContent = '+' + check.points + (check.points === 1 ? ' point' : ' points');
    action.append(' ', gain);
    actions.append(action);
  }
  byId('score').hidden = false;
}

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
  box.innerHTML = '<article class="card"><div class="cardhead"><span class="tag">' + stages[check.stage].name + '</span><span>Check ' + (index + 1) + ' of ' + checks.length + ' · ' + check.points + (check.points === 1 ? ' point' : ' points') + '</span></div><h2>' + check.title + '</h2><h3 class="why-title">Why this matters</h3><p class="why">' + check.why + '</p><ol class="instructions">' + check.steps.map(step => '<li>' + step + '</li>').join('') + '</ol><div id="tool"></div><div class="finish"><strong>How you’ll know</strong><p>' + check.done + '</p></div><div id="actions"></div></article><div id="under"></div>';
  byId('tool').before(renderHelp(check.id));
  linkGlossaryTerms(box.querySelector('.card'));
  if (check.tool === 'connection') {
    const control = button('View connection results', 'outline', () => {
      byId('auto-title').focus();
      checkConnection();
    });
    byId('tool').append(control);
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
  renderScore();
  renderSidebar(current);
  if (current) renderCard(current); else renderOverview();
  if (!persistent) byId('count').append(' · Progress lasts for this visit only.');
}
byId('overview').onclick = () => openCard('overview');
byId('privacy').onclick = () => byId('privacyDialog').showModal();
byId('closeDialog').onclick = () => byId('privacyDialog').close();
function showMenuFromLink() {
  if (location.hash !== '#menu') return false;
  history.replaceState(history.state, '', location.pathname + location.search);
  openCard('overview');
  return true;
}
window.addEventListener('hashchange', showMenuFromLink);
if (!showMenuFromLink()) {
  save();
  render();
}
