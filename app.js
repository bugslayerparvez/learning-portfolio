// ── State ──
let state = {
  identity: {},
  skills: {},
  log: [],
  artifacts: [],
  goals: [],
  reflect: {},
  nextPlan: {}
};

const SKILLS = [
  { name: 'Communication', icon: 'ti-message' },
  { name: 'Leadership', icon: 'ti-users' },
  { name: 'Technical skills', icon: 'ti-code' },
  { name: 'Critical thinking', icon: 'ti-brain' },
  { name: 'Creativity', icon: 'ti-palette' },
  { name: 'Data & analytics', icon: 'ti-chart-line' },
  { name: 'Project management', icon: 'ti-layout-kanban' },
  { name: 'Emotional intelligence', icon: 'ti-heart' },
  { name: 'Negotiation', icon: 'ti-handshake' },
  { name: 'Writing', icon: 'ti-pencil' },
  { name: 'Research', icon: 'ti-search' },
  { name: 'Public speaking', icon: 'ti-microphone' },
];

const REFLECT_PROMPTS = [
  "When did I feel most alive learning?",
  "What assumption did I challenge?",
  "What would I tell my past self?",
  "Who helped me grow?",
  "Where did I hold back?",
  "What surprised me most?",
];

const ARTIFACT_ICONS = {
  Project: 'ti-code', Certificate: 'ti-certificate', Presentation: 'ti-presentation',
  Writing: 'ti-pencil', Feedback: 'ti-message-dots', Other: 'ti-file',
};

let selectedSkill = null;
let editingLogIdx = null;
let editingArtIdx = null;

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  buildSkillPicker();
  buildPromptChips();
  renderGoals();
  renderLog();
  renderArtifacts();
  updateSnapshot();
  setupNavigation();
  setupAutoSave();
});

function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + tab).classList.add('active');
      document.getElementById('top-bar-title').textContent = btn.querySelector('span').textContent;
      if (tab === 'snapshot') updateSnapshot();
      // Close sidebar on mobile after nav
      if (window.innerWidth <= 768) document.querySelector('.sidebar').classList.remove('open');
    });
  });
}

function toggleSidebar() {
  document.querySelector('.sidebar').classList.toggle('open');
}

function setupAutoSave() {
  // Save identity fields
  ['name','role','period-from','period-to','learnstyle','motivation','mindset','northstar',
   'win','challenge','unexpected','differently','reflection-notes',
   'priority','weekly','success','support'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => { saveTextFields(); updateSnapshot(); });
  });
}

function saveTextFields() {
  state.identity = {
    name: val('name'), role: val('role'),
    from: val('period-from'), to: val('period-to'),
    learnstyle: val('learnstyle'), motivation: val('motivation'),
    mindset: val('mindset'), northstar: val('northstar'),
  };
  state.reflect = {
    win: val('win'), challenge: val('challenge'),
    unexpected: val('unexpected'), differently: val('differently'),
    notes: val('reflection-notes'),
  };
  state.nextPlan = {
    priority: val('priority'), weekly: val('weekly'),
    success: val('success'), support: val('support'),
  };
  saveState();
}

function val(id) { return (document.getElementById(id) || {}).value || ''; }
function setVal(id, v) { const el = document.getElementById(id); if (el && v) el.value = v; }

// ── State persistence ──
function saveState() {
  try { localStorage.setItem('learnlog_portfolio', JSON.stringify(state)); } catch(e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem('learnlog_portfolio');
    if (raw) {
      state = JSON.parse(raw);
      // Restore identity fields
      const id = state.identity || {};
      setVal('name', id.name); setVal('role', id.role);
      setVal('period-from', id.from); setVal('period-to', id.to);
      setVal('learnstyle', id.learnstyle); setVal('motivation', id.motivation);
      setVal('mindset', id.mindset); setVal('northstar', id.northstar);
      // Restore reflect
      const r = state.reflect || {};
      setVal('win', r.win); setVal('challenge', r.challenge);
      setVal('unexpected', r.unexpected); setVal('differently', r.differently);
      setVal('reflection-notes', r.notes);
      // Restore next plan
      const n = state.nextPlan || {};
      setVal('priority', n.priority); setVal('weekly', n.weekly);
      setVal('success', n.success); setVal('support', n.support);
    }
  } catch(e) {}
}

