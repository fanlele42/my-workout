import {validRest} from './rest.mjs'
import {regions,validMapping,ranked,validHalfLives} from './muscles.mjs'
import {library,oldFactors} from './library.mjs'
export const muscles=regions.map(r=>r.zh)
const baseline=new Map(library.map(e=>[e.id,e]))
export const modes=['总重量','单侧 / 每只','器械标重','自重','额外负重','助力','计时','史密斯加片','史密斯含杆']
const legacy='胸 背 肩 腿 臀 肱二头 肱三头 核心 小腿 前臂'.split(' ')
export const now=()=>Date.now()
export function uid(){
 if(crypto.randomUUID)return crypto.randomUUID()
 // 局域网 HTTP 预览中无法使用 randomUUID。
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 bytes[6]=(bytes[6]&15)|64
 bytes[8]=(bytes[8]&63)|128
 return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')
}
export const kg=(v,u)=>v===''?null:Number(v)*(u==='lb'?0.45359237:1)
export const weighted=m=>m!==3&&m!==6
// Assistance was originally recorded as a positive magnitude. Keep raw records intact.
export function volumeTerms(set,item,bodyWeight,externalOnly=false){
 const kg=set.kg??0
 const external=item.mode===5?-Math.abs(kg):kg
 const body=externalOnly?0:(item.bodyweightFactor??0)*(bodyWeight??0)
 const effective=Math.max(0,external+body)
 return {external,body,effective,volume:effective*Number(set.n)}
}
export function setVolume(set,item,bodyWeight,externalOnly=false){
 if(!set.done||item.mode===6)return 0
 return volumeTerms(set,item,bodyWeight,externalOnly).volume
}
export function itemVolume(item,bodyWeight,externalOnly=false){
 return item.sets.reduce((sum,s)=>sum+setVolume(s,item,bodyWeight,externalOnly),0)
}
export function workoutVolume(w,externalOnly=false){
 return w.items.reduce((sum,item)=>sum+itemVolume(item,w.bodyWeight,externalOnly),0)
}
const validBody=v=>Number.isFinite(v)&&v>0
const validFactor=v=>Number.isFinite(v)&&v>=0&&v<=1
const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&
 Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
