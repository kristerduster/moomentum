const $=s=>document.querySelector(s),KEY='moomentum';
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>iso(new Date()),dt=s=>new Date(s+'T12:00'),add=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const nice=s=>dt(s).toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'}),esc=s=>String(s??'').replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const hm=m=>`${Math.floor(Math.round(m)/60)} hr ${Math.round(m)%60} min`,uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const G=(id,name,cat,type,target,per,x)=>({id,name,cat,type,target,per,start:today(),...x});
const fresh=()=>({goals:[G('sleep','Sleep','Health','avg',480,'day',{time:1}),G('run','Run','Health','count',1,'week',{dist:1}),G('lift','Lift','Health','count',1,'week'),G('books','Books','Growth','count',1,'month',{book:1})],logs:[],skip:[],set:{theme:'Dark',color:'Burgundy',week:'Monday',unit:'mi'}});
let S,broken=false;try{const r=localStorage.getItem(KEY);S=r?JSON.parse(r):fresh()}catch(e){S=fresh();broken=true}
let V={p:'today'};
const save=()=>{if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Could not save. Phone storage may be full.')}};
const goal=id=>S.goals.find(g=>g.id===id),logs=id=>S.logs.filter(l=>l.g===id&&!(goal(id).book&&!l.done));
const weekStart=s=>add(s,-((dt(s).getDay()-(S.set.week==='Monday'?1:0)+7)%7));
const from=per=>per==='week'?weekStart(today()):per==='month'?today().slice(0,8)+'01':today().slice(0,4)+'-01-01';
const fmt=(g,v)=>g.time?hm(v):+v.toFixed(1);
const targetText=g=>g.type==='milestone'?'Reach it once':g.type==='avg'?`${fmt(g,g.target)} a day`:`${g.type==='limit'?'At most ':''}${g.target} a ${g.per}`;
function value(g,a,b){
  const L=logs(g.id).filter(l=>l.date>=a&&l.date<=b);
  if(g.type==='milestone')return logs(g.id).length?1:0;
  if(g.type==='avg'){const n=new Set(L.map(l=>l.date)).size;return n?L.reduce((s,l)=>s+l.v,0)/n:null}
  const first=logs(g.id).map(l=>l.date).concat(g.start).sort()[0],s=first>a?first:a;
  const days=Math.round((dt(b)-dt(s))/864e5)+1;
  return L.length/Math.max(1,days/(g.per==='day'?1:g.per==='week'?7:30.44));
}
const color=(g,v)=>{if(v==null)return'g';const t=g.type==='milestone'?1:g.target,r=v/t;return g.type==='limit'?(r<=1?'g':r<=1.25?'y':'r'):(r>=1?'g':r>=.75?'y':'r')};
function bar(g,v){
  const q=(v||0)/(g.type==="milestone"?1:g.target)*80,p=Math.min(100,q>=80?Math.max(92,q):q),label={g:'on pace',y:'slightly behind',r:'behind'}[color(g,v)];
  return`<div class="bar" role="img" aria-label="${label}"><i style="width:100%;height:6px;background:#46313a"></i><i style="width:${p}%;height:18px;background:url(${color(g,v)}.png) left bottom/112px 100% repeat-x"></i><b></b><img alt="" src="cow.png" style="left:max(0px,min(calc(100% - 34px),calc(${p}% - 17px)))"></div>`;
}
function streak(g){
  if(g.type==='milestone')return 0;
  const month=g.type!=='avg'&&g.per==='month',day=g.type!=='avg'&&g.per==='day';let n=0,a=month?from('month'):day?today():weekStart(today());
  for(let i=0;i<1000;i++){
    const d=dt(a);d.setMonth(d.getMonth()+1);const b=month?add(iso(d),-1):day?a:add(a,6);
    const L=logs(g.id).filter(l=>l.date>=a&&l.date<=b),v=g.type==='avg'?value(g,a,b):L.length;
    const ok=g.type==='limit'?v<=g.target&&b>=g.start:v!=null&&v>=g.target;
    if(ok)n++;else if(i||g.type==='limit')break;
    if(month){const p=dt(a);p.setMonth(p.getMonth()-1);a=iso(p)}else a=add(a,day?-1:-7);
  }
  return n+(month?' months':day?' days':' weeks');
}
const btn=(a,label,cls='',x='')=>`<button data-a="${a}" class="${cls}" ${x}>${label}</button>`;
const chips=(a,list,cur)=>`<div class="row">${list.map(o=>btn(a,o,'grow'+(o===cur?' on':''),`data-v="${o}"`)).join('')}</div>`;
const opts=(list,cur)=>list.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`}).join('');
const sel=(n,list,cur,cls='')=>`<select name="${n}" aria-label="${n}" class="${cls}">${opts(list,cur)}</select>`;
const card=(x,cls='',attr='')=>`<div class="card ${cls}" ${attr}>${x}</div>`;
const time=m=>`<div class="row mid">${sel('h',[...Array(17).keys()],Math.floor(m/60),'f')}hr${sel('m',[...Array(60).keys()],m%60,'f')}min</div>`;
const field=(label,x)=>card(`<small>${label}</small>${x}`);
const input=(n,v='',x='')=>`<input name="${n}" aria-label="${n}" value="${esc(v)}" ${x}>`;
function pickDate(){
  const t=today(),w=weekStart(V.week||V.date);
  return chips('when',['Today','Pick date'],V.pick?'Pick date':'Today')+(V.pick?card(`<div class="row">${btn('wk','&lt;','flat','data-v="-7"')}<input type="date" name="date" value="${V.date}" max="${t}" aria-label="Date">${btn('wk','&gt;','flat','data-v="7"')}</div><div class="days">${[...Array(7).keys()].map(i=>{const d=add(w,i);return btn('day',`${'SMTWTFS'[dt(d).getDay()]}<br>${+d.slice(8)}`,d===V.date?'on':'',`data-v="${d}" ${d>t?'disabled':''}`)}).join('')}</div>`):'');
}
function entry(l){
  const g=goal(l.g),bits=[g.time&&g.type==='avg'?hm(l.v):g.type==='avg'?l.v:'',l.dist?`${l.dist} ${l.unit}`:'',l.dur?hm(l.dur):'',l.note];
  return card(`<div class="row"><div>${g.book?esc(l.title):nice(l.date)}<br><small>${esc(bits.filter(Boolean).join(', '))}</small></div><div class="row">${btn('edit','Edit','',`data-v="${l.id}"`)}${btn('del','Delete','flat',`data-v="${l.id}"`)}</div></div>`,'',`id="e${l.id}"`);
}
const nav=()=>`<nav class="row">${['today','history','goals'].map(p=>btn('go',p[0].toUpperCase()+p.slice(1),'grow flat'+(V.p===p?' on':''),`data-v="${p}"`)).join('')}</nav>`;
const homeBtn=btn('go','<svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8M5 10v10h14V10" fill="none" stroke="currentColor" stroke-width="2"/></svg>','flat','data-v="today" aria-label="Today"');
const pages={
today(){
  const t=today(),sl=goal('sleep');let miss='';
  if(sl){for(let i=1;i<=7;i++){const d=add(t,-i);if(d>=sl.start&&!S.skip.includes(d)&&!logs('sleep').some(l=>l.date===d)){miss=card(`No sleep logged for ${nice(d)}<div class="row">${btn('missed','Add','grow main',`data-v="${d}"`)}${btn('skip','Skip','grow',`data-v="${d}"`)}</div>`,'hl');break}}}
  return['Today',miss+S.goals.map(g=>{const v=value(g,from('year'),t);return card(`<div class="row"><div><b>${esc(g.name)}</b>${g.start>t?`<br><small>Starts ${nice(g.start)}</small>`:''}</div>${btn('log','+','sm main',`data-v="${g.id}" aria-label="Log ${esc(g.name)}"`)}</div>${bar(g,v)}`,'',`data-a="open" data-v="${g.id}"`)}).join(''),btn('go','<svg width="22" height="16"><path d="M0 2h22M0 8h22M0 14h22" stroke="currentColor" stroke-width="2"/></svg>','flat','data-v="settings" aria-label="Settings"'),1];
},
log(){
  const g=goal(V.g),l=V.l||{},ex=g.cat==='Health'&&g.type==='count';
  let f=pickDate();
  if(g.type==='avg')f+=g.time?card(time(l.v??g.target)):field('Amount',input('v',l.v,'inputmode="decimal"'));
  if(g.dist)f+=field('Distance <span class="req">*</span>',`<div class="row mid">${input('dist',l.dist,'inputmode="decimal" class="f"')}${sel('unit',['mi','km'],l.unit||S.set.unit,'f')}</div>`);
  if(ex)f+=field('Duration',time(l.dur||0));
  if(!(g.type==='avg'&&g.time))f+=field('Description',input('note',l.note));
  return[(V.l?'Edit ':'Log ')+g.name,f+btn('saveLog','Save','main'),homeBtn];
},
detail(){
  const g=goal(V.g),t=today(),v=value(g,from('year'),t),has=new Set(logs(g.id).map(l=>l.date)),first=t.slice(0,8)+'01',pad=(dt(first).getDay()-(S.set.week==='Monday'?1:0)+7)%7,n=new Date(+t.slice(0,4),+t.slice(5,7),0).getDate();
  const cal=`<div class="days">${'<span></span>'.repeat(pad)}${[...Array(n).keys()].map(i=>`<span style="padding:6px 0;border-radius:8px;${has.has(add(first,i))?'background:var(--acc);color:#fff':''}">${i+1}</span>`).join('')}</div>`;
  const avg=g.type==='milestone'?(v?'Done':'Not yet'):v==null?'Nothing logged yet':`Average: ${fmt(g,v)}${g.type==='avg'?'':' a '+g.per}`;
  return[g.name,card(`<b>${avg}</b><small>Goal: ${targetText(g)}</small>${g.type==='milestone'?'':`<small>Current streak: ${streak(g)}</small>`}${bar(g,v)}`)+card(cal)+btn('log','Log entry','main',`data-v="${g.id}"`)+btn('form','Edit goal','',`data-v="${g.id}"`)+btn('delGoal','Delete goal','flat',`data-v="${g.id}"`),homeBtn];
},
history(){
  const g=goal(V.g)||S.goals[0];if(!g)return['History','Add a goal first.'];
  const per=V.per||'Year',a=from(per.toLowerCase()),t=today(),L=logs(g.id).filter(l=>l.date>=a).sort((x,y)=>y.date.localeCompare(x.date)),v=value(g,a,t);
  const n=L.length,head=g.type==='avg'?(v==null?'Nothing logged':'Average: '+fmt(g,v)):g.type==='milestone'?(v?'Done':'Not yet'):`${per==='Year'?'Average: '+fmt(g,v)+' a '+g.per:n+' this '+per.toLowerCase()}`;
  const shown=per!=='Year'&&g.type!=='avg'&&g.per===per.toLowerCase()?n:per==='Week'&&g.per==='month'?null:v;
  return['History',sel('goal',S.goals.map(x=>[x.id,x.name]),g.id)+chips('per',['Week','Month','Year'],per)+card(`<b>${head}</b><small>Goal: ${targetText(g)}</small>${shown===null?'':bar(g,shown)}`)+L.map(entry).join('')];
},
books(){
  const tab=V.tab||'Currently reading',L=S.logs.filter(l=>goal(l.g)?.book&&!!l.done===(tab==='Finished'));
  return['Books',chips('tab',['Currently reading','Finished'],tab)+L.map(l=>card(`<b>${esc(l.title)}</b><small>${esc(l.author)}</small>${l.done?`<div class="row"><small>Finished: ${nice(l.date)}</small><span style="color:#f0c653">${'★'.repeat(l.stars||0)}${'☆'.repeat(5-(l.stars||0))}</span></div>`:''}<span>${esc(l.note)}</span><div class="row">${btn('edit','Edit','grow',`data-v="${l.id}"`)}${btn('del','Delete','flat',`data-v="${l.id}"`)}</div>`,'',`id="e${l.id}"`)).join('')+btn('log','Add book','main',`data-v="${V.g}"`),homeBtn];
},
book(){
  const l=V.l||{},done=V.done;
  return[V.l?'Edit book':'Add book',chips('done',['Currently reading','Finished'],done?'Finished':'Currently reading')+field('Title <span class="req">*</span>',input('title',l.title))+field('Author',input('author',l.author))+(done?field('Finished on',input('date',V.date,`type="date" max="${today()}"`))+field('Rating',`<div class="row mid">${[1,2,3,4,5].map(i=>btn('star',i<=V.stars?'★':'☆','flat',`data-v="${i}" aria-label="${i} stars"`)).join('')}</div>`):'')+field('Notes',`<textarea name="note" aria-label="Notes">${esc(l.note)}</textarea>`)+btn('saveBook','Save','main'),homeBtn];
},
goals(){
  return['Goals',['Health','Growth','Work & Money','Life'].map(c=>{const L=S.goals.filter(g=>g.cat===c);return L.length?`<small>${esc(c)}</small>`+L.map(g=>card(`<div class="row"><div><b>${esc(g.name)}</b><br><small>${targetText(g)}</small></div>${btn('form','Edit','',`data-v="${g.id}"`)}</div>`)).join(''):''}).join('')+btn('form','New goal','main','data-v=""')];
},
form(){
  const g=V.f;
  return[g.id?'Edit goal':'New goal',field('Name',input('name',g.name))+field('Category',sel('cat',['Health','Growth','Work & Money','Life'],g.cat))+(g.book?'':field('Type',sel('type',[['count','Count'],['yes','Yes or no'],['avg','Average'],['milestone','Milestone'],['limit','Limit']],g.type)))+(g.type==='avg'?field('Measured in',sel('time',[[0,'Number'],[1,'Time']],g.time?1:0))+field('Daily target',g.time?time(g.target||0):input('target',g.target,'inputmode="decimal"')):g.type==='milestone'?'':field(g.type==='limit'?'No more than':g.type==='yes'?'Days':'Times',input('target',g.target,'inputmode="decimal"')+sel('per',[['day','a day'],['week','a week'],['month','a month']],g.per)))+field('Starts',input('start',g.start,'type="date"'))+btn('saveGoal','Save goal','main')+(g.id?btn('delGoal','Delete goal','flat',`data-v="${g.id}"`):''),homeBtn];
},
settings(){
  const s=S.set;
  return['Settings',field('Appearance',chips('theme',['Dark','Light'],s.theme))+field('Color',chips('color',['Burgundy','Forest','Navy'],s.color))+field('Week starts',chips('wkstart',['Monday','Sunday'],s.week))+field('Backup',`<small>Last backup: ${s.backup?nice(s.backup):'never'}</small><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${btn('backup','Back up')}${btn('restore','Restore')}</div><input type="file" name="file" accept=".json,application/json" hidden>`),homeBtn];
}};
function theme(){
  const s=S.set,light=s.theme==='Light',h={Burgundy:345,Forest:150,Navy:220}[s.color],r=document.documentElement.style;
  const c=light?[`hsl(${h} 30% 96%)`,'#fff',`hsl(${h} 35% 13%)`,`hsl(${h} 12% 38%)`]:[`hsl(${h} 25% 8%)`,`hsl(${h} 22% 14%)`,`hsl(${h} 30% 95%)`,`hsl(${h} 14% 74%)`];
  ['bg','card','ink','mut'].forEach((k,i)=>r.setProperty('--'+k,c[i]));r.setProperty('--acc',`hsl(${h} 54% 40%)`);r.setProperty('--line',`hsl(${h} 45% 58%)`);r.colorScheme=light?'light':'dark';
}
function render(){
  theme();const[title,body,right='',tag]=pages[V.p]();
  const top=$('main')?.scrollTop;
  $('#app').innerHTML=`<header><div><h1>${esc(title)}</h1>${tag?'<small>Keep the Moomentum rolling!</small>':''}</div>${right}</header><main>${broken?card('Your saved data could not be read, so nothing will be overwritten. Restore a backup in Settings.'):''}${body}</main>${['today','history','goals'].includes(V.p)?nav():''}`;
  if(V.same)$('main').scrollTop=top;V.same=1;
}
const go=(p,x={})=>{V={p,...x};render()};
const val=n=>$(`[name="${n}"]`)?.value;
const mins=()=>+val('h')*60+ +val('m');
const num=s=>{const n=Number(String(s).replace(',','.'));return n>0&&n<1e6?n:null};
function ask(text,yes,no,onYes,onNo){
  const d=$('#dlg');d.innerHTML=`<p>${esc(text)}</p><form method="dialog" class="row"><button value="n" class="grow">${no}</button><button value="y" class="grow main">${yes}</button></form>`;
  d.returnValue='';d.onclose=()=>d.returnValue==='y'?onYes():d.returnValue==='n'&&onNo?.();d.showModal();
}
/* keep typed values when a page redraws */
function keep(){
  if(V.p==='log'){const g=goal(V.g),l={...V.l};if(val('h')!=null){if(g.type==='avg')l.v=mins();else l.dur=mins()}else if(val('v')!=null)l.v=val('v');for(const k of['dist','unit','note'])if(val(k)!=null)l[k]=val(k);V.draft=l;V.l=V.l?l:null;if(!V.l)V.pre=l}
  if(V.p==='book'){V.pre={title:val('title'),author:val('author'),note:val('note')};V.date=val('date')||V.date}
  if(V.p==='form'){const f=V.f;for(const k of['name','cat','type','per','start'])if(val(k)!=null)f[k]=val(k);if(val('target')!=null)f.target=val('target');if(val('h')!=null)f.target=mins();if(val('time')!=null)f.time=+val('time')}
}
function redraw(change){
  const typed={};document.querySelectorAll('main [name]').forEach(e=>{if(e.type!=='file')typed[e.name]=e.value});
  change();render();
  for(const[k,v]of Object.entries(typed)){const e=$(`main [name="${k}"]`);if(e&&k!=='date')e.value=v}
  keep();
}
function openLog(id,date,l){
  const g=goal(id),d=date||l?.date||today();
  if(g.book)return go('book',{g:id,l,date:d,done:!!l?.done,stars:l?.stars||0});
  go('log',{g:id,l,date:d,pick:d!==today()});
}
const act={
  go:v=>go(v),open:v=>goal(v).book?go('books',{g:v}):go('detail',{g:v}),log:v=>openLog(v||S.goals.find(g=>g.book)?.id),
  missed:v=>openLog('sleep',v),skip:v=>{S.skip.push(v);save();render()},
  when:v=>redraw(()=>{V.pick=v==='Pick date';if(!V.pick)V.date=today();V.week=null}),
  day:v=>redraw(()=>{V.date=v;V.week=null}),
  wk:v=>redraw(()=>{const n=add(weekStart(V.week||V.date),+v);if(n<=today())V.week=n}),
  per:v=>{V.per=v;render()},tab:v=>{V.tab=v;render()},done:v=>redraw(()=>V.done=v==='Finished'),star:v=>redraw(()=>V.stars=+v),
  edit:v=>{const l=S.logs.find(l=>l.id===v);openLog(l.g,l.date,l)},
  del:v=>{$('#e'+v)?.classList.add('hl');ask('Delete this entry?','Delete','Cancel',()=>{S.logs=S.logs.filter(l=>l.id!==v);save();render()},()=>render())},
  form:v=>go('form',{f:v?{...goal(v)}:{name:'',cat:'Life',type:'count',per:'week',target:'',start:today()}}),
  delGoal:v=>ask('Delete this goal and all its entries?','Delete','Cancel',()=>{S.goals=S.goals.filter(g=>g.id!==v);S.logs=S.logs.filter(l=>l.g!==v);save();go('goals')}),
  saveLog(){
    const g=goal(V.g),date=V.date,l={id:V.l?.id||uid(),g:g.id,date,v:1,note:val('note')?.trim()||''};
    if(date>today())return alert('Entries cannot be in the future.');
    if(g.type==='avg'){l.v=g.time?mins():num(val('v'));if(!l.v)return alert('Enter an amount above zero.')}
    if(g.dist){l.dist=num(val('dist'));l.unit=S.set.unit=val('unit');if(!l.dist||l.dist>500)return alert('Enter a distance from 0.01 to 500.')}
    if(val('h')!=null&&g.type!=='avg')l.dur=mins();
    const put=()=>{const i=S.logs.findIndex(x=>x.id===l.id);i<0?S.logs.push(l):S.logs[i]=l;save();go('today')};
    const same=S.logs.find(x=>x.g===g.id&&x.date===date&&x.id!==l.id);
    if(same&&g.type==='yes')return alert('Already logged for that day.');
    if(same&&g.id==='sleep'&&!V.l)return ask('That date already has sleep. Add to that night, or count separately?','Add to night','Separately',()=>{same.v+=l.v;save();go('today')},()=>{l.date=date;l.sep=1;put()});
    put();
  },
  saveBook(){
    const title=val('title').trim();if(!title)return alert('A title is required.');
    const l={id:V.l?.id||uid(),g:V.g,date:V.done?val('date')||today():V.l?.date||today(),done:V.done,title,author:val('author').trim(),note:val('note').trim(),stars:V.stars,v:1};
    if(l.date>today())return alert('Entries cannot be in the future.');
    const i=S.logs.findIndex(x=>x.id===l.id);i<0?S.logs.push(l):S.logs[i]=l;save();go('books',{g:V.g,tab:V.done?'Finished':'Currently reading'});
  },
  saveGoal(){
    keep();const g={...V.f,name:V.f.name.trim()};
    if(!g.name)return alert('Give the goal a name.');
    if(g.type==='milestone')g.target=1;else{g.target=num(g.target);if(!g.target)return alert('Enter a target above zero.')}
    if(g.type==='avg')g.per='day';
    g.start=g.start||today();
    if(g.id)S.goals[S.goals.findIndex(x=>x.id===g.id)]=g;else S.goals.push({...g,id:uid()});
    save();go('goals');
  },
  theme:v=>{S.set.theme=v;save();render()},color:v=>{S.set.color=v;save();render()},wkstart:v=>{S.set.week=v;save();render()},
  restore(){$('[name=file]').click()},
  backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`moomentum-backup-${today()}.json`;a.click();S.set.backup=today();save();render()}
};
/* log page redraws use the draft */
const logPage=pages.log,bookPage=pages.book;
pages.log=()=>{const real=V.l;if(!real&&V.pre)V.l=V.pre;const out=logPage();V.l=real;if(!real)out[0]='Log '+goal(V.g).name;return out};
pages.book=()=>{const real=V.l;if(V.pre)V.l={...real,...V.pre};const out=bookPage();V.l=real;out[0]=real?'Edit book':'Add book';return out};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)act[b.dataset.a](b.dataset.v)});
document.addEventListener('change',e=>{
  const n=e.target.name,v=e.target.value;
  if(n==='goal'){V.g=v;render()}
  if(n==='date'&&V.p==='log'&&v&&v<=today())redraw(()=>{V.date=v;V.week=null});
  if((n==='type'||n==='time')&&V.p==='form'){keep();V.f.target='';render()}
  if(n==='file'&&e.target.files[0])e.target.files[0].text().then(t=>{
    let d;try{d=JSON.parse(t)}catch(x){}
    if(!d||!Array.isArray(d.goals)||!Array.isArray(d.logs)||!d.set||![...d.goals,...d.logs].every(o=>/^[\w-]+$/.test(o.id)))return alert('That is not a Moomentum backup.');
    ask('Replace everything in the app with this backup?','Replace','Cancel',()=>{S={skip:[],...d};broken=false;save();go('today')});
  });
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['today','history','detail'].includes(V.p))render()});
save();render();
navigator.serviceWorker?.register('sw.js');navigator.storage?.persist?.();
