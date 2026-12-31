'use strict';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const START = '2027-01-01';
const ICONS = {
  today: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  chart: '<path d="M4 20h17M6 16l5-5 4 3 6-9"/><path d="M16 5h5v5"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--surface)"/><circle cx="15" cy="17" r="3" fill="var(--surface)"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M9 2h6m-3 0v4m0 8 3-3m3-5 2-2"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  strength: '<path d="M7 7v10M4 9v6m13-8v10m3-8v6M7 12h10"/>',
  cardio: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  recovery: '<path d="M20 4c-9 0-15 3-15 10a6 6 0 0 0 6 6c7 0 10-7 9-16Z"/><path d="M3 21c3-6 7-10 13-13"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  repeat: '<path d="M20 7H7l3-3m-6 13h13l-3 3M4 17v-3m16-7v3"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-6-3h4"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}
const MARK = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 30h44l-6 15H45l-4 11h24l-5 13H38l-5 11H18l16-50Z"/></svg>';
function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function dateObj(s) { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d,12); }
function addDays(s,n) { const d = dateObj(s); d.setDate(d.getDate()+n); return localDate(d); }
function dayDiff(a,b) {
  const utc = s => { const [y,m,d] = s.split('-').map(Number); return Date.UTC(y,m-1,d); };
  return Math.round((utc(a)-utc(b))/86400000);
}
function formatDate(s, options = {day:'numeric', month:'long', year:'numeric'}) {
  return new Intl.DateTimeFormat('de-DE', options).format(dateObj(s));
}
function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && localDate(dateObj(s)) === s; }
function effectiveToday() { return localDate() < START ? START : localDate(); }
function dayInfo(s,schedule=state.schedule) {
  const n = dayDiff(s, START);
  if (n < 0) return null;
  const types = [
    {kind:'strength', plan:'A'}, {kind:'cardio'}, {kind:'recovery'},
    {kind:'strength', plan:'B'}, {kind:'cardio'}, {kind:'strength', plan:'C'}, {kind:'recovery'}
  ];
  const index=n%7, order=schedule?.[cycleStart(s)];
  return types[order?.[index]??index];
}
function cycleStart(s) { return addDays(START, Math.floor(Math.max(0,dayDiff(s,START))/7)*7); }
function dayName(info) {
  if (!info) return 'Vor Trainingsstart';
  if (info.kind === 'strength') return FORM_PLANS[info.plan].name;
  return info.kind === 'cardio' ? 'Ausdauer' : 'Aktive Erholung';
}
function kindIcon(kind) { return kind === 'strength' ? 'strength' : kind === 'cardio' ? 'cardio' : 'recovery'; }
function uid() { return globalThis.crypto?.randomUUID?.() || `form-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
const fresh = () => ({version:1, sessions:[], draft:null, timer:null, lastBackup:null, wellness:normalizeWellness(), coach:normalizeCoach(), schedule:{}});
let state = fresh(), db, saveQueue = Promise.resolve();
let view = 'today', weekOffset = 0, selectedDate = effectiveToday(), detailId = null, modalName = null;
let toastTimeout, lastFocus, audioContext, celebration='';
const NAV = [['today','Heute','today'],['plan','Plan','plan'],['nutrition','Essen','strength'],['progress','Fortschritt','chart'],['settings','Daten','settings']];

function openDB() {
  return new Promise((resolve,reject) => {
    const req = indexedDB.open('form-training',1);
    req.onupgradeneeded = () => req.result.createObjectStore('state');
    req.onsuccess = () => { db = req.result; resolve(); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Speicher ist in einem anderen Fenster geöffnet.'));
  });
}
function readState() {
  return new Promise((resolve,reject) => {
    const tx = db.transaction('state','readonly');
    const req = tx.objectStore('state').get('main');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function persist() {
  wUpdateBadge();
  const snapshot = structuredClone(state);
  saveQueue = saveQueue.catch(() => {}).then(() => new Promise((resolve,reject) => {
    if (!db) { reject(new Error('Kein lokaler Speicher')); return; }
    const tx = db.transaction('state','readwrite');
    tx.objectStore('state').put(snapshot,'main');
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Speichern abgebrochen'));
  })).catch(() => { toast('Speichern fehlgeschlagen. Bitte ein Backup exportieren.'); showStorageWarning(); });
  return saveQueue;
}
function showStorageWarning() {
  if ($('#storage-warning')) return;
  const el = document.createElement('div');
  el.id = 'storage-warning'; el.className = 'notice';
  el.textContent = 'Der lokale Speicher ist nicht verfügbar. Änderungen können beim Schließen verloren gehen. Bitte exportiere ein Backup.';
  $('.main')?.prepend(el);
}
function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimeout); toastTimeout = setTimeout(() => el.classList.remove('visible'), 3200);
}
function navMarkup() {
  const active=['session','plan-detail'].includes(view)?'plan':['detail','history','motivation'].includes(view)?'progress':view;
  return NAV.map(([id,label,ic]) => `<button class="nav-button ${active===id?'active':''}" data-action="nav" data-view="${id}" ${active===id?'aria-current="page"':''}>${icon(ic)}<span>${label}</span></button>`).join('');
}
function shell(content) {
  $('#app').innerHTML = `
    <header class="header"><div class="header-inner">
      <button class="brand" data-action="nav" data-view="today" aria-label="Form, zur Startseite"><span class="brand-mark">${MARK}</span>Form</button>
      <nav class="desktop-nav" aria-label="Hauptnavigation">${navMarkup()}</nav>
      <div class="header-actions"><span class="local-pill"><i class="dot"></i> Lokal</span>
      <button class="icon-button" data-action="timer-open" aria-label="Timer öffnen" title="Timer">${icon('timer')}</button></div>
    </div></header>
    <main class="main">${content}</main>
    <nav class="bottom-nav" aria-label="Hauptnavigation">${navMarkup()}</nav>`;
  updateTimerText();
}
function heading(kicker,title,extra='') {
  return `<div class="page-heading"><div><p class="eyebrow">${esc(kicker)}</p><h1>${esc(title)}</h1></div>${extra}</div>`;
}
function dayBox(s) {
  return `<span class="day-box">${esc(formatDate(s,{weekday:'short'}).replace('.',''))}<b>${dateObj(s).getDate()}</b></span>`;
}
function doneOn(date) { return state.sessions.find(s => s.date===date && !s.preview && s.complete); }
function completedCount(start) {
  return state.sessions.filter(s => !s.preview && s.complete && s.kind==='strength' && s.date>=start && s.date<addDays(start,7)).length;
}
function bestPull() {
  return Math.max(0,...state.sessions.filter(s => !s.preview && s.kind==='strength')
    .flatMap(s => s.items.filter(i => i.id==='pull').flatMap(i => i.sets.map(t => t.value))));
}
function ring(count,total) {
  const fraction = Math.min(1,count/total), circ = 2*Math.PI*37;
  return `<div class="ring"><svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="37" fill="none" stroke="#343a30" stroke-width="8"/><circle cx="45" cy="45" r="37" fill="none" stroke="var(--lime)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${circ*fraction} ${circ}"/></svg><span class="ring-value">${count}/${total}</span></div>`;
}
function renderToday() {
  const today = localDate(), effective = effectiveToday(), before = today < START;
  const info = dayInfo(effective), start = cycleStart(effective), count = completedCount(start);
  const finished = doneOn(effective);
  const hasDraft = !!state.draft;
  const title = dayName(info);
  const duration = info.kind==='strength' ? '20–30 Min.' : info.kind==='cardio' ? '20–30 Min.' : '20 Min.';
  const rows = Array.from({length:7},(_,i) => {
    const d = addDays(start,i), di = dayInfo(d), done = doneOn(d);
    return `<div class="week-row ${d===effective?'current':''}">${dayBox(d)}
      <div class="row-copy"><div class="row-title">${esc(dayName(di))}</div><div class="row-sub">${done?'Erledigt':di.kind==='strength'?esc(FORM_PLANS[di.plan].focus):di.kind==='cardio'?'Laufband oder Rudern':'Gehen und Mobility'}</div></div>
      <span class="row-icon ${done?'done':''}">${icon(done?'check':kindIcon(di.kind))}</span></div>`;
  }).join('');
  const realSessions = state.sessions.filter(s=>!s.preview && s.complete).length;
  shell(`${heading(formatDate(today,{weekday:'long',day:'numeric',month:'long'}),'Heute','<p class="subtle">Dein persönliches Trainingstagebuch</p>')}
    <section class="hero">
      <img class="hero-art" src="./assets/hero-orbit.svg" alt="">
      <div class="hero-copy"><p class="hero-kicker">DEIN TRAININGSSTUDIO</p><span class="tag">${icon(kindIcon(info.kind))} ${before?'Start am 1. Januar':finished?'Erledigt':info.kind==='strength'?'Krafttraining':info.kind==='cardio'?'Ausdauer':'Erholung'}</span>
      <h2>${esc(title)}</h2>
      <div class="hero-meta"><span>${icon('clock')}${duration}</span><span>${icon(kindIcon(info.kind))}${info.kind==='strength'?esc(FORM_PLANS[info.plan].focus):info.kind==='cardio'?'Locker bis moderat':'Sanfte Bewegung'}</span></div>
      ${!before&&coachReadiness(effective)==='pain'?'<button class="secondary" data-action="nav" data-view="coach">Tagesform verwalten</button>':!before&&wSick(effective)?`<button class="secondary" data-action="nav" data-view="motivation">Pause verwalten</button>`:
      `<button class="primary" data-action="${hasDraft?'resume':finished?'detail':'start-day'}" ${finished&&!hasDraft?`data-id="${esc(finished.id)}"`:''} data-date="${effective}">${icon(hasDraft?'repeat':finished?'check':'play')} ${hasDraft?'Training fortsetzen':finished?'Eintrag ansehen':before?'Testtraining starten':'Einheit starten'}</button>`}
      </div>
    </section>
    ${coachCard()}
    <div class="dashboard w-dashboard">${wStreakCard()}${wTodayFood()}</div>
    <div class="dashboard">
      <section class="card"><div class="card-heading"><h2>Trainingswoche</h2><button class="text-button" data-action="nav" data-view="plan">Plan ${icon('right')}</button></div>${rows}</section>
      <section class="card"><div class="card-heading"><h2>Dein Fortschritt</h2></div>
        <div class="ring-wrap">${ring(count,3)}<div class="ring-info"><strong>Krafteinheiten</strong><p class="subtle">In dieser Trainingswoche</p></div></div>
        <div class="metric"><span class="metric-label">Einheiten gesamt</span><span class="metric-value">${realSessions}</span></div>
        <div class="metric"><span class="metric-label">Beste Klimmzug-Serie</span><span class="metric-value">${bestPull() || '–'}</span></div>
        <button class="text-button" data-action="nav" data-view="history">Zum Verlauf ${icon('right')}</button>
      </section>
    </div>`);
}

function renderPlan() {
  const start = addDays(cycleStart(effectiveToday()),weekOffset*7);
  const end = addDays(start,6);
  const rows = Array.from({length:7},(_,i) => {
    const d = addDays(start,i), info = dayInfo(d), done = doneOn(d);
    if (!info) return '';
    return `<button class="plan-item ${selectedDate===d?'selected':''}" data-action="select-day" data-date="${d}">
      ${dayBox(d)}<span class="row-copy"><span class="row-title">${esc(dayName(info))}</span>
      <span class="row-sub" style="display:block">${done?'Erledigt':info.kind==='strength'?(coachReadiness(d)==='tired'?'Kurzversion':(CP()?.minutes||20)+' Min.')+' · '+esc(FORM_PLANS[info.plan].focus):info.kind==='cardio'?coachCardioPlan(d).minutes+' Min. · Ausdauer':(coachReadiness(d)==='tired'?10:20)+' Min. · Mobility & Dehnen'}</span></span>
      <span class="row-icon ${done?'done':''}">${icon(done?'check':kindIcon(info.kind))}</span><span class="plan-chevron">${icon('right')}</span>
    </button>`;
  }).join('');
  shell(`${heading('Dein Trainingsrhythmus','Wochenplan')}
    <div class="card-heading"><h2>${esc(formatDate(start,{day:'numeric',month:'short'}))} – ${esc(formatDate(end,{day:'numeric',month:'short',year:'numeric'}))}</h2>
    <div class="week-controls"><button class="icon-button" data-action="week-prev" aria-label="Vorherige Woche" ${weekOffset<=0?'disabled':''}>${icon('left')}</button>
    <button class="icon-button" data-action="week-next" aria-label="Nächste Woche" ${weekOffset>=52?'disabled':''}>${icon('right')}</button></div></div>
    <p class="subtle plan-hint">Tippe auf einen Tag, um Übungen, Pausen und Dehnen zu öffnen.</p>
    ${!CP()?`<section class="coach-panel"><h2>Training personalisieren</h2><p class="subtle">Mit deinem Profil passt Form Übungen und Umfang an.</p><button class="text-button" data-action="nav" data-view="coach">Profil einrichten ${icon('right')}</button></section>`:''}
    <div class="plan-list">${rows}</div>`);
}
function renderPlanDay() {
  const info=dayInfo(selectedDate), done=doneOn(selectedDate);
  if (!info) { view='plan'; renderPlan(); return; }
  const future=localDate()>=START && selectedDate>localDate();
  const cardio=info.kind==='cardio'?coachCardioPlan(selectedDate):null;
  const minutes=cardio?cardio.minutes:coachReadiness(selectedDate)==='tired'?10:20;
  const blocked=coachReadiness(selectedDate)==='pain'||wSick(selectedDate);
  shell(`<button class="text-button plan-back" data-action="plan-back">${icon('left')} Zurück zum Wochenplan</button>
    ${heading(formatDate(selectedDate,{weekday:'long',day:'numeric',month:'long'}),dayName(info))}
    <section class="card stack plan-day-card">
      <div class="plan-day-meta"><span class="pill">${icon(kindIcon(info.kind))} ${info.kind==='strength'?'Kraft':info.kind==='cardio'?'Ausdauer':'Mobilität & Dehnen'}</span>
      <span class="pill">${icon('clock')} ${info.kind==='strength'?(coachReadiness(selectedDate)==='tired'?'10–15':(CP()?.minutes||20)):minutes} Min. geplant</span></div>
      ${info.kind==='strength'?planOverview(info.plan,selectedDate):`
        ${cardio?`<p class="subtle">Gerät · ${esc(cardio.equipment)}</p>${cardio.message?`<p class="notice">${esc(cardio.message)}</p>`:''}`:''}
        ${movementGuide(info.kind,minutes)}`}
      ${stretchGuide(info.kind==='recovery')}
      ${!CP()?`<button class="text-button" data-action="nav" data-view="coach">Profil für persönliche Vorschläge einrichten ${icon('right')}</button>`:''}
      <div class="actions">${done?`<button class="primary" data-action="detail" data-id="${esc(done.id)}">Eintrag ansehen</button>`:
      future?'<p class="subtle">Diese Einheit ist für einen späteren Tag geplant.</p>':
      blocked&&localDate()>=START?'<p class="notice">Heute ist eine Pause eingetragen oder du hast Schmerzen angegeben.</p>':
      `<button class="primary" data-action="start-day" data-date="${selectedDate}">${icon('play')} ${localDate()<START?'Testeinheit starten':'Einheit starten'}</button>`}</div>
    </section>${studioSwapCard(selectedDate)}`);
}
function warmupGuide() {
  return `<details class="warmup-guide"><summary>Aufwärmen · 4 Minuten</summary>
    <ol><li>2 Minuten locker gehen oder auf der Stelle marschieren.</li>
    <li>1 Minute Schultern und Arme sanft kreisen.</li>
    <li>1 Minute leichte Kniebeugen und eine leichte Variante der ersten Übung.</li></ol>
    <button class="secondary" data-action="warmup-timer">${icon('timer')} 4-Minuten-Timer</button>
    <p class="subtle">Alle Bewegungen ruhig und schmerzfrei ausführen.</p></details>`;
}
function plannedStrengthOptions(plan,date) {
  const short=coachReadiness(date)==='tired';
  const extended=!short && !!CP() && CP().minutes===30;
  return {short,extended,items:coachPrescription(plan,short,extended,date)};
}
function planOverview(plan,date) {
  const {items,short,extended}=plannedStrengthOptions(plan,date);
  return `<p class="subtle">${short?'Heute ist wegen deiner Tagesform die Kurzversion geplant.':extended?'Der Plan enthält eine Zusatzübung.':'Arbeite die Übungen der Reihe nach durch.'} Wähle eine Belastung mit etwa zwei sauberen Wiederholungen Reserve.</p>
    ${warmupGuide()}<h2>Deine Übungen</h2>
    <div class="plan-exercises">${items.map(({id,baseId,setsTarget:sets},i) => {
      const ex=FORM_EXERCISES[id], alternatives=[...new Set([baseId,...FORM_EXERCISES[baseId].alternatives])].filter(x=>x!==id&&coachCanUse(x));
      const rec=CP()?suggestion({id,baseId,setsTarget:sets,sets:[]},{id:'plan-preview'}):null;
      return `<article class="plan-exercise"><div class="plan-exercise-head"><span class="index-badge">${i+1}</span><div><h3>${esc(ex.name)}</h3>
        <p class="subtle">${sets} Sätze · ${ex.target.join('–')} ${ex.mode==='seconds'?'Sek.':'Wdh.'}${ex.unilateral?' je Seite':''} · ${ex.rest} s Pause</p></div></div>
        ${rec?`<p class="plan-start-tip">Startvorschlag · ${rec.value} ${ex.mode==='seconds'?'Sek.':'Wdh.'}${rec.load?' · '+esc(rec.load)+' kg':''}${rec.band?' · '+esc(rec.band):''}</p>`:''}
        <details class="plan-illustration" ${i===0?'open':''}><summary>Ausführung und Alternativen</summary>${moveIllustration(id)}
        <ol>${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
        ${alternatives.length?`<p class="subtle">Alternativen im Training · ${alternatives.map(x=>esc(FORM_EXERCISES[x].name)).join(', ')}</p>`:''}</details></article>`;
    }).join('')}</div>`;
}
function stretchGuide(recovery=false) {
  return `<details class="warmup-guide stretch-guide"><summary>${recovery?'Dehnen in der Erholung':'Dehnen nach dem Training'} · 3 Minuten${recovery?' innerhalb der Einheit':' optional'}</summary>
    <ol><li>Wade an einer Wand sanft dehnen · 30 Sekunden je Seite.</li><li>Brust mit einem Arm an einer Türöffnung sanft öffnen · 30 Sekunden je Seite.</li>
    <li>Hüftbeuger im stabilen Ausfallschritt sanft dehnen · 30 Sekunden je Seite.</li></ol>
    <p class="subtle">Ruhig atmen, nicht federn und bei Schmerzen aufhören.</p>
    <button class="secondary" data-action="stretch-timer">${icon('timer')} 3-Minuten-Timer</button></details>`;
}
function plannedItems(plan, short=false, extended=false) {
  const p=FORM_PLANS[plan];
  if (short) return p.core.map(([id,n],i)=>[id,i===p.core.length-1?1:Math.min(2,n)]);
  return [...p.core,...(extended?p.extra:[])];
}
function makeDraft(date, preview=false) {
  const info = dayInfo(date);
  if (!info) return null;
  const base = {id:uid(),date:preview?localDate():date,preview,kind:info.kind,plan:info.plan||null,complete:false,notes:'',pending:{}};
  if (info.kind==='strength') {
    const options=plannedStrengthOptions(info.plan,date), {short,extended}=options;
    const items=options.items.map(x=>({...x,sets:[]}));
    Object.assign(base,{short,extended:!short&&extended,index:0,items});
    if (CP()) { base.prescription=coachStoredPrescription(items); base.planVersion=3; base.bodyWeight=coachBodyWeight(); }
  } else {
    const cardio=coachCardioPlan(date);
    Object.assign(base,{minutes:coachReadiness(date)==='tired'?10:info.kind==='cardio'?cardio.minutes:20,distance:'',equipment:cardio.equipment});
  }
  return base;
}
function startDay(date) {
  if (!validDate(date) || !dayInfo(date) || (localDate()>=START && date>localDate())) return;
  const preview = localDate()<START;
  if (!preview && coachReadiness(date)==='pain') { toast('Bei Schmerzen heute kein belastendes Training starten.'); return; }
  if (!preview && wSick(date)) { toast('Für diesen Tag ist eine Krankheitspause eingetragen.'); return; }
  if (state.draft) {
    if (confirm('Es gibt bereits ein begonnenes Training. Möchtest du es fortsetzen?')) { view='session'; render(); }
    return;
  }
  const done = !preview && doneOn(date);
  if (done) { openDetail(done.id); return; }
  state.draft = makeDraft(date,preview);
  view='session'; persist(); render(); window.scrollTo(0,0);
}
function latestExercise(id, excludeId) {
  const sessions = state.sessions.filter(s=>!s.preview && s.kind==='strength' && s.id!==excludeId)
    .sort((a,b)=>b.date.localeCompare(a.date) || b.updated-a.updated);
  for (const s of sessions) {
    const item = s.items.find(i=>i.id===id && i.sets.length);
    if (item) return item;
  }
  return null;
}
function suggestion(item, draft) {
  if (CP()) return coachSuggestion(item,draft);
  const ex=FORM_EXERCISES[item.id], prior=latestExercise(item.id,draft.id);
  const result={value:ex.target[0],load:'',band:'',effort:'unknown',message:'Starte am unteren Ende des Bereichs und lasse etwa 2 Wiederholungen in Reserve.'};
  if (!prior) return result;
  const last=prior.sets[prior.sets.length-1];
  result.value=clamp(last.value,ex.target[0],ex.target[1]);
  result.load=last.load || ''; result.band=last.band || '';
  result.message='Letztes Mal: '+prior.sets.map(s=>s.value).join(' / ')+(ex.mode==='seconds'?' s':' Wdh.')+'.';
  const strong=prior.sets.length>=item.setsTarget && prior.sets.every(s=>s.value>=ex.target[1] && s.effort==='reserve');
  if (strong) {
    if (Number(last.load)>0) {
      result.value=ex.target[0]; result.load=String(Math.round((Number(last.load)+0.5)*10)/10);
      result.message+=' Obergrenze mit Reserve erreicht. Eine kleine Gewichtssteigerung ist möglich. Passe den Wert an deine Hanteln an.';
    } else if (ex.equipment==='band' || last.band) {
      result.message+=' Obergrenze erreicht. Probiere bei Bedarf ein etwas stärkeres Band und beginne wieder unten.';
      result.value=ex.target[0];
    } else {
      result.value=ex.target[1]+1;
      result.message+=' Obergrenze erreicht. Eine zusätzliche Wiederholung oder Sekunde ist möglich.';
    }
  }
  return result;
}
function renderSession() {
  const d=state.draft;
  if (!d) { view='today'; renderToday(); return; }
  const banner = d.preview?'<div class="notice">Testeinheit vor dem 1. Januar. Sie zählt nicht zu deinen Fortschrittswerten.</div>':'';
  if (d.kind!=='strength') { renderMovement(d,banner); return; }
  d.index=clamp(d.index,0,d.items.length-1);
  const item=d.items[d.index], ex=FORM_EXERCISES[item.id], rec=suggestion(item,d), pending=d.pending || {};
  const value=pending.value ?? rec.value, load=pending.load ?? rec.load, band=pending.band ?? rec.band, effort=pending.effort ?? rec.effort;
  const finished=item.sets.length>=item.setsTarget;
  const opts=[...new Set([item.baseId,...FORM_EXERCISES[item.baseId].alternatives,item.id])]
    .filter(id=>id===item.id||coachCanUse(id));
  const showLoad=['row','floor','squat','shoulder','hinge','lateral','pull'].includes(item.id)||!!load;
  const showBand=ex.equipment==='band'||item.id==='pull'||!!band;
  const count=d.items.filter(i=>i.sets.length>=i.setsTarget).length;
  const panel=`<section class="card stack">
    <div><p class="exercise-number">Übung ${d.index+1} von ${d.items.length}</p>
    <h2 class="exercise-title">${esc(ex.name)}</h2>
    <p class="subtle">${item.setsTarget} Sätze · ${ex.target.join('–')} ${ex.mode==='seconds'?'Sekunden':'Wiederholungen'}${ex.unilateral?' je Seite':''} · ${ex.rest} s Pause</p></div>
    ${timerInline()}
    ${moveIllustration(item.id)}
    <details open><summary>Anleitung</summary><ol>${ex.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details>
    <label class="field">Übung oder Alternative
      <select data-change="alternative" ${item.sets.length?'disabled':''}>
      ${opts.map(id=>`<option value="${id}" ${id===item.id?'selected':''}>${esc(FORM_EXERCISES[id].name)}</option>`).join('')}</select>
    </label>
    ${CP()&&!item.sets.length&&(item.id!==item.baseId||state.coach.preferences?.[item.baseId])?
      `<button class="text-button" data-action="prefer-exercise">${state.coach.preferences?.[item.baseId]===item.id?'Als Standard gespeichert':'Als Standard merken'}</button>`:''}
    ${studioPreviousCard(item,d)}
    <div class="notice">${esc(rec.message)}</div>
    ${coachLoadContext(item.id)?`<p class="subtle">${esc(coachLoadContext(item.id))}</p>`:''}
    ${item.sets.map((s,i)=>`<div class="set-row"><span>Satz ${i+1} · ${s.value} ${ex.mode==='seconds'?'s':'Wdh.'}${s.load?' · '+esc(s.load)+' kg':''}${s.band?' · '+esc(s.band):''}</span>
      <button class="text-button" data-action="remove-set" data-index="${i}">Entfernen</button></div>`).join('')}
    ${finished?`<div class="actions"><span class="pill">${icon('check')} Übung abgeschlossen</span>
      <button class="primary" data-action="next-exercise">${d.index===d.items.length-1?'Training abschließen':'Nächste Übung'} ${icon('right')}</button></div>`:
    `<form id="set-form" class="stack">
      <h3>Satz ${item.sets.length+1} eintragen</h3>
      <label class="field">${ex.mode==='seconds'?'Dauer in Sekunden':'Wiederholungen'}<input name="value" data-pending="value" type="number" inputmode="numeric" min="1" max="999" step="1" required value="${esc(value)}"></label>
      ${showLoad||showBand?`<div class="${showLoad&&showBand?'grid-two':'stack'}">
      ${showLoad?`<label class="field">${item.id==='pull'?'Zusatzgewicht (kg)':'Hantelgewicht je Hantel (kg)'}<input name="load" data-pending="load" type="number" inputmode="decimal" min="0" max="500" step="0.1" value="${esc(load)}" placeholder="Optional"></label>`:''}
      ${showBand?`<label class="field">${item.id==='pull'?'Bandhilfe (optional)':'Bandstärke'}<input name="band" data-pending="band" maxlength="40" value="${esc(band)}" placeholder="Optional"></label>`:''}</div>`:''}
      <label class="field">Wie schwer war der Satz?
      <select name="effort" data-pending="effort">
        ${[['unknown','Nicht bewertet'],['reserve','2+ Wiederholungen übrig'],['hard','0–1 Wiederholung übrig'],['pain','Schmerz / abgebrochen']].map(([v,l])=>`<option value="${v}" ${v===effort?'selected':''}>${l}</option>`).join('')}
      </select></label>
      <button class="primary" type="submit">${icon('check')} Satz speichern</button>
    </form>`}
    </section>`;
  shell(`${heading('Training · '+d.plan, 'Einheit protokollieren')}<div class="stack">${banner}
    <div class="exercise-layout">${panel}<aside class="card stack">
      <div><div class="card-heading"><h2>Übungen</h2><span class="pill">${count}/${d.items.length}</span></div>
      <div class="progress-track"><i style="width:${count/d.items.length*100}%"></i></div></div>
      <div class="exercise-list">${d.items.map((it,i)=>`<button class="exercise-link ${i===d.index?'active':''}" data-action="exercise" data-index="${i}">
        <span class="index-badge ${it.sets.length>=it.setsTarget?'done':''}">${it.sets.length>=it.setsTarget?'✓':i+1}</span>${esc(FORM_EXERCISES[it.id].name)}</button>`).join('')}</div>
      ${!d.items.some(i=>i.sets.length)?`<label class="field">Umfang<select data-change="extended"><option value="short" ${d.short?'selected':''}>Kurzversion · 10–15 Min.</option><option value="core" ${!d.short&&!d.extended?'selected':''}>Kernplan · 20 Min.</option><option value="extended" ${d.extended?'selected':''}>Mit Zusatz · 30 Min.</option></select></label>`:''}
      ${warmupGuide()}
      ${stretchGuide()}
      <label class="field">Gesamte Einheit anstrengend? (optional)
        <select data-change="session-effort"><option value="">Nicht bewertet</option>
          ${Array.from({length:10},(_,i)=>i+1).map(n=>`<option value="${n}" ${d.sessionEffort===n?'selected':''}>${n} / 10${n===1?' · sehr leicht':n===10?' · maximal':''}</option>`).join('')}
        </select></label>
      <p class="subtle">Bei Schmerzen die Übung beenden.</p>
      <div class="actions"><button class="secondary" data-action="finish-strength">Einheit beenden</button>
      <button class="text-button" data-action="leave-session">Später fortsetzen</button></div>
      <button class="text-button" data-action="discard">Entwurf verwerfen</button>
    </aside></div></div>`);
}
function movementGuide(kind,minutes=20) {
  const duration=Math.max(1,Math.min(1440,Math.round(Number(minutes)||20)));
  const warm=Math.min(Math.floor(duration/3),duration<=10?2:duration>=30?5:4);
  const stretch=Math.min(3,Math.max(1,Math.floor(duration/3)));
  const remaining=duration-stretch;
  const parts=Array.from({length:4},(_,i)=>Math.floor(remaining/4)+(i<remaining%4?1:0));
  const steps=kind==='cardio'?[
    [warm,'Locker gehen, laufen oder rudern starten.'],
    [duration-2*warm,'Ruhig bis moderat bewegen. Du solltest noch sprechen können.'],
    [warm,'Tempo langsam reduzieren und ruhig auslaufen oder ausrudern.']
  ]:[
    [parts[0],'Locker gehen und die Atmung beruhigen.'],
    [parts[1],'Schultern langsam kreisen und die Arme schmerzfrei bewegen.'],
    [parts[2],'Hüfte sanft mobilisieren, zum Beispiel mit kontrollierten Hüftkreisen.'],
    [parts[3],'Rücken im Vierfüßlerstand langsam rund und lang machen.'],
    [stretch,'Waden, Brust und Hüftbeuger sanft dehnen. Die Dehnanleitung unten nutzen.']
  ];
  return `<div class="stack" style="gap:8px"><p class="subtle">Vorschlag für ${duration} Minuten. Bewegungen schmerzfrei ausführen.</p>
    ${steps.filter(([min])=>min>0).map(([min,label])=>`<div class="set-row"><span>${esc(label)}</span><strong>${min} Min.</strong></div>`).join('')}</div>`;
}
function renderMovement(d,banner) {
  const cardio=d.kind==='cardio', p=d.pending||{};
  shell(`${heading('Training',cardio?'Ausdauer protokollieren':'Erholung protokollieren')}
    <section class="card stack">${banner}${timerInline()}
    <label class="field">Dauer-Vorschlag<select data-change="movement-duration">
      ${[10,15,20,25,30].map(n=>`<option value="${n}" ${Number(p.minutes??d.minutes)===n?'selected':''}>${n} Min.${n===10?' · Kurzversion':''}</option>`).join('')}
      <option value="custom" ${![10,15,20,25,30].includes(Number(p.minutes??d.minutes))?'selected':''}>Eigene Dauer</option>
    </select></label>
    ${cardio&&CP()?`<p class="notice">${esc(coachCardioPlan(d.date).message)}</p>`:''}
    ${movementGuide(d.kind,p.minutes??d.minutes)}
    ${stretchGuide(!cardio)}
    <p class="subtle">Trage unten die tatsächliche Dauer${cardio?' und Distanz':''} ein.</p>
    <form id="movement-form" class="stack">
      ${cardio?`<label class="field">Gerät<select name="equipment" data-pending="equipment">
        ${['Laufband','Rudergerät','Gehen/Laufen'].map(x=>`<option ${x===(p.equipment??d.equipment)?'selected':''}>${x}</option>`).join('')}</select></label>`:''}
      <label class="field">Dauer in Minuten<input type="number" name="minutes" data-pending="minutes" min="1" max="1440" step="1" required value="${esc(p.minutes??d.minutes)}"></label>
      ${cardio?`<label class="field">Distanz in km<input type="number" name="distance" data-pending="distance" min="0.01" max="1000" step="0.01" inputmode="decimal" required value="${esc(p.distance??d.distance)}"></label>`:''}
      ${cardio?`<label class="field">Wie anstrengend war es?<select name="movementEffort" data-pending="movementEffort">
        ${[['unknown','Nicht bewertet'],['easy','Locker'],['moderate','Mittel'],['hard','Anstrengend']].map(([v,l])=>`<option value="${v}" ${v===(p.movementEffort??d.movementEffort??'unknown')?'selected':''}>${l}</option>`).join('')}</select></label>`:''}
      <label class="field">Notiz (optional)<textarea name="notes" data-pending="notes" maxlength="500">${esc(p.notes??d.notes)}</textarea></label>
      <button class="primary" type="submit">${icon('check')} Einheit speichern</button>
    </form>
    <div class="actions"><button class="secondary" data-action="leave-session">Später fortsetzen</button><button class="text-button" data-action="discard">Entwurf verwerfen</button></div>
    </section>`);
}
function commitDraft(complete) {
  const d=state.draft;
  if (!d) return;
  const wasDone=!!doneOn(d.date);
  const record=structuredClone(d);
  delete record.pending; delete record.index;
  record.complete=complete; record.updated=Date.now();
  state.sessions=state.sessions.filter(s=>s.id!==record.id);
  state.sessions.push(record); state.draft=null;
  stopTimer(false); persist();
  celebration=complete&&!record.preview&&!wasDone?(wMilestone().earned.includes(wDays().size)
    ?'Neues Abzeichen erreicht! Deine Bewegungstage sind gespeichert.':'Einheit geschafft! Deine Bewegung ist eingetragen.'):'';
  detailId=record.id; view='detail'; render(); window.scrollTo(0,0);
  const streak=wStreak();
  toast(complete&&!record.preview?(streak>0?`Gespeichert! Deine Serie: ${streak} Tage.`:'Einheit gespeichert.'):'Eintrag gespeichert.');
}

function renderHistory() {
  const sessions=[...state.sessions].sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated);
  const real=sessions.filter(s=>!s.preview && s.complete);
  const pullPoints=sessions.filter(s=>!s.preview && s.kind==='strength')
    .map(s=>({date:s.date,value:Math.max(0,...s.items.filter(i=>i.id==='pull').flatMap(i=>i.sets.map(t=>t.value)))}))
    .filter(p=>p.value>0).reverse();
  const list=sessions.length?sessions.map(s=>`<button class="plan-item" data-action="detail" data-id="${esc(s.id)}">
    ${dayBox(s.date)}<span class="row-copy"><span class="row-title">${esc(s.kind==='strength'?FORM_PLANS[s.plan].name:s.kind==='cardio'?'Ausdauer':'Aktive Erholung')}</span>
    <span class="row-sub" style="display:block">${s.preview?'Testtraining · ':''}${!s.complete?'Teilweise · ':''}${esc(formatDate(s.date))}</span></span>
    ${icon('right')}</button>`).join(''):'<p class="empty">Noch keine Einheiten gespeichert.</p>';
  shell(`${heading('Deine Aufzeichnungen','Verlauf')}
    <div class="stack">
      <div class="grid-two"><div class="card"><p class="metric-label">Einheiten</p><p class="metric-value">${real.length}</p></div>
      <div class="card"><p class="metric-label">Beste Klimmzug-Serie</p><p class="metric-value">${bestPull() || '–'}</p></div></div>
      <section class="card"><div class="card-heading"><h2>Klimmzüge</h2><span class="pill">Wdh.</span></div>
      ${pullChart(pullPoints)}</section>
      <section class="stack"><h2>Einheiten</h2>${list}</section>
    </div>`);
}
function pullChart(points) {
  if (!points.length) return '<p class="empty">Nach deinem ersten Klimmzug-Protokoll erscheint hier der Verlauf.</p>';
  const max=Math.max(4,...points.map(p=>p.value)), w=540, h=150, pad=20;
  const coords=points.map((p,i)=>[points.length===1?w/2:pad+i*(w-2*pad)/(points.length-1),h-pad-p.value/max*(h-2*pad)]);
  const line=coords.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 540 150" style="width:100%;height:auto" role="img" aria-label="Klimmzug-Verlauf, zuletzt ${points.at(-1).value} Wiederholungen">
    ${[0,.5,1].map(f=>`<path d="M20 ${h-pad-f*(h-2*pad)} H520" stroke="#394034" stroke-width="1"/>`).join('')}
    <polyline points="${line}" fill="none" stroke="var(--lime)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${coords.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="var(--lime)"/>`).join('')}
    </svg><div class="card-heading"><span class="subtle">${esc(formatDate(points[0].date,{day:'numeric',month:'short'}))}</span>
    <span class="subtle">${esc(formatDate(points.at(-1).date,{day:'numeric',month:'short'}))}</span></div>`;
}
function openDetail(id) {
  if (!state.sessions.some(s=>s.id===id)) return;
  celebration=''; detailId=id; view='detail'; render(); window.scrollTo(0,0);
}
function renderDetail() {
  const s=state.sessions.find(x=>x.id===detailId);
  if (!s) { view='history'; renderHistory(); return; }
  const name=s.kind==='strength'?FORM_PLANS[s.plan].name:s.kind==='cardio'?'Ausdauer':'Aktive Erholung';
  const content=s.kind==='strength'?s.items.map(item=>{
    const ex=FORM_EXERCISES[item.id];
    return `<div class="set-row"><span><strong>${esc(ex.name)}</strong><br><span class="subtle">${item.sets.length?item.sets.map(t=>t.value+(ex.mode==='seconds'?' s':'')+(t.load?' · '+esc(t.load)+' kg':'')+(t.band?' · '+esc(t.band):'')).join(' / '):'Kein Satz'}</span></span></div>`;
  }).join(''):`<div class="metric"><span class="metric-label">Dauer</span><span class="metric-value">${s.minutes} Min.</span></div>
    ${s.kind==='cardio'?`<div class="metric"><span class="metric-label">${esc(s.equipment)}</span><span class="metric-value">${esc(s.distance)} km</span></div>
    <div class="metric"><span class="metric-label">Durchschnittstempo</span><span class="metric-value">${(Number(s.distance)/s.minutes*60).toLocaleString('de-DE',{maximumFractionDigits:1})} km/h</span></div>`:''}`;
  shell(`${heading(`${formatDate(s.date)}${s.preview?' · Test':''}`,name)}
    ${celebration?`<section class="w-highlight w-celebrate">${icon('trophy')} <strong>${esc(celebration)}</strong></section>`:''}
    <section class="card stack">
      <span class="pill">${s.complete?'Gespeichert':'Teilweise abgeschlossen'}</span>
      ${s.sessionEffort?`<p class="subtle">Anstrengung der Einheit · ${s.sessionEffort}/10</p>`:''}${content}
      ${s.notes?`<p class="subtle">${esc(s.notes)}</p>`:''}
      <div class="actions"><button class="primary" data-action="edit-session">Eintrag bearbeiten</button>
      <button class="secondary" data-action="nav" data-view="history">Zum Verlauf</button>
      <button class="danger-button" data-action="delete-session">Löschen</button></div>
    </section>`);
}
function editSession() {
  if (state.draft && !confirm('Der vorhandene Entwurf wird durch die Bearbeitung ersetzt. Fortfahren?')) return;
  const s=state.sessions.find(x=>x.id===detailId);
  if (!s) return;
  const d=structuredClone(s);
  d.complete=false; d.pending={}; d.index=0;
  state.draft=d; view='session'; persist(); render(); window.scrollTo(0,0);
}
function renderSettings() {
  shell(`${heading('Auf diesem Gerät','Daten')}
    <div class="stack">
    <section class="card stack"><div class="card-heading" style="margin:0"><h2>Backup</h2>${icon('download')}</div>
      <p class="subtle">Exportiere deine Einträge und Entwürfe als Datei. Bewahre sie in der Dateien-App oder an einem anderen Ort deiner Wahl auf.</p>
      <p class="subtle">Letzter Export: ${state.lastBackup?esc(new Date(state.lastBackup).toLocaleString('de-DE')):'Noch keiner'}</p>
      <div class="actions"><button class="primary" data-action="export">${icon('download')} Backup exportieren</button>
      <button class="secondary" data-action="import">${icon('upload')} Backup importieren</button></div>
      <input id="import-file" type="file" accept=".json,application/json" hidden>
    </section>
    <section class="card stack"><h2>Lokaler Speicher</h2>
      <p class="subtle">Deine Trainingsdaten werden auf diesem Gerät im Web-App-Speicher abgelegt. Browser und iOS können diesen Speicher unter Umständen löschen. Sichere deine Daten regelmäßig.</p>
      <button class="secondary" data-action="storage">Speicherstatus prüfen</button>
    </section>
    <section class="card stack"><h2>Form Coach</h2><p class="subtle">Trainingsprofil und Tagesform verwalten.</p>
      <button class="secondary" data-action="nav" data-view="coach">Profil öffnen</button></section>
    ${wBadgeCard()}
    ${wReminderCard()}
    <section class="card stack"><h2>Form auf dem iPhone</h2>
      <p class="subtle">Öffne die veröffentlichte App in Safari, tippe auf Teilen und anschließend auf „Zum Home-Bildschirm“. Öffne sie einmal online, bevor du sie offline nutzt.</p>
      <p class="subtle">Form · Version 5.0</p>
    </section></div>`);
}
function render() {
  ({today:renderToday, plan:renderPlan, 'plan-detail':renderPlanDay, session:renderSession, history:renderHistory, detail:renderDetail, settings:renderSettings, nutrition:renderNutrition, progress:renderProgress, motivation:renderMotivation, coach:renderCoach}[view] || renderToday)();
  if (!db) showStorageWarning();
}
function navigate(target) {
  if (!NAV.some(([id])=>id===target) && !['history','motivation','coach'].includes(target)) return;
  celebration=''; view=target;
  if (target==='plan') { weekOffset=0; selectedDate=effectiveToday(); }
  render(); window.scrollTo(0,0);
}
function saveSet(form) {
  const d=state.draft;
  if (!d || d.kind!=='strength') return;
  if (d.items.some(i=>i.sets.some(s=>s.effort==='pain'))) { toast('Einheit bei Schmerzen beenden und teilweise speichern.'); return; }
  if (!d.preview && coachReadiness(d.date)==='pain') { toast('Bei Schmerzen die Belastung beenden.'); return; }
  const item=d.items[d.index], data=new FormData(form);
  if (item.sets.length>=item.setsTarget) return;
  const value=Number(data.get('value')), load=String(data.get('load')||''), band=String(data.get('band')||'').trim(), effort=String(data.get('effort'));
  if (!Number.isInteger(value) || value<1 || value>999 || (load && (!Number.isFinite(Number(load)) || Number(load)<0 || Number(load)>500))) return;
  item.sets.push({value,load,band,effort}); d.pending={};
  if (effort==='pain') {
    persist();
    if (confirm('Bitte beende die Übung bei Schmerzen. Einheit als teilweise abgeschlossen speichern?')) commitDraft(false);
    else { render(); toast('Bei Schmerzen die Übung beenden.'); }
    return;
  }
  if (item.sets.length>=item.setsTarget && d.index<d.items.length-1) {
    d.index++;
    startTimer('Satzpause',FORM_EXERCISES[item.id].rest,0,1,false);
  } else if (item.sets.length<item.setsTarget) startTimer('Satzpause',FORM_EXERCISES[item.id].rest,0,1,false);
  persist(); render();
}
function finishStrength() {
  const d=state.draft;
  if (!d || d.kind!=='strength') return;
  const any=d.items.some(i=>i.sets.length);
  if (!any) { toast('Trage zuerst mindestens einen Satz ein.'); return; }
  const pain=d.items.some(i=>i.sets.some(s=>s.effort==='pain'));
  const complete=d.items.every(i=>i.sets.length>=i.setsTarget) && !pain;
  if (!complete && !confirm('Die Einheit ist noch nicht vollständig oder enthält eine Schmerzmeldung. Als teilweise abgeschlossen speichern?')) return;
  commitDraft(complete);
}
function saveMovement(form) {
  const d=state.draft;
  if (!d || d.kind==='strength') return;
  const data=new FormData(form), minutes=Number(data.get('minutes'));
  const distance=String(data.get('distance')||'');
  if (!Number.isInteger(minutes)||minutes<1||minutes>1440) return;
  if (d.kind==='cardio' && (!(Number(distance)>0)||Number(distance)>1000)) return;
  Object.assign(d,{minutes,distance,equipment:String(data.get('equipment')||'Laufband'),notes:String(data.get('notes')||''),
    movementEffort:['easy','moderate','hard'].includes(data.get('movementEffort'))?data.get('movementEffort'):'unknown'});
  commitDraft(true);
}
function setExtended(mode) {
  const d=state.draft;
  if (!d || d.kind!=='strength' || d.items.some(i=>i.sets.length)) return;
  d.short=mode==='short'; d.extended=mode==='extended'; d.index=0; d.pending={};
  d.items=coachPrescription(d.plan,d.short,d.extended,d.date).map(x=>({...x,sets:[]}));
  if (CP()) { d.prescription=coachStoredPrescription(d.items); d.planVersion=3; d.bodyWeight=coachBodyWeight(); }
  else { delete d.prescription; delete d.planVersion; }
  persist(); render();
}

function timerSeconds() {
  const t=state.timer;
  if (!t) return 0;
  return t.running?Math.max(0,Math.ceil((t.end-Date.now())/1000)):t.remaining;
}
function clockText(seconds) {
  const s=Math.max(0,Math.ceil(seconds));
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function timerLabel() {
  const t=state.timer;
  if (!t) return 'Timer';
  if (t.done) return 'Timer beendet';
  if (t.rounds>1) return (t.phase==='rest'?'Pause':'Intervall')+' · '+t.round+'/'+t.rounds;
  return t.label;
}
function timerInline() {
  if (!state.timer) return '';
  return `<button type="button" class="timer-panel" data-action="timer-open">
    ${icon('timer')}<span data-timer-label>${esc(timerLabel())}</span><b data-timer-digits>${clockText(timerSeconds())}</b></button>`;
}
function updateTimerText() {
  document.querySelectorAll('[data-timer-digits]').forEach(el=>el.textContent=clockText(timerSeconds()));
  document.querySelectorAll('[data-timer-label]').forEach(el=>el.textContent=timerLabel());
  const btn=$('.header-actions [data-action="timer-open"]');
  if (btn) {
    btn.dataset.running=state.timer?.running?'true':'false';
    btn.setAttribute('aria-label',state.timer?.running?timerLabel()+', '+clockText(timerSeconds()):'Timer öffnen');
  }
}
function primeAudio() {
  try {
    const AC=window.AudioContext||window.webkitAudioContext;
    if (!AC) return;
    if (!audioContext) audioContext=new AC();
    if (audioContext.state==='suspended') audioContext.resume().catch(()=>{});
  } catch (_) {}
}
function beep() {
  try {
    if (!audioContext || audioContext.state!=='running') return;
    const oscillator=audioContext.createOscillator(), gain=audioContext.createGain(), now=audioContext.currentTime;
    oscillator.type='sine'; oscillator.frequency.value=740;
    gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.12,now+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.24);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now+.25);
  } catch (_) {}
}
function startTimer(label,work,rest=0,rounds=1,open=true) {
  primeAudio();
  state.timer={label,work,rest,rounds,round:1,phase:'work',remaining:work,end:Date.now()+work*1000,running:true,done:false};
  persist(); updateTimerText();
  if (open) openTimer();
}
function stopTimer(save=true) {
  state.timer=null;
  if (save) persist();
  updateTimerText();
}
function tickTimer() {
  const t=state.timer;
  if (!t || !t.running) { updateTimerText(); return; }
  let changed=false, now=Date.now();
  while (t.running && now>=t.end) {
    changed=true;
    if (t.rounds<=1 || (t.phase==='work' && t.round>=t.rounds)) {
      t.running=false; t.done=true; t.remaining=0; break;
    }
    if (t.phase==='work' && t.rest>0) { t.phase='rest'; t.end+=t.rest*1000; }
    else { t.phase='work'; t.round++; t.end+=t.work*1000; }
  }
  if (changed) {
    persist(); beep();
    if (t.done) toast('Timer beendet.');
    if (modalName==='timer') renderTimerModal();
    if (view==='session' && !document.querySelector('.timer-panel')) render();
  }
  updateTimerText();
}
function toggleTimer() {
  const t=state.timer;
  if (!t || t.done) return;
  if (t.running) { t.remaining=timerSeconds(); t.running=false; }
  else { primeAudio(); t.end=Date.now()+t.remaining*1000; t.running=true; }
  persist(); renderTimerModal();
}
function showModal(name,content) {
  if (!modalName) lastFocus=document.activeElement;
  modalName=name;
  $('#overlay').innerHTML=`<div class="modal-backdrop" data-action="backdrop"><section class="modal stack" role="dialog" aria-modal="true" aria-label="Timer">
    <div class="card-heading" style="margin:0"><h2>Timer</h2><button class="icon-button" data-action="modal-close" aria-label="Schließen">${icon('close')}</button></div>
    ${content}</section></div>`;
  $('.modal .icon-button')?.focus();
}
function closeModal() {
  modalName=null; $('#overlay').innerHTML='';
  if (lastFocus?.isConnected) lastFocus.focus();
}
function openTimer() { renderTimerModal(); }
function renderTimerModal() {
  const t=state.timer;
  const status=t?`<div class="stack"><p class="subtle" style="text-align:center" data-timer-label>${esc(timerLabel())}</p>
    <div class="timer-digits" data-timer-digits>${clockText(timerSeconds())}</div>
    <div class="actions" style="justify-content:center">
      ${!t.done?`<button class="secondary" data-action="timer-toggle">${icon(t.running?'pause':'play')} ${t.running?'Pausieren':'Fortsetzen'}</button>`:''}
      <button class="secondary" data-action="timer-stop">Zurücksetzen</button></div></div>`:'';
  showModal('timer',`${status}
    <form id="timer-form" class="stack">
      <label class="field">Timer-Art<select name="mode" data-change="timer-mode">
        <option value="pause">Satzpause</option><option value="stretch">Dehnen</option><option value="interval">Intervalle</option>
      </select></label>
      <label class="field"><span data-work-label>Sekunden</span><input name="work" type="number" min="5" max="3600" step="1" value="90" required></label>
      <div class="grid-two" data-interval-fields hidden>
        <label class="field">Pause (s)<input name="rest" type="number" min="0" max="3600" step="1" value="30"></label>
        <label class="field">Runden<input name="rounds" type="number" min="2" max="100" step="1" value="5"></label>
      </div>
      <button class="primary" type="submit">${icon('play')} Timer starten</button>
    </form>
    <p class="subtle">Der Ton und der Countdown können bei gesperrtem iPhone unterbrochen werden. Beim Öffnen wird die Zeit neu berechnet.</p>`);
}
function changeTimerMode(mode) {
  const form=$('#timer-form'); if (!form) return;
  const fields=form.querySelector('[data-interval-fields]');
  fields.hidden=mode!=='interval';
  fields.style.display=mode==='interval'?'grid':'none';
  form.elements.work.value=mode==='pause'?90:mode==='stretch'?30:40;
  form.querySelector('[data-work-label]').textContent=mode==='interval'?'Belastung (s)':'Sekunden';
}
function submitTimer(form) {
  const data=new FormData(form), mode=data.get('mode'), work=Number(data.get('work'));
  const rest=mode==='interval'?Number(data.get('rest')):0, rounds=mode==='interval'?Number(data.get('rounds')):1;
  if (!Number.isInteger(work)||work<5||work>3600||!Number.isInteger(rest)||rest<0||rest>3600||!Number.isInteger(rounds)||rounds<1||rounds>100) return;
  startTimer(mode==='pause'?'Satzpause':mode==='stretch'?'Dehnen':'Intervall',work,rest,rounds,false);
  renderTimerModal();
}

function normalizeRecord(raw, draft=false) {
  if (!raw || typeof raw!=='object' || !validDate(raw.date) || !['strength','cardio','recovery'].includes(raw.kind)) throw new Error('Ungültiger Eintrag');
  if (typeof raw.id!=='string' || raw.id.length>120 || !raw.id) throw new Error('Ungültige Kennung');
  const r={id:raw.id,date:raw.date,preview:raw.preview===true,kind:raw.kind,plan:null,complete:raw.complete===true,
    notes:String(raw.notes||'').slice(0,500),updated:Number.isFinite(raw.updated)?raw.updated:Date.now()};
  if (r.kind==='strength') {
    if (!Object.hasOwn(FORM_PLANS,raw.plan)) throw new Error('Ungültiger Trainingsplan');
    r.plan=raw.plan; r.short=raw.short===true; r.extended=!r.short && raw.extended===true;
    if (Number.isInteger(raw.sessionEffort)&&raw.sessionEffort>=1&&raw.sessionEffort<=10) r.sessionEffort=raw.sessionEffort;
    const original=raw.planVersion===3?coachPlanItems(r.plan,r.short,r.extended):plannedItems(r.plan,r.short,r.extended);
    if (raw.planVersion===3) {
      r.planVersion=3;
      if (Number(raw.bodyWeight)>=35 && Number(raw.bodyWeight)<=250) r.bodyWeight=Number(raw.bodyWeight);
    }
    const expected=raw.prescription?coachRestorePrescription(raw.prescription,original):original;
    if (raw.prescription) r.prescription=expected;
    if (!Array.isArray(raw.items) || raw.items.length!==expected.length) throw new Error('Ungültige Übungsliste');
    r.items=raw.items.map((it,i)=>{
      const [baseId,setsTarget]=expected[i], allowed=[baseId,...FORM_EXERCISES[baseId].alternatives];
      if (!it || !allowed.includes(it.id) || !Array.isArray(it.sets) || it.sets.length>setsTarget) throw new Error('Ungültige Übung');
      const sets=it.sets.map(t=>{
        const value=Number(t.value), load=String(t.load||''), band=String(t.band||'').slice(0,40);
        if (!Number.isInteger(value)||value<1||value>999||(load&&(!Number.isFinite(Number(load))||Number(load)<0||Number(load)>500))) throw new Error('Ungültiger Satz');
        return {value,load,band,effort:['unknown','reserve','hard','pain'].includes(t.effort)?t.effort:'unknown'};
      });
      return {id:it.id,baseId,setsTarget,sets};
    });
  } else {
    const minutes=Number(raw.minutes);
    if (!Number.isInteger(minutes)||minutes<1||minutes>1440) throw new Error('Ungültige Dauer');
    r.minutes=minutes; r.distance=String(raw.distance||'');
    r.movementEffort=['easy','moderate','hard'].includes(raw.movementEffort)?raw.movementEffort:'unknown';
    r.equipment=['Laufband','Rudergerät','Gehen/Laufen'].includes(raw.equipment)?raw.equipment:'Laufband';
    if (r.kind==='cardio' && !draft && (!(Number(r.distance)>0)||Number(r.distance)>1000)) throw new Error('Ungültige Distanz');
  }
  if (draft) {
    r.index=r.kind==='strength'?clamp(Math.trunc(Number(raw.index)||0),0,r.items.length-1):0;
    r.pending={};
    const keys=['value','load','band','effort','minutes','distance','equipment','notes','movementEffort'];
    for (const k of keys) if (raw.pending && ['string','number'].includes(typeof raw.pending[k])) r.pending[k]=String(raw.pending[k]).slice(0,500);
  }
  return r;
}
function normalizeTimer(t) {
  if (!t || typeof t!=='object') return null;
  const number=(x,min,max)=>Number.isInteger(Number(x)) && Number(x)>=min && Number(x)<=max;
  if (!number(t.work,5,3600)||!number(t.rest,0,3600)||!number(t.rounds,1,100)||!number(t.round,1,Number(t.rounds))) return null;
  if (!Number.isFinite(Number(t.end)) || !number(t.remaining,0,3600)) return null;
  return {label:['Satzpause','Dehnen','Intervall','Aufwärmen'].includes(t.label)?t.label:'Timer',
    work:Number(t.work),rest:Number(t.rest),rounds:Number(t.rounds),round:Number(t.round),
    phase:t.phase==='rest'?'rest':'work',remaining:Number(t.remaining),end:Number(t.end),
    running:t.running===true,done:t.done===true};
}
function normalizeState(raw) {
  if (!raw || raw.version!==1 || !Array.isArray(raw.sessions) || raw.sessions.length>10000) throw new Error('Unbekanntes Backup-Format');
  const sessions=raw.sessions.map(s=>normalizeRecord(s));
  if (new Set(sessions.map(s=>s.id)).size!==sessions.length) throw new Error('Doppelte Einträge');
  return {version:1,sessions,draft:raw.draft?normalizeRecord(raw.draft,true):null,timer:normalizeTimer(raw.timer),wellness:normalizeWellness(raw.wellness),coach:normalizeCoach(raw.coach),schedule:studioSchedule(raw.schedule),
    lastBackup:typeof raw.lastBackup==='string' && !Number.isNaN(Date.parse(raw.lastBackup))?raw.lastBackup:null};
}
async function exportBackup() {
  state.lastBackup=new Date().toISOString(); persist();
  const content=JSON.stringify({format:'form-backup',version:1,data:state},null,2);
  const filename='Form-Backup-'+localDate()+'.json';
  const file=new File([content],filename,{type:'application/json'});
  if (navigator.canShare?.({files:[file]}) && navigator.share) {
    try { await navigator.share({files:[file],title:'Form-Backup'}); render(); return; }
    catch (e) { if (e.name==='AbortError') { toast('Export abgebrochen.'); return; } }
  }
  const url=URL.createObjectURL(file), a=document.createElement('a');
  a.href=url; a.download=filename; document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000); render(); toast('Backup zum Speichern bereit.');
}
async function importBackup(file) {
  try {
    if (!file || file.size>50*1024*1024) throw new Error('Datei fehlt oder ist größer als 50 MB.');
    const parsed=JSON.parse(await file.text());
    if (parsed.format!=='form-backup' || parsed.version!==1) throw new Error('Keine unterstützte Form-Backup-Datei.');
    const imported=normalizeState(parsed.data);
    if (!confirm('Das Backup ersetzt alle aktuellen Form-Daten auf diesem Gerät. Fortfahren?')) return;
    state=imported; await persist(); tickTimer(); navigate('today'); toast('Backup wiederhergestellt.');
  } catch (e) { toast('Import fehlgeschlagen: '+(e.message||'Ungültige Datei')); }
}
async function storageStatus() {
  let text='Lokaler Datenbank-Speicher '+(db?'verfügbar':'nicht verfügbar')+'.';
  try {
    const estimate=await navigator.storage?.estimate?.();
    if (estimate?.usage!=null) text+=' Belegt: '+(estimate.usage/1024/1024).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB.';
    const persistent=await navigator.storage?.persisted?.();
    if (typeof persistent==='boolean') text+=persistent?' Dauerhafte Speicherung ist bestätigt.':' Dauerhafte Speicherung ist nicht garantiert.';
  } catch (_) {}
  alert(text);
}






document.addEventListener('click', event => {
  const button=event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action=button.dataset.action, d=state.draft;
  if (action==='backdrop') { if (event.target===button) closeModal(); return; }
  if (action==='nav') { navigate(button.dataset.view); return; }
  if (action==='start-day') { startDay(button.dataset.date); return; }
  if (action==='resume') { if (d) { view='session'; render(); window.scrollTo(0,0); } return; }
  if (action==='select-day') {
    if (!validDate(button.dataset.date) || !dayInfo(button.dataset.date)) return;
    selectedDate=button.dataset.date; view='plan-detail'; render(); window.scrollTo(0,0); return;
  }
  if (action==='plan-back') { view='plan'; render(); window.scrollTo(0,0); return; }
  if (action==='week-prev' || action==='week-next') {
    weekOffset=clamp(weekOffset+(action==='week-next'?1:-1),0,52);
    selectedDate=addDays(cycleStart(effectiveToday()),weekOffset*7);
    renderPlan(); return;
  }
  if (action==='detail') { openDetail(button.dataset.id); return; }
  if (action==='exercise' && d?.kind==='strength') {
    d.index=clamp(Number(button.dataset.index)||0,0,d.items.length-1); d.pending={}; persist(); render(); return;
  }
  if (action==='prefer-exercise'&&d?.kind==='strength') {
    const item=d.items[d.index]; if (!item.sets.length) coachRemember(item.baseId,item.id); return;
  }
  if (action==='copy-set') { studioCopySet(); return; }
  if (action==='remove-set' && d?.kind==='strength') {
    d.items[d.index].sets.splice(Number(button.dataset.index),1); d.pending={}; persist(); render(); return;
  }
  if (action==='next-exercise' && d?.kind==='strength') {
    if (d.index===d.items.length-1) { finishStrength(); return; }
    d.index++; d.pending={}; persist(); render(); return;
  }
  if (action==='finish-strength') { finishStrength(); return; }
  if (action==='leave-session') { persist(); navigate('today'); toast('Entwurf gespeichert.'); return; }
  if (action==='discard' && d) {
    if (confirm('Diesen Trainingsentwurf verwerfen?')) { state.draft=null; stopTimer(false); persist(); navigate('today'); }
    return;
  }
  if (action==='edit-session') { editSession(); return; }
  if (action==='delete-session') {
    if (confirm('Diesen Eintrag endgültig löschen?')) {
      state.sessions=state.sessions.filter(s=>s.id!==detailId);
      if (state.draft?.id===detailId) state.draft=null;
      persist(); navigate('history'); toast('Eintrag gelöscht.');
    }
    return;
  }
  if (action==='warmup-timer') { startTimer('Aufwärmen',240); return; }
  if (action==='stretch-timer') { startTimer('Dehnen',180); return; }
  if (action==='timer-open') { openTimer(); return; }
  if (action==='modal-close') { closeModal(); return; }
  if (action==='timer-toggle') { toggleTimer(); return; }
  if (action==='timer-stop') { stopTimer(); renderTimerModal(); if (view==='session') render(); return; }
  if (action==='export') { exportBackup(); return; }
  if (action==='import') { $('#import-file')?.click(); return; }
  if (action==='storage') { storageStatus(); return; }
});
document.addEventListener('submit', event => {
  const form=event.target;
  if (form.dataset.studioForm==='swap') {
    event.preventDefault(); const data=new FormData(form); studioSwap(String(data.get('date')),String(data.get('other'))); return;
  }
  if (!['set-form','movement-form','timer-form'].includes(form.id)) return;
  event.preventDefault();
  if (form.id==='set-form') saveSet(form);
  if (form.id==='movement-form') saveMovement(form);
  if (form.id==='timer-form') submitTimer(form);
});
let pendingTimeout;
function capturePending(target) {
  if (!state.draft || !target.dataset.pending) return;
  state.draft.pending ||= {};
  state.draft.pending[target.dataset.pending]=target.value;
  clearTimeout(pendingTimeout); pendingTimeout=setTimeout(()=>persist(),250);
}
document.addEventListener('input', event=>capturePending(event.target));
document.addEventListener('change', event=>{
  const target=event.target, change=target.dataset.change, d=state.draft;
  if (target.id==='import-file') { importBackup(target.files[0]); target.value=''; return; }
  if (change==='session-effort' && d?.kind==='strength') {
    const n=Number(target.value); if (n>=1&&n<=10) d.sessionEffort=n; else delete d.sessionEffort;
    persist(); return;
  }
  if (change==='movement-duration' && d && d.kind!=='strength') {
    const n=Number(target.value);
    if ([10,15,20,25,30].includes(n)) { d.minutes=n; d.pending={...d.pending,minutes:String(n)}; persist(); render(); }
    else { $('#movement-form [name="minutes"]')?.focus(); }
    return;
  }
  if (change==='timer-mode') { changeTimerMode(target.value); return; }
  if (change==='extended') { setExtended(target.value); return; }
  if (change==='alternative' && d?.kind==='strength') {
    const item=d.items[d.index], allowed=[item.baseId,...FORM_EXERCISES[item.baseId].alternatives];
    if (!item.sets.length && allowed.includes(target.value)) { item.id=target.value; d.pending={}; persist(); render(); }
    return;
  }
  capturePending(target);
});
document.addEventListener('keydown', event=>{
  if (!modalName) return;
  if (event.key==='Escape') { closeModal(); return; }
  if (event.key==='Tab') {
    const focusable=[...document.querySelectorAll('.modal button:not([disabled]),.modal input:not([disabled]),.modal select:not([disabled]),.modal a[href]')]
      .filter(el=>el.getClientRects().length);
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement===focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
    else if (!event.shiftKey && document.activeElement===focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
  }
});
document.addEventListener('visibilitychange',()=>{
  if (document.visibilityState==='visible') { tickTimer(); wUpdateBadge(); if (view==='today'||view==='plan') render(); }
  else if (state.draft) persist();
});
async function initialize() {
  try {
    await openDB();
    const saved=await readState();
    if (saved) state=normalizeState(saved);
  } catch (_) { db=null; }
  render(); tickTimer(); wUpdateBadge();
  setInterval(tickTimer,250);
  if ('serviceWorker' in navigator && location.protocol!=='file:') {
    try { const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}); registration.update().catch(()=>{}); }
    catch (_) { toast('Offline-Modus konnte noch nicht eingerichtet werden. Bitte online neu öffnen.'); }
  }
}
initialize();

