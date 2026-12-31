const groups={heavy:['大重量复合动作',180],compound:['常规复合动作',120],single:['孤立动作',60],core:['核心训练',45],warm:['热身组',60]}
const flags={enabled:true,vibrate:true,sound:false,notify:false,overtime:true}
const labels={enabled:'自动休息计时',vibrate:'震动提醒',sound:'声音提醒',notify:'后台通知',overtime:'显示超时时间'}
const fmt=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
export function category(a){
 if(/^k[a-f]\d+$/.test(a.id)||/卷腹|平板支撑|死虫|举腿|转体/.test(a.zh))return 'core'
 if(/飞鸟|夹胸|弯举|臂屈伸|侧平举|前平举|下压|提踵|伸展|外展|内收|耸肩|腿屈伸|直臂下拉|外旋|内旋|反向蝴蝶机|字举|后踢腿|蚌式开合|勾脚|仰卧上拉/.test(a.zh)&&!a.zh.includes('双杠'))return 'single'
 if(/深蹲|前蹲|硬拉|腿举|倒蹬/.test(a.zh)&&!a.zh.includes('徒手'))return 'heavy'
 return 'compound'
}
export function seconds(p,a,warm=false){
 const key=warm?'warm':category(a)
 return (!warm && Object.hasOwn(p.actions??{},a.id)?p.actions[a.id]:null)??p.defaults?.[key]??groups[key][1]
}
export function validRest(p,r){
 const times=m=>m===undefined||!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.values(m).every(n=>Number.isInteger(n)&&n>0&&n<3600)
 return (p===undefined||!!p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(flags).every(k=>p[k]===undefined||typeof p[k]==='boolean')&&times(p.actions)&&times(p.defaults))&&
 (r===undefined||!!r&&typeof r.set==='string'&&Number.isSafeInteger(r.start)&&Number.isSafeInteger(r.end)&&r.end>r.start&&typeof r.sent==='boolean')
}

