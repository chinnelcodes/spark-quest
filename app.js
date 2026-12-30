'use strict';
const $=s=>document.querySelector(s);
const KEY='sparkquest1';
const DEF={started:false,name:'',goal:2,sound:true,history:[],benched:[],level:{},weights:[],startLb:null,habits:{},squat:0,ankle:[],badges:[],active:null,storyOn:true,story:{},steps:{},stepGoal:0,base:3000,back:0,hurtAt:{},have:{chair:true,band:true,db:true}};
let S=load(), tab='home', W=null, guide=null, slow=false, raf=0, tick=0, wake=null, audio=null;

function defaults(){return JSON.parse(JSON.stringify(DEF))}
function load(){try{return Object.assign(defaults(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return defaults()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save on this device')}}
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(k,n)=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+n);return day(d)};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- game rules (all derived from history) ---------- */
const xpTotal=()=>S.history.reduce((a,h)=>a+h.xp,0)+stepXP();

/* ---------- steps (typed or pasted from Apple Health via a Shortcut) ---------- */
// 5 XP per 1,000 steps (up to 75), plus 25 for reaching that day's goal
const stepXP=()=>Object.values(S.steps).reduce((a,x)=>a+Math.min(75,Math.floor(x.n/1000)*5)+(x.n>=x.goal?25:0),0);
const stepTotal=()=>Object.values(S.steps).reduce((a,x)=>a+x.n,0);
const goalDays=()=>Object.values(S.steps).filter(x=>x.n>=x.goal).length;
// Ladder to 10,000: start 500 above a usual day, up 500 after 7 goal days, down 500 after a 2-week break.
function ladder(){const base=S.base||3000,low=Math.min(10000,base+500);let g=low,hits=0,prev=null;
  const rest=k=>{if(prev&&k>addDays(prev,14)){g=Math.max(low,g-500);hits=0}};
  for(const k of Object.keys(S.steps).sort()){if(k>=day())break;rest(k);prev=k;if(S.steps[k].n>=g&&g<10000&&++hits===7){g=Math.min(10000,g+500);hits=0}}
  rest(day());return{g:Math.max(low,g-S.back),hits}}
const stepGoal=()=>S.stepGoal||ladder().g;
// About 100 steps a minute is a brisk walk. Split the extra into three short walks.
const PACE=100;
const walkMins=()=>{const g=stepGoal(),n=S.steps[day()]?.n||0;return Math.max(0,Math.ceil(Math.min(g-(S.base||3000),g-n)/PACE))};
const SLOTS=[['am','Morning lap','☀️'],['noon','Lunch loop','🥪'],['pm','Evening stroll','🌙']];
const slotDone=id=>onDay(day()).some(h=>h.slot===id);
function walkQuests(){const each=Math.max(5,Math.ceil(walkMins()/3)),done=SLOTS.filter(x=>slotDone(x[0])).length,l=ladder(),g=stepGoal();
  return `<div class="card"><h2>🗺️ Walk quests ${done}/3</h2><p class="small">Today’s goal is ${g.toLocaleString()} steps. ${walkMins()?`That’s roughly <b>${walkMins()} more minutes</b> of walking on top of normal daily moving.`:'You’re covered, so these walks are bonus.'} Finish all three for +20 XP. Swing your arms on the walking pad so your Watch counts. The elliptical may not register as steps.</p>
${SLOTS.map(([id,t,i])=>slotDone(id)?`<button class="big on" disabled><div>✅ ${t}<span>Done!</span></div><div>${i}</div></button>`:big('slot',id+':'+each,t,each+' minutes, easy enough to talk',i)).join('')}
<p class="small mute">${S.stepGoal?'You set this goal yourself. Choose Auto in Settings to build up gradually.':g>=10000?'You’re at the top of the ladder: 10,000! 🏔️':`Ladder: ${l.hits}/7 goal days until ${Math.min(10000,g+500).toLocaleString()}.`} Sore knee or back? Step back or walk less.</p>${S.stepGoal?'':`<div class="row">${btn('easier','Make goal easier','',500)}${S.back?btn('easier','Undo easier','',-500):''}</div>`}</div>`}
/* ---------- the Spark Trail story ---------- */
const TRAIL_PER_XP=20; // each workout XP moves you 20 trail steps
const trailPts=()=>stepTotal()+S.history.reduce((a,h)=>a+h.xp,0)*TRAIL_PER_XP;
const chapterAt=p=>{let c=0;CHAPTERS.forEach((x,i)=>{if(p>=x.at)c=i});return c};
function trailStrip(){const p=trailPts(),ch=chapterAt(p),nx=CHAPTERS[ch+1],c=CHAPTERS[ch];
  const pct=nx?Math.round((p-c.at)/(nx.at-c.at)*100):100;
  return `<div class="stops">${CHAPTERS.map((x,k)=>`<span class="${k<=ch?'got':''}">${x.icon}</span>`).join('')}</div>
<div class="bar"><i style="width:${pct}%;background:var(--good)"></i></div>
<p class="small mute">${nx?`${(nx.at-p).toLocaleString()} trail steps to ${nx.place} ${nx.icon}`:'You reached the summit! 🎉'}</p>`}
function sceneCard(ch,opts={}){const c=CHAPTERS[ch],sq=c.side,nx=CHAPTERS[ch+1],p=trailPts();
  const pct=nx?Math.max(0,Math.min(100,Math.round((p-c.at)/(nx.at-c.at)*100))):100;
  return `<div class="nightcard"><div class="scenebox">${sceneSVG(ch,opts.uid)}<span class="chip">${opts.label||`Chapter ${ch+1} of ${CHAPTERS.length}`}</span></div>
<div class="nightbody"><h2>${c.place}</h2><p class="storytext">${c.text}</p>
${opts.compact?'':`${sq?(S.story[ch]?`<p class="small sqdone">✅ Side quest done: ${sq.label}</p>`:`<button class="sidequest" data-a="build" data-v="${sq.key}"><span><b>Side quest · +40 XP</b><span>${sq.label}</span></span><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/></svg></button>`):''}
<div class="row nowrap"><div class="bar" style="flex:1"><i style="width:${pct}%;background:var(--good)"></i></div><span class="small mute">${pct}%</span></div>
<p class="small mute">${nx?`Next stop: <b class="ink">${nx.place}</b> · ${(nx.at-p).toLocaleString()} trail steps`:'You reached the summit! 🎉'}</p>`}</div></div>`}
function storyCard(){if(!S.storyOn)return '';return sceneCard(chapterAt(trailPts()),{uid:'h'})}
const storyNow=()=>{const ch=chapterAt(trailPts()),c=CHAPTERS[ch];return{ch,c,ready:c.side&&!S.story[ch]}};
function stepsCard(){const t=S.steps[day()],n=t?t.n:0,g=t?t.goal:stepGoal(),left=g-n;
  return `<div class="card"><div class="row"><h2>👟 Steps</h2><b>${n.toLocaleString()} / ${g.toLocaleString()}</b></div><div class="bar"><i style="width:${Math.min(100,n/g*100)}%;background:var(--good)"></i></div>
<p>${!t?'Add your steps to start moving along the trail.':left<=0?'Step goal reached! +25 XP 🎉':left<1500?`So close! Just ${left.toLocaleString()} steps to go.`:`${left.toLocaleString()} to go. A 5-minute walk is a great start.`}</p>
${S.storyOn?'<p class="small mute">👟 Your steps also move you along the Spark Trail.</p>':''}
${''}<div class="row nowrap"><input id="steps" type="number" inputmode="numeric" placeholder="Steps">${btn('typesteps','Today','primary')}${btn('yesteps','Yesterday')}</div>
<p></p>${btn('paste','📋 Paste copied steps','wide')}
<p></p>${btn('walk','🕺 2-minute move break','wide',2)}</div>`}
function addSteps(raw,when=day(),pasted=false){const text=String(raw).trim().replace(/[,\s]/g,''),n=Math.round(Number(text));
  if(!text||/^\d{1,3}\.\d{3}$/.test(text)||!(n>=0&&n<=100000)){toast('That doesn’t look like a step count');return}
  const ch0=chapterAt(trailPts());
  const had=S.steps[when]?.n,label=when===day()?'today':'yesterday';
  if((pasted||n<had)&&!confirm(`Save ${n.toLocaleString()} steps for ${label}?${had!==undefined?` This replaces ${had.toLocaleString()}.`:''}`))return
  const before=earned(),lv=levelInfo().l,old=S.steps[when],goal=old?old.goal:stepGoal(),hit=old&&old.n>=old.goal;
  S.steps[when]={n,goal};const f=earned().filter(b=>!before.includes(b));S.badges=earned();save();
  const ch1=chapterAt(trailPts());
  if(S.storyOn&&ch1>ch0){confetti();toast('📖 New chapter: '+CHAPTERS[ch1].place+' '+CHAPTERS[ch1].icon)}
  else if(n>=goal&&!hit){confetti();toast('Step goal reached! 🎉')}else toast(f.length?'New badge: '+f[0]:levelInfo().l>lv?'Level up!':n.toLocaleString()+' steps saved')}
const TITLES=['Couch Spark','Kindling','Warm-Up Wizard','Steady Flame','Chair Champion','Wall Warrior','Bonfire','Iron Ember','Comeback Hero','Longevity Legend'];
function levelInfo(xp=xpTotal()){let l=1,need=120,left=xp;while(left>=need){left-=need;l++;need=120+(l-1)*60}return{l,left,need,title:TITLES[Math.min(l-1,TITLES.length-1)]}}
const onDay=k=>S.history.filter(h=>h.d===k);
function streak(){
  const days=new Set([...S.history.map(h=>h.d),...Object.keys(S.steps).filter(k=>S.steps[k].n>=S.steps[k].goal)]);let n=0,shields=0,best=0,today=day();
  if(!days.size)return{n,shields,best};
  for(let k=[...days].sort()[0];k<=today;k=addDays(k,1)){
    if(days.has(k)){n++;if(n%5===0)shields=Math.min(2,shields+1)}
    else if(k!==today){if(shields&&n)shields--;else n=0}
    best=Math.max(best,n);
  }
  return{n,shields,best};
}
const count=f=>S.history.filter(f).length;
const RAW=[
 ['✨','First spark',()=>S.history.length>=1],
 ['🔁','Twice in a day',()=>S.history.some(h=>onDay(h.d).length>=2)],
 ['🔥','3-day streak',()=>streak().best>=3],
 ['📅','7-day streak',()=>streak().best>=7],
 ['🏔️','30-day streak',()=>streak().best>=30],
 ['🔟','10 quests',()=>S.history.length>=10],
 ['💯','100 quests',()=>S.history.length>=100],
 ['💪','Muscle builder',()=>count(h=>h.type==='strength')>=20],
 ['🧘','Bendy',()=>count(h=>h.type==='mobility')>=10],
 ['🚶','100 min walked',()=>S.history.reduce((a,h)=>a+(h.type==='walk'?h.min:0),0)>=100],
 ['👟','First step goal',()=>goalDays()>=1],
 ['🗓️','10 step goals',()=>goalDays()>=10],
 ['🏆','10,000 club',()=>Object.values(S.steps).some(x=>x.n>=10000)],
 ['🥾','100k steps',()=>stepTotal()>=100000],
 ['🏮','Beacon relit',()=>S.storyOn&&chapterAt(trailPts())>=CHAPTERS.length-1],
 ['⚖️','5 lb down',()=>lost()>=5],
 ['🌟','15 lb down',()=>lost()>=15],
 ['👑','30 lb down',()=>lost()>=30],
 ['🪑','Squat stage 3',()=>S.squat>=3],
 ['🦵','Deep squat!',()=>S.squat>=6],
];
// once earned, a badge stays
const BADGES=RAW.map(([i,n,f])=>[i,n,()=>S.badges.includes(n)||f()]);
const earned=()=>BADGES.filter(b=>b[2]()).map(b=>b[1]);
function lost(){return S.startLb&&S.weights.length?Math.max(0,S.startLb-S.weights[S.weights.length-1].lb):0}

function coach(){
  const n=onDay(day()).length, st=streak(), h=new Date().getHours(), name=S.name?', '+S.name:'';
  const yesterdayMissed=S.history.length&&!onDay(day()).length&&!onDay(addDays(day(),-1)).length;
  if(!S.history.length)return `You only need one minute to begin${name}. I know you can do one minute.`;
  if(n>=S.goal)return pick([`Goal smashed${name}! Anything more is pure bonus.`,'You did what you said you would. That is how strong people are built.','Today’s flame is lit. Rest is part of the plan too.']);
  if(yesterdayMissed)return pick([`Welcome back${name}. No guilt here, just one small spark.`,'Missing days is normal. Coming back is the skill, and you just did it.']);
  if(n>0)return pick(['One down already. Momentum is on your side!','Look at you, showing up. One more when you’re ready.','Your muscles got the message. Send them another.']);
  return pick([h<12?`Morning${name}! A tiny win now sets the tone.`:h<18?`Afternoon reset${name}? Stand up and claim some XP.`:`Evening${name}. A short one still counts fully.`,
    'You don’t have to feel motivated. Just press start and let motivation catch up.','Future you, strong and steady at 80, says thank you.',
    'Small and often beats big and never. You can do this.',st.n>1?`${st.n} days in a row. That’s not luck, that’s you.`:'Every quest is a vote for the person you’re becoming.']);
}

/* ---------- figure ---------- */
function figure(ex,t){
  const [a,b]=ex.poses, m={};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const p=a[k]||a[k.replace('2','')],q=b[k]||b[k.replace('2','')];m[k]=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]}
  const L=(...pts)=>'M'+pts.filter(Boolean).map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');
  const at=x=>typeof x==='string'?m[x]:x;
  let far='';
  if(m.k2)far+=L(m.p,m.k2,m.a2);
  if(m.e2)far+=L(m.s,m.e2,m.w2);
  let s=`<path class="prop" d="M4 186H196${ex.prop||''}"/>`;
  const front=ex.view==='front'; // front views: both sides equally bright, no side-on feet
  if(far)s+=`<path class="body${front?'':' far'}" d="${far}"/>`;
  s+=`<path class="body" d="${L(m.h,m.s,m.p,m.k,m.a,front?null:m.t)}${L(m.s,m.e,m.w)}"/><circle class="head" cx="${m.h[0]}" cy="${m.h[1]}" r="12"/>`;
  if(ex.band)s+=`<path class="band" d="${L(at(ex.band[0]),at(ex.band[1]))}"/>`;
  if(ex.weight)s+=`<path class="weight" d="M${m.w[0]-7} ${m.w[1]}h14"/>`;
  return s;
}
function animate(){
  cancelAnimationFrame(raf);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop=now=>{const el=$('#fig');const ex=W?W.moves[W.i]:EX.find(x=>x.id===guide);if(!el||!ex)return;const rate=slow?2.5:1;
    const t=still?(Math.floor(now/2000)%2):(1-Math.cos(now/((ex.area==='mobility'?1100:750)*rate)))/2;
    el.innerHTML=figure(ex,t);raf=requestAnimationFrame(loop)};
  raf=requestAnimationFrame(loop);
}

