'use strict';

// Approximate values per 100 g of prepared food. Portions can be adjusted.
const FOOD = [
 ['Haferflocken',370,13,80],['Porridge mit Milch',90,4,300],['Skyr natur',63,11,250],
 ['Magerquark',67,12,250],['Joghurt natur',65,4,200],['Rührei',150,12,150],
 ['Gekochte Eier',145,13,120],['Vollkornbrot',220,8,100],['Banane',89,1,120],
 ['Apfel',52,0.3,150],['Beeren',45,1,150],['Nüsse',620,20,30],
 ['Reis gekocht',130,2.7,200],['Nudeln gekocht',150,5,220],['Kartoffeln gekocht',80,2,250],
 ['Hähnchen mit Reis',155,13,350],['Nudeln mit Tomatensoße',130,4,350],
 ['Pasta mit Hähnchen',165,11,350],['Chili con Carne',125,9,350],
 ['Chili sin Carne',105,5,350],['Linsensuppe',90,5,400],['Kartoffelsuppe',75,3,400],
 ['Lachs mit Kartoffeln',145,10,350],['Fisch mit Gemüse',110,12,350],
 ['Tofu mit Gemüse',115,9,350],['Curry mit Reis',140,6,350],
 ['Bolognese mit Nudeln',155,8,350],['Döner',190,10,350],['Pizza Margherita',240,10,300],
 ['Burger',250,13,250],['Gemüsepizza',220,8,300],['Wrap mit Hähnchen',175,11,250],
 ['Wrap mit Bohnen',155,7,250],['Reis mit Gemüse',125,3,350],['Bowl mit Quinoa',130,5,350],
 ['Salat mit Thunfisch',115,10,300],['Salat mit Feta',135,5,300],
 ['Brot mit Käse',260,12,150],['Brot mit Hummus',225,8,150],['Pfannkuchen',200,6,200],
 ['Proteinshake mit Milch',85,10,300],['Milch',48,3.4,250],['Apfelsaft',46,0.1,250],
 ['Burrito',180,8,300],['Lasagne',155,8,350],['Couscous mit Gemüse',120,4,350],
 ['Kartoffeln mit Quark',105,6,350],['Omelett mit Gemüse',140,10,200]
].map(([name,kcal,protein,portion],i)=>({id:'food-'+i,name,kcal,protein,portion}));
const W_DEFAULTS = {kcal:2300,protein:95,water:2000,strength:3,active:5};
function wNum(x,min,max,fallback) {
  const n=Number(x); return x!==null && x!=='' && Number.isFinite(n) && n>=min && n<=max ? n : fallback;
}
function wText(x,n=80) { return typeof x==='string'?x.trim().slice(0,n):''; }
function wArray(x,max) { return Array.isArray(x)?x.slice(0,max):[]; }
function wId(x) { return wText(x,100) || uid(); }
function normalizeWellness(raw={}) {
  if (!raw || typeof raw!=='object') raw={};
  const t=raw.targets||{};
  const targets={kcal:wNum(t.kcal,1000,6000,2300),protein:wNum(t.protein,30,250,95),
    water:wNum(t.water,500,5000,2000),strength:wNum(t.strength,1,7,3),active:wNum(t.active,1,7,5)};
  const custom=wArray(raw.custom,200).filter(x=>x&&wText(x.name)).map(x=>({
    id:wId(x.id),name:wText(x.name),kcal:wNum(x.kcal,0,10000,0),protein:wNum(x.protein,0,500,0),portion:wNum(x.portion,1,3000,100)}));
  const meals=wArray(raw.meals,30000).filter(x=>x&&validDate(x.date)&&wText(x.name)).map(x=>({
    id:wId(x.id),date:x.date,name:wText(x.name),grams:wNum(x.grams,1,3000,100),
    kcal:wNum(x.kcal,0,300000,0),protein:wNum(x.protein,0,1500,0)}));
  const water=wArray(raw.water,15000).filter(x=>x&&validDate(x.date)).map(x=>({
    date:x.date,ml:wNum(x.ml,0,15000,0)}));
  const measures=wArray(raw.measures,5000).filter(x=>x&&validDate(x.date)).map(x=>({
    id:wId(x.id),date:x.date,weight:wNum(x.weight,20,350,null),waist:wNum(x.waist,30,250,null)}))
    .filter(x=>x.weight!==null||x.waist!==null);
  const photos=wArray(raw.photos,30).filter(x=>x&&validDate(x.date)&&typeof x.image==='string'&&
    x.image.length<1500000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.image)).map(x=>({
      id:wId(x.id),date:x.date,image:x.image}));
  const illness=wArray(raw.illness,500).filter(x=>x&&validDate(x.start)&&(!x.end||validDate(x.end)&&x.end>=x.start))
    .map(x=>({id:wId(x.id),start:x.start,end:x.end||null}));
  return {targets,custom,meals,water,measures,photos,illness,badgeEnabled:raw.badgeEnabled===true,favorites:wArray(raw.favorites,250).map(x=>wText(x,100)).filter(Boolean)};
}
const W = () => state.wellness;
let foodDate='', foodQuery='', foodGrams=100, foodChoice='', foodShowAll=false, progressMetric='weight';
const wFmt = (n,d=0) => Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});
function wFoodList() { return [...FOOD,...W().custom]; }
function wTotals(date) {
  const meals=W().meals.filter(x=>x.date===date);
  return {meals,kcal:meals.reduce((a,x)=>a+x.kcal,0),protein:meals.reduce((a,x)=>a+x.protein,0),
    water:W().water.find(x=>x.date===date)?.ml||0};
}
function wSick(date) { return W().illness.some(x=>x.start<=date&&(!x.end||date<=x.end)); }
function wDays() {
  return new Set(state.sessions.filter(s=>s.complete&&!s.preview&&s.date>=START&&!wSick(s.date)).map(s=>s.date));
}
function wStreak(today=localDate()) {
  const days=wDays(); let cursor=today, count=0, guard=0;
  if (!days.has(cursor) && !wSick(cursor)) cursor=addDays(cursor,-1);
  while (cursor>=START && guard++<20000) {
    if (wSick(cursor)) { cursor=addDays(cursor,-1); continue; }
    if (!days.has(cursor)) break;
    count++; cursor=addDays(cursor,-1);
  }
  return count;
}
function wMilestone() {
  const count=wDays().size, marks=[3,7,14,30,60,100];
  return {count,next:marks.find(n=>n>count)||Math.ceil((count+1)/50)*50,
    earned:marks.filter(n=>n<=count)};
}
function wGo(target,label,ic='right') {
  return `<button class="text-button" data-action="nav" data-view="${target}">${esc(label)} ${icon(ic)}</button>`;
}
function wRing(value,total,center,sub) {
  const f=clamp(value/Math.max(1,total),0,1), c=2*Math.PI*37;
  return `<div class="w-ring"><svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="37" fill="none" stroke="#343a30" stroke-width="8"/><circle cx="45" cy="45" r="37" fill="none" stroke="var(--lime)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c*f} ${c}"/></svg><span><b>${esc(center)}</b><small>${esc(sub)}</small></span></div>`;
}
function wStreakCard() {
  const streak=wStreak(), m=wMilestone(), done=wDays().has(localDate()), sick=wSick(localDate());
  const previous=m.next>100?Math.max(100,m.next-50):([0,3,7,14,30,60,100].filter(n=>n<m.next).at(-1)||0);
  return `<section class="card w-streak"><div class="card-heading"><h2>Deine Serie</h2>${wGo('motivation','Details')}</div>
    <div class="w-streak-body">${wRing(m.count-previous,m.next-previous,streak,'Tage')}<div><strong>${sick?'Erholung hat Vorrang':done?'Heute geschafft!':streak?'Deine Routine wächst':'Dein erster Schritt'}</strong>
    <p class="subtle">${sick?'Krankheit pausiert deine Serie.':`${m.count} Bewegungstage insgesamt. Nächstes Abzeichen bei ${m.next}.`}</p></div></div></section>`;
}
function wTodayFood() {
  const t=wTotals(localDate()), goal=W().targets;
  return `<section class="card stack"><div class="card-heading"><h2>Ernährung heute</h2>${wGo('nutrition','Eintragen')}</div>
    ${wBar('Energie',t.kcal,goal.kcal,'kcal')}${wBar('Protein',t.protein,goal.protein,'g')}${wBar('Wasser',t.water,goal.water,'ml')}</section>`;
}
function wBar(label,value,goal,unit) {
  return `<div class="w-bar"><div><span>${esc(label)}</span><strong>${wFmt(value,1)} / ${wFmt(goal)} ${unit}</strong></div>
    <div class="w-track"><i style="width:${clamp(value/Math.max(goal,1)*100,0,100)}%"></i></div></div>`;
}
function wButton(action,label,id='',cls='secondary') {
  return `<button type="button" class="${cls}" data-w-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
}
function wField(label,name,type,value,min,max,step='1',extra='') {
  return `<label class="field">${esc(label)}<input name="${name}" type="${type}" value="${esc(value??'')}" ${min!==''?`min="${min}"`:''} ${max!==''?`max="${max}"`:''} ${type==='number'?`step="${step}"`:''} ${extra}></label>`;
}
function wFoodResults() {
  const query=foodQuery.toLocaleLowerCase('de-DE');
  const recent=[...W().meals].reverse().map(x=>x.name);
  const rank=f=>W().favorites.includes(f.id)?0:recent.includes(f.name)?1:2;
  const list=wFoodList().filter(f=>f.name.toLocaleLowerCase('de-DE').includes(query))
    .sort((a,b)=>rank(a)-rank(b)||((rank(a)===1)?recent.indexOf(a.name)-recent.indexOf(b.name):0)||a.name.localeCompare(b.name,'de'));
  const visible=query||foodShowAll?list:list.slice(0,8);
  return list.length?visible.map(f=>`<div class="w-food-row"><button type="button" class="w-food-select ${foodChoice===f.id?'selected':''}" data-w-action="choose-food" data-id="${esc(f.id)}">
    <strong>${esc(f.name)}</strong><small>ca. ${wFmt(f.kcal)} kcal · ${wFmt(f.protein,1)} g Protein / 100 g</small></button>
    <button class="icon-button w-fav ${W().favorites.includes(f.id)?'is-fav':''}" type="button" data-w-action="favorite" data-id="${esc(f.id)}" aria-label="Favorit umschalten für ${esc(f.name)}">★</button></div>`).join('')+(!query&&!foodShowAll&&list.length>8?'<button class="text-button" data-w-action="show-all">Alle Gerichte anzeigen</button>':''):'<p class="empty">Kein Gericht gefunden. Du kannst unten ein eigenes Gericht hinzufügen.</p>';
}
function wFoodTip(f) {
  if (f.protein>=8) return 'Tipp: Ergänze nach Geschmack Gemüse oder Obst und bei Bedarf eine Beilage.';
  if (/Nuss|Pizza|Burger|Döner/i.test(f.name)) return 'Tipp: Eine Gemüsebeilage kann die Mahlzeit ergänzen.';
  return 'Tipp: Für mehr Protein passt beispielsweise Skyr, Quark, Tofu oder eine andere Proteinquelle dazu.';
}
function renderNutrition() {
  if (!foodDate) foodDate=localDate();
  const t=wTotals(foodDate), g=W().targets, choice=wFoodList().find(f=>f.id===foodChoice);
  const meals=t.meals.length?t.meals.map(m=>`<div class="w-entry"><div><strong>${esc(m.name)}</strong><small>${wFmt(m.grams)} g · ${wFmt(m.kcal)} kcal · ${wFmt(m.protein,1)} g Protein</small></div>
    <div class="actions">${wButton('edit-meal','Portion ändern',m.id,'text-button')}${wButton('delete-meal','Löschen',m.id,'text-button')}</div></div>`).join(''):'<p class="empty">Für diesen Tag ist noch kein Gericht eingetragen.</p>';
  shell(`${heading('Dein Tagebuch','Ernährung')}
    <div class="stack">
    <section class="card stack"><label class="field">Datum<input type="date" id="food-date" value="${foodDate}" max="${localDate()}"></label>
      ${wBar('Energie',t.kcal,g.kcal,'kcal')}${wBar('Protein',t.protein,g.protein,'g')}${wBar('Wasser',t.water,g.water,'ml')}
      <div class="actions">${wButton('water-add','+ 250 ml','','primary')}${wButton('water-remove','− 250 ml')}</div>
      <form class="w-inline" data-w-form="water"><label class="field">Wasser gesamt (ml)<input type="number" name="ml" min="0" max="15000" step="1" value="${t.water}" required></label><button class="secondary">Speichern</button></form>
    </section>
    <section class="card stack"><h2>Gericht eintragen</h2><p class="subtle">Suche nach dem Gericht. Werte sind Schätzungen für zubereitete Speisen. Passe die Portion an oder nutze eigene Werte.</p>
      <label class="field">Gericht suchen<input id="food-search" type="search" value="${esc(foodQuery)}" placeholder="z. B. Pasta" autocomplete="off"></label>
      <div id="food-results" class="w-food-results">${wFoodResults()}</div>
      ${choice?`<form class="stack w-highlight" data-w-form="meal"><h3>${esc(choice.name)}</h3>
        ${wField('Portion in Gramm','grams','number',foodGrams,1,3000,'1','required id="meal-grams"')}
        <p class="subtle" id="meal-estimate">${wFmt(choice.kcal*foodGrams/100)} kcal · ${wFmt(choice.protein*foodGrams/100,1)} g Protein</p>
        <p class="subtle">${esc(wFoodTip(choice))}</p>
        <button class="primary">Gericht speichern</button></form>`:''}
      <details><summary>Eigenes Gericht hinzufügen</summary><form class="stack" data-w-form="custom">
        ${wField('Name','name','text','','','','1','required maxlength="80"')}
        <p class="subtle">Nährwerte für eine Portion laut Verpackung oder eigener Berechnung.</p>
        ${wField('Portionsgröße (g)','portion','number',100,1,3000,'1','required')}
        ${wField('Kalorien pro Portion (kcal)','kcal','number','',0,10000,'1','required')}
        ${wField('Protein pro Portion (g)','protein','number','',0,500,'.1','required')}
        <button class="secondary">Eigene Portion speichern</button></form></details>
    </section>
    <section class="card stack"><h2>Einträge am Tag</h2>${meals}</section>
    <section class="card stack"><h2>Ernährungsziele</h2><p class="subtle">Startwerte sind grobe Orientierungen. Beobachte Gewicht und Wohlbefinden über mehrere Wochen und passe sie bei Bedarf an. Kein Kaloriendefizit ist für dein Aufbauziel vorgeschrieben.</p>
      <form class="stack" data-w-form="targets">
        ${wField('Energie (kcal pro Tag)','kcal','number',g.kcal,1000,6000,'1','required')}
        ${wField('Protein (g pro Tag)','protein','number',g.protein,30,250,'1','required')}
        ${wField('Wasser (ml pro Tag)','water','number',g.water,500,5000,'1','required')}
        <button class="secondary">Ziele speichern</button></form>
      <p class="subtle">Für trainierende Erwachsene werden häufig etwa 1,2–2,0 g Protein pro kg Körpergewicht genannt. Flüssigkeitsbedarf variiert mit Hitze und Bewegung.</p>
    </section></div>`);
}
function wWeek() {
  const d=localDate(), start=cycleStart(d), end=addDays(start,6);
  const sessions=state.sessions.filter(s=>s.complete&&!s.preview&&s.date>=start&&s.date<=d&&!wSick(s.date));
  return {start,end,days:new Set(sessions.map(s=>s.date)).size,
    strength:new Set(sessions.filter(s=>s.kind==='strength').map(s=>s.date)).size};
}
function renderMotivation() {
  const week=wWeek(), m=wMilestone(), t=W().targets, streak=wStreak();
  const next=week.strength<t.strength?'Plane deine nächste Kraft-Einheit aus dem Wochenplan.':
    week.days<t.active?'Wähle für den nächsten Bewegungstag eine lockere Einheit.':
    'Behalte deinen Rhythmus bei und plane ausreichend Erholung ein.';
  const illness=W().illness.slice().sort((a,b)=>b.start.localeCompare(a.start)).map(x=>`<div class="w-entry"><span>${esc(formatDate(x.start))} bis ${x.end?esc(formatDate(x.end)):'offen'}</span>
    <div class="actions">${!x.end?`<button class="text-button" data-w-action="end-sick" data-id="${esc(x.id)}">Beenden heute</button>`:''}
    ${wButton('delete-sick','Entfernen',x.id,'text-button')}</div></div>`).join('');
  shell(`${heading('Deine Routine','Motivation')}<div class="stack">
    ${wStreakCard()}
    <section class="card stack"><h2>Wochenrückblick</h2><p class="subtle">${esc(formatDate(week.start))} – ${esc(formatDate(week.end))}</p>
      ${wBar('Bewegungstage',week.days,t.active,'Tage')}${wBar('Krafttage',week.strength,t.strength,'Tage')}
      <div class="w-highlight"><strong>Dein nächster Schritt</strong><p>${esc(next)}</p></div>
      ${wGo('plan','Zum Wochenplan')}
    </section>
    <section class="card stack"><h2>Abzeichen</h2><p class="subtle">Für gespeicherte Bewegungstage inklusive aktiver Erholung. Ein Tag zählt höchstens einmal.</p>
      <div class="w-badges">${[3,7,14,30,60,100].map(n=>`<div class="w-badge ${m.count>=n?'earned':''}">${icon('trophy')}<strong>${n}</strong><small>${m.count>=n?'Erreicht':'Tage'}</small></div>`).join('')}</div>
    </section>
    <section class="card stack"><h2>Wochenziele</h2><form class="stack" data-w-form="goals">
      ${wField('Bewegungstage pro Woche','active','number',t.active,1,7,'1','required')}
      ${wField('Krafttage pro Woche','strength','number',t.strength,1,7,'1','required')}
      <button class="secondary">Wochenziele speichern</button></form></section>
    <section class="card stack"><h2>Krankheit und Pause</h2><p class="subtle">Während einer Krankheit pausiert die Serie. Trage den Zeitraum ein oder beende eine offene Pause nach deiner Erholung.</p>
      ${illness||'<p class="empty">Keine Pausen eingetragen.</p>'}
      <form class="stack" data-w-form="sick">
        ${wField('Beginn','start','date',localDate(),START,localDate(),'1','required')}
        ${wField('Ende (optional)','end','date','','',localDate())}
        <button class="secondary" ${localDate()<START?'disabled':''}>Pause eintragen</button>
      </form></section>
    <p class="subtle">Eine Pause zählt weder als Training noch als verpasster Tag. Die Serie ist eine Orientierung. Erholung und Gesundheit gehen vor.</p>
    </div>`);
}
function wChart(points,unit) {
  if (!points.length) return '<p class="empty">Noch keine Messwerte vorhanden.</p>';
  const p=points.slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-100);
  const min=Math.min(...p.map(x=>x.value)), max=Math.max(...p.map(x=>x.value)), range=max-min||1;
  const xy=p.map((x,i)=>[p.length===1?270:20+i*500/(p.length-1),130-(x.value-min)/range*110]);
  return `<svg class="w-chart" viewBox="0 0 540 150" role="img" aria-label="Verlauf, zuletzt ${wFmt(p.at(-1).value,1)} ${esc(unit)}">
    ${[20,75,130].map(y=>`<path d="M20 ${y} H520" stroke="#394034" stroke-width="1"/>`).join('')}
    <polyline points="${xy.map(x=>x.join(',')).join(' ')}" fill="none" stroke="var(--lime)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${xy.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="var(--lime)"/>`).join('')}</svg>
    <div class="card-heading"><small>${esc(formatDate(p[0].date,{day:'numeric',month:'short'}))}</small><small>${esc(formatDate(p.at(-1).date,{day:'numeric',month:'short'}))}</small></div>`;
}
function renderProgress() {
  const measures=W().measures.slice().sort((a,b)=>b.date.localeCompare(a.date));
  const metric=progressMetric, unit=metric==='weight'?'kg':'cm';
  const points=measures.filter(x=>x[metric]!==null).map(x=>({date:x.date,value:x[metric]}));
  const real=state.sessions.filter(s=>s.complete&&!s.preview);
  const records={};
  for (const s of real.filter(s=>s.kind==='strength')) for (const item of s.items) {
    for (const set of item.sets) {
      const r=records[item.id]||{value:0,load:0};
      r.value=Math.max(r.value,set.value); r.load=Math.max(r.load,Number(set.load)||0); records[item.id]=r;
    }
  }
  const bests=Object.entries(records).map(([id,r])=>`<div class="w-entry"><strong>${esc(FORM_EXERCISES[id]?.name||id)}</strong>
    <span>${r.value} ${FORM_EXERCISES[id]?.mode==='seconds'?'s':'Wdh.'}${r.load?' · '+wFmt(r.load,1)+' kg':''}</span></div>`).join('');
  const cardio=['Laufband','Rudergerät','Gehen/Laufen'].map(eq=>{
    const a=real.filter(s=>s.kind==='cardio'&&s.equipment===eq);
    const speed=Math.max(0,...a.map(s=>Number(s.distance)/s.minutes*60));
    const distance=Math.max(0,...a.map(s=>Number(s.distance)));
    return `<div class="w-entry"><strong>${eq}</strong><span>${a.length?`${wFmt(distance,2)} km · ${wFmt(speed,1)} km/h max.`:'–'}</span></div>`;
  }).join('');
  shell(`${heading('Deine Entwicklung','Fortschritt')}<div class="stack">
    <section class="card stack">${wStreakCard().replace('<section class="card w-streak">','<div class="w-streak">').replace(/<\/section>$/,'</div>')}
      <div class="actions">${wGo('history','Trainingstagebuch')}${wGo('motivation','Wochenrückblick')}</div></section>
    <section class="card stack"><h2>Körperwerte</h2>
      <div class="actions"><button class="${metric==='weight'?'primary':'secondary'}" data-w-action="metric" data-id="weight">Gewicht</button>
      <button class="${metric==='waist'?'primary':'secondary'}" data-w-action="metric" data-id="waist">Bauchumfang</button></div>
      ${points.length?`<p class="metric-value">${wFmt(points[0].value,1)} ${unit}</p>`:''}
      ${wChart(points,unit)}
      <form class="stack" data-w-form="measure">
        ${wField('Datum','date','date',localDate(),' ',localDate(),'1','required').replace('min=" "','')}
        ${wField('Gewicht (kg, optional)','weight','number','',20,350,'.1')}
        ${wField('Bauchumfang (cm, optional)','waist','number','',30,250,'.1')}
        <button class="primary">Messung speichern</button>
      </form>
      ${measures.map(x=>`<div class="w-entry"><div><strong>${esc(formatDate(x.date))}</strong><small>${x.weight!==null?wFmt(x.weight,1)+' kg':''} ${x.waist!==null?' · '+wFmt(x.waist,1)+' cm':''}</small></div>
        ${wButton('delete-measure','Löschen',x.id,'text-button')}</div>`).join('')}
    </section>
    ${studioVolumeCard()}
    ${studioExerciseCard()}
    <section class="card stack"><h2>Bestleistungen</h2><p class="subtle">Höchste eingetragene Wiederholungszahl oder Dauer und höchstes Gewicht je Übung. Die Werte können aus unterschiedlichen Sätzen stammen.</p>
      ${bests||'<p class="empty">Noch keine Kraftwerte.</p>'}${cardio}</section>
    <section class="card stack"><h2>Fortschrittsfotos</h2><p class="subtle">Optional. Fotos bleiben im lokalen App-Speicher und sind im Backup enthalten. Maximal 30 Fotos, verkleinert gespeichert.</p>
      <form class="stack" data-w-form="photo">
        ${wField('Datum','date','date',localDate(),' ',localDate(),'1','required').replace('min=" "','')}
        <label class="field">Foto auswählen<input type="file" name="photo" accept="image/*" required></label>
        <button class="secondary">Foto speichern</button></form>
      <div class="w-photos">${W().photos.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div><details><summary>Foto ansehen</summary><img src="${x.image}" alt="Fortschrittsfoto vom ${esc(formatDate(x.date))}" loading="lazy"></details>
        <small>${esc(formatDate(x.date))}</small>${wButton('delete-photo','Löschen',x.id,'text-button')}</div>`).join('')}</div>
    </section></div>`);
}
function wBadgeAvailable() {
  return typeof navigator.setAppBadge==='function' && typeof navigator.clearAppBadge==='function';
}
function wInstalled() {
  return navigator.standalone===true || window.matchMedia?.('(display-mode: standalone)').matches===true;
}
async function wUpdateBadge() {
  if (!wBadgeAvailable() || !W()?.badgeEnabled) return;
  try {
    const count=wStreak();
    if (count>0) await navigator.setAppBadge(count); else await navigator.clearAppBadge();
  } catch (_) {}
}
function wBadgeCard() {
  const available=wBadgeAvailable()&&wInstalled(), enabled=W().badgeEnabled;
  return `<section class="card stack"><h2>Serienzahl am App-Symbol</h2>
    <p class="subtle">Optional kann iOS die Serie als Zahl am Form-Symbol anzeigen. Die Zahl wird beim Öffnen und Eintragen aktualisiert. Im Hintergrund kann sie veraltet bleiben. iOS kann für die Anzeige die Mitteilungserlaubnis verlangen. Form sendet keine Push-Mitteilungen.</p>
    ${available?wButton(enabled?'badge-off':'badge-on',enabled?'Serienzahl ausschalten':'Serienzahl erlauben'):
    '<p class="subtle">Diese Anzeige ist nur in einer unterstützten installierten Web-App verfügbar.</p>'}
    </section>`;
}
function wReminderCard() {
  return `<section class="card stack"><h2>Kalender-Erinnerung</h2><p class="subtle">Erstelle einen kostenlosen wiederkehrenden Kalendereintrag. iOS entscheidet über die Anzeige. Nach dem Export die Datei im Kalender öffnen und den Termin hinzufügen.</p>
    <form class="stack" data-w-form="calendar">
      ${wField('Uhrzeit','time','time','18:00','','','1','required')}
      <label class="field">Wiederholung<select name="repeat"><option value="daily">Täglich</option><option value="weekly">Sonntag, wöchentlich</option></select></label>
      <button class="secondary">Kalenderdatei erstellen</button></form>
    <p class="subtle">Falls iPhone die Datei nicht direkt importiert, öffne sie in der Kalender-App auf dem Mac und füge sie deinem iCloud-Kalender hinzu.</p></section>`;
}
async function wPhotoData(file) {
  if (!file || !file.type.startsWith('image/') || file.size>25000000) throw new Error('Bitte ein Bild bis 25 MB auswählen.');
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Bildformat konnte nicht gelesen werden.'));img.src=url;});
    const scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d'); if (!ctx) throw new Error('Bildverarbeitung nicht verfügbar.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.72);
  } finally { URL.revokeObjectURL(url); }
}
async function wCalendar(time,repeat) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return;
  let date=localDate()<START?START:localDate();
  if (repeat==='weekly') while (dateObj(date).getDay()!==0) date=addDays(date,1);
  const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
  const start=date.replaceAll('-','')+'T'+time.replace(':','')+'00';
  const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Form//Training//DE','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+uid()+'@form.local','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M',
    'RRULE:'+(repeat==='weekly'?'FREQ=WEEKLY;BYDAY=SU':'FREQ=DAILY'),
    'SUMMARY:Form – Zeit für Bewegung','DESCRIPTION:Öffne Form und wähle deine passende Einheit oder Erholung.',
    'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Zeit für Bewegung',
    'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const file=new File([content],'Form-Erinnerung.ics',{type:'text/calendar'});
  if (navigator.canShare?.({files:[file]})&&navigator.share) {
    try { await navigator.share({files:[file],title:'Form-Erinnerung'});return; }
    catch (e) { if (e.name==='AbortError') return; }
  }
  const url=URL.createObjectURL(file), a=document.createElement('a');a.href=url;a.download=file.name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function wSave(message) { persist(); wUpdateBadge(); render(); if (message) toast(message); }