// ── Skills ──
function buildSkillPicker() {
  const picker = document.getElementById('skill-picker');
  picker.innerHTML = '';
  SKILLS.forEach(s => {
    const sk = (state.skills || {})[s.name] || {};
    const conf = sk.confidence || 0;
    const stars = '★'.repeat(conf) + '☆'.repeat(5 - conf);
    const chip = document.createElement('div');
    chip.className = 'skill-chip' + (selectedSkill === s.name ? ' active' : '');
    chip.id = 'chip-' + s.name;
    chip.innerHTML = `
      <div class="skill-chip-name"><i class="ti ${s.icon}" style="font-size:15px;"></i> ${s.name}</div>
      <div class="skill-chip-stars">${conf ? '<span class="s">' + '★'.repeat(conf) + '</span>' + '☆'.repeat(5-conf) : 'Not rated'}</div>
    `;
    chip.addEventListener('click', () => selectSkill(s.name));
    picker.appendChild(chip);
  });
}

function selectSkill(name) {
  selectedSkill = name;
  buildSkillPicker();
  renderSkillDetail(name);
}

function renderSkillDetail(name) {
  const sk = (state.skills || {})[name] || {};
  const conf = sk.confidence || 0;
  const panel = document.getElementById('skill-detail-panel');
  panel.innerHTML = `
    <div class="card-label" style="margin-bottom:1rem;"><i class="ti ti-sparkles" style="color:var(--accent);"></i> ${name}</div>
    <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:6px;">Confidence level</div>
    <div class="star-row" id="stars-row">
      ${[1,2,3,4,5].map(v => `<button class="star-btn ${conf >= v ? 'lit' : ''}" data-v="${v}" onclick="rateStar(${v})">★</button>`).join('')}
    </div>
    <div class="form-field" style="margin-bottom:12px;">
      <label>Recent evidence of this skill</label>
      <textarea id="sk-evidence" placeholder="Projects, results, feedback that show this skill..." style="min-height:80px;">${sk.evidence || ''}</textarea>
    </div>
    <div class="form-field">
      <label>What would levelling up look like?</label>
      <textarea id="sk-next" placeholder="How will you know you've grown here?" style="min-height:70px;">${sk.next || ''}</textarea>
    </div>
    <button class="btn-primary" style="width:100%; justify-content:center; margin-top:4px;" onclick="saveSkill()">Save</button>
  `;
}

function rateStar(v) {
  if (!selectedSkill) return;
  state.skills = state.skills || {};
  state.skills[selectedSkill] = state.skills[selectedSkill] || {};
  state.skills[selectedSkill].confidence = v;
  document.querySelectorAll('.star-btn').forEach(b => b.classList.toggle('lit', +b.dataset.v <= v));
  buildSkillPicker();
  saveState();
}

function saveSkill() {
  if (!selectedSkill) return;
  state.skills = state.skills || {};
  state.skills[selectedSkill] = state.skills[selectedSkill] || {};
  state.skills[selectedSkill].evidence = (document.getElementById('sk-evidence') || {}).value || '';
  state.skills[selectedSkill].next = (document.getElementById('sk-next') || {}).value || '';
  saveState();
  buildSkillPicker();
  // Flash feedback
  const btn = document.querySelector('#skill-detail-panel .btn-primary');
  if (btn) { btn.textContent = '✓ Saved'; setTimeout(() => btn.innerHTML = 'Save', 1200); }
}