const still=(ex,t,label)=>`<figure><svg class="fig" viewBox="0 0 200 195" role="img" aria-label="${ex.name}, ${label}">${figure(ex,t)}</svg><figcaption>${label}</figcaption></figure>`;
function formGuide(ex){const [q,watch]=FORM[ex.id];
  return `<div class="card"><svg class="fig" id="fig" viewBox="0 0 200 195" role="img" aria-label="${ex.name} animation"></svg>
<div class="row"><span class="small mute">${ex.view==='front'?'Front view':'Side view'}</span>${btn('slow',slow?'🐢 Slow motion on':'🐢 Slow motion')}</div>
<div class="stills">${still(ex,0,'1. Start')}${still(ex,1,'2. Finish')}</div></div>
<div class="card"><h2>✅ Do this</h2><ul>${ex.cues.map(c=>`<li>${c}</li>`).join('')}</ul><p class="small mute"><b>Easier:</b> ${ex.easy}</p></div>
<div class="card watch"><h2>⚠️ Watch out for</h2><ul>${watch.map(c=>`<li>${c}</li>`).join('')}</ul></div>
<a class="btn wide" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener">▶️ Search video demos on YouTube</a>
<p class="small mute center">Needs internet. Videos aren’t vetted: skip any with kneeling, jumping or deep bending.</p>`}
function library(){
  if(guide){const ex=EX.find(x=>x.id===guide);return `${btn('guide','‹ All moves')}<h1>${ex.name}</h1>${formGuide(ex)}`}
  return `<h1>Form guide</h1><p class="mute">Have a look before you start a quest.</p>`+Object.entries(AREAS).map(([k,l])=>`<div class="card"><h2>${l}</h2>${EX.filter(x=>x.area===k).map(x=>btn('guide',`<div>${x.name}</div><div>›</div>`,'big',x.id)).join('')}</div>`).join('');
}