function wSetWater(value) {
  const ml=Math.round(clamp(value,0,15000)), row=W().water.find(x=>x.date===foodDate);
  if (row) row.ml=ml; else W().water.push({date:foodDate,ml});
}
document.addEventListener('click', event=>{
  const b=event.target.closest('[data-w-action]'); if (!b || b.disabled) return;
  const action=b.dataset.wAction, id=b.dataset.id;
  if (action==='badge-on') {
    (async()=>{
      try {
        if (!wBadgeAvailable() || !wInstalled()) return;
        if (typeof Notification==='undefined') { toast('Mitteilungserlaubnis ist hier nicht verfügbar.'); return; }
        const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
        if (permission!=='granted') { toast('Die Anzeige wurde nicht erlaubt.'); return; }
        W().badgeEnabled=true; persist(); await wUpdateBadge(); render(); toast('Serienzahl aktiviert.');
      } catch (_) { toast('Serienzahl ist auf diesem Gerät nicht verfügbar.'); }
    })(); return;
  }
  if (action==='badge-off') {
    W().badgeEnabled=false; persist();
    if (wBadgeAvailable()) navigator.clearAppBadge().catch(()=>{});
    render(); toast('Serienzahl ausgeschaltet.'); return;
  }
  if (action==='show-all') { foodShowAll=true; $('#food-results').innerHTML=wFoodResults(); return; }
  if (action==='choose-food') {
    const f=wFoodList().find(x=>x.id===id); if (!f) return;
    foodChoice=id; foodGrams=f.portion; render(); return;
  }
  if (action==='favorite') {
    if (!wFoodList().some(x=>x.id===id)) return;
    W().favorites=W().favorites.includes(id)?W().favorites.filter(x=>x!==id):[...W().favorites,id];
    persist(); $('#food-results').innerHTML=wFoodResults(); return;
  }
  if (action==='water-add'||action==='water-remove') {
    wSetWater(wTotals(foodDate).water+(action==='water-add'?250:-250)); wSave('Wasser aktualisiert.'); return;
  }
  if (action==='metric'&&['weight','waist'].includes(id)) { progressMetric=id; render(); return; }
  const deletes={'delete-meal':'meals','delete-measure':'measures','delete-photo':'photos','delete-sick':'illness'};
  if (deletes[action]) {
    const key=deletes[action]; if (!W()[key].some(x=>x.id===id)) return;
    if (!confirm('Diesen Eintrag löschen?')) return;
    W()[key]=W()[key].filter(x=>x.id!==id); wSave('Eintrag gelöscht.'); return;
  }
  if (action==='edit-meal') {
    const m=W().meals.find(x=>x.id===id); if (!m) return;
    const answer=prompt('Neue Portion in Gramm',String(m.grams)); if (answer===null) return;
    const grams=Number(answer.replace(',','.'));
    if (!Number.isFinite(grams)||grams<1||grams>3000) { toast('Bitte 1 bis 3.000 g eingeben.'); return; }
    m.kcal=m.kcal*grams/m.grams; m.protein=m.protein*grams/m.grams; m.grams=grams;
    wSave('Portion aktualisiert.'); return;
  }
  if (action==='end-sick') {
    const x=W().illness.find(x=>x.id===id&&!x.end); if (!x) return;
    x.end=localDate(); wSave('Pause beendet.'); return;
  }
});
document.addEventListener('input', event=>{
  const el=event.target;
  if (el.id==='food-search') { foodQuery=el.value; $('#food-results').innerHTML=wFoodResults(); }
  if (el.id==='meal-grams') {
    foodGrams=Number(el.value);
    const f=wFoodList().find(x=>x.id===foodChoice), out=$('#meal-estimate');
    if (f&&out) out.textContent=`${wFmt(f.kcal*foodGrams/100)} kcal · ${wFmt(f.protein*foodGrams/100,1)} g Protein`;
  }
});
document.addEventListener('change', event=>{
  if (event.target.id==='food-date' && validDate(event.target.value) && event.target.value<=localDate()) {
    foodDate=event.target.value; render();
  }
});
document.addEventListener('submit', async event=>{
  const form=event.target, kind=form.dataset.wForm; if (!kind) return;
  event.preventDefault();
  const data=new FormData(form), n=k=>Number(data.get(k)), str=k=>String(data.get(k)||'').trim();
  if (kind==='water') { wSetWater(n('ml')); wSave('Wasser gespeichert.'); }
  if (kind==='meal') {
    const f=wFoodList().find(x=>x.id===foodChoice), grams=n('grams');
    if (!f||!Number.isFinite(grams)||grams<1||grams>3000) return;
    W().meals.push({id:uid(),date:foodDate,name:f.name,grams,kcal:f.kcal*grams/100,protein:f.protein*grams/100});
    foodChoice=''; foodQuery=''; wSave('Gericht gespeichert.');
  }
  if (kind==='custom') {
    const name=wText(str('name')), grams=n('portion'), kcal=n('kcal'), protein=n('protein');
    if (!name||grams<1||grams>3000||kcal<0||protein<0||kcal*100/grams>1000||protein*100/grams>100) {
      toast('Bitte prüfe Portion und Nährwerte.'); return;
    }
    if (W().custom.length>=200) { toast('Maximal 200 eigene Gerichte.'); return; }
    const f={id:uid(),name,portion:grams,kcal:kcal*100/grams,protein:protein*100/grams};
    W().custom.push(f); foodChoice=f.id; foodGrams=grams; foodQuery=name;
    persist(); render(); toast('Eigenes Gericht angelegt.');
  }
  if (kind==='targets') {
    Object.assign(W().targets,{kcal:n('kcal'),protein:n('protein'),water:n('water')}); wSave('Ziele gespeichert.');
  }
  if (kind==='goals') {
    Object.assign(W().targets,{active:n('active'),strength:n('strength')}); wSave('Wochenziele gespeichert.');
  }
  if (kind==='measure') {
    const date=str('date'), weight=str('weight')?n('weight'):null, waist=str('waist')?n('waist'):null;
    if (!validDate(date)||date>localDate()||(weight===null&&waist===null)) { toast('Bitte Datum und mindestens einen Messwert angeben.'); return; }
    W().measures.push({id:uid(),date,weight,waist}); wSave('Messung gespeichert.');
  }
  if (kind==='photo') {
    const date=str('date'); if (!validDate(date)||date>localDate()) return;
    if (W().photos.length>=30) { toast('Maximal 30 Fotos. Lösche zuerst ein altes Foto.'); return; }
    const button=form.querySelector('button'); button.disabled=true;
    try {
      const image=await wPhotoData(data.get('photo'));
      W().photos.push({id:uid(),date,image}); wSave('Foto lokal gespeichert.');
    } catch (e) { toast(e.message||'Foto konnte nicht gespeichert werden.'); }
    finally { button.disabled=false; }
  }
  if (kind==='sick') {
    const start=str('start'), end=str('end')||null;
    if (!validDate(start)||start<START||start>localDate()||(end&&(!validDate(end)||end<start||end>localDate()))) {
      toast('Bitte einen gültigen Zeitraum wählen.'); return;
    }
    if (W().illness.some(x=>x.start<=(end||'9999-12-31')&&(!x.end||x.end>=start))) {
      toast('Dieser Zeitraum überschneidet sich mit einer Pause.'); return;
    }
    W().illness.push({id:uid(),start,end}); wSave('Pause eingetragen.');
  }
  if (kind==='calendar') { try { await wCalendar(str('time'),str('repeat')); } catch (_) { toast('Kalenderdatei konnte nicht erstellt werden.'); } }
});
