import {createRest} from './rest.mjs'
import {enableMenus} from './menus.mjs'
import {heatView,halfLifeSheet} from './heat.mjs'
import {regions,byId,ranked,weights,defaultHours,hourChoices} from './muscles.mjs'
import {updateCard,showUpdates,checkUpdates} from './updates.mjs'
import {enableTimeline,enableSheet} from './gestures.mjs'
import {demoCard,animateDemo} from './demo.mjs'
import {library} from './library.mjs'
import {uid,now,kg,volumeTerms,itemVolume,workoutVolume,valid,signedLoad,syncFactors,recordWeight,removeWeight,weightOn,duration,upgrade,search,muscles,modes,csv} from './core.mjs'
import {statistics} from './stats.mjs'
const $=q=>document.querySelector(q),main=$('main'),modal=$('dialog')
enableTimeline(main);enableSheet(modal);enableMenus()
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const btn=(a,t,c='',id='')=>`<button class="${c}" ${a==='check'?'aria-label="标记完成" aria-pressed="'+(c==='check')+'"':''} data-a="${a}" data-id="${esc(id)}">${t}</button>`
const opts=(list,value)=>list.map(x=>`<option ${value===x?'selected':''}>${esc(x)}</option>`).join('')
const input=(k,v,p='',type='text')=>`<input type="${type}" data-key="${k}" aria-label="${p||k}" placeholder="${p}" value="${esc(v)}">`
const empty=t=>`<section class="sub center">${t}</section>`
const pad=n=>String(n).padStart(2,'0')
const date=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const today=()=>date(new Date())
const wall=(w,t)=>new Date(t+w.offset*60000).toISOString().slice(0,16)
const clock=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':')
const show=n=>Number(n.toFixed(3))
const icons=['M3 9v6m3-9v12m0-6h12m0-6v12m3-9v6','M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15h3','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z','M3 17l6-6 4 4 8-10M14 5h7v7','M9.5 3.6 10 2h4l.5 1.6a2 2 0 0 0 2.8 1.2l1.5-.8 2 3.5-1.2 1a2 2 0 0 0 0 3l1.2 1-2 3.5-1.5-.8a2 2 0 0 0-2.8 1.2L14 18h-4l-.5-1.6a2 2 0 0 0-2.8-1.2l-1.5.8-2-3.5 1.2-1a2 2 0 0 0 0-3l-1.2-1 2-3.5 1.5.8a2 2 0 0 0 2.8-1.2ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z']
const icon=(i,size=24)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[i]}"/></svg>`
icons.push('M2 12h5l3-9 4 18 3-9h5')
const tabs=['训练','历史记录','动作库','进步统计',null,'肌群疲劳']
let externalOnly=false
let db,store,revision=0,failed=false,page=1,beforeSettings=1,selected='',month=today().slice(0,7),editing='',picker='',statId='',range='全部',threshold=10,query='',filter=''
const rest=createRest({getDB:()=>db,save,render,popup,esc,btn,visible:()=>page===0&&!editing&&!picker})
const editingCompleted=new Set(),collapsed=new Set(),openDetails=new Set()
const ex=id=>db.exercises.find(e=>e.id===id)
const finished=()=>db.workouts.filter(w=>w.end).sort((a,b)=>b.start-a.start)
const current=()=>db.workouts.find(w=>editing?w.id===editing:!w.end)
const paused=w=>w.pauses.at(-1)?.[1]===null
const fail=()=>{failed=true;$('#error').textContent='本地存储失败或其他窗口已修改记录。请先到设置导出 JSON，再刷新页面。'}
function commit(data=db){
 if(failed)return Promise.reject(Error('本地存储不可用'))
 // 在同一个读写事务中检测其他窗口的修改，避免覆盖。
 const expected=revision++
 return new Promise((resolve,reject)=>{
  const tx=store.transaction('data','readwrite'),table=tx.objectStore('data')
  const read=table.get('revision'),snapshot=structuredClone(data)
  read.onsuccess=()=>{
   if((read.result??0)!==expected)return tx.abort()
   table.put(snapshot,'log');table.put(expected+1,'revision')
  }
  tx.oncomplete=resolve
  tx.onabort=()=>{fail();reject(Error('保存失败'))}
 })
}
function save(){commit().catch(()=>{} )}
const request=indexedDB.open('strength-log',1)
request.onupgradeneeded=()=>request.result.createObjectStore('data')
request.onerror=fail
request.onsuccess=()=>{
 store=request.result
 const table=store.transaction('data').objectStore('data'),r=table.get('revision'),log=table.get('log')
 log.onsuccess=()=>{
  revision=r.result??0
  try{
   db=log.result?upgrade(log.result):{schemaVersion:2,exercises:library.map(({primary,secondary,...rest})=>rest),settings:{unit:'kg',factorRevision:1,bodyWeight:null,bodyWeightInitialized:false,weighIns:[]},workouts:[]}
   page=current()?0:1
   if(!log.result)save()
   render()
  }catch{ $('#error').textContent='读取失败，原数据已保留。' }
 }
}
// 排在此前的写事务之后，确认保存成功再允许更新重载。
function flush(){
 return new Promise((resolve,reject)=>{
  const tx=store.transaction('data','readonly')
  tx.objectStore('data').get('revision')
  tx.oncomplete=()=>failed?reject():resolve()
  tx.onabort=reject
 })
}
function summary(period,rows){
 const days=new Set(rows.map(w=>w.date)).size,total=rows.reduce((n,w)=>n+duration(w),0)
 const volume=rows.reduce((sum,w)=>sum+workoutVolume(w),0)
 const compact=volume.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1}).toLowerCase()
 return `<tr><th scope="row">${period}</th><td>${days}</td><td>${rows.length}</td><td>${clock(total)}</td><td>${rows.length?clock(Math.round(total/rows.length)):'—'}</td><td title="${volumeText(volume)}" aria-label="${volumeText(volume)}">${volume>=10000?compact:Math.round(volume)}</td></tr>`
}
function week(day){
 const d=new Date(day+'T12:00')
 d.setDate(d.getDate()-(d.getDay()+6)%7)
 return Array.from({length:7},(_,i)=>{const a=new Date(d);a.setDate(a.getDate()+i);return date(a)})
}
const volumeText=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:2})+' kg'
const dayVolume=n=>n>=1000000?Number((n/1000000).toFixed(1))+'M':n>=10000?Number((n/1000).toFixed(n<100000?1:0))+'k':String(Number(n.toFixed(n<100?1:0)))
function areaSummary(areas){
 if(!areas.length)return '记录'
 if(areas.length===1)return areas[0]
 const pair=areas.slice(0,2).join('·')
 if(areas.length===2&&pair.length<=4)return pair
 return areas[0]+' +'+(areas.length-1)
}
function timeline(rows){
 return rows.length?`<section class="list timeline">${rows.map(w=>'<div class="swipe">'+btn('edit',`<div class="row between"><span>${w.date}　${wall(w,w.start).slice(11)}</span><span class="sub">${clock(duration(w))} 〉</span></div><small class="listVolume">总容量 ${volumeText(workoutVolume(w))}</small><small>${w.items.map(e=>esc(ex(e.exercise).zh)).join('、')||'无动作'}</small>`,'entry',w.id)+btn('deleteRow','删除','delete-row',w.id)+'</div>').join('')}</section>`:empty('暂无训练记录')
}
const bodyAreas={胸:'胸',背:'背上菱下竖',肩:'前中后',臀:'臀侧',腿:'股腘收腿',核心:'腹斜',手臂:'二三臂'}
function trainingDays(rows){
 const days=new Map()
 for(const w of rows){
  if(!days.has(w.date))days.set(w.date,new Map())
  const tally=days.get(w.date)
  for(const item of w.items){
   const count=item.sets.filter(s=>s.done).length
   if(!count)continue
   const muscles=ranked(ex(item.exercise))
   const main=muscles.filter(r=>r.weight===muscles[0].weight).map(r=>byId.get(r.muscleId).code)
   for(const [name,codes] of Object.entries(bodyAreas)){
    if(main.some(code=>codes.includes(code)))tally.set(name,(tally.get(name)||0)+count)
   }
  }
 }
 return new Map([...days].map(([day,tally])=>[day,[...tally.keys()].sort((a,b)=>tally.get(b)-tally.get(a))]))
}
function history(){
 const rows=finished(),monthly=rows.filter(w=>w.date.startsWith(month)),days=week(today())
 const first=new Date(month+'-01T12:00'),count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
 const trained=trainingDays(monthly),start=(first.getDay()+6)%7
 const totals=new Map()
 for(const w of monthly)totals.set(w.date,(totals.get(w.date)??0)+workoutVolume(w))
 const cells=Array.from({length:Math.ceil((start+count)/7)*7},(_,index)=>{
  const n=index-start+1
  if(n<1||n>count)return `<span class="outside">${new Date(first.getFullYear(),first.getMonth(),n).getDate()}</span>`
  const d=month+'-'+pad(n),areas=trained.get(d)
  const text=areas?.length?areas.join('、'):areas?'有记录':''
  return `<button data-a="day" data-id="${d}" aria-label="${d} ${text} ${areas?volumeText(totals.get(d)): ''}" aria-pressed="${selected===d}" ${today()===d?'aria-current="date"':''}>
   <span class="dayNumber">${n}</span>${areas?`<span class="dayVolume">${dayVolume(totals.get(d))}</span><span class="areaTag">${areaSummary(areas)}</span>`:''}</button>`
 }).join('')
 const info=selected&&trained.has(selected)?`<div class="dayInfo">${selected.slice(5).replace('-',' 月 ')} 日 · ${[volumeText(totals.get(selected)),...trained.get(selected)].join(' · ')}</div>`:''
 return `<section class="calendar"><div class="row between monthTitle">${btn('month','‹','',-1)}<b>${first.getFullYear()} 年 ${first.getMonth()+1} 月</b>${btn('month','›','',1)}</div>
 <div class="grid">${[...'一二三四五六日'].map(t=>'<small>'+t+'</small>').join('')}${cells}</div>${info}</section><section class="periods">
 <table aria-label="训练汇总"><thead><tr><th></th><th>天数</th><th>次数</th><th>累计时长</th><th>平均时长</th><th>总容量 kg</th></tr></thead>
 <tbody>${summary('本月',monthly)}${summary('本周',rows.filter(w=>days.includes(w.date)))}</tbody></table></section>
 <div class="row between"><b>${selected||'全部训练'}</b>${selected?btn('all','全部'):''}${btn('past','＋ 补录')}</div>${timeline(selected?rows.filter(w=>w.date===selected):rows)}`
}
function listing(){
 const rows=search(db,query,filter,picker!=='add')
 return rows.length?rows.map(e=>btn('choose',`<div class="row between"><span>${esc(e.zh)}${e.archived?' · 已归档':''}<small>${esc(e.en)}</small></span><small class="muscle-pair">${ranked(e).slice(0,2).map(r=>byId.get(r.muscleId).zh).join('<br>')||'待确认'}</small></div>`,'entry',e.id)).join(''):empty('没有匹配的动作')
}
document.addEventListener('beforetoggle',ev=>{
 const menu=ev.target
 if(menu.id!=='muscleMenu'||ev.newState!=='open')return
 const box=$('#filter').getBoundingClientRect()
 menu.style.top=(box.bottom+5)+'px'
 menu.style.right=(innerWidth-box.right)+'px'
 menu.style.maxHeight=Math.max(110,innerHeight-box.bottom-25)+'px'
},true)
function libraryView(){
 const filters=`<div class="filters"><input id="q" type="search" placeholder="动作或肌群" value="${esc(query)}"><button type="button" aria-label="筛选肌群" popovertarget="muscleMenu" id="filter">${filter||'全部'}</button>
 <div id="muscleMenu" class="roundMenu" popover>${['全部',...muscles,'待确认'].map((v,i)=>btn('muscle',v,'',i?v:'').replace('<button ',`<button aria-pressed="${v===(filter||'全部')}" `)).join('')}</div></div>`
 const list=`${picker!=='stats'?btn('new','＋ 自定义动作','block'):''}<section class="list" id="results">${listing()}</section>`
 return picker?`<div class="picker-top"><header><h2>选择动作</h2>${btn('close','关闭')}</header>${filters}</div>${list}`:filters+list
}
// 直接用页面滚动，避免 iOS 在弹窗内再次裁剪列表。
let previousScroll=0
function openPicker(kind){
 previousScroll=window.scrollY
 picker=kind;query=filter=''
 rest.hide();main.classList.add('picking')
 main.innerHTML=libraryView()
 scrollTo(0,0)
}
function leavePicker(){
 picker=query=filter=''
 main.classList.remove('picking')
 render()
 scrollTo(0,previousScroll)
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!document.querySelector('.roundMenu:popover-open')&&picker&&!modal.open)leavePicker()
})
function popup(html){modal.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function mappingEditor(e){
 const active=e?ranked(e):[]
 const other=regions.filter(r=>!active.some(x=>x.muscleId===r.id))
 function row({id,zh,en},value=0){
  return `<label class="contribution"><span>${zh}<small>${en}</small></span>
   <select aria-label="${zh}" data-region="${id}">${weights.map((v,i)=>`<option value="${v}" ${value===v?'selected':''}>${['主练 1','协同 0.5','次要 0.25','不计 0'][i]}</option>`).join('')}</select></label>`
 }
 return `<section class="mapping"><h2>肌群贡献</h2>
 <small>${active.length?'修改后，历史刺激按新权重重算。':'待确认 · 未配置的组将单独标记。'}${e?.legacyMuscles?.length?'原分类：'+esc(e.legacyMuscles.join('、')):''}</small>
 ${active.map(x=>row(byId.get(x.muscleId),x.weight)).join('')}
 ${other.length?`<details ${active.length?'':'open'}><summary>选择其他肌群</summary>${other.map(r=>row(r)).join('')}</details>`:''}</section>`
}
function exerciseForm(e){
 const locked=e&&!e.custom
 popup(`<header class="sheet-title" tabindex="-1" autofocus><h2>${e?'动作详情':'自定义动作'}</h2>${btn('close','关闭')}</header>${demoCard(e,esc)}<form id="exercise" data-id="${e?.id||''}"><section><fieldset style="border:0;padding:0" ${locked?'disabled':''}>
 ${[['zh','中文名'],['en','英文名'],['aliases','别名（逗号分隔）'],['equipment','器械'],['notes','备注']].map(([k,t])=>`<label>${t}${input(k,e?.[k],t)}</label>`).join('')}
 </fieldset><label>默认负重方式<select id="mode">${opts(modes,modes[e?.mode])}</select></label>
 <label>自重系数（0–1）<input type="number" inputmode="decimal" required min="0" max="1" step="any" data-key="bodyweightFactor" value="${e?.bodyweightFactor??0}"></label></section>
 ${mappingEditor(e)}<button class="primary">保存动作</button></form>${e?.custom?btn('archive',e.archived?'取消归档':'归档动作','red block',e.id):''}`)
 animateDemo(e?.id)
}
document.onsubmit=async event=>{
 event.preventDefault()
 const f=event.target,id=f.dataset.id
 if(f.id==='weighForm')return submitWeight(f)
 if(f.id==='times')return correctTime(f)
 const data=Object.fromEntries([...f.querySelectorAll('input')].map(el=>[el.dataset.key,el.value.trim()]))
 data.aliases=data.aliases.split(/[,，、]/).map(x=>x.trim()).filter(Boolean)
 if(!data.zh||!data.en)return alert('请填写中英文名')
 const muscleContributions=[...f.querySelectorAll('[data-region]')].filter(x=>+x.value).map(x=>({muscleId:x.dataset.region,weight:+x.value}))
 const e=ex(id)||{id:uid(),custom:true,archived:false,createdAt:now()}
 Object.assign(e,e.custom?data:{},{bodyweightFactor:Number(data.bodyweightFactor),muscleContributions,mode:$('#mode').selectedIndex,updatedAt:now()})
 if(!id)db.exercises.push(e)
 else syncFactors(db)
 if(picker==='add')add(e.id)
 else if(!id){query=data.zh;filter=''}
 f.inert=true
 try{await commit()}catch{return}finally{f.inert=false}
 modal.close();if(picker)leavePicker();else render()
}
function create(past){
 const t=now(),d=past?new Date((selected||today())+'T12:00'):new Date(t)
 const w={id:uid(),start:+d,end:past?+d:null,offset:-d.getTimezoneOffset(),zone:Intl.DateTimeFormat().resolvedOptions().timeZone,date:date(d),pauses:[],override:null,notes:'',gymId:null,bodyWeight:weightOn(db.settings,date(d)),items:[]}
 db.workouts.push(w)
 if(past){editing=w.id;times(w,true)}
}
function times(w,adding=false){
 popup(`<header><h2>修正时间</h2>${btn('close','关闭')}</header><form id="times" data-adding="${adding}"><section><small>${esc(w.zone)} · UTC${w.offset>=0?'+':''}${w.offset/60}</small>
 <label>开始时间${input('start',wall(w,w.start),'开始时间','datetime-local')}</label>
 ${w.end?`<label>结束时间${input('end',wall(w,w.end),'结束时间','datetime-local')}</label>`:''}
 <label>有效时长（秒，留空自动计算）${input('override',w.override,'自动计算','number')}</label>
 <small>修改起止时间将清除原暂停区间，按显示的时区偏移计算。</small></section><button class="primary">保存时间</button></form>`)
}
// 以会话创建时的偏移解析墙上时间，旅行后编辑仍保留原本地日期。
function correctTime(f){
 const w=current(),read=k=>f.querySelector('[data-key='+k+']').value
 const parse=k=>read(k)===wall(w,w[k])?w[k]:Date.parse(read(k)+'Z')-w.offset*60000
 if(!read('start')||w.end&&!read('end'))return alert('请填写时间')
 const a=parse('start'),b=w.end?parse('end'):null,v=read('override')
 if(!/^\d{4}-/.test(read('start'))||!(a>0&&a<=(b??now()))||w.end&&!b||!Number.isSafeInteger(+v)||+v<0)return alert('请检查起止时间和有效秒数')
 const changedDay=w.date!==read('start').slice(0,10)
 if(a!==w.start||b!==w.end)w.pauses=[]
 Object.assign(w,{start:a,end:b,date:read('start').slice(0,10),override:v===''?null:+v})
 if(changedDay||f.dataset.adding==='true')w.bodyWeight=weightOn(db.settings,w.date)
 month=w.date.slice(0,7);selected=w.date
 modal.close();save();render()
}
function newSet(e){
 const prev=e.sets.at(-1)
 e.sets.push({id:uid(),notes:'',done:false,at:null,warm:false,rir:null,n:prev?.n??'',weight:prev?.weight??'',kg:prev?.kg??null,unit:prev?.unit??itemUnit(e),side:prev?.side??'',basis:''})
}
function add(id){
 const e={id:uid(),exercise:id,bodyweightFactor:ex(id).bodyweightFactor,notes:'',mode:ex(id).mode,profileId:null,barKg:null,sets:[]}
 newSet(e);current().items.push(e)
}
function previous(w,e){
 for(const old of finished()){
  if(old.start>=w.start)continue
  const item=old.items.find(a=>a.exercise===e.exercise&&a.mode===e.mode&&a.profileId===e.profileId&&a.sets.some(s=>s.done))
  if(item)return item.sets.filter(s=>s.done)
 }
 return []
}
function details(id,title,content){
 return `<details data-open="${id}" ${openDetails.has(id)?'open':''}><summary>${title}</summary>${content}</details>`
}
document.addEventListener('toggle',ev=>{
 const el=ev.target
 if(el.dataset.open&&el.isConnected)openDetails[el.open?'add':'delete'](el.dataset.open)
},true)
// Keep each recorded weight in its original unit until the user edits it.
function itemUnit(e){
 return e.displayUnit??e.sets.at(-1)?.unit??db.settings.unit
}
function displayWeight(s,unit){
 if(!s.weight||s.unit===unit||s.kg===null)return s.weight
 return String(show(s.kg/kg('1',unit)))
}
function setRow(e,s,i,last){
 const m=e.mode,weight=m!==6,time=m===6,unit=itemUnit(e)
 const ref=last&&last.side===s.side?(weight?show(last.kg/kg('1',unit))+'×':'')+last.n+(time?'秒':''):'—'
 const num=(key,decimal)=>`<input data-key="${key}" inputmode="${key==='weight'&&signedLoad(m,e.allowAssistance||e.bodyweightFactor)?'text':decimal?'decimal':'numeric'}" aria-label="${key==='weight'?'总重':time?'秒':'次数'}" placeholder="${key==='weight'&&m===3?'0':'—'}" value="${esc(key==='weight'?displayWeight(s,unit):s[key])}">`
 return `<div data-set="${s.id}" class="setBlock swipe"><div class="setContent"><div class="set">
 ${btn('options',`<b>${i+1}</b><span>${s.warm?'热身':'正式'}${s.side?'·'+s.side[0]:''}</span>`,'setKind'+(s.warm?' warm':''))}<small>${esc(ref)}</small>
 ${weight?num('weight',true):'<small>—</small>'}${num('n',time)}
 ${s.warm?'<small>—</small>':`<select aria-label="RIR" title="还能做几次，0 为力竭" class="rir ${s.rir==null?'defaultRir':''}" data-key="rir"><option value="" ${s.rir==null?'selected':''}>2*</option>${[0,1,2,3,4,5,6].map(n=>`<option value="${n}" ${s.rir===n?'selected':''}>${n}</option>`).join('')}</select>`}
 ${btn('check',s.done?'✓':'○',s.done?'check':'chip')}</div>
 ${openDetails.has(s.id)?`<div class="row setOptions">
 <select aria-label="组类型" data-key="warm">${opts(['正式组','热身组'],s.warm?'热身组':'正式组')}</select>
 <select aria-label="侧别" data-key="side">${['','左','右','双侧'].map((v,i)=>`<option value="${v}" ${s.side===v?'selected':''}>${['未指定','左侧','右侧','双侧'][i]}</option>`).join('')}</select>
 </div>`:''}</div>${btn('removeSet','删除','delete-row')}</div>`

}
function addButton(action,label,style){
 return btn(action,`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${label}</span>`,style+' workoutAdd')
}
function itemTool(action,label,path){
 return `<button data-a="${action}" aria-label="${label}" title="${label}"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`
}
function volumeFormula(w,e){
 if(e.mode===6)return '计时动作不计入容量'
 const rows=e.sets.map((s,i)=>{
  if(!s.done)return ''
  const {external,body,volume}=volumeTerms(s,e,w.bodyWeight)
  let load=String(show(external))
  if(body){
   load=w.bodyWeight+' × '+e.bodyweightFactor
   if(external)load+=(external<0?' − ':' + ')+show(Math.abs(external))
   load='('+load+')'
  }
  if(external+body<0)load='max(0, '+load+')'
  const result=volumeText(volume)
  return `<div><small>第 ${i+1} 组${s.warm?' · 热身':''}</small><span>${load} × ${Number(s.n)} = ${result}</span></div>`
 }).join('')
 if(!rows)return '暂无已完成的组'
 const note=e.bodyweightFactor?(w.bodyWeight?`体重 ${w.bodyWeight} kg · 系数 ${e.bodyweightFactor}`:'未设置体重，仅计外重'):''
 return (note?`<small>${note}</small>`:'')+rows
}
function itemView(w,e,i){
 const a=ex(e.exercise),last=previous(w,e),closed=collapsed.has(e.id)
 return `<section data-item="${e.id}"><div class="itemHeading">
 ${btn('collapse',`${esc(a.zh)}<small>${esc(a.en)}</small>`,'entry')}
 <div class="itemTools" role="group" aria-label="动作操作">
 ${i>0?itemTool('up','上移','M12 20V4m-7 7 7-7 7 7') : ''}
 ${i<w.items.length-1?itemTool('down','下移','M12 4v16m-7-7 7 7 7-7') : ''}
 ${itemTool('removeItem','删除动作','M3.5 6h17M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5.5 6l.9 14a1.5 1.5 0 0 0 1.5 1.4h8.2a1.5 1.5 0 0 0 1.5-1.4l.9-14M10 10v7m4-7v7')}
 ${itemTool('collapse',closed?'展开动作':'收起动作',closed?'M4 12h16M12 4v16':'M4 12h16')}
 </div></div>
 ${w.end?details('volume:'+e.id,`<span class="itemVolume">容量 ${volumeText(itemVolume(e,w.bodyWeight))}</span>`,`<div class="volumeFormula">${volumeFormula(w,e)}</div>`):''}
 ${closed?'':`
 ${details(e.id,'动作设置',`${w.end?'':rest.chip(a)}
 <div class="row itemUnits"><select aria-label="负重方式" data-key="mode">${opts(modes,modes[e.mode])}</select>
 ${e.mode!==6?`<select aria-label="重量单位" data-key="unit">${opts(['kg','lb'],itemUnit(e))}</select>`:''}</div>
 ${input('notes',e.notes,'动作备注')}`)}
 <div class="set sub setLabels"><span>组</span><span>上次</span><span>${e.mode!==6?(e.mode===5?'助力 ':e.mode===3||e.mode===4?'外重 ':'总重 ')+itemUnit(e):'—'}</span><span>${e.mode===6?'秒':'次数'}</span><span>RIR</span><span>完成</span></div>
 ${e.sets.map((s,j)=>setRow(e,s,j,last[j])).join('')}
 ${addButton('addSet','添加组','soft')}`}</section>`
}
function externalLabel(w){
 const external=workoutVolume(w,true)
 return external===workoutVolume(w)?'':'外重容量 '+volumeText(external)
}
function workout(w){
 return `<section><div class="row between sessionMeta"><small>${w.date}　${wall(w,w.start).slice(11)}${w.end?' – '+wall(w,w.end).replace(w.date+'T','').replace('T',' '):paused(w)?' · 暂停中':''}</small>${btn('time','修正时间','mini')}</div>
 <div class="row between sessionMetrics"><b class="clock" id="clock">${clock(duration(w))}</b><div><small>总容量</small><b id="workoutVolume">${volumeText(workoutVolume(w))}</b><small id="externalVolume">${externalLabel(w)}</small></div></div>
 ${w.end?'':`<div class="row space sessionActions">${btn('pause',paused(w)?'继续':'暂停','soft')}${btn('finish','结束训练','primary')}${btn('delete','删除训练','primary deleteTraining')}</div>`}
 ${w.end?btn('fixWeight','本次体重　'+(w.bodyWeight==null?'未设置':w.bodyWeight+' kg')+' ›','snapshotWeight'):''}
 ${input('notes',w.notes,'训练备注')}</section>
 ${w.items.map((e,i)=>itemView(w,e,i)).join('')}${addButton('pick','添加动作','primary')}
 ${w.end?btn('back','完成编辑','block space')+btn('delete','删除本次训练','block red workoutRemove'):''}`
}
let allWeights=false
function weightRows(){
 const {weighIns,originalWeight}=db.settings
 const rows=weighIns.slice().reverse()
 if(originalWeight!=null)rows.push({date:'original',kg:originalWeight})
 const visible=allWeights?rows:rows.slice(0,3)
 return visible.map(({date,kg})=>`<div class="swipe">
 ${btn('weigh',`<span class="row between"><span>${date==='original'?'原设置':date}</span><span>${kg} kg</span></span>`,'entry',date)}
 ${btn('removeWeight','删除','delete-row',date)}</div>`).join('')+
 (rows.length>3?btn('showWeights',allWeights?'收起记录':'查看全部 '+rows.length+' 条','block mini'):'')
}
function weightForm(day,w){
 const original=day==='original'
 const value=w?w.bodyWeight:original?db.settings.originalWeight:db.settings.weighIns.find(r=>r.date===day)?.kg
 popup(`<header><h2>${w?'修正本次体重':day?'修改体重':'补录体重'}</h2>${btn('close','关闭')}</header>
 <form id="weighForm" data-kind="${w?'snapshot':original?'original':'record'}"><section>
 ${w||original?'':`<label>日期<input name="day" type="date" max="${today()}" required value="${day||today()}" ${day?'readonly':''}></label>`}
 <label>体重（kg）<input name="mass" type="number" inputmode="decimal" step="any" min="0" required value="${value??''}"></label>
 </section><button class="primary">保存</button></form>`)
}
async function submitWeight(form){
 const kg=form.elements.mass.valueAsNumber
 if(!(kg>0&&Number.isFinite(kg)))return alert('请输入大于 0 的体重（kg）')
 const settings=db.settings
 if(form.dataset.kind==='snapshot')current().bodyWeight=kg
 else if(form.dataset.kind==='original'){
  settings.originalWeight=kg
  if(!settings.weighIns.length){settings.bodyWeight=kg;for(const workout of db.workouts)workout.bodyWeight=kg}
 }else recordWeight(db,form.elements.day.value,kg)
 form.inert=true
 try{await commit()}catch{return}finally{form.inert=false}
 modal.close();render()
}
let weightRange='近月'
function weightTrend(){
 const {weighIns,bodyWeight}=db.settings
 const start=new Date(today()+'T12:00')
 start.setDate(start.getDate()-(weightRange==='近月'?29:89))
 const since=weightRange==='全部'?'':date(start)
 const rows=weighIns.filter(r=>r.date>=since)
 const first=rows[0],last=rows.at(-1)
 const delta=(a,b)=>!a||!b?'—':(a.kg>b.kg?'+':'')+show(a.kg-b.kg)+' kg'
 const cards=[['当前体重',bodyWeight==null?'—':bodyWeight+' kg'],['较上次',delta(weighIns.at(-1),weighIns.at(-2))],['期间变化',rows.length>1?delta(last,first):'—']]
 let chart=''
 if(rows.length>1){
  const values=rows.map(r=>r.kg),min=Math.min(...values),max=Math.max(...values)
  const coords=rows.map(r=>[12+276*(Date.parse(r.date)-Date.parse(first.date))/(Date.parse(last.date)-Date.parse(first.date)),max===min?49:84-70*(r.kg-min)/(max-min)])
  chart=`<svg class="weightPlot" viewBox="0 0 300 100" role="img" aria-label="体重趋势，最低 ${min}，最高 ${max} 千克">
  <polyline points="${coords.map(pair=>pair.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  ${coords.map(([x,y],i)=>rows.length<=45||!i||i===rows.length-1?`<circle cx="${x}" cy="${y}" r="3" fill="currentColor"><title>${rows[i].date} · ${rows[i].kg} kg</title></circle>`:'').join('')}</svg>
  <div class="row between sub">${[first,last].map(r=>`<span>${r.date} · ${r.kg} kg</span>`).join('')}</div>`
 }else chart=`<small class="space">${last?last.date+' · '+last.kg+' kg':'暂无称重记录'}</small>`
 return `<section class="weightTrend"><div class="row between"><h2>体重趋势</h2>
 <select id="weightRange" aria-label="体重时间范围">${opts(['近月','三月','全部'],weightRange)}</select></div>
 <div class="capacityStats">${cards.map(([label,value])=>`<div><small>${label}</small>${value}</div>`).join('')}</div>${chart}</section>`
}

function settings(){
 return `<section>默认单位<select id="unit">${opts(['kg','lb'],db.settings.unit)}</select>
 </section><section><div class="row between"><h2>体重记录</h2>${btn('weigh','＋ 补录')}</div>
 <label>今日体重（kg）<input id="bodyWeight" inputmode="decimal" placeholder="${db.settings.bodyWeight==null?'未设置':'最近 '+db.settings.bodyWeight+' kg'}" value="${db.settings.weighIns.findLast(r=>r.date===today())?.kg??''}"></label>
 <div id="weightRows" class="list timeline">${weightRows()}</div></section>
 ${rest.settings()}
 <section><h2>本地数据</h2><p class="sub space">记录仅存于本机浏览器，清理数据或换机前请导出备份。</p>
 ${btn('json','导出 JSON 备份','primary')}${btn('csv','导出逐组 CSV','block space')}<label>从 JSON 恢复（完整替换）<input id="file" type="file" accept=".json,application/json"></label></section>${updateCard()}`
}
function download(format){
 const a=document.createElement('a'),json=format==='json'
 a.href=URL.createObjectURL(new Blob([json?JSON.stringify({...db,exportedAt:new Date().toISOString()}):csv(db)],{type:json?'application/json':'text/csv;charset=utf-8'}))
 a.download='力量日志-'+today()+'.'+format
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function restore(el){
 try{
  const file=el.files[0];if(!file)return
  const data=upgrade(JSON.parse(await file.text()))
  if(typeof data.exportedAt!=='string'||!Number.isFinite(Date.parse(data.exportedAt)))throw Error()
  if(!confirm(`备份含 ${data.exercises.length} 个动作、${data.workouts.length} 次训练。将覆盖当前全部记录，建议先导出 JSON。确定替换？`))return
  document.body.inert=true
  await commit(data);db=data;editing=statId=selected='';page=current()?0:1;month=today().slice(0,7);render();alert('恢复完成')
 }catch{alert('恢复失败，请检查备份文件。原有数据未被替换。')}
 finally{document.body.inert=false;el.value=''}
}
function render(){
 rest.tick()
 const w=current()
 const title=editing?'训练详情':tabs[page]||'设置'
 main.innerHTML=`<header><div><h1>${title}</h1>${page===0?'<small>'+new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})+'</small>':''}</div>${editing?btn('back','返回'):page===4?btn('nav','完成','',beforeSettings):`<button data-a="settings" aria-label="设置" title="设置" class="settings-link">${icon(4,30)}</button>`}</header>`+
 (editing?workout(w):page===5?heatView(db):page===0?workout(w):page===1?history():page===2?libraryView():page===3?statistics(db,statId,range,threshold,{weightTrend:statId?'':weightTrend(),externalOnly,esc,btn,opts,empty,show,today,date,volumeText,dayVolume}):settings())
 const nav=$('nav')
 if(!nav.childElementCount)nav.innerHTML=[5,0,1,2,3].map(i=>btn('nav',icon(i,22)+tabs[i],i===0?'trainTab':'',i)).join('')
 for(const button of nav.children){
  const active=+button.dataset.id===page
  button.classList.toggle('active',active)
  if(active)button.setAttribute('aria-current','page')
  else button.removeAttribute('aria-current')
 }
 refreshClocks()
 if(page===4)showUpdates()
}
function refreshHeat(){
 if(page===5&&!editing&&!picker&&!document.hidden&&!main.querySelector('details[open]'))render()
}
setInterval(refreshHeat,60000)
document.addEventListener('visibilitychange',refreshHeat)
function refreshClocks(){
 const button=$('.trainTab')
 if(!button||!db)return
 // Editing history changes current(), but the dock always follows the live session.
 const live=db.workouts.find(w=>!w.end)
 const t=now(),full=$('#clock')
 if(full&&current())full.textContent=clock(duration(current(),t))
 const remaining=db.activeRest?Math.ceil((db.activeRest.end-t)/1000):0
 const state=!live?'idle':remaining>0?'rest':paused(live)?'paused':'running'
 if(button.dataset.state!==state){
  button.dataset.state=state
  if(!live){
   button.innerHTML=icon(0,22)+tabs[0]
   button.removeAttribute('aria-label')
   return
  }
  const hand=state==='paused'?'M10 11v5m4-5v5':'M12 9v4.5l3 1.5'
  button.innerHTML=state==='rest'?
   '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14M5 21h14M7 3v3c0 3 5 5 5 6s-5 3-5 6v3M17 3v3c0 3-5 5-5 6s5 3 5 6v3M8 7h8M9 18h6"/></svg><span></span>':
   `<svg aria-hidden="true" width="23"  height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="13.5" r="8.3"/><path d="M10 2h4m-2 0v3m6 2 1.6-1.6${hand}"/></svg><span></span>`
 }
 if(!live)return
 const elapsed=state==='rest'?remaining:duration(live,t),time=clock(elapsed)
 const short=elapsed<3600?time.slice(3):time.replace(/^0/,'')
 const label=button.querySelector('span')
 if(label.textContent!==short){
  label.textContent=short
  button.classList.toggle('hours',elapsed>=3600)
  button.setAttribute('aria-label',state==='rest'?`返回训练，休息剩余 ${short}`:`返回训练，${state==='paused'?'已暂停，':''}训练时长 ${time}`)
 }
}
setInterval(refreshClocks,500)
document.addEventListener('visibilitychange',refreshClocks)
function context(el){
 const w=current(),e=w?.items.find(x=>x.id===el.closest('[data-item]')?.dataset.item),s=e?.sets.find(x=>x.id===el.closest('[data-set]')?.dataset.set)
 return {w,e,s}
}
function changeLife(id,hours){
 if(id&&(!byId.has(id)||!hourChoices.includes(hours)))return
 const overrides={...db.settings.halfLives}
 for(const key of id?[id]:byId.keys()){
  const value=id?hours:defaultHours[key]
  if(value===defaultHours[key])delete overrides[key]
  else overrides[key]=value
  const select=$('#life-'+key)
  select.value=String(value)
  select.nextElementSibling.disabled=value===defaultHours[key]
 }
 db.settings.halfLives=overrides
 delete db.settings.halfLife
 save()
 render()
}
document.oninput=ev=>{
 const el=ev.target,k=el.dataset.key
 if(el.id==='q'){
  query=$('#q').value
  $('#results').innerHTML=listing();if(picker)scrollTo(0,0);return
 }
 if(el.dataset.life)return changeLife(el.dataset.life,+el.value)
 if(el.id==='unit'){db.settings.unit=el.value;save();return}
 if(!k||el.closest('form'))return
 const {w,e,s}=context(el)
 if(k==='unit'){e.displayUnit=el.value}
 else if(k==='mode'){
  if(e.sets.some(x=>x.n||x.weight)&&!confirm('切换口径将清空此动作的组数据，继续？'))return render()
  e.mode=el.selectedIndex;e.sets=[];newSet(e)
 }else if(k==='notes')(s||e||w).notes=el.value
 else{
  if(k==='weight')s.unit=itemUnit(e)
  if(k==='side')s.basis=''
  if(k==='warm')delete s.assumedFormal
  s[k]=k==='rir'?(el.selectedIndex?Number(el.value):null):k==='warm'?!!el.selectedIndex:el.value
  const v=kg(s.weight,s.unit);s.kg=Number.isFinite(v)?v:null
  if(s.done&&!valid(s,e.mode,e.allowAssistance||e.bodyweightFactor)){
   editingCompleted.add(s.id)
   s.done=false;s.at=null
   const b=el.closest('[data-set]').querySelector('[data-a=check]');b.setAttribute('aria-pressed','false');b.className='chip';b.textContent='○'
  }else if(editingCompleted.has(s.id)&&valid(s,e.mode,e.allowAssistance||e.bodyweightFactor)){
   editingCompleted.delete(s.id);s.done=true;s.at=now()
   const b=el.closest('[data-set]').querySelector('[data-a=check]');b.setAttribute('aria-pressed','true');b.className='check';b.textContent='✓'
  }
 }
 if(s&&(k==='weight'||k==='n')){
  $('#workoutVolume').textContent=volumeText(workoutVolume(w))
  $('#externalVolume').textContent=externalLabel(w)
  const label=el.closest('[data-item]').querySelector('.itemVolume')
  if(label){
   label.textContent='容量 '+volumeText(itemVolume(e,w.bodyWeight))
   label.closest('details').querySelector('.volumeFormula').innerHTML=volumeFormula(w,e)
  }
 }
 save();if(el.tagName==='SELECT')render()
}
document.addEventListener('focusout',ev=>{const id=ev.target.closest('[data-set]')?.dataset.set;editingCompleted.delete(id)})
document.onchange=ev=>{
 const el=ev.target
 if(el.id==='weightRange'){weightRange=el.value;render();return}
 if(el.id==='bodyWeight'){
  const raw=el.value.trim()
  if(raw&&(!/^(?:\d+\.?\d*|\.\d+)$/.test(raw)||!Number.isFinite(+raw)||+raw<=0)){
   el.value=db.settings.weighIns.findLast(r=>r.date===today())?.kg??''
   return alert('请输入大于 0 的体重（kg）')
  }
  if(!raw){el.value=db.settings.weighIns.findLast(r=>r.date===today())?.kg??'';return}
  recordWeight(db,today(),+raw)
  $('#weightRows').innerHTML=weightRows()
  save()
  return
 }
 if(el.dataset.rest)return rest.toggle(el)
 if(el.id==='file')restore(el)
 if(el.id==='range'){range=el.value;render()}
 if(el.classList.contains('threshold')&&Number.isSafeInteger(+el.value)&&+el.value>0){const open=[...main.querySelectorAll('.results details')].map(d=>d.open)
  threshold=+el.value
  render()
  main.querySelectorAll('.results details').forEach((d,i)=>d.open=open[i])}
}
modal.onclose=()=>{if(modal.open)return;modal.replaceChildren();if(!picker&&page!==2)query=filter=''}
document.onclick=async ev=>{
 const b=ev.target.closest('[data-a]')
 if(!b)return
 const {a,id}=b.dataset,{w,e,s}=context(b)
 const toggle=(set,key)=>set.has(key)?set.delete(key):set.add(key)
 let dirty=false,top=false
 if(a.startsWith('rest')){rest.action(a,id);refreshClocks();return}
 switch(a){
 case 'showWeights':allWeights=!allWeights;$('#weightRows').innerHTML=weightRows();return
 case 'fixWeight':return weightForm('',w)
 case 'weigh':return weightForm(id)
 case 'removeWeight':
  if(!confirm('删除这条体重记录并按最近称重日期重算训练容量？'))return
  removeWeight(db,id);dirty=true;break
 case 'lives':return popup(halfLifeSheet(db.settings))
 case 'resetLife':return changeLife(id,defaultHours[id])
 case 'resetLives':
  if(confirm('恢复全部 20 个肌群的默认半衰期？训练记录会保留。'))changeLife()
  return
 case 'muscle':{
  filter=id
  const menu=$('#muscleMenu')
  menu.hidePopover()
  for(const option of menu.children)option.setAttribute('aria-pressed',option===b)
  $('#filter').textContent=id||'全部'
  $('#results').innerHTML=listing()
  scrollTo(0,0)
  return
 }
 case 'nav':
  if(page===+id&&!editing)return
  document.activeElement?.blur()
  page=+id;editing=query=filter=picker=''
  if(page===0&&!current()){create(false);dirty=true}
  top=true;break
 case 'volumeMode':externalOnly=id==='external';break
 case 'allExercises':statId='';break
 case 'update':return checkUpdates(flush)
 case 'settings':beforeSettings=page;page=4;top=true;break
 case 'past':create(true);dirty=top=true;break
 case 'time':return times(w)
 case 'back':editing='';top=true;break
 case 'month':{
  const d=new Date(month+'-01T12:00');d.setMonth(d.getMonth()+Number(id));month=date(d).slice(0,7);selected='';break
 }
 case 'day':selected=selected===id?'':id;break
 case 'all':selected='';break
 case 'edit':editing=id;top=true;break
 case 'close':return modal.open?modal.close():leavePicker()
 case 'pick':case 'stats':
  return openPicker(a==='pick'?'add':'stats')
 case 'new':return exerciseForm()
 case 'choose':
  if(!picker)return exerciseForm(ex(id))
  if(picker==='stats')statId=id
  else{add(id);dirty=true}
  if(dirty)save()
  leavePicker()
  if(dirty)main.querySelector('[data-item]:last-of-type')?.scrollIntoView()
  return
 case 'archive' :ex(id).archived=!ex(id).archived;modal.close();dirty=true;break
 case 'json':case 'csv':return download(a)
 case 'collapse':toggle(collapsed,e.id);break
 case 'options':toggle(openDetails,s.id);break
 case 'addSet':newSet(e);dirty=true;break
 case 'check':
  if(!s.done&&!valid(s,e.mode,e.allowAssistance||e.bodyweightFactor))return alert(e.mode===6?'请输入大于零的秒数':'请填写正整数次数'+(e.mode===3?'':signedLoad(e.mode,e.allowAssistance||e.bodyweightFactor)?'和有效重量':'和非负总重（可填 0）'))
  s.done=!s.done;s.at=s.done?now():null;if(!w.end)rest.checked(s,ex(e.exercise));dirty=true;break
 case 'removeSet':
  if((s.done||s.notes||s.n||s.weight)&&!confirm('删除这一组？'))return
  e.sets.splice(e.sets.indexOf(s),1);dirty=true;break
 case 'removeItem':
  if(!confirm('删除此动作及全部组？'))return
  w.items.splice(w.items.indexOf(e),1);dirty=true;break
 case 'up':case 'down':{
  const i=w.items.indexOf(e);w.items.splice(i,1);w.items.splice(i+(a==='up'?-1:1),0,e);dirty=true;break
 }
 case 'pause':
  if(paused(w))w.pauses.at(-1)[1]=now()
  else w.pauses.push([now(),null])
  dirty=true;break
 case 'finish':{
  const count=w.items.flatMap(x=>x.sets).filter(x=>!x.done).length
  if(count&&!confirm('还有 '+count+' 组未完成。确定丢弃这些组并结束？取消将保留草稿。'))return
  for(const x of w.items)x.sets=x.sets.filter(y=>y.done)
  delete db.activeRest;w.end=now();if(paused(w))w.pauses.at(-1)[1]=w.end
  page=1;month=w.date.slice(0,7);selected='';dirty=top=true;break
 }
 case 'deleteRow':case 'delete':{
  const target=a==='deleteRow'?db.workouts.find(x=>x.id===id&&x.end):w
  if(!target||!confirm('永久删除 '+target.date+' '+wall(target,target.start).slice(11)+' 的训练及所有组？'))return
  const next={...db,workouts:db.workouts.filter(x=>x!==target)}
  if(!target.end)delete next.activeRest
  document.body.inert=true
  try{await commit(next);db=next}catch{return}finally{document.body.inert=false}
  if(!target.end){page=1;selected='';month=today().slice(0,7)}
  editing='';top=a==='delete';break
 }
 }
 if(dirty&&(a==='pause'||a==='finish')){
  document.body.inert=true
  try{await commit()}catch{return}finally{document.body.inert=false}
 }else if(dirty)save()
 render()
 if(top)scrollTo(0,0)

}