/* ---------- relax ---------- */
const RELEASE=['Get comfortable, sitting or lying. Let your breath slow down.','Feet: gently curl your toes for a few seconds… then let go.','Calves and thighs: tighten lightly, keeping knees comfortable… then soften.','Glutes: a gentle squeeze… and release into the chair or bed.','Hands and arms: make soft fists… then let your fingers uncurl.','Shoulders: lift toward your ears… then drop them heavy.','Face: scrunch gently… then loosen your jaw and forehead.','Whole body: rest. Notice what feels softer. You did something kind for yourself.'];
const CALM={breathe:{title:'Calm breathing',min:2},release:{title:'Head-to-toe release',min:4}};
function calmText(){const gone=W.min*60-(W.phase==='ready'?W.min*60:W.left);
  if(W.phase==='ready')return W.calm==='breathe'?'Breathe in for 4, out for 6. No breath holding.':'Tense gently, never to pain. Keep breathing.';
  return W.calm==='breathe'?(gone%10<4?'Breathe in…':'Breathe out, slowly…'):RELEASE[Math.min(RELEASE.length-1,Math.floor(gone/30))]}
function calm(k){start({kind:'calm',calm:k,key:k,type:'calm',title:CALM[k].title,min:CALM[k].min,moves:[]})}
function relaxCard(){return `<div class="card"><h2>😌 Relax & release</h2><p class="small mute">For tight muscles and tension. Gentle only: ease off if anything hurts.</p>
${big('calm','breathe','Calm breathing','2 minutes to settle your body','🫧')}${big('calm','release','Head-to-toe release','4 minutes, guided, tense and let go','🕯️')}
${big('build','neckrelax','Tension melt','Neck, shoulders and chest','💆')}${big('build','bedtime','Bedtime unwind','Lying stretches and rest','🌙')}</div>`}

/* ---------- workouts ---------- */
const AREAS={legs:'Legs & glutes',upper:'Upper body',core:'Core & back',mobility:'Mobility'};
const ok=x=>!S.benched.includes(x.id)&&(x.need||[]).every(n=>S.have[n]!==false);
const usable=a=>EX.filter(x=>x.area===a&&ok(x));
// least recently done first, so things rotate
function choose(area,n,not=[]){
  const last={};S.history.forEach((h,i)=>(h.ex||[]).forEach(id=>last[id]=i+1));
  return usable(area).filter(x=>!not.includes(x)).map(x=>[x,(last[x.id]||0)+Math.random()*.5]).sort((a,b)=>a[1]-b[1]).slice(0,n).map(x=>x[0]);
}
function nextStrength(){const o=['legs','upper','core'];return o[count(h=>h.type==='strength')%3]}
function build(kind){
  let moves=[],type='strength',title='',key=kind,focus=null;
  if(kind.startsWith('quest:')){focus=kind.split(':')[1];kind='quest'}
  if(kind==='spark'){moves=choose(nextStrength(),1);title='Spark'}
  if(kind==='quest'){const f=focus||nextStrength();key='quest:'+f;moves=choose(f,2);moves.push(...choose('mobility',1));title=AREAS[f]+' quest'}
  if(kind==='boss'){for(const a of ['legs','upper','core','legs','mobility'])moves.push(...choose(a,1,moves));title='Boss battle'}
  if(kind==='squat'){type='mobility';title='Squat unlock';moves=['ankle','calfst','hipflex','hamst'].map(id=>EX.find(x=>x.id===id)).filter(ok)}
  const set=ids=>ids.map(id=>EX.find(x=>x.id===id)).filter(ok);
  if(kind==='neckrelax'){type='mobility';title='Tension melt';moves=set(['shrug','neck','chest'])}
  if(kind==='bedtime'){type='mobility';title='Bedtime unwind';moves=set(['bandham','hipflex','rest'])}
  if(kind==='stretch'){type='mobility';title='Loosen up';moves=choose('mobility',4)}
  if(!moves.length){toast('All those moves are resting. Un-bench some in Settings.');return}
  start({kind,key,type,title,moves});
}
// per-side moves get a full set on each side
const secs=ex=>ex.area==='mobility'?60:[45,50,60][level(ex.id)-1]*(ex.each?2:1);

/* ---------- training log and progression (derived from what you record) ---------- */
const BANDS=['Light','Medium','Heavy','Extra heavy'];
const logs=id=>{const l=S.history.filter(h=>h.sets&&h.sets[id]).map(h=>Object.assign({d:h.d},h.sets[id]));
  const at=S.hurtAt[id];if(at!==undefined&&l.length&&!S.history.slice(at).some(h=>h.sets&&h.sets[id]))l.push(Object.assign({},l[l.length-1],{feel:-1}));return l};
// feel: 1 easy, 0 good, -1 hard. Harder only after two easy sessions in a row.
// Weighted and band moves progress by load only, so time stays the same for them.
function level(id){const ex=EX.find(x=>x.id===id);if(gear(ex)!=='body')return 1;
  let l=1,e=0,last='';for(const s of logs(id)){if(s.feel===-1){l=Math.max(1,l-1);e=0}else if(s.feel===1){if(s.d!==last){last=s.d;if(++e>=2){l=Math.min(3,l+1);e=0}}}else e=0}return l}