export function createRest({getDB,save,render,popup,esc,btn,visible}){
 const bar=document.createElement('aside')
 bar.id='restBar';bar.hidden=true
 document.body.append(bar)
 const prefs=()=>({...flags,...getDB()?.settings.rest})
 const enabled=()=>prefs().enabled
 let audio,target
 function unlock(){
  if(!prefs().sound||!window.AudioContext)return
  audio??=new AudioContext()
  audio.resume().catch(()=>{})
 }
 function signal(p){
  if(p.vibrate)navigator.vibrate?.([200,100,200])
  if(p.sound&&audio){
   const osc=audio.createOscillator(),gain=audio.createGain()
   osc.frequency.value=740
   gain.gain.setValueAtTime(.16,audio.currentTime)
   gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.45)
   osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.46)
  }
  if(document.hidden&&p.notify&&window.Notification?.permission==='granted'&&navigator.serviceWorker)
   navigator.serviceWorker.ready.then(reg=>reg.showNotification('组间休息结束',{tag:'rest',silent:!p.sound})).catch(()=>{})
 }
 function checked(s,a){
  const db=getDB()
  if(!s.done){if(db.activeRest?.set===s.id)delete db.activeRest;return}
  if(!enabled())return
  unlock()
  db.activeRest={set:s.id,start:s.at,end:s.at+1000*seconds(prefs(),a,s.warm),sent:false}
 }
 function hide(){
  bar.hidden=true
  document.body.classList.remove('resting')
 }
 function tick(){
  const db=getDB(),r=db?.activeRest
  if(!r)return hide()
  const p=prefs(),w=db.workouts.find(x=>!x.end)
  const item=w?.items.find(i=>i.sets.some(s=>s.id===r.set&&s.done))
  const left=r.end-Date.now(),over=left<=0
  if(!p.enabled||!item){delete db.activeRest;save();return hide()}
  if(over&&!r.sent){
   r.sent=true
   if(left>-5000)signal(p)
   save()
  }
  if(over&&!p.overtime){delete db.activeRest;save();return hide()}
  if(!visible())return hide()
  const key=r.set+':'+r.start+':'+over
  if(bar.dataset.view!==key){
   bar.dataset.view=key
   const name=db.exercises.find(a=>a.id===item.exercise).zh
   bar.innerHTML=`<div class="row between"><strong>${over?'✓ 休息结束':esc(name)+' · 组间休息'}</strong><b role="timer"></b></div>
   ${over?'':'<progress max="1"></progress>'}<div class="row">${over?'':btn('restLess','−15s','soft')+btn('restMore','+15s','soft')}${btn('restSkip',over?'关闭':'跳过','primary')}</div>`
  }
  bar.querySelector('b').textContent=(over?'+':'')+fmt(Math.abs(Math.ceil(left/1000)))
  if(!over)bar.querySelector('progress').value=left/(r.end-r.start)
  bar.hidden=false;document.body.classList.add('resting')
 }
 setInterval(()=>{if(getDB()?.activeRest)tick()},500)
 document.addEventListener('visibilitychange',tick)
 document.addEventListener('focusin',ev=>{
  if(bar.hidden||!ev.target.matches('main input,main select'))return
  if(ev.target.getBoundingClientRect().bottom>bar.getBoundingClientRect().top)
   ev.target.scrollIntoView({block:'center'})
 })
 function settings(){
  const p=prefs()
  return `<section><h2>组间休息</h2>${Object.keys(flags).filter(k=>k==='enabled'||p.enabled).map(k=>
   `<label class="restSwitch">${labels[k]}<input type="checkbox" role="switch" data-rest="${k}" ${p[k]?'checked':''}></label>`).join('')}
   ${p.enabled?`${p.vibrate&&!navigator.vibrate?'<small>当前浏览器不支持震动</small>':''}${p.notify?'<small>后台通知可能延迟</small>':''}
   <h3>默认休息时间</h3>${Object.entries(groups).map(([k,[name,n]])=>btn('restGroup',name+'<span>'+fmt(p.defaults?.[k]??n)+' ›</span>','restGroup',k)).join('')}
   ${btn('restReset','恢复全部动作推荐时间','block red')}`:''}</section>`
 }
 async function toggle(el){
  const key=el.dataset.rest,p=prefs()
  if(key==='notify'&&el.checked){
   let ok=false
   try{ok=!!navigator.serviceWorker&&await Notification.requestPermission()==='granted'}catch{}
   if(!ok){el.checked=false;alert('未获得通知权限，请检查系统和浏览器设置。')}
  }
  p[key]=el.checked
  const db=getDB()
  db.settings.rest=p
  if(!p.enabled)delete db.activeRest
  if(key==='sound')unlock()
  save();render()
 }
 const chip=a=>enabled()?btn('restEdit',`<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg><span>休息 ${fmt(seconds(prefs(),a))}</span><svg class="restChevron" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M2.5 4.75 7 9.25 11.5 4.75" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,'restChip',a.id):''
 function wheel(unit){
  return `<div class="restDial"><div class="restWheel" id="rest${unit}" role="spinbutton" tabindex="0" aria-label="休息${unit}" aria-valuemin="0" aria-valuemax="59">${Array.from({length:60},(_,i)=>`<div aria-hidden="true"><b>${String(i).padStart(2,'0')}</b></div>`).join('')}</div><span>${unit}</span></div>`
 }
 const position=el=>Math.max(0,Math.min(59,Math.round(el.scrollTop/el.firstElementChild.offsetHeight)))
 function mountWheel(el,initial){
  function update(){
   const i=position(el)
   el.setAttribute('aria-valuenow',i)
   // Only curve the numerals. Each scroll snap target keeps its original box.
   const offset=el.scrollTop/el.firstElementChild.offsetHeight
   for(let j=Math.max(0,i-4);j<=Math.min(59,i+4);j++){
    const d=Math.min(4,Math.abs(j-offset))
    const digit=el.children[j].firstElementChild
    digit.style.transform=`scaleY(${Math.cos(d*Math.PI/9)})`
    digit.style.opacity=Math.max(0,1-.43*d+.045*d*d)
   }
  }
  function set(i){
   el.scrollTop=Math.max(0,Math.min(59,i))*el.firstElementChild.offsetHeight
   update()
  }
  el.onscroll=update
  el.onclick=e=>{if(e.target.parentElement===el)set(Number(e.target.textContent))}
  el.onkeydown=e=>{
   const i=position(el),n=({ArrowUp:i+1,ArrowDown:i-1,Home:0,End:59,PageUp:i+5,PageDown:i-5})[e.key]
   if(n!==undefined){e.preventDefault();set(n)}
  }
  set(initial)
  return set
 }
 function showPicker(id,group){
  const p=prefs(),a=group?null:getDB().exercises.find(x=>x.id===id)
  target={id,group}
  const n=group?p.defaults?.[id]??groups[id][1]:seconds(p,a)
  popup(`<header><h2>组间休息</h2>${btn('close','取消')}</header><section><strong>${group?groups[id][0]:esc(a.zh)}</strong>
  <small>${group?'不影响单独设置过的动作':groups[category(a)][0]+' · 所有训练通用，热身组单独计时'}</small>
  <div class="restWheels"><div class="restHighlight" aria-hidden="true"></div>${wheel('分')}${wheel('秒')}</div>
  <div class="restQuick">${[30,60,90,120,180].map(t=>btn('restQuick',t+'s','',t)).join('')}</div>
  ${btn('restSave','保存','primary space')}${btn('restDefault','恢复推荐值','block')}</section>`)
  target.minutes=mountWheel(document.getElementById('rest分'),Math.floor(n/60))
  target.seconds=mountWheel(document.getElementById('rest秒'),n%60)
 }
 function action(key,id){
  const db=getDB(),p=prefs(),r=db.activeRest
  if(key==='restEdit'||key==='restGroup')return showPicker(id,key==='restGroup')
  const min=document.getElementById('rest分'),sec=document.getElementById('rest秒')
  if(key==='restQuick'){target.minutes(Math.floor(id/60));target.seconds(id%60);return}
  if(key==='restReset'){
   if(!confirm('恢复所有分类及动作的推荐休息时间？'))return
   delete p.defaults;delete p.actions
  }else if(key==='restSave'||key==='restDefault'){
   const n=60*position(min)+position(sec)
   const map=target.group?'defaults':'actions'
   p[map]={...p[map]}
   if(key==='restDefault')delete p[map][target.id]
   else if(!n)return alert('休息时间至少为 1 秒')
   else p[map][target.id]=n
   document.querySelector('dialog').close()
  }else{
   if(!r)return
   if(key==='restSkip'||(key==='restLess'&&r.end-Date.now()<=15000))delete db.activeRest
   else r.end+=key==='restMore'?15000:-15000
   save();tick();return
  }
  db.settings.rest=p;save();render()
 }
 return {tick,checked,chip,settings,toggle,action,hide}
}