// ── Log ──
function addLogEntry() {
  editingLogIdx = null;
  ['log-title','log-date','log-link','log-takeaway'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  const h = document.getElementById('log-hours'); if(h) h.value = '';
  document.getElementById('log-type').value = 'Course';
  document.getElementById('log-modal').style.display = 'flex';
}

function saveLogEntry() {
  const entry = {
    title: val('log-title') || 'Untitled',
    type: document.getElementById('log-type').value,
    date: val('log-date'),
    hours: val('log-hours'),
    takeaway: val('log-takeaway'),
    link: val('log-link'),
    id: Date.now(),
  };
  if (editingLogIdx !== null) {
    state.log[editingLogIdx] = entry;
  } else {
    state.log.unshift(entry);
  }
  saveState(); renderLog(); closeModal('log-modal'); updateSnapshot();
}

function renderLog() {
  const list = document.getElementById('log-list');
  const filter = (document.getElementById('log-filter') || {}).value || 'all';
  const entries = state.log.filter(e => filter === 'all' || e.type === filter);
  if (!entries.length) {
    list.innerHTML = `<div class="log-empty"><i class="ti ti-notebook" style="font-size:2rem;"></i><p>No entries yet. Add your first learning entry!</p></div>`;
    return;
  }
  list.innerHTML = entries.map((e, i) => `
    <div class="log-entry">
      <span class="log-type-badge badge-${e.type}">${e.type}</span>
      <div class="log-body">
        <div class="log-title-text">${e.title}</div>
        <div class="log-meta">${[e.date, e.hours ? e.hours + 'h' : ''].filter(Boolean).join(' · ')}</div>
        ${e.takeaway ? `<div class="log-takeaway">${e.takeaway}</div>` : ''}
        ${e.link ? `<a href="${e.link}" class="artifact-link" target="_blank"><i class="ti ti-external-link"></i> Link</a>` : ''}
      </div>
      <button class="log-del" onclick="deleteLog(${state.log.indexOf(e)})" aria-label="Delete"><i class="ti ti-trash"></i></button>
    </div>
  `).join('');
}

function deleteLog(idx) {
  if (confirm('Remove this entry?')) {
    state.log.splice(idx, 1); saveState(); renderLog(); updateSnapshot();
  }
}

function filterLog() { renderLog(); }

// ── Artifacts ──
function addArtifact() {
  editingArtIdx = null;
  ['art-title','art-desc','art-link'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  document.getElementById('art-type').value = 'Project';
  document.getElementById('artifact-modal').style.display = 'flex';
}

function saveArtifact() {
  const art = {
    title: val('art-title') || 'Untitled',
    type: document.getElementById('art-type').value,
    desc: val('art-desc'),
    link: val('art-link'),
    id: Date.now(),
  };
  if (editingArtIdx !== null) {
    state.artifacts[editingArtIdx] = art;
  } else {
    state.artifacts.unshift(art);
  }
  saveState(); renderArtifacts(); closeModal('artifact-modal'); updateSnapshot();
}

function renderArtifacts() {
  const grid = document.getElementById('artifact-grid');
  if (!state.artifacts.length) {
    grid.innerHTML = `<div class="log-empty" style="grid-column:1/-1"><i class="ti ti-files" style="font-size:2rem;"></i><p>No artifacts yet. Add links, descriptions of work, or certificates.</p></div>`;
    return;
  }
  grid.innerHTML = state.artifacts.map((a, i) => `
    <div class="artifact-card">
      <button class="artifact-del" onclick="deleteArtifact(${i})" aria-label="Delete"><i class="ti ti-x"></i></button>
      <div class="artifact-type-icon"><i class="ti ${ARTIFACT_ICONS[a.type] || 'ti-file'}"></i></div>
      <div class="artifact-title">${a.title}</div>
      ${a.desc ? `<div class="artifact-desc">${a.desc}</div>` : ''}
      ${a.link ? `<a href="${a.link}" class="artifact-link" target="_blank"><i class="ti ti-external-link"></i> View</a>` : ''}
      <div style="margin-top:8px;"><span class="log-type-badge badge-${a.type === 'Certificate' ? 'Course' : a.type === 'Writing' ? 'Book' : a.type === 'Feedback' ? 'Mentor' : 'Other'}">${a.type}</span></div>
    </div>
  `).join('');
}

function deleteArtifact(idx) {
  if (confirm('Remove this artifact?')) {
    state.artifacts.splice(idx, 1); saveState(); renderArtifacts(); updateSnapshot();
  }
}

// ── Prompts ──
function buildPromptChips() {
  const container = document.getElementById('prompt-chips');
  container.innerHTML = REFLECT_PROMPTS.map(p => `
    <span class="prompt-chip" onclick="appendPrompt('${p.replace(/'/g,"\\'")}')"> ${p}</span>
  `).join('');
}

function appendPrompt(text) {
  const ta = document.getElementById('reflection-notes');
  ta.value = (ta.value ? ta.value + '\n\n' : '') + text + '\n';
  ta.focus();
}

// ── Goals ──
function addGoal(text) {
  state.goals.push({ text: text || '', done: false });
  saveState(); renderGoals(); updateSnapshot();
}

function renderGoals() {
  const list = document.getElementById('goals-list');
  if (!state.goals.length) {
    list.innerHTML = `<p style="color:var(--text-dim); font-size:0.875rem; margin-bottom:8px;">No goals yet. Add your first one!</p>`;
    return;
  }
  const done = state.goals.filter(g => g.done && g.text).length;
  const total = state.goals.filter(g => g.text).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  list.innerHTML = state.goals.map((g, i) => `
    <div class="goal-row">
      <button class="goal-check ${g.done ? 'done' : ''}" onclick="toggleGoal(${i})" aria-label="Toggle done">${g.done ? '<i class="ti ti-check"></i>' : ''}</button>
      <div class="goal-input-wrap">
        <input type="text" value="${g.text.replace(/"/g,'&quot;')}" placeholder="Enter a learning goal..." oninput="updateGoalText(${i}, this.value)">
      </div>
      <button class="goal-del-btn" onclick="deleteGoal(${i})" aria-label="Remove goal"><i class="ti ti-x"></i></button>
    </div>
  `).join('') + (total > 0 ? `
    <div class="goal-progress">
      <div style="font-size:0.78rem; color:var(--text-muted);">${done} of ${total} complete</div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
    </div>
  ` : '');
}

function toggleGoal(i) {
  state.goals[i].done = !state.goals[i].done;
  saveState(); renderGoals(); updateSnapshot();
}

function updateGoalText(i, v) {
  state.goals[i].text = v; saveState(); updateSnapshot();
}

function deleteGoal(i) {
  state.goals.splice(i, 1); saveState(); renderGoals(); updateSnapshot();
}

// ── Snapshot ──
function updateSnapshot() {
  const id = state.identity || {};
  const name = val('name') || id.name || 'Your Name';
  const role = val('role') || id.role || 'Your Role';
  const mindset = val('mindset') || id.mindset || '';
  const from = val('period-from') || id.from || '';
  const to = val('period-to') || id.to || '';
  const northstar = val('northstar') || id.northstar || '';
  const win = val('win') || (state.reflect || {}).win || '';

  setSnap('snap-name', name);
  setSnap('snap-role', role);
  setSnap('snap-mindset', mindset ? `"${mindset}"` : '–');
  setSnap('snap-period', [from, to].filter(Boolean).join(' → ') || 'Period not set');

  const ratedSkills = SKILLS.filter(s => (state.skills || {})[s.name]?.confidence);
  const goalsDone = state.goals.filter(g => g.done && g.text).length;
  const goalsTotal = state.goals.filter(g => g.text).length;

  setSnap('stat-skills', ratedSkills.length);
  setSnap('stat-log', state.log.length);
  setSnap('stat-artifacts', state.artifacts.length);
  setSnap('stat-goals', `${goalsDone}/${goalsTotal}`);

  // Skill bars
  const bars = document.getElementById('snap-bars');
  if (ratedSkills.length) {
    bars.innerHTML = ratedSkills.map(s => {
      const v = state.skills[s.name].confidence;
      return `<div class="snap-bar-row">
        <div class="snap-bar-label"><span>${s.name}</span><span>${v}/5</span></div>
        <div class="snap-bar-bg"><div class="snap-bar-fill" style="width:${v*20}%"></div></div>
      </div>`;
    }).join('');
  } else {
    bars.innerHTML = '<p style="font-size:0.85rem; color:var(--text-dim);">Rate skills in the Skills tab to see them here.</p>';
  }

  setSnap('snap-northstar', northstar || 'Not set yet');
  setSnap('snap-win', win || '–');

  // Momentum score
  let score = 0;
  if (name && name !== 'Your Name') score += 10;
  if ((val('motivation') || id.motivation)) score += 10;
  if (ratedSkills.length >= 2) score += 15;
  if (state.log.length >= 1) score += 15;
  if (state.artifacts.length >= 1) score += 10;
  if ((val('win') || (state.reflect||{}).win)) score += 10;
  if ((val('reflection-notes') || (state.reflect||{}).notes)) score += 15;
  if (goalsTotal >= 1) score += 10;
  if (goalsDone >= 1) score += 5;
  score = Math.min(score, 100);
  const dot = document.getElementById('momentum-dot');
  const pct = document.getElementById('momentum-pct');
  if (dot) dot.style.background = score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--amber)' : 'var(--accent)';
  if (pct) pct.textContent = score + '%';
}

function setSnap(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ── Export ──
function exportPortfolio() {
  const id = state.identity || {};
  const r = state.reflect || {};
  const n = state.nextPlan || {};
  const name = val('name') || id.name || 'Professional';
  const role = val('role') || id.role || '';
  const lines = [
    `╔═══════════════════════════════════════╗`,
    `  LEARNING PORTFOLIO`,
    `  ${name}${role ? ' · ' + role : ''}`,
    `╚═══════════════════════════════════════╝`, '',
    `IDENTITY`, `─────────`,
    `Learning style: ${id.learnstyle || '–'}`,
    `Mindset: ${id.mindset || '–'}`,
    `Motivation: ${id.motivation || '–'}`,
    `North star: ${id.northstar || '–'}`,
    `Period: ${[id.from, id.to].filter(Boolean).join(' → ') || '–'}`, '',
    `SKILLS`, `──────`,
    ...SKILLS.filter(s => state.skills?.[s.name]?.confidence).map(s =>
      `${s.name}: ${'★'.repeat(state.skills[s.name].confidence)}${'☆'.repeat(5-state.skills[s.name].confidence)} (${state.skills[s.name].confidence}/5)`
    ), '',
    `LEARNING LOG (${state.log.length} entries)`, `──────────────────────────`,
    ...state.log.map(e => `[${e.type}] ${e.title}${e.date ? ' · ' + e.date : ''}${e.hours ? ' · ' + e.hours + 'h' : ''}`), '',
    `ARTIFACTS (${state.artifacts.length})`, `────────────────────────`,
    ...state.artifacts.map(a => `[${a.type}] ${a.title}${a.link ? ' → ' + a.link : ''}`), '',
    `REFLECTIONS`, `───────────`,
    `Win: ${val('win') || r.win || '–'}`,
    `Challenge: ${val('challenge') || r.challenge || '–'}`,
    `Unexpected lesson: ${val('unexpected') || r.unexpected || '–'}`,
    `Would do differently: ${val('differently') || r.differently || '–'}`,
    `Notes: ${val('reflection-notes') || r.notes || '–'}`, '',
    `GOALS`, `─────`,
    ...state.goals.filter(g => g.text).map((g, i) => `${i+1}. [${g.done ? '✓' : ' '}] ${g.text}`), '',
    `NEXT 90 DAYS`, `────────────`,
    `Priority: ${val('priority') || n.priority || '–'}`,
    `Weekly habit: ${val('weekly') || n.weekly || '–'}`,
    `Success looks like: ${val('success') || n.success || '–'}`,
    `Support: ${val('support') || n.support || '–'}`,
  ];
  const text = lines.join('\n');
  navigator.clipboard.writeText(text).then(() => {
    alert('✓ Portfolio copied to clipboard! You can paste it anywhere.');
  }).catch(() => {
    // Fallback: download as file
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `learning-portfolio-${name.replace(/\s+/g,'_')}.txt`;
    a.click();
  });
}

// ── Modals ──
function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.style.display = 'none';
  });
});