const gear=ex=>(ex.need||[]).includes('db')?'db':(ex.need||[]).includes('band')?'band':'body';
function plan(ex,before){
  const g=gear(ex),key=g==='db'?'w':'band';let l=logs(ex.id);if(before!==undefined)l=S.history.slice(0,before).filter(h=>h.sets&&h.sets[ex.id]).map(h=>h.sets[ex.id]);
  if(g!=='body')l=l.filter(s=>s[key]!==undefined);
  const a=l[l.length-1],b=l[l.length-2];
  if(!a)return{r:8,w:g==='db'?5:undefined,band:g==='band'?0:undefined,why:g==='body'?'Count your slow reps to set a baseline.':'Start light: you should finish with 3–4 reps left in the tank.'};
  const same=b&&b[key]===a[key]&&b.d!==a.d, up=same&&a.feel!==-1&&b.feel!==-1&&((a.feel===1&&b.feel===1)||(a.r>=12&&b.r>=12));
  const p={r:a.r||8,w:a.w,band:a.band,why:'Same load, try one more rep.'};
  if(a.feel===-1){p.why='Last time was hard, so ease off a little.';if(g==='db')p.w=Math.max(1,a.w-2.5);else if(g==='band')p.band=Math.max(0,a.band-1);p.r=Math.max(5,p.r-1)}
  else if(up&&g==='db'){p.w=a.w+2.5;p.r=8;p.why='You’ve earned a heavier weight! 💪'}
  else if(up&&g==='band'&&a.band<3){p.band=a.band+1;p.r=8;p.why='Time for a stronger band! 💪'}
  else{const max=g==='body'?15:12;if(p.r>=max){p.r=max;p.why='Hold here and make every rep slow and clean.'}else p.r++}
  return p;
}
const loadText=(ex,s)=>gear(ex)==='db'&&s.w!==undefined?`${s.w} lb × ${s.r} reps`:gear(ex)==='band'&&s.band!==undefined?`${BANDS[s.band]} band × ${s.r} reps`:`${s.r} reps`;
function targetCard(ex){if(ex.area==='mobility'||ex.hold)return '';const p=plan(ex),l=logs(ex.id).pop();
  return `<div class="card coach">🎯 Target: ${loadText(ex,p)}${ex.each?' each side':''}<div class="small mute">${p.why}${l?` Last time: ${loadText(ex,l)}.`:''}</div></div>`}
function logCard(){
  const h=S.history[W.entry];const moves=[...new Set(W.done)].map(id=>EX.find(x=>x.id===id)).filter(x=>x&&x.area!=='mobility');
  return (moves.length?`<div class="card"><h2>📝 Log it</h2><p class="small mute">Change the numbers to what you really did, then tap how it felt. Saves as you go.</p>${moves.map(ex=>{const s=h.sets&&h.sets[ex.id],p=s||plan(ex,W.entry),g=gear(ex);
    return `<div class="logrow"><b>${ex.name}</b><div class="row nowrap" ${ex.hold?'hidden':''}>
${g==='db'?`<label class="small">lb each<input type="number" inputmode="decimal" step="0.5" id="w-${ex.id}" data-log="${ex.id}" value="${p.w??''}"></label>`:''}
${g==='band'?`<label class="small">Band<select id="band-${ex.id}" data-log="${ex.id}">${BANDS.map((b,i)=>`<option value="${i}" ${i===p.band?'selected':''}>${b}</option>`).join('')}</select></label>`:''}
<label class="small">Reps${ex.each?' per side':''}<input type="number" inputmode="numeric" id="r-${ex.id}" data-log="${ex.id}" value="${p.r??''}"></label></div>
<div class="chips">${[['Easy',1],['Good',0],['Hard',-1]].map(([t,v])=>btn('rate',t,s&&s.feel===v?'on':'',ex.id+':'+v)).join('')}</div></div>`}).join('')}</div>`:'')
  +`<div class="card"><label>Notes (added to your shareable summary)<textarea id="note" rows="2" placeholder="e.g. left knee stiff, loved the rows">${esc(h.note||'')}</textarea></label></div>`;
}
function saveSet(id,feel){const h=S.history[W.entry],ex=EX.find(x=>x.id===id);h.sets=h.sets||{};
  const s=Object.assign({},h.sets[id]),num=k=>{const el=$('#'+k+'-'+id);if(el&&el.value!==''&&+el.value>=0)s[k]=+el.value};
  num('w');num('r');num('band');if(feel!==undefined)s.feel=feel;h.sets[id]=s;save()}
function summary(){
  const lines=['Spark Quest training summary '+day(),`Quests: ${S.history.length}. Streak: ${streak().n}. Squat stage: ${S.squat}/6. Pounds down: ${lost().toFixed(1)}.`,
    'Resting (hurt): '+(S.benched.map(id=>EX.find(x=>x.id===id)?.name).filter(Boolean).join(', ')||'none'),'','Recent sets (date: load, feel):'];
  for(const ex of EX){const l=logs(ex.id).slice(-6);if(l.length)lines.push(ex.name+': '+l.map(s=>`${s.d.slice(5)} ${loadText(ex,s)} ${s.feel===1?'easy':s.feel===-1?'hard':s.feel===0?'good':''}`).join('; '))}
  const notes=S.history.filter(h=>h.note).slice(-10);if(notes.length)lines.push('','Notes:',...notes.map(h=>h.d+': '+h.note));
  return lines.join('\n');
}
function strengthLog(){const rows=EX.map(ex=>{const l=logs(ex.id);return l.length?`<li><b>${ex.name}</b><br><span class="small">Started: ${loadText(ex,l[0])}. Latest: ${loadText(ex,l[l.length-1])}.</span></li>`:''}).join('');
  return `<div class="card"><h2>💪 Strength log</h2>${S.history.some(h=>(h.ex||[]).length)?btn('relog','Log or fix my last workout','wide')+'<p></p>':''}${rows?'<ul>'+rows+'</ul>':'<p class="small mute">Log a quest and your gains show up here.</p>'}<p></p>${btn('summary','Copy summary to share with Claude','wide')}<p class="small mute">The app adjusts targets itself. Paste this into our chat for a bigger tune-up every few weeks.</p></div>`}
const copy=(t,msg)=>(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(msg)).catch(()=>prompt('Copy this:',t));
function start(w){W=Object.assign(w,{i:0,phase:'ready',left:0,end:0,done:[],paused:false,seen:w.moves.map(x=>x.id),switched:false,hold:0});lock();render()}
// keep an unfinished workout if iOS closes the app
function persist(){S.active=W&&W.phase!=='end'?Object.assign({},W,{moves:W.moves.map(x=>x.id)}):null;save()}
function restore(){const a=S.active;if(!a)return;const moves=(a.moves||[]).map(id=>EX.find(x=>x.id===id)).filter(Boolean);
  if(a.kind!=='walk'&&a.kind!=='calm'&&!moves.length)return;
  const left=a.phase==='work'&&!a.paused?Math.max(1,Math.ceil((a.end-Date.now())/1000)):a.left;
  W=Object.assign(a,{moves,left,paused:a.phase==='work',running:a.phase==='work'&&!a.paused,hold:0})}
