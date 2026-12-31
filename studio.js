'use strict';

const STUDIO_GROUPS=['Rücken','Brust','Schultern','Beine','Rumpf'];
const STUDIO_MUSCLES={
  pull:'Rücken',bandPull:'Rücken',row:'Rücken',bandRow:'Rücken',proneW:'Rücken',
  push:'Brust',incline:'Brust',wallPush:'Brust',floor:'Brust',
  shoulder:'Schultern',bandShoulder:'Schultern',lateral:'Schultern',bandLateral:'Schultern',pike:'Schultern',
  squat:'Beine',bodySquat:'Beine',hinge:'Beine',bridge:'Beine',lunge:'Beine',
  plank:'Rumpf',deadBug:'Rumpf',reverse:'Rumpf'
};
function studioSchedule(raw) {
  const clean={};
  if (!raw||typeof raw!=='object'||Array.isArray(raw)) return clean;
  for (const [start,order] of Object.entries(raw)) {
    if (!validDate(start)||start<START||dayDiff(start,START)%7!==0||
        !Array.isArray(order)||order.length!==7||new Set(order).size!==7||
        !order.every(n=>Number.isInteger(n)&&n>=0&&n<7)) continue;
    if (order.some((n,i)=>n!==i)) clean[start]=order.slice();
  }
  return clean;
}
function studioDateLocked(date) {
  return state.sessions.some(s=>!s.preview&&s.date===date) || !!(state.draft&&!state.draft.preview&&state.draft.date===date);
}
function studioSwapDates(date) {
  if (!validDate(date)||date<effectiveToday()||date<START||studioDateLocked(date)) return [];
  const start=cycleStart(date);
  return Array.from({length:7},(_,i)=>addDays(start,i))
    .filter(d=>d!==date&&d>=effectiveToday()&&!studioDateLocked(d));
}
function studioSwapOrder(date,other) {
  if (!studioSwapDates(date).includes(other)) return null;
  const start=cycleStart(date), order=(state.schedule?.[start]||[0,1,2,3,4,5,6]).slice();
  const a=dayDiff(date,start), b=dayDiff(other,start);
  [order[a],order[b]]=[order[b],order[a]];
  return {start,order,schedule:{...state.schedule,[start]:order}};
}
function studioAdjacentStrength(date,other) {
  const swap=studioSwapOrder(date,other); if (!swap) return false;
  return [date,other].some(d=>dayInfo(d,swap.schedule)?.kind==='strength'&&
    [-1,1].some(n=>dayInfo(addDays(d,n),swap.schedule)?.kind==='strength'));
}
function studioSwapCard(date) {
  const dates=studioSwapDates(date); if (!dates.length) return '';
  return `<section class="card stack studio-swap"><details><summary>Trainingstag tauschen</summary>
    <p class="subtle">Tausche diesen Tag mit einem noch freien Tag derselben Woche. Gespeicherte Einheiten bleiben unverändert.</p>
    <form class="stack" data-studio-form="swap"><input type="hidden" name="date" value="${esc(date)}">
      <label class="field">Tauschen mit<select name="other" required>
      ${dates.map(d=>`<option value="${d}">${esc(formatDate(d,{weekday:'short',day:'numeric',month:'short'}))} · ${esc(dayName(dayInfo(d)))}${studioAdjacentStrength(date,d)?' · Krafttage benachbart':''}</option>`).join('')}
      </select></label>
      <p class="subtle">Lass zwischen Krafttagen nach Möglichkeit Zeit zur Erholung.</p>
      <button class="secondary">Tage tauschen</button>
    </form></details></section>`;
}
function studioSwap(date,other) {
  const swap=studioSwapOrder(date,other); if (!swap) return false;
  state.schedule=studioSchedule(swap.schedule); persist(); render();
  toast('Trainingstage getauscht.'); return true;
}
function studioWeekVolume(start=cycleStart(effectiveToday())) {
  const end=addDays(start,6);
  const count=(from,to)=>{
    const groups=Object.fromEntries(STUDIO_GROUPS.map(g=>[g,0]));
    for (const s of state.sessions) {
      if (s.preview||s.kind!=='strength'||s.date<from||s.date>to) continue;
      for (const item of s.items) {
        const group=STUDIO_MUSCLES[item.id];
        if (group) groups[group]+=item.sets.filter(t=>t.effort!=='pain').length;
      }
    }
    return groups;
  };
  return {start,end,current:count(start,end),previous:count(addDays(start,-7),addDays(start,-1))};
}
function studioVolumeCard() {
  const v=studioWeekVolume(), max=Math.max(1,...Object.values(v.current));
  return `<section class="card stack"><div class="card-heading"><h2>Training nach Muskelgruppe</h2><span class="pill">Woche</span></div>
    <p class="subtle">${esc(formatDate(v.start,{day:'numeric',month:'short'}))} – ${esc(formatDate(v.end,{day:'numeric',month:'short'}))} · Gespeicherte Sätze nach Hauptmuskelgruppe.</p>
    <div class="studio-volume">${STUDIO_GROUPS.map(g=>{
      const n=v.current[g], prev=v.previous[g], delta=n-prev;
      return `<div class="studio-volume-row"><div><strong>${g}</strong><span>${n} Sätze <small>· Vorwoche ${prev}${delta>0?' · +'+delta:delta<0?' · '+delta:''}</small></span></div>
      <div class="w-track"><i style="width:${n/max*100}%"></i></div></div>`;
    }).join('')}</div>
    <p class="subtle">Jeder Satz zählt einmal zur Hauptgruppe. Mittrainierte Muskeln werden nicht zusätzlich gezählt.</p></section>`;
}
let studioExerciseId='', studioMetric='value';
function studioExercisePoints(id,metric='value') {
  return state.sessions.filter(s=>!s.preview&&s.kind==='strength'&&s.date<=localDate())
    .sort((a,b)=>a.date.localeCompare(b.date)||a.updated-b.updated)
    .flatMap(s=>{
      const sets=s.items.filter(i=>i.id===id).flatMap(i=>i.sets).filter(t=>t.effort!=='pain');
      const values=sets.map(t=>metric==='load'?Number(t.load)||0:t.value).filter(n=>n>0);
      return values.length?[{date:s.date,value:Math.max(...values)}]:[];
    });
}
function studioExerciseCard() {
  const ids=[...new Set(state.sessions.filter(s=>!s.preview&&s.kind==='strength').flatMap(s=>s.items.filter(i=>i.sets.length).map(i=>i.id)))];
  if (!ids.length) return `<section class="card stack"><h2>Übungsverlauf</h2><p class="empty">Nach deinen ersten Kraftsätzen kannst du jede Übung einzeln verfolgen.</p></section>`;
  if (!ids.includes(studioExerciseId)) studioExerciseId=ids[0];
  const ex=FORM_EXERCISES[studioExerciseId], points=studioExercisePoints(studioExerciseId,studioMetric);
  const unit=studioMetric==='load'?'kg':ex.mode==='seconds'?'s':'Wdh.';
  return `<section class="card stack"><h2>Übungsverlauf</h2>
    <label class="field">Übung<select data-studio-change="exercise">${ids.map(id=>`<option value="${id}" ${id===studioExerciseId?'selected':''}>${esc(FORM_EXERCISES[id].name)}</option>`).join('')}</select></label>
    <label class="field">Messwert<select data-studio-change="metric">
      <option value="value" ${studioMetric==='value'?'selected':''}>${ex.mode==='seconds'?'Dauer':'Wiederholungen'}</option>
      <option value="load" ${studioMetric==='load'?'selected':''}>Gewicht</option></select></label>
    ${points.length?`<p class="metric-value">${wFmt(Math.max(...points.map(p=>p.value)),1)} ${unit}</p>`:''}
    ${wChart(points,unit)}
    <p class="subtle">Höchster Wert je Einheit. Vergleiche Wiederholungen bei ähnlichem Gewicht und gleicher Bandhilfe.</p></section>`;
}
function studioPrevious(item,draft) {
  const last=state.sessions.filter(s=>!s.preview&&s.kind==='strength'&&s.id!==draft.id&&s.date<=draft.date&&s.complete)
    .sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated)
    .find(s=>s.items.some(i=>i.id===item.id&&i.sets.length));
  return last?{date:last.date,sets:last.items.find(i=>i.id===item.id&&i.sets.length).sets}:null;
}
function studioSetTemplate(item,draft) {
  return item.sets.at(-1)||studioPrevious(item,draft)?.sets.at(Math.min(item.sets.length,(studioPrevious(item,draft)?.sets.length||1)-1))||null;
}
function studioPreviousCard(item,draft) {
  const prior=studioPrevious(item,draft), template=studioSetTemplate(item,draft);
  if (!prior&&!template) return '';
  const ex=FORM_EXERCISES[item.id], unit=ex.mode==='seconds'?'s':'Wdh.';
  return `<div class="studio-previous">
    ${prior?`<p><strong>Letzte Einheit</strong> · ${esc(formatDate(prior.date,{day:'numeric',month:'short'}))}</p>
      <p class="subtle">${prior.sets.map(t=>esc(t.value)+' '+unit+(t.load?' · '+esc(t.load)+' kg':'')+(t.band?' · '+esc(t.band):'')).join(' / ')}</p>`:''}
    ${template&&item.sets.length<item.setsTarget?`<button type="button" class="text-button" data-action="copy-set">Satzwerte als Vorlage übernehmen ${icon('right')}</button>`:''}</div>`;
}
function studioCopySet() {
  const d=state.draft; if (!d||d.kind!=='strength') return;
  const item=d.items[d.index], t=studioSetTemplate(item,d);
  if (!t||item.sets.length>=item.setsTarget) return;
  d.pending={value:String(t.value),load:t.load||'',band:t.band||'',effort:'unknown'};
  persist(); render(); toast('Vorlage übernommen. Bitte vor dem Speichern prüfen.');
}

document.addEventListener('change',event=>{
  const target=event.target, change=target.dataset.studioChange;
  if (change==='exercise') { studioExerciseId=target.value; render(); }
  if (change==='metric'&&['value','load'].includes(target.value)) { studioMetric=target.value; render(); }
});
