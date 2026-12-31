'use strict';

const COACH_GEAR = [
  ['bar','Klimmzugstange'],['dumbbells','Hanteln'],['bands','Widerstandsbänder'],
  ['anchor','Geeigneter Band-Anker'],['treadmill','Laufband'],['rower','Rudergerät']
];
function normalizeCoach(raw={}) {
  const p=raw?.profile;
  let profile=null;
  if (p && Number.isFinite(Number(p.age)) && Number(p.age)>=18 && Number(p.age)<=100 &&
      Number(p.height)>=120 && Number(p.height)<=230 && Number(p.weight)>=35 && Number(p.weight)<=250) {
    const optional=(x,min,max)=>x!==null&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max?Number(x):null;
    const gear=Object.fromEntries(COACH_GEAR.map(([key])=>[key,p.gear?.[key]===true]));
    if (!gear.bands) gear.anchor=false;
    profile={age:Number(p.age),height:Number(p.height),weight:Number(p.weight),
      minutes:[20,25,30].includes(Number(p.minutes))?Number(p.minutes):20,
      level:p.level==='trained'?'trained':'beginner',pullMax:optional(p.pullMax,0,50),
      pushMax:optional(p.pushMax,0,100),maxLoad:optional(p.maxLoad,0.5,100),
      loadStep:optional(p.loadStep,0.25,10)||0.5,gear};
  }
  const checks=Array.isArray(raw?.checks)?raw.checks.filter(x=>x&&validDate(x.date)&&['good','tired','pain'].includes(x.state))
    .slice(-366).map(x=>({date:x.date,state:x.state})):[];
  const preferences={};
  if (raw?.preferences && typeof raw.preferences==='object') for (const [base,id] of Object.entries(raw.preferences)) {
    if (coachPreferenceAllowed(base,id) && base!==id) preferences[base]=id;
  }
  return {profile,checks,preferences};
}
function coachPreferenceAllowed(base,id) {
  return typeof base==='string' && typeof id==='string' && Object.hasOwn(FORM_EXERCISES,base) &&
    (base===id || FORM_EXERCISES[base].alternatives.includes(id));
}
function coachRemember(base,id) {
  if (!CP() || !coachPreferenceAllowed(base,id) || !coachCanUse(id)) return;
  state.coach.preferences ||= {};
  if (base===id) delete state.coach.preferences[base]; else state.coach.preferences[base]=id;
  persist(); render(); toast('Übungspräferenz gespeichert.');
}
const CP=()=>state.coach?.profile||null;
function coachReadiness(date=localDate()) {
  return state.coach?.checks?.find(x=>x.date===date)?.state||null;
}
function coachPick(base,p=CP()) {
  if (!p) return base;
  const g=p.gear, band=g.bands&&g.anchor;
  const choices={
    pull:g.bar&&(p.pullMax===null||p.pullMax>=4)?['pull',...(band?['bandPull']:[]),...(g.dumbbells?['row']:[]) ]:
      [...(band?['bandPull']:[]),...(g.dumbbells?['row']:[]),'proneW'],
    row:g.dumbbells?['row',...(band?['bandRow']:[])]:[...(band?['bandRow']:[]),'proneW'],
    floor:g.dumbbells?['floor']:(p.pushMax!==null&&p.pushMax<4?['wallPush']:p.pushMax!==null&&p.pushMax<8?['incline']:['push']),
    squat:g.dumbbells?['squat']:['bodySquat'],
    hinge:g.dumbbells?['hinge']:['bridge'],
    shoulder:g.dumbbells?['shoulder']:g.bands?['bandShoulder']:['wallPush'],
    lateral:g.dumbbells?['lateral']:g.bands?['bandLateral']:['wallPush'],
    bandPull:band?['bandPull']:g.bar?['pull']:g.dumbbells?['row']:['proneW'],
    bandRow:band?['bandRow']:g.dumbbells?['row']:['proneW'],
    bandShoulder:g.bands?['bandShoulder']:g.dumbbells?['shoulder']:['wallPush'],
    lunge:['lunge'],push:p.pushMax!==null&&p.pushMax<4?['wallPush']:p.pushMax!==null&&p.pushMax<8?['incline']:['push'],incline:['incline'],plank:['plank'],deadBug:['deadBug'],
    reverse:['reverse'],bridge:['bridge'],bodySquat:['bodySquat'],proneW:['proneW'],wallPush:['wallPush'],pike:['pike']
  };
  return (choices[base]||[base])[0];
}
// Stable templates preserve the exact prescription in each saved session.
const COACH_PLANS={
  A:{core:[['pull',3],['push',2],['squat',2],['lateral',2],['plank',2]],extra:[['shoulder',2]]},
  B:{core:[['row',3],['floor',2],['hinge',2],['shoulder',2],['deadBug',2]],extra:[['lunge',2]]},
  C:{core:[['pull',3],['floor',2],['squat',2],['lateral',2],['reverse',2]],extra:[['row',2]]}
};
function coachPlanItems(plan,short=false,extended=false) {
  const p=COACH_PLANS[plan];
  if (short) return [p.core[0],p.core[1],p.core[2],p.core.at(-1)].map(([id,n],i)=>[id,i===3?1:Math.min(n,2)]);
  return [...p.core,...(extended?p.extra:[])];
}
function coachCanUse(id) {
  const p=CP(); if (!p) return true;
  const g=p.gear;
  if (id==='pull') return g.bar;
  if (['bandPull','bandRow'].includes(id)) return g.bands&&g.anchor;
  if (['bandShoulder','bandLateral'].includes(id)) return g.bands;
  if (['row','floor','squat','shoulder','hinge','lateral'].includes(id)) return g.dumbbells;
  return true;
}
function coachBodyWeight() {
  const latest=(state.wellness?.measures||[]).filter(x=>x.weight!==null&&x.date<=localDate())
    .slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).at(0);
  return latest?.weight||CP()?.weight||null;
}
function coachLoadContext(id) {
  if (!CP()) return '';
  const kg=coachBodyWeight();
  if (id==='pull' && kg) return 'Körpergewicht als Ausgangslast '+kg.toLocaleString('de-DE')+' kg. Zusatzgewicht und Bandhilfe getrennt erfassen.';
  if (['squat','bodySquat','hinge','bridge'].includes(id)) return 'Stand und Tiefe an deine Proportionen anpassen. Bleibe stabil und schmerzfrei.';
  if (['push','incline','wallPush','floor'].includes(id)) return 'Wähle die Variante so, dass die letzten Wiederholungen sauber bleiben.';
  return '';
}
function coachStrengthHistory() {
  return state.sessions.filter(s=>!s.preview&&s.complete&&s.kind==='strength'&&s.date<=localDate())
    .sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated);
}
function coachPainRecently(id,date=localDate()) {
  return state.sessions.some(s=>!s.preview&&s.kind==='strength'&&dayDiff(date,s.date)>=0&&dayDiff(date,s.date)<=7&&
    s.items.some(i=>i.id===id&&i.sets.some(t=>t.effort==='pain')));
}
function coachPrescription(plan,short=false,extended=false,date=localDate()) {
  const p=CP(), base=p?coachPlanItems(plan,short,extended):plannedItems(plan,short,extended);
  if (!p) return base.map(([id,n])=>({baseId:id,id,setsTarget:n}));
  const history=coachStrengthHistory(), ready=coachReadiness(date);
  const recentPain=state.sessions.some(s=>!s.preview&&s.kind==='strength'&&dayDiff(date,s.date)>=0&&dayDiff(date,s.date)<=7&&
    s.items.some(i=>i.sets.some(t=>t.effort==='pain')));
  const familiar=p.level==='trained' && history.length>=2 && !recentPain;
  return base.map(([baseId,n],i)=>{
    const preferred=state.coach?.preferences?.[baseId];
    const first=preferred&&coachPreferenceAllowed(baseId,preferred)&&coachCanUse(preferred)?preferred:coachPick(baseId,p);
    const id=coachPainRecently(first,date)?
      [first,baseId,...FORM_EXERCISES[baseId].alternatives].find(x=>coachCanUse(x)&&!coachPainRecently(x,date))||first:first;
    const earned=history.length>=2&&!recentPain&&history.slice(0,2).every(s=>!(s.sessionEffort>=9)&&
      s.items.every(it=>it.sets.every(t=>t.effort==='reserve')));
    let setsTarget=(p.minutes>=25 && i===0 && (familiar||earned))?n:Math.min(n,2);
    if (ready==='tired') setsTarget=Math.min(setsTarget,2);
    return {baseId,id,setsTarget};
  });
}
function coachCardioPlan(date=localDate()) {
  const p=CP(), ready=coachReadiness(date);
  let equipment=p&&!p.gear.treadmill?(p.gear.rower?'Rudergerät':'Gehen/Laufen'):'Laufband';
  if (!p) return {minutes:20,equipment,message:''};
  const all=state.sessions.filter(s=>!s.preview&&s.complete&&s.kind==='cardio'&&s.date<date)
    .sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated);
  const allowed=['Gehen/Laufen',...(p.gear.treadmill?['Laufband']:[]),...(p.gear.rower?['Rudergerät']:[])];
  if (all[0]&&allowed.includes(all[0].equipment)) equipment=all[0].equipment;
  if (ready==='tired') return {minutes:10,equipment,message:'Heute locker bewegen oder pausieren.'};
  const history=all.filter(s=>s.equipment===equipment), last=history[0];
  const base=last?Math.min(p.minutes,Math.max(10,last.minutes)):Math.min(20,p.minutes);
  if (last?.movementEffort==='hard')
    return {minutes:Math.max(10,base-5),equipment,message:'Zuletzt anstrengend. Heute kürzer und locker beginnen.'};
  if (history.length>=2&&history.slice(0,2).every(s=>s.movementEffort==='easy'&&s.minutes===base)&&base<p.minutes)
    return {minutes:Math.min(p.minutes,base+5),equipment,message:'Zwei lockere Einheiten zuletzt. Bei guter Erholung kannst du bis zu 5 Minuten ergänzen.'};
  return {minutes:base,equipment,message:last?'Orientierung an deiner letzten Einheit. Tempo so wählen, dass du noch sprechen kannst.':'Beginne locker. Du solltest währenddessen noch sprechen können.'};
}
function coachStoredPrescription(items) { return items.map(x=>[x.baseId,x.setsTarget]); }
function coachRestorePrescription(raw,expected) {
  if (!Array.isArray(raw)||raw.length!==expected.length) return expected;
  return expected.map(([id,n],i)=>{
    const row=raw[i];
    if (!Array.isArray(row)||row[0]!==id||!Number.isInteger(row[1])||row[1]<1||row[1]>n) throw new Error('Ungültiger Trainingsumfang');
    return [id,row[1]];
  });
}
function coachSuggestion(item,draft) {
  const p=CP(), ex=FORM_EXERCISES[item.id], history=coachStrengthHistory().filter(s=>s.id!==draft.id);
  const samples=history.map(s=>s.items.find(i=>i.id===item.id&&i.sets.length)).filter(Boolean);
  const result={value:ex.target[0],load:'',band:'',effort:'unknown',message:'Beginne kontrolliert am unteren Ende. Wähle eine Belastung mit etwa 2 Wiederholungen Reserve.'};
  const painFlag=state.sessions.some(s=>!s.preview&&s.kind==='strength'&&dayDiff(localDate(),s.date)>=0&&dayDiff(localDate(),s.date)<=7&&
    s.items.some(i=>i.id===item.id&&i.sets.some(t=>t.effort==='pain')));
  if (painFlag) {
    result.message='Für diese Übung wurde zuletzt Schmerz gemeldet. Bei anhaltenden Beschwerden pausieren und fachlich abklären.';
    return result;
  }
  if (!samples.length) {
    const max=item.id==='pull'?p.pullMax:item.id==='push'?p.pushMax:null;
    if (max!==null) result.value=clamp(Math.floor(max*.6),ex.target[0],ex.target[1]);
    return result;
  }
  const last=samples[0], t=last.sets.at(-1);
  const recentPain=state.sessions.some(s=>!s.preview&&s.kind==='strength'&&dayDiff(localDate(),s.date)>=0&&dayDiff(localDate(),s.date)<=7&&
    s.items.some(i=>i.id===item.id&&i.sets.some(t=>t.effort==='pain')));
  const pain=recentPain||last.sets.some(s=>s.effort==='pain');
  result.value=clamp(t.value,ex.target[0],ex.target[1]); result.load=t.load||''; result.band=t.band||'';
  result.message='Zuletzt: '+last.sets.map(s=>s.value).join(' / ')+(ex.mode==='seconds'?' s':' Wdh.')+'.';
  if (pain) { result.load=''; result.band=''; result.message+=' Bei Schmerzmeldung Übung pausieren und Ursache klären.'; return result; }
  if (coachReadiness()==='tired'||coachReadiness()==='pain') {
    result.message+=' Heute leichter beginnen und bei Bedarf kürzen.'; return result;
  }
  const meets=s=>s.sets.length>=item.setsTarget&&s.sets.every(x=>x.effort==='reserve'&&x.value>=ex.target[1]&&
    (x.load||'')===(t.load||'')&&(x.band||'')===(t.band||''));
  const previousSession=history.find(s=>s.items.some(i=>i.id===item.id&&i.sets.length));
  if (previousSession?.sessionEffort>=9) {
    result.message+=' Die letzte Einheit war sehr anstrengend. Belastung zunächst beibehalten oder reduzieren.'; return result;
  }
  const kg=coachBodyWeight();
  if (['pull','push','incline','wallPush'].includes(item.id)&&kg&&previousSession?.bodyWeight&&
      Math.abs(kg-previousSession.bodyWeight)/previousSession.bodyWeight>=.02) {
    result.message+=' Dein Körpergewicht hat sich verändert. Behalte zunächst eine gut kontrollierbare Belastung bei.';
    return result;
  }
  const ready=samples.length>=2&&samples.slice(0,2).every(meets);
  if (ready) {
    if (Number(t.load)>0 && p.maxLoad!==null) {
      const next=Math.round((Number(t.load)+p.loadStep)*100)/100;
      if (next<=p.maxLoad) {
        result.load=String(next); result.value=ex.target[0];
        result.message+=' Zweimal oben mit Reserve. Vorschlag für die nächste verfügbare Hantelstufe.';
        return result;
      }
    }
    if (t.band || ex.equipment==='band') {
      result.value=ex.target[0]; result.message+=' Zweimal oben mit Reserve. Bei Bedarf ein etwas stärkeres Band wählen.'; return result;
    }
    if (!t.load) {
      result.value=ex.target[1]+1; result.message+=' Zweimal oben mit Reserve. Eine zusätzliche Wiederholung oder Sekunde ist möglich.'; return result;
    }
    result.message+=' Obergrenze stabil. Prüfe, ob eine kleine Gewichtssteigerung verfügbar ist.'; return result;
  }
  if (last.sets.every(x=>x.effort==='reserve') && result.value<ex.target[1]) {
    result.value++; result.message+=' Bei guter Technik eine Wiederholung oder Sekunde mehr versuchen.';
  } else result.message+=' Belastung zunächst beibehalten.';
  return result;
}
function coachReason() {
  const p=CP(); if (!p) return 'Richte dein Profil ein, damit Form Übungen und Umfang anpasst.';
  const gear=COACH_GEAR.filter(([k])=>p.gear[k]).map(([,label])=>label).join(', ')||'Körpergewicht';
  return `${p.height} cm · ${coachBodyWeight().toLocaleString('de-DE')} kg · ${p.minutes} Min. · ${gear}.`;
}
function coachCard() {
  const p=CP(), ready=coachReadiness();
  return `<section class="coach-panel">
    <div class="coach-panel-top"><span class="coach-kicker">FORM COACH</span><span class="coach-status"><i></i> Lokal</span></div>
    <h2>${p?'Dein Training passt sich an':'Dein persönlicher Trainingsplan'}</h2>
    <p class="subtle">${esc(coachReason())}</p>
    <button class="text-button" data-action="nav" data-view="coach">${p?'Profil und Anpassung':'Profil einrichten'} ${icon('right')}</button>
    ${p?`<div class="readiness"><p class="field-label">Wie erholt fühlst du dich heute?</p>
      <div class="readiness-options">${[['good','Gut'],['tired','Müde'],['pain','Schmerzen']].map(([key,label])=>
        `<button type="button" class="ready-option ${ready===key?'selected':''}" data-coach-action="check" data-value="${key}" aria-pressed="${ready===key}">${label}</button>`).join('')}</div>
      ${ready==='pain'?'<p class="notice">Bei Schmerzen kein belastendes Training starten. Bei anhaltenden oder starken Beschwerden ärztlich abklären.</p>':ready==='tired'?'<p class="subtle">Heute wird der Umfang reduziert. Erholung ist ebenfalls sinnvoll.</p>':''}</div>`:''}
  </section>`;
}
function coachPreferencesCard() {
  const entries=Object.entries(state.coach?.preferences||{}).filter(([base,id])=>coachPreferenceAllowed(base,id));
  return `<section class="card stack"><h2>Bevorzugte Übungen</h2>
    <p class="subtle">Wähle im Training eine Alternative und tippe auf „Als Standard merken“. Form nutzt sie für künftige Pläne, sofern dein Equipment passt.</p>
    ${entries.length?entries.map(([base,id])=>`<div class="w-entry"><span><strong>${esc(FORM_EXERCISES[base].name)}</strong><small>Bevorzugt: ${esc(FORM_EXERCISES[id].name)}</small></span>
      <button class="text-button" data-coach-action="forget" data-value="${esc(base)}">Zurücksetzen</button></div>`).join(''):'<p class="subtle">Noch keine Alternativen gemerkt.</p>'}
  </section>`;
}
function renderCoach() {
  const p=CP(), g=p?.gear||{}, minutes=p?.minutes||20;
  const field=(label,name,value,min,max,step='1',required=false)=>`<label class="field">${esc(label)}
    <input name="${name}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${esc(value??'')}" ${required?'required':''}></label>`;
  shell(`${heading('Dein Trainingsprofil','Form Coach')}<div class="stack coach-page">
    <section class="card stack"><p class="subtle">Deine Angaben bleiben im lokalen Form-Speicher. Die Anpassung verwendet feste Trainingsregeln und deine Einträge. Sie ersetzt keine medizinische oder persönliche Betreuung.</p>
      <form class="stack" id="coach-profile-form" data-coach-form="profile">
        <h2>Dein Ausgangspunkt</h2>
        <div class="grid-two">${field('Alter','age',p?.age,18,100,'1',true)}${field('Größe (cm)','height',p?.height,120,230,'1',true)}</div>
        <div class="grid-two">${field('Gewicht (kg)','weight',p?.weight,35,250,'.1',true)}
          <label class="field">Trainingserfahrung<select name="level"><option value="beginner">Anfänger bis Mittelstufe</option><option value="trained" ${p?.level==='trained'?'selected':''}>Regelmäßig trainiert</option></select></label></div>
        <div class="grid-two">${field('Klimmzüge am Stück (optional)','pullMax',p?.pullMax,0,50)}
          ${field('Liegestütze am Stück (optional)','pushMax',p?.pushMax,0,100)}</div>
        <label class="field">Zeit pro Training<select name="minutes">${[20,25,30].map(n=>`<option value="${n}" ${minutes===n?'selected':''}>${n} Minuten</option>`).join('')}</select></label>
        <h2>Equipment</h2>
        <div class="coach-gear">${COACH_GEAR.map(([key,label])=>`<label><input type="checkbox" name="gear-${key}" ${g[key]?'checked':''}>${esc(label)}</label>`).join('')}</div>
        <div class="grid-two">${field('Max. kg je Hantel (optional)','maxLoad',p?.maxLoad,.5,100,'.25')}
          ${field('Kleinster Schritt (kg)','loadStep',p?.loadStep||.5,.25,10,'.25',true)}</div>
        <p class="subtle">Schätze deine Wiederholungen. Ein Maximaltest ist nicht nötig. Ein Band-Anker ist nur ein geeigneter, stabiler Befestigungspunkt.</p>
        <button class="primary">Profil speichern</button>
      </form>
    </section>
    ${p?coachPreferencesCard():''}
    <section class="card stack"><h2>So passt Form an</h2>
      <p class="subtle">Die drei Krafttage bleiben über die Woche verteilt. Rücken, Brust und Schultern erhalten gezielte Übungen, Beine und Rumpf bleiben dabei. Form wählt verfügbare Übungen, begrenzt den Einstieg und schlägt Steigerungen anhand deiner Sätze und Reserve vor. Bei Müdigkeit bleibt der Umfang kleiner. Nach einer Schmerzmeldung kann Form eine verfügbare Alternative wählen. Anhaltende Beschwerden fachlich abklären.</p>
      <p class="subtle">Dein letztes eingetragenes Körpergewicht wird für Klimmzüge und relative Belastungsänderungen berücksichtigt. Größe dient als Orientierung für die Übungsausführung. Daraus allein lassen sich keine sicheren Hantelgewichte oder die richtige Bewegungstiefe ableiten. Passe Bewegungsumfang und Last an deine Technik an.</p>
      <p class="subtle">Änderungen wirken auf neue Einheiten und den Wochenplan. Gespeicherte Einheiten und ein bereits begonnener Entwurf bleiben erhalten. Ernährungsziele stellst du unter „Essen“ separat ein.</p>
      ${p?`<div class="w-highlight"><strong>Dein Profil</strong><p>${esc(coachReason())}</p></div>`:''}
      <button class="secondary" data-action="nav" data-view="plan">Zum Wochenplan</button>
    </section>
  </div>`);
}
document.addEventListener('click',event=>{
  const b=event.target.closest('[data-coach-action]'); if (!b) return;
  if (b.dataset.coachAction==='forget'&&CP()) {
    delete state.coach.preferences[b.dataset.value]; persist(); render(); toast('Standard wiederhergestellt.'); return;
  }
  if (b.dataset.coachAction==='check'&&CP()&&['good','tired','pain'].includes(b.dataset.value)) {
    const date=localDate(); state.coach.checks=state.coach.checks.filter(x=>x.date!==date);
    state.coach.checks.push({date,state:b.dataset.value}); persist(); render(); toast('Tagesform gespeichert.');
  }
});
document.addEventListener('submit',event=>{
  const form=event.target; if (form.dataset.coachForm!=='profile') return;
  event.preventDefault();
  const data=new FormData(form), val=k=>data.get(k), num=k=>val(k)===''||val(k)===null?null:Number(val(k));
  const gear=Object.fromEntries(COACH_GEAR.map(([key])=>[key,data.has('gear-'+key)]));
  const candidate={age:num('age'),height:num('height'),weight:num('weight'),minutes:num('minutes'),
    level:val('level'),pullMax:num('pullMax'),pushMax:num('pushMax'),maxLoad:num('maxLoad'),loadStep:num('loadStep'),gear};
  const clean=normalizeCoach({profile:candidate}).profile;
  if (!clean || (gear.anchor&&!gear.bands)) { toast('Bitte prüfe deine Angaben und das Equipment.'); return; }
  state.coach.profile=clean; persist(); navigate('plan'); toast('Trainingsprofil gespeichert.');
});