function walk(min,slot){start({kind:'walk',type:'walk',title:slot?SLOTS.find(x=>x[0]===slot)[1]:min+'-minute cruise',min,slot,moves:[]});}
function beep(f=880,d=.15){if(!S.sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g).connect(audio.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.stop(audio.currentTime+d)}catch(e){}}
async function lock(){try{wake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&W)lock()});
function run(sec){W.end=Date.now()+sec*1000;W.left=sec;W.paused=false;clearInterval(tick);tick=setInterval(step,250)}
function pauseNow(){W.paused=true;W.hold=0;clearInterval(tick)}
function step(){
  if(!W||W.paused)return;
  if(W.hold){if(Date.now()<W.hold)return;W.hold=0;beep(880,.3);sideLabel()}
  const left=Math.max(0,Math.ceil((W.end-Date.now())/1000));
  const guide_=$('#calm');if(guide_&&W.kind==='calm'){W.left=left;const t=calmText();if(guide_.textContent!==t)guide_.textContent=t}
  if(left!==W.left||W.kind==='calm'){const ex=W.moves[W.i];
    W.left=left;const el=$('#time');if(el)el.textContent=fmt(left);
    if(ex&&ex.each&&!W.switched&&left>0&&left<=Math.floor(secs(ex)/2)){ // 5 second changeover
      W.switched=true;W.hold=Date.now()+5000;W.end+=5000;beep(660,.5);sideLabel();return}
    if(left>0&&left<=3)beep(520,.08)}
  if(left===0){clearInterval(tick);beep(990,.35);
    if(W.kind==='walk'||W.kind==='calm')finish();
    else{W.done.push(W.moves[W.i].id);advance();if(W)persist()}}
}
function fresh(){W.phase='ready';W.switched=false;W.hold=0;W.paused=false}
function sideLabel(){const el=$('#side');if(el)el.textContent=W.hold?'🔄 Switch sides now':W.switched?'Side 2 of 2':'Side 1 of 2'}
function advance(){clearInterval(tick);if(W.i<W.moves.length-1){W.i++;fresh();render()}else if(W.done.length)finish();else quit()}
const fmt=s=>s>=60?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:s;
function quit(){clearInterval(tick);W=null;persist();release();render()}
function release(){try{wake&&wake.release()}catch(e){}wake=null}
function finish(min,calm){
  clearInterval(tick);
  const before={badges:earned(),level:levelInfo().l,n:onDay(day()).length,ch:chapterAt(trailPts())};
  const xp=W.kind==='calm'?20:W.kind==='walk'?15+(min||W.min)*4:10+W.done.length*15+(W.kind==='boss'?20:0);
  const entry={d:W.date||day(),type:W.type,title:W.title,xp,min:W.kind==='walk'?(min||W.min):0,ex:W.done};
  // a walk quest only counts when the whole walk is finished
  if(W.slot&&!min&&!W.date&&!slotDone(W.slot)){entry.slot=W.slot;if(SLOTS.every(x=>x[0]===W.slot||slotDone(x[0])))entry.xp+=20}
  const sq=CHAPTERS[before.ch].side;let side=null;
  if(S.storyOn&&!min&&!calm&&!W.date&&sq&&!S.story[before.ch]&&W.key===sq.key){entry.xp+=40;entry.story=before.ch;S.story[before.ch]=1;side=sq}
  S.history.push(entry);S.active=null;
  let bonus=0;if(before.n+1===S.goal){bonus=30;entry.xp+=bonus}
  const got=earned().filter(b=>!before.badges.includes(b));S.badges=earned();save();release();
  W={phase:'end',xp:entry.xp,bonus,fresh:got,entry:S.history.length-1,calm,side,chap:S.storyOn&&chapterAt(trailPts())>before.ch?chapterAt(trailPts()):null,up:levelInfo().l>before.level,done:entry.ex,feel:null,moves:[]};
  if(!calm){confetti();beep(660);setTimeout(()=>beep(880),150);setTimeout(()=>beep(1320,.4),300)}render();
}
function confetti(){const c=['#ff6b4a','#7c5cff','#5fe0a4','#ffd23f'];for(let i=0;i<50;i++){const e=document.createElement('i');e.className='confetti';e.style.cssText=`left:${Math.random()*100}vw;background:${c[i%4]};animation-delay:${Math.random()*.6}s`;document.body.append(e);setTimeout(()=>e.remove(),3200)}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2600)}

/* ---------- screens ---------- */
const btn=(a,label,cls='',v='')=>`<button class="${cls}" data-a="${a}" data-v="${v}">${label}</button>`;
const big=(a,v,t,sub,icon,cls='')=>btn(a,`<div>${t}<span>${sub}</span></div><div style="font-size:1.6rem">${icon}</div>`,'big '+cls,v);

const SAFETY=`<ul>
<li><b>Stop and get urgent care</b> for chest pain, fainting or unusual breathlessness, new leg weakness, numbness around the groin or buttocks, or new bladder or bowel changes.</li>
<li>Sharp pain, joint swelling, giving way, or pain or tingling down a leg means <b>stop</b> and get it checked.</li>
<li>Gentle muscle effort and mild stretch are fine. Joint pain is not.</li>
<li>With scoliosis and a rebuilt knee, show these moves to a physiotherapist. They can tailor sides and depth.</li></ul>`;
const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches;
function welcome(){return `<h1>Spark Quest ✨</h1><p>Tiny workouts, a few times a day. No kneeling, no jumping.</p>
${installed()?'':'<div class="card watch"><b>Install first:</b> in Safari tap Share, then Add to Home Screen, and start from the new icon. Safari and the icon keep separate data.</div>'}
<div class="card"><h2>Before your first spark</h2>${SAFETY}</div>
<div class="card"><label>What should your coach call you?<input id="name" placeholder="Your name (optional)"></label></div>
${btn('begin','I’m ready. Let’s go!','primary wide')}`}

// Today's suggested workout: whichever option unlocks the most (a level, your streak,
// today's goal, a badge or a story moment). Ties go to the regular Quest.
const SPEC={spark:['⚡','Spark','1 move · about 2 min','strength',25,1],quest:['🗺️','','3 moves · about 4 min','strength',55,3],
 boss:['🐉','Boss battle','5 moves · about 7 min','strength',105,5],stretch:['🌿','Loosen up','4 gentle stretches · about 4 min','mobility',70,4],
 squat:['🔓','Squat unlock','4 mobility moves · about 4 min','mobility',70,4],breathe:['🫧','Calm breathing','2 minutes, guided','calm',20,0],
 release:['🕯️','Head-to-toe release','4 minutes, guided','calm',20,0]};
function preview(key){
  const [k,f]=key.split(':'),sp=SPEC[k],n=onDay(day()).length,st0=streak(),lv0=levelInfo(),b0=earned(),p0=trailPts(),ch0=chapterAt(p0),c=CHAPTERS[ch0];
  const side=S.storyOn&&c.side&&!S.story[ch0]&&c.side.key===key;
  const xp=sp[4]+(n+1===S.goal?30:0)+(side?40:0);
  // try it out on a temporary entry, always removed afterwards
  let st1,lv1,b1,ch1;S.history.push({d:day(),type:sp[3],title:'',xp,min:0,ex:Array(sp[5]).fill('?')});
  try{st1=streak();lv1=levelInfo();b1=earned().filter(x=>!b0.includes(x));ch1=chapterAt(trailPts())}finally{S.history.pop()}
  const why=[];
  if(lv1.l>lv0.l)why.push([4,`⭐ Levels you up to ${lv1.title}`]);
  if(st1.n>st0.n)why.push([3,st0.n?`🔥 Keeps your ${st0.n}-day streak going`:'🔥 Starts a new streak']);
  if(n+1===S.goal)why.push([2,'✅ Finishes today’s goal (+30 XP)']);
  b1.forEach(x=>why.push([3,`🏅 Earns the “${x}” badge`]));
  if(side)why.push([3,`📜 ${c.place} side quest (+40 XP)`]);
  if(S.storyOn&&ch1>ch0)why.push([3,`📖 Reaches ${CHAPTERS[ch1].place} ${CHAPTERS[ch1].icon}`]);
  why.sort((a,b)=>b[0]-a[0]);
  return{kind:key,icon:sp[0],label:k==='quest'?AREAS[f]+' quest':sp[1],sub:`${sp[2]} · +${xp} XP`,why,score:why.reduce((a,w)=>a+w[0],0)}}
function todayPick(){
  const n=onDay(day()).length,q='quest:'+nextStrength(),sq=S.storyOn&&storyNow().ready?storyNow().c.side.key:null;
  const goalDone=n>=S.goal;
  let keys=goalDone?['stretch',q,'boss']:[q,'boss'];
  if(sq&&!keys.includes(sq)&&(goalDone||SPEC[sq.split(':')[0]][3]==='strength'))keys.splice(1,0,sq);
  keys=keys.filter(k=>k.startsWith('quest')||k in CALM||build.ok(k));
  const all=keys.map(preview);let best=all[0];all.forEach(p=>{if(p.score>best.score)best=p});
  best.head=goalDone?(best.score?'Bonus round: this one unlocks something':'Goal done! Want a gentle bonus?'):n?`Workout ${n+1} of ${S.goal} today`:'Your next workout';
  return best}