export function weightOn(settings,day){
 const rows=settings.weighIns
 if(!rows?.length)return settings.bodyWeight??null
 // Sorted ISO days, measured at UTC midnight so DST cannot break ties.
 let lo=0,hi=rows.length
 while(lo<hi){
  const mid=Math.floor((lo+hi)/2)
  if(rows[mid].date<day)lo=mid+1
  else hi=mid
 }
 if(!lo)return rows[0].kg
 if(lo===rows.length)return rows[lo-1].kg
 const t=Date.parse(day)
 return t-Date.parse(rows[lo-1].date)<=Date.parse(rows[lo].date)-t?rows[lo-1].kg:rows[lo].kg
}
function rematch(db){
 for(const w of db.workouts)w.bodyWeight=weightOn(db.settings,w.date)
 db.settings.nearestWeight=true
}
export function recordWeight(db,day,kg){
 if(!validDay(day)||!validBody(kg))throw RangeError('体重记录无效')
 const rows=db.settings.weighIns??=[]
 const existing=rows.find(r=>r.date===day)
 if(existing)existing.kg=kg
 else{
  rows.push({date:day,kg})
  rows.sort((a,b)=>a.date.localeCompare(b.date))
 }
 setBodyWeight(db,rows.at(-1).kg)
 rematch(db)
}
export function removeWeight(db,day){
 const settings=db.settings
 if(day==='original')delete settings.originalWeight
 else settings.weighIns=settings.weighIns.filter(r=>r.date!==day)
 setBodyWeight(db,settings.weighIns.at(-1)?.kg??settings.originalWeight??null)
 rematch(db)
}
// Exercise factors are global corrections. Body weight stays specific to each workout.
export function syncFactors(db){
 const factors=new Map(db.exercises.map(e=>[e.id,e.bodyweightFactor]))
 for(const w of db.workouts)for(const item of w.items){
  if(item.bodyweightFactor>0&&item.sets.some(s=>s.kg<0))item.allowAssistance=true
  item.bodyweightFactor=factors.get(item.exercise)
 }
}
export function setBodyWeight(db,value){
 if(value!==null&&!validBody(value))throw RangeError('请输入有效体重')
 const first=value!==null&&!db.settings.bodyWeightInitialized
 db.settings.bodyWeight=value
 if(!first)return
 db.settings.bodyWeightInitialized=true
 for(const w of db.workouts)w.bodyWeight??=value
}
export const signedLoad=(mode,factor)=>[3,4,5].includes(mode)||factor>0
export function duration(w,t=now()){
 return w.override??Math.max(0,Math.floor(((w.end??t)-w.start-w.pauses.reduce((n,[a,b])=>n+(b??t)-a,0))/1000))
}
export function valid(s,m,factor=0){
 const number=v=>typeof v==='string'&&/^(?:\d+\.?\d*|\.\d+)$/.test(v)&&Number.isFinite(+v)
 return number(s.n)&&+s.n>0&&(m===6||Number.isSafeInteger(+s.n))&&(m===6||m===3&&s.weight===''||number(s.weight)||
  signedLoad(m,factor)&&typeof s.weight==='string'&&s.weight.startsWith('-')&&number(s.weight.slice(1)))
}
export function estimate(w,n){return n===1?w:n<=10?w*(1+n/30):null}
// 只从已结束的会话派生统计，不合并不同侧别、器械或负重口径。
export function groups(workouts,id,from=''){
 const out=new Map()
 for(const w of workouts.filter(w=>w.end&&w.date>=from).sort((a,b)=>a.start-b.start)){
  for(const e of w.items.filter(e=>e.exercise===id)){
   for(const s of e.sets.filter(s=>s.done&&!s.warm)){
    const single=s.side==='左'||s.side==='右'
    const key=[modes[single&&e.mode===0?1:e.mode],e.profileId,s.side,single?'':s.basis].filter(Boolean).join(' · ')
    if(!out.has(key))out.set(key,{mode:e.mode,sessions:[]})
    const list=out.get(key).sessions
    if(list.at(-1)?.w!==w)list.push({w,rows:[]})
    list.at(-1).rows.push({k:e.mode===5?Math.abs(s.kg):s.kg,n:+s.n,date:w.date,s,volume:setVolume(s,e,w.bodyWeight),external:setVolume(s,e,null)})
   }
  }
 }
 return out
}
export function metrics(rows,m,externalOnly=false){
 const best=fn=>Math.max(...rows.map(fn))
 const est=rows.map(r=>estimate(r.k,r.n)).filter(v=>v!=null)
 if(m===6)return {'最长 · 秒':best(r=>r.n)}
 const volume={'训练量 · kg×次':rows.reduce((sum,r)=>sum+(r[externalOnly?'external':'volume']??setVolume({kg:r.k,n:r.n,done:true},{mode:m},null)),0)}
 if(m===3)return {'最多 · 次':best(r=>r.n),...volume}
 if(m===5)return {'最少助力 · kg':Math.min(...rows.map(r=>r.k)),'最多 · 次':best(r=>r.n),...volume}
 if(m===4)return {'最大额外负重 · kg':best(r=>r.k),'最多 · 次':best(r=>r.n),...volume}
 return {'最大重量 · kg':best(r=>r.k),'估算 1RM · kg':est.length?Math.max(...est):null,...volume}
}
export function record(rows,m,n){
 const eligible=rows.filter(r=>r.n>=n)
 const v=(m===5?Math.min:Math.max)(...eligible.map(r=>r.k))
 return eligible.filter(r=>r.k===v)
}
const normalize=s=>s.toLowerCase().replace(/[\s-]/g,'')
function near(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 return a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i+1)||a.slice(i)===b[i+1]+b[i]+b.slice(i+2)
}
export function search(db,q,muscle='',archive=false){
 const hits=new Map()
 for(const w of db.workouts)for(const e of w.items)hits.set(e.exercise,(hits.get(e.exercise)||0)+1)
 // 单独输入肌群名时沿用筛选优先级，也识别常见同音输入。
 const typed=normalize(q).replace(/^攻([二三]头)$/,'肱$1')
 const find=name=>regions.find(r=>[r.id,r.zh,r.en].some(x=>normalize(x)===name)||r.zh.replace(/肌群?$|肌$/,'')===name)
 const exact=typed&&find(typed)
 const broad={肩:'前中后',背:'背上下菱竖',腿:'股腘收腿',臀:'臀侧',核心:'腹斜'}
 const filter=find(normalize(muscle))
 const codes=Object.hasOwn(broad,typed)?broad[typed]:''
 const targets=exact?[exact]:codes?regions.filter(r=>codes.includes(r.code)):typed.length>=2?regions.filter(r=>normalize(r.en).includes(typed)||r.zh.includes(typed)):[]
 const term=targets.length?'':normalize(q)
 const weight=(e,r)=>e.muscleContributions.find(x=>x.muscleId===r.id)?.weight||0
 const priority=e=>filter?-weight(e,filter):targets.length?-Math.max(...targets.map(r=>weight(e,r))):0
 function matches(e){
  if(muscle==='待确认'&&ranked(e).length)return false
  if(filter&&!weight(e,filter))return false
  return !targets.length||targets.some(r=>weight(e,r))
 }
 function score(e){
  if(!term&&typed&&e.aliases.some(a=>normalize(a)===typed))return -Number.MAX_VALUE
  if(!term)return -(hits.get(e.id)||0)
  const names=[e.zh,e.en,...e.aliases],keys=names.map(normalize)
  if(keys.slice(0,2).includes(term))return 0
  if(keys.includes(term))return 1
  if(keys.some(k=>k.startsWith(term)))return 2
  if(keys.some(k=>k.includes(term)))return 3
  let rank=4
  for(const word of q.toLowerCase().split(/[\s-]+/)){
   if(keys.some(k=>k.includes(word)))continue
   if(!/^[a-z]{4,}$/.test(word)||!names.join(' ').toLowerCase().split(/[\s-]+/).some(k=>near(word,k)))return Infinity
   rank=5
  }
  return rank
 }
 return db.exercises.filter(e=>(archive||!e.archived)&&matches(e)).map(e=>[score(e),e]).filter(([v])=>isFinite(v)).sort((a,b)=>priority(a[1])-priority(b[1])||a[0]-b[0]).map(a=>a[1])
}
// 保留 v1 的粗标签供人工复核。只给未改分类的内置动作套用预设。
export function upgrade(d){
 const db=upgradeMuscles(d)
 for(const e of db.exercises){
  const preset=e.custom?null:baseline.get(e.id)
  const refresh=preset&&!db.settings.factorRevision&&
   (e.bodyweightFactor===0||e.bodyweightFactor===oldFactors[e.id])
  if(refresh||e.bodyweightFactor===undefined)e.bodyweightFactor=preset?.bodyweightFactor??0
 }
 db.settings.factorRevision=1
 db.settings.bodyWeight??=null
 db.settings.bodyWeightInitialized??=db.settings.bodyWeight!==null
 if(!db.settings.weighIns){
  db.settings.weighIns=[]
  if(db.settings.bodyWeight!=null)db.settings.originalWeight=db.settings.bodyWeight
 }
 for(const w of db.workouts){
  if(w.bodyWeight===undefined)w.bodyWeight=db.settings.bodyWeight
 }
 if(!db.settings.nearestWeight&&db.settings.weighIns.length)rematch(db)
 syncFactors(db)
 return db
}
function upgradeMuscles(d){
 if(d.schemaVersion!==1)return validate(d)
 for(const w of d.workouts)for(const item of w.items)for(const s of item.sets){
  if(s.at===undefined)s.at=null
  if(s.warm===undefined){s.warm=false;s.assumedFormal=true}
  if(s.rir===undefined)s.rir=null
 }
 validate(d)
 for(const e of d.exercises){
  const original=baseline.get(e.id)
  const unchanged=!e.custom&&original&&original.primary===e.primary&&JSON.stringify(original.secondary)===JSON.stringify(e.secondary)
  e.muscleContributions=unchanged?structuredClone(original.muscleContributions):[]
  if(!unchanged)e.legacyMuscles=[e.primary,...e.secondary]
  delete e.primary
  delete e.secondary
 }
 d.schemaVersion=2
 return validate(d)
}
export function validate(d){
 const ids=new Set(),check=b=>{if(!b)throw Error('备份版本、字段或关联数据无效')}
 const str=v=>typeof v==='string',time=v=>Number.isSafeInteger(v)&&v>0&&v<8640000000000000
 const unit=u=>['kg','lb'].includes(u),bool=b=>typeof b==='boolean'
 function base(o){check(str(o.id)&&/^[\w-]+$/.test(o.id)&&!ids.has(o.id)&&str(o.notes));ids.add(o.id)}
 check([1,2].includes(d.schemaVersion)&&unit(d.settings.unit)&&validRest(d.settings.rest,d.activeRest)&&validHalfLives(d.settings.halfLives)&&Array.isArray(d.exercises)&&d.exercises.length&&Array.isArray(d.workouts))
 check(d.settings.bodyWeight==null||validBody(d.settings.bodyWeight))
 const {weighIns,originalWeight}=d.settings
 check(originalWeight===undefined||validBody(originalWeight))
 if(weighIns!==undefined){
  check(Array.isArray(weighIns)&&weighIns.every((r,i)=>validDay(r.date)&&validBody(r.kg)&&(!i||weighIns[i-1].date<r.date)))
  if(weighIns.length)check(d.settings.bodyWeight===weighIns.at(-1).kg)
 }
 check(d.settings.bodyWeightInitialized===undefined||bool(d.settings.bodyWeightInitialized))
 for(const e of d.exercises){
  check(e.bodyweightFactor===undefined||validFactor(e.bodyweightFactor))
  base(e);check(str(e.zh)&&e.zh.trim()&&str(e.en)&&e.en.trim()&&str(e.equipment)&&Number.isInteger(e.mode)&&modes[e.mode]&&(d.schemaVersion===1
   ?legacy.includes(e.primary)&&Array.isArray(e.secondary)&&e.secondary.every(x=>legacy.includes(x))
   :validMapping(e.muscleContributions)&&(!e.legacyMuscles||Array.isArray(e.legacyMuscles)&&e.legacyMuscles.every(x=>legacy.includes(x))))&&Array.isArray(e.aliases)&&e.aliases.every(str)&&bool(e.archived)&&bool(e.custom))
 }
 const refs=new Set(ids)
 check(d.workouts.filter(w=>w.end===null).length<=1)
 for(const w of d.workouts){
  check(w.bodyWeight==null||validBody(w.bodyWeight))
  base(w);check(time(w.start)&&(w.end===null||time(w.end)&&w.end>=w.start)&&str(w.zone)&&w.zone.length>0&&Number.isInteger(w.offset)&&Math.abs(w.offset)<=840&&new Date(w.start+w.offset*60000).toISOString().slice(0,10)===w.date&&(w.override===null||Number.isSafeInteger(w.override)&&w.override>=0)&&Array.isArray(w.items)&&Array.isArray(w.pauses))
  let last=w.start
  for(const pair of w.pauses){check(Array.isArray(pair)&&pair.length===2);const [a,b]=pair;check(time(a)&&a>=last&&(b===null?!w.end:time(b)&&b>=a&&b<=(w.end??Infinity)));last=b??Infinity}
  for(const e of w.items){
   check(e.allowAssistance===undefined||bool(e.allowAssistance))
   check(e.bodyweightFactor===undefined||validFactor(e.bodyweightFactor))
   base(e);check((e.displayUnit===undefined||unit(e.displayUnit))&&refs.has(e.exercise)&&Number.isInteger(e.mode)&&modes[e.mode]&&Array.isArray(e.sets)&&(e.profileId===null||str(e.profileId)))
   for(const s of e.sets){
    base(s);check((d.schemaVersion===1||s.rir===null||Number.isInteger(s.rir)&&s.rir>=0&&s.rir<=6)&&str(s.n)&&str(s.weight)&&unit(s.unit)&&bool(s.warm)&&bool(s.done)&&['','左','右','双侧'].includes(s.side)&&['','每侧','合计'].includes(s.basis)&&(!s.done? s.at===null:(s.at===null||time(s.at))&&valid(s,e.mode,e.allowAssistance||e.bodyweightFactor))&&(e.mode!==6||s.weight==='')&&s.kg===(e.mode!==6&&Number.isFinite(kg(s.weight,s.unit))?kg(s.weight,s.unit):null))
   }
  }
 }
 return d
}
export function csv(d){
 const lines=[['日期','会话','动作','English','口径','组','重量','单位','kg','次数','秒','完成','热身','侧','次数口径','训练备注','动作备注','组备注','RIR','体重 kg','自重系数','外重容量 kg','估算容量 kg']]
 for(const w of d.workouts)for(const e of w.items){
  const a=d.exercises.find(x=>x.id===e.exercise)
  e.sets.forEach((s,i)=>lines.push([w.date,w.id,a.zh,a.en,modes[e.mode],i+1,s.weight,s.unit,s.kg,e.mode===6?'':s.n,e.mode===6?s.n:'',s.done,s.warm,s.side,s.basis,w.notes,e.notes,s.notes,s.rir??'',w.bodyWeight,e.bodyweightFactor,setVolume(s,e,null),setVolume(s,e,w.bodyWeight)]))
 }
 return '\ufeff'+lines.map(row=>row.map(x=>'"'+String(x??'').replace(/^([\s\u0000-\u001f]*[=+@＝＋＠－-]|[\t\r\n])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
}