// can this workout be built with current equipment and rested moves?
build.ok=k=>k==='boss'||k==='spark'||(k==='squat'?['ankle','calfst','hipflex','hamst'].some(id=>ok(EX.find(x=>x.id===id))):usable('mobility').length>0);
const tile=(a,v,icon,t,sub)=>`<button class="tile" data-a="${a}" data-v="${v}"><b>${icon}</b>${t}<span>${sub}</span></button>`;
function home(){
  const lv=levelInfo(),st=streak(),n=onDay(day()).length,p=todayPick();
  const t=S.steps[day()],sn=t?t.n:0,sg=t?t.goal:stepGoal();
  return `<div class="row top"><div><h1 class="hello">${S.name?'Hi, '+esc(S.name):'Hi there'} 👋</h1><p class="small mute coachline">${esc(coach())}</p></div></div>
<div class="chips status"><span>🔥 ${st.n} day${st.n===1?'':'s'}</span><span>⭐ Lv ${lv.l}</span><span>✅ ${n}/${S.goal} today</span></div>
<div class="hero"><p class="small">${p.head}</p><h2>${p.icon} ${p.label}</h2><p class="small">${p.sub}</p>${p.why.length?`<div class="why">${p.why.slice(0,3).map(w=>`<span>${w[1]}</span>`).join('')}</div>`:''}
${btn('build','▶ Start','start',p.kind)}</div>
<div class="tiles">
${tile('build','spark','⚡','Spark','1 move · 2 min')}
${tile('build','quest','🗺️','Quest','3 moves · 4 min')}
${tile('build','boss','🐉','Boss','5 moves · 7 min')}
</div>
<button class="stepline" data-a="jump" data-v="walk"><span>👟 ${sn.toLocaleString()} / ${sg.toLocaleString()} steps</span><span class="bar"><i style="width:${Math.min(100,sn/sg*100)}%;background:var(--good)"></i></span><span class="small mute">Add ›</span></button>
${S.storyOn?(()=>{const s=storyNow();return `<button class="stepline" data-a="jump" data-v="story"><span>📖 Ch ${s.ch+1}: ${s.c.place} ${s.c.icon}</span><span></span><span class="small mute">${s.ready?'Side quest ✨':'Story'} ›</span></button>`})():''}
<h2 class="sec">More ways to move</h2>
<div class="tiles">
${tile('jump','walk','🚶','Walk','Steps & quests')}
${tile('jump','relax','😌','Relax','Breathe & release')}
${tile('build','squat','🔓','Squat unlock','Mobility')}
</div>
<div id="story" class="anchor"></div>${storyCard()}
<div id="walk" class="anchor"></div>${stepsCard()}
${walkQuests()}
<div class="card"><h2>🚶 Walk or elliptical</h2><p class="small mute">Keep it easy enough to talk. Minutes here add up toward your weight goal.</p><div class="chips">${[5,10,15,20].map(m=>btn('walk',m+' min','',m)).join('')}</div></div>
<div id="relax" class="anchor"></div>${relaxCard()}
${big('build','stretch','Loosen up','4 gentle stretches','🌿')}
<div class="card"><div class="row"><b>Level ${lv.l}: ${lv.title}</b><span class="small mute">${lv.left}/${lv.need} XP</span></div><div class="bar"><i style="width:${lv.left/lv.need*100}%"></i></div><p class="small mute">🛡️ ${st.shields} streak shield${st.shields===1?'':'s'}: each one covers a missed day.</p></div>`;
}

function player(){
  if(W.phase==='end')return endScreen();
  if(W.phase==='hurt')return `<h1>Stopped. Good call.</h1><div class="card"><p>That move is now resting. If pain is sharp, spreads down a leg, or your knee swells or gives way, stop for today and get it checked.</p></div>
    ${btn('stophere','Stop here for now','primary wide')}<p></p>${btn('elsewhere','Try a different body area','wide')}`;
  if(W.kind==='walk')return `<h1>${W.title}</h1><div class="card"><p>Walking pad or elliptical. Stand tall, relaxed shoulders, comfortable pace.</p><div class="timer" id="time">${fmt(W.phase==='ready'?W.min*60:W.left)}</div></div>
    ${W.phase==='ready'?btn('go','Start','primary wide'):btn('pause',W.paused?'Resume':'Pause','primary wide')}
    <p></p><div class="row">${btn('quit','Cancel')}${W.phase==='work'?btn('early','End early and save'):''}</div>`;
  if(W.kind==='calm')return `<h1>${W.title}</h1><div class="card center"><div class="orb ${W.calm==='breathe'&&W.phase==='work'&&!W.paused?'go':''}"></div><p id="calm" style="min-height:4.5em"><b>${calmText()}</b></p><div class="timer" id="time">${fmt(W.phase==='ready'?W.min*60:W.left)}</div></div>
    ${W.phase==='ready'?btn('go','Start','primary wide'):btn('pause',W.paused?'Resume':'Pause','primary wide')}<p></p>${btn('quit','Cancel','wide')}`;
  const ex=W.moves[W.i],lv=level(ex.id);
  return `<div class="row">${btn('quit','✕')}<b>${W.title} · ${W.i+1}/${W.moves.length}</b><span></span></div>
<div class="bar"><i style="width:${W.i/W.moves.length*100}%"></i></div>
<h1>${ex.name}</h1>
${ex.each?`<p class="center"><b id="side">${W.switched?'Side 2 of 2':'Side 1 of 2'}</b></p>`:''}
<div class="timer" id="time">${fmt(W.phase==='ready'?secs(ex):W.left)}</div>
<p class="center mute small">${ex.area==='mobility'?'Breathe and ease into it':['Slow and steady reps','Slow reps with a 2-second squeeze','Slower still: 4 counts down'][lv-1]}</p>
${W.phase==='ready'?btn('go','Start','primary wide'):btn('pause',W.paused?'Resume':'Pause','primary wide')}
${targetCard(ex)}<div class="row">${btn('swap','Swap move')}${btn('hurt','This hurts')}${btn('skip','Skip')}</div>
${formGuide(ex)}`;
}

function endScreen(){
  const names=W.done.map(id=>EX.find(x=>x.id===id)).filter(Boolean);
  return `<div class="center"><h1>${W.relog?'Your last workout':W.calm?'Saved what you did':'Quest complete! 🎉'}</h1><div class="timer">+${W.xp} XP</div>
${W.bonus?'<p><b>Daily goal bonus included!</b></p>':''}${W.up?`<p><b>LEVEL UP! You are now a ${levelInfo().title}.</b></p>`:''}
${W.fresh.map(f=>`<p>🏅 New badge: <b>${f}</b></p>`).join('')}${W.side?`<p>📜 Side quest complete! <b>+40 XP</b></p>`:''}</div>${W.chap!=null&&W.chap!==undefined?sceneCard(W.chap,{uid:'e',compact:true,label:'📖 New chapter unlocked!'}):''}<div class="center"><p class="mute">${pick(['You kept a promise to yourself.','That counted. Every single rep.','Stronger than you were this morning.','See? You can do this.'])}</p></div>
${logCard()}
<div class="card"><h2>Back and knee check</h2><div class="chips">${btn('feel','Feel fine',W.feel==='ok'?'on':'','ok')}${btn('feel','Something hurt',W.feel==='bad'?'on':'','bad')}</div>
${W.feel==='bad'?`<p class="small">Tap a move to rest it. If pain is sharp or lingers into tomorrow, check with a physio or doctor.</p>${names.map(x=>btn('bench',(S.benched.includes(x.id)?'Resting: ':'Rest ')+x.name,'wide',x.id)).join('<p></p>')||'<p class="small">Ease off the pace next time.</p>'}`:''}</div>
${btn('quit','Done','primary wide')}`;
}

function chart(){
  const d=S.weights.slice(-30);if(d.length<2)return '<p class="small mute">Log twice to see your trend line.</p>';
  const v=d.map(x=>x.lb),lo=Math.min(...v)-2,hi=Math.max(...v)+2;
  const t=d.map(x=>new Date(x.d+'T12:00').getTime()),span=t[t.length-1]-t[0]||1;
  const pts=d.map((x,i)=>`${(8+(t[i]-t[0])/span*284).toFixed(1)},${(100-(x.lb-lo)/(hi-lo)*90).toFixed(1)}`);
  return `<svg viewBox="0 0 300 110" style="width:100%" role="img" aria-label="Weight trend"><polyline points="${pts.join(' ')}" fill="none" stroke="var(--xp)" stroke-width="3"/>${pts.map(p=>`<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="3.5" fill="var(--accent)"/>`).join('')}</svg><div class="row small mute"><span>${v[0]} lb</span><span>${v[v.length-1]} lb now</span></div>`;
}
const HABITS=[['protein','🍳 Protein at each meal'],['veg','🥦 Half a plate of veg'],['water','💧 Water instead of a sugary drink'],['sleep','😴 7+ hours of sleep']];
const SQUAT=['Stand from a chair with a cushion, using hands','Stand from a chair, no hands','Supported squat to chair height, heels on a towel','Supported squat a bit lower, same towel','Same depth, thinner towel','Deep supported squat, heels flat on the floor'];
const ankleText=a=>`left ${a.l} in, right ${a.r} in`;
function progress(){
  const down=S.startLb&&S.weights.length?lost():0, h=S.habits[day()]||[];
  const next=Math.min(30,(Math.floor(down/5)+1)*5);
  return `<h1>Progress</h1>
<div class="card"><h2>⚖️ The 30 lb journey</h2>${S.startLb?`<p><b>${down.toFixed(1)} lb</b> down. ${down>=30?'You did it!':'Next checkpoint: '+next+' lb.'}</p><div class="bar"><i style="width:${Math.min(100,down/30*100)}%"></i></div>`:'<p class="small mute">Your first entry becomes your starting point.</p>'}
${chart()}<div class="row" style="flex-wrap:nowrap"><input id="lb" type="number" inputmode="decimal" step="0.1" placeholder="Today’s weight (lb)">${btn('weigh','Log','primary')}</div>
<p class="small mute">Aim for about 1–2 lb a week. Daily wobbles are water. Weekly weigh-ins are plenty. Food drives most weight loss, so tick the habits below.</p></div>
<div class="card"><h2>Today’s food & rest habits</h2>${HABITS.map(([id,l])=>btn('habit',(h.includes(id)?'✅ ':'⬜ ')+l,'big'+(h.includes(id)?' on':''),id)).join('')}</div>
<div class="card"><h2>🔓 Deep squat quest</h2><p class="small mute">Go in order. Tick a stage after 10 pain-free reps, heels down, lower back not tucking, and no knee pain or swelling the next day.</p>${SQUAT.map((s,i)=>btn('squat',(S.squat>i?'✅ ':'⬜ ')+(i+1)+'. '+s,'big',i+1)).join('')}
<p class="small"><b>Ankle test (monthly):</b> face a wall, bend your front knee to touch it with heel down. Log the biggest toe-to-wall gap in inches for each leg (0 is fine). Stop if your knee or the front of your ankle pinches. ${S.ankle.length?'Last: <b>'+ankleText(S.ankle[S.ankle.length-1])+'</b>. First: '+ankleText(S.ankle[0])+'.':''}</p>
<div class="row" style="flex-wrap:nowrap"><input id="ankleL" type="number" inputmode="decimal" step="0.25" placeholder="Left"><input id="ankleR" type="number" inputmode="decimal" step="0.25" placeholder="Right">${btn('ankle','Log')}</div></div>
${strengthLog()}
${S.storyOn?`<div class="card"><h2>📖 Story so far</h2>${CHAPTERS.slice(0,chapterAt(trailPts())+1).map((c,i)=>`<details><summary>${c.icon} Chapter ${i+1}: ${c.place}${S.story[i]?' 📜':''}</summary><p class="small">${c.text}</p></details>`).join('')}</div>`:''}
<div class="card"><h2>Badges ${earned().length}/${BADGES.length}</h2><div class="badges">${BADGES.map(b=>`<div class="badge ${b[2]()?'':'locked'}"><b>${b[0]}</b>${b[1]}</div>`).join('')}</div></div>`;
}
function settings(){
  return `<h1>Settings</h1>
<div class="card"><label>Coach calls you<input id="sname" value="${esc(S.name)}" data-c="name"></label><p>Daily quest goal</p><div class="chips">${[1,2,3,4,5].map(n=>btn('goal',n,S.goal===n?'on':'',n)).join('')}</div></div>
<div class="card"><h2>📖 Spark Trail story</h2><p class="small mute">Chapters unlock as you log steps and finish workouts. Side quests give bonus XP.</p>${btn('storytoggle','Story: '+(S.storyOn?'on':'off'),'wide')}</div>
<div class="card"><h2>👟 Step goal</h2><div class="chips">${[[0,'Auto'],[3000,'3k'],[5000,'5k'],[7500,'7.5k'],[10000,'10k']].map(([v,l])=>btn('sgoal',l,S.stepGoal===v?'on':'',v)).join('')}</div><p class="small mute">Auto climbs from your usual day toward 10,000.</p><p>A usual day for me is about</p><div class="chips">${[2000,3000,4000,5000,6000].map(v=>btn('base',v/1000+'k',S.base===v?'on':'',v)).join('')}</div><p class="small mute">Check your Watch’s average in the Health app.</p></div>
<div class="card"><h2>⌚ Optional: copy steps with one tap</h2><p class="small">On your iPhone, open <b>Shortcuts</b>, tap +, and add:</p><ol class="small">
<li><b>Find Health Samples</b>: type is Steps, Start Date is today. Add a filter: Source is your Apple Watch.</li>
<li><b>Calculate Statistics</b>: Sum.</li>
<li><b>Copy to Clipboard</b>.</li></ol><p class="small">Name it “Spark Steps” and add it to your Home Screen. Tap it, open Spark Quest, then tap Paste copied steps. Compare the first result with the Health app.</p>
<p class="small">For nudges, turn on Stand reminders in the Watch’s Activity settings.</p></div>
<div class="card"><h2>Equipment handy</h2><div class="chips">${[['chair','Chair'],['band','Bands'],['db','Dumbbells'],['floor','Floor / mat']].map(([k,l])=>btn('have',(S.have[k]!==false?'✅ ':'⬜ ')+l,'',k)).join('')}</div><p></p>${btn('sound','Sounds: '+(S.sound?'on':'off'),'wide')}</div>
<div class="card"><h2>When to stop</h2>${SAFETY}</div>
<div class="card"><h2>Resting moves</h2>${S.benched.map(id=>{const x=EX.find(e=>e.id===id);return x?btn('bench','Bring back: '+x.name,'wide',id):''}).join('<p></p>')||'<p class="small mute">None.</p>'}</div>
<div class="card"><h2>⏰ Reminders</h2><p class="small">In the iPhone Reminders app, add “Spark time ✨” at 2 or 3 times a day, repeating daily. Tie each to something you already do, like your morning coffee or lunch.</p></div>
<div class="card"><h2>Backup</h2><p class="small">${kept===true?'🔒 Storage is protected: iOS won’t clear it to free up space.':kept===false?'Storage isn’t protected yet. Opening from the Home Screen icon helps.':''}</p><p class="small mute">Your data lives only on this phone. Copy a backup now and then and paste it into Notes.</p><div class="row">${btn('export','Copy backup')}${btn('import','Restore backup')}</div></div>`;
}

function render(){
  const app=$('#app'),nav=$('#nav');
  if(!S.started){app.innerHTML=welcome();nav.innerHTML='';return}
  if(W){app.innerHTML=player();nav.innerHTML='';if(W.phase!=='end'&&W.moves.length)animate();return}
  app.innerHTML=({home,library,progress,settings})[tab]();
  nav.innerHTML=[['home','🏠','Today'],['library','🧍','Form'],['progress','📈','Progress'],['settings','⚙️','Settings']].map(([k,i,l])=>btn('tab',`<b>${i}</b>${l}`,tab===k?'on':'',k)).join('');
  if(tab==='library'&&guide)animate();
}

const A={
  begin(){S.name=$('#name').value.trim();S.started=true;save();protect();scrollTo(0,0)},
  tab(v){tab=v;guide=null;scrollTo(0,0)},
  guide(v){guide=v||null;scrollTo(0,0)},
  slow(){slow=!slow},
  build(v){beep(1,.01);CALM[v]?calm(v):build(v);scrollTo(0,0)},
  walk(v){walk(+v)},
  jump(v){setTimeout(()=>{const e=document.getElementById(v);if(e)e.scrollIntoView({behavior:'smooth'})},0)},
  calm(v){beep(1,.01);calm(v);scrollTo(0,0)},
  slot(v){const [id,m]=v.split(':');walk(+m,id);scrollTo(0,0)},
  base(v){S.base=+v;const t=S.steps[day()];if(t)t.goal=stepGoal();save()},
  go(){W.phase='work';run(W.moves.length?secs(W.moves[W.i]):W.min*60);beep(880);persist()},
  pause(){if(W.paused){run(W.left);beep(880)}else pauseNow();persist()},
  early(){const m=Math.floor((W.min*60-W.left)/60);if(m<1){toast('Keep going for at least a minute!');return}finish(m)},
  quit(){if(W.phase!=='end'&&W.done.length&&confirm('Save the moves you finished?'))finish(0,true);else quit();scrollTo(0,0)},
  skip(){advance();if(W)persist()},
  swap(){const cur=W.moves[W.i];let n=usable(cur.area).find(x=>!W.seen.includes(x.id));
    if(!n){W.seen=W.moves.map(x=>x.id);n=usable(cur.area).find(x=>!W.seen.includes(x.id))}
    if(!n){toast('No other move available');return}clearInterval(tick);W.moves[W.i]=n;W.seen.push(n.id);fresh();persist()},
  hurt(){const cur=W.moves[W.i];if(!S.benched.includes(cur.id))S.benched.push(cur.id);S.hurtAt[cur.id]=S.history.length;clearInterval(tick);W.hurtArea=cur.area;W.phase='hurt';persist();scrollTo(0,0)},
  stophere(){if(W.done.length)finish(0,true);else quit()},
  elsewhere(){const n=['upper','core','legs','mobility'].filter(a=>a!==W.hurtArea).flatMap(a=>choose(a,1,W.moves))[0];
    if(!n){A.stophere();return}W.moves=W.moves.filter((x,i)=>i<=W.i||x.area!==W.hurtArea);W.moves[W.i]=n;W.seen.push(n.id);fresh();persist()},
  rate(v){const [id,f]=v.split(':');saveSet(id,+f);toast(+f>0?'Nice! Noted 💪':+f<0?'Noted. We’ll ease off.':'Logged.')},
  summary(){copy(summary(),'Summary copied')},
  feel(v){W.feel=v},
  bench(v){const i=S.benched.indexOf(v);if(i<0){S.benched.push(v);S.hurtAt[v]=S.history.length}else S.benched.splice(i,1);save()},
  weigh(){const lb=+$('#lb').value;if(!(lb>60&&lb<700)){toast('Enter your weight in pounds');return}
    const before=earned();S.startLb=S.startLb||lb;S.weights=S.weights.filter(w=>w.d!==day());S.weights.push({d:day(),lb});
    const f=earned().filter(b=>!before.includes(b));S.badges=earned();save();if(f.length){confetti();toast('New badge: '+f[0])}else toast('Logged. Trends matter, not single days.')},
  habit(v){const h=S.habits[day()]||[];const i=h.indexOf(v);i<0?h.push(v):h.splice(i,1);S.habits[day()]=h;save()},
  squat(v){v=+v;if(v>S.squat+1){toast('Unlock the earlier stages first');return}S.squat=S.squat===v?v-1:v;S.badges=earned();save();if(S.squat===v)confetti()},
  ankle(){const [a,b]=['#ankleL','#ankleR'].map(i=>$(i).value);if(![a,b].every(v=>v!==''&&+v>=0&&+v<20)){toast('Enter both gaps in inches');return}S.ankle.push({d:day(),l:+a,r:+b});save()},
  goal(v){S.goal=+v;save()},
  easier(v){S.back=Math.max(0,S.back+ +v);const t=S.steps[day()];if(t)t.goal=stepGoal();save()},
  relog(){const i=S.history.map(h=>(h.ex||[]).length>0).lastIndexOf(true);if(i<0)return;const h=S.history[i];W={phase:'end',relog:true,entry:i,xp:h.xp,fresh:[],done:h.ex,moves:[],feel:null};scrollTo(0,0)},
  sgoal(v){S.stepGoal=+v;const t=S.steps[day()];if(t)t.goal=stepGoal();save()},
  typesteps(){addSteps($('#steps').value)},
  yesteps(){addSteps($('#steps').value,addDays(day(),-1))},
  paste(){if(!navigator.clipboard?.readText){toast('Type your steps in the box instead');return}
    navigator.clipboard.readText().then(t=>{addSteps(t,day(),true);render()}).catch(()=>toast('Paste was blocked. Type the number instead'))},
  have(v){S.have[v]=S.have[v]===false;save()},
  sound(){S.sound=!S.sound;save()},
  storytoggle(){S.storyOn=!S.storyOn;save()},
  export(){copy(JSON.stringify(S),'Backup copied')},
  import(){const t=prompt('Paste your backup:');if(!t)return;try{const o=JSON.parse(t);if(!Array.isArray(o.history))throw 0;S=Object.assign(defaults(),o);save();toast('Restored')}catch(e){toast('That backup did not look right')}},
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;A[a](b.dataset.v);if(a!=='export'&&a!=='summary'&&a!=='jump')render()});
document.addEventListener('input',e=>{if(e.target.id==='note'&&W){S.history[W.entry].note=e.target.value.slice(0,500);save()}});
document.addEventListener('change',e=>{if(e.target.dataset.log&&W)saveSet(e.target.dataset.log);if(e.target.dataset.c==='name'){S.name=e.target.value.trim();save()}});
let shown=day();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(W&&W.phase==='work'&&W.kind!=='walk'&&!W.paused){pauseNow();persist()}}
  else if(!W&&shown!==day()){shown=day();render()}
  else if(W&&W.kind!=='walk'&&W.phase==='work')render();
});
// Ask iOS to keep this app's data even when the phone is low on space.
let kept=null;
function protect(){try{navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{kept=p;if(tab==='settings'&&!W)render()}).catch(()=>{})}catch(e){}}
restore();
if(S.started)protect();
if(W&&W.kind==='walk'&&W.running){W.paused=false;W.date=day(new Date(Math.min(W.end,Date.now())));tick=setInterval(step,250)}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
