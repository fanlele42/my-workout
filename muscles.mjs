// 短码只用于下方初始表。存储、编辑和计算统一用稳定 ID。
export const regions=`
前 anterior_deltoid 三角肌前束 Anterior deltoid
中 lateral_deltoid 三角肌中束 Lateral deltoid
后 posterior_deltoid 三角肌后束 Posterior deltoid
胸 pectoralis 胸大肌 Pectoralis major
背 lats 背阔肌 Latissimus dorsi
上 upper_traps 斜方肌上束 Upper trapezius
下 mid_lower_traps 斜方肌中下束 Middle/lower trapezius
菱 rhomboids 菱形肌 Rhomboids
竖 spinal_erectors 竖脊肌 Erector spinae
二 biceps 肱二头肌 Biceps brachii
三 triceps 肱三头肌 Triceps brachii
臂 forearms 前臂肌群 Forearm muscles
腹 rectus_abdominis 腹直肌 Rectus abdominis
斜 obliques 腹斜肌 Obliques
臀 gluteus_maximus 臀大肌 Gluteus maximus
侧 gluteus_med_min 臀中小肌 Gluteus medius/minimus
股 quadriceps 股四头肌 Quadriceps
腘 hamstrings 腘绳肌 Hamstrings
收 adductors 内收肌 Hip adductors
腿 calves 小腿肌群 Calf muscles
`.trim().split('\n').map(line=>{
 const [code,id,zh,...en]=line.split(' ')
 return {code,id,zh,en:en.join(' ')}
})
const byCode=new Map(regions.map(r=>[r.code,r.id]))
export const byId=new Map(regions.map(r=>[r.id,r]))
export const weights=[1,.5,.25,0]
const defaults=new Map()
function map(ids,main,assist='',minor=''){
 for(const id of ids.split(' ')){
  if(defaults.has(id))throw Error(id)
  defaults.set(id,[main,assist,minor].flatMap((codes,i)=>[...codes].map(code=>({muscleId:byCode.get(code),weight:weights[i]}))))
 }
}
// 典型动作的起始估计，可编辑，不表示实测比例。
map('ca0 cc0 cc4 ce0 ce4 cf0','胸','三前')
map('ca1 cc1 ce1 cf1','胸','前三')
map('ca2 cc2 ce2 cf2 cc3 ce3','胸','三','前')
map('ca3 cc5 cg4','胸','三前','斜')
map('cb0 cd0 cd2 cg0 cg1 cg3','胸','','前')
map('cd1 cg2','胸','前')
map('ch0 ch1 ch3 ci1','胸','三前','腹')
map('ch2','胸','前三','腹')
map('ch4','胸','前','三腹')
map('ch5','胸','三前','斜腹')
map('ch6 ci0','胸三','','前')
map('ba0 ba1 ba2 bb0 bb1 bb2 bb3 bc0 bc1 bd0 bd1 bd2 bd3 bd4 bh3','背','二','下菱臂')
map('bb4 bb5 bd5 bd7 bd8 bf4 bg0 bg2 bh0 bh2','背','菱下二','后臂')
map('bb6','下','背','菱臂')
map('bd6 bh1','菱下','后背二','臂')
map('be0 be1','背','','三后')
map('bf0 bf1 bf2 bf3 bg1','背','菱下二竖','后臂')
map('bg3','背','斜腹二','菱后')
map('bi0','竖','臀腘')
map('bi1','竖','臀','后')
map('bj0','背','胸','三')
map('bk0 bl0','上','','臂')
map('bk1','竖','臀上','腘臂')
map('sa0 sd5','下','后','中')
map('sa1','后','菱下','二')
map('sa2 sb1 sd0 sd1','中','','上')
map('sa3 sd2','前','','胸')
map('sa4 sd6','中','上','二前')
map('sb0 sd3 sd4','后','菱下')
map('sc0 sc1 sc2 se0 se1 se3 sf0 sg0 sh0 sh1','前','中三','上')
map('sc3','前','中三','上斜')
map('se2','前','中三股臀','上')
map('se4','前','三胸','斜')
// 肩袖旋转动作的主肌群不在当前分区，等待确认。
map('sa5 sa6 sd7','')
map('la0 la1 la3 la4 la5 ld5 le0 lf0 lg0','股','臀','收')
map('la2','股','臀','收侧')
map('lb0 lb1 lg4','股')
map('lb2 lb3 lb4 lg3','腘','','腿')
map('lb5','收')
map('lc0 lc1 lc3 lc5','股','臀','收竖')
map('lc2','臀股','','竖收')
map('lc4','股','臀','竖上腹')
map('lc6 lc7 ld0 ld1 ld2 ld3 lf1 lg1 lg2','股臀','侧','收')
map('lc8 ld7 lf2','腘臀','竖')
map('lc9 lc10','腘','臀竖')
map('ld4 lg5','股收','臀','侧')
map('ld6','臀股','','侧')
map('ld8','腘臀','侧竖')
map('lh0','股','','臀')
map('ga0 gf1','臀竖','腘股','上臂')
map('ga1','臀','收股竖腘','臂')
map('gb0','臀股','竖腘','上臂')
map('ga2 ga3 gc0 ge0 gg0','臀','','腘')
map('gc1 gd1 ge3 ge5','侧','','臀')
map('gc2 gd0 ge4','臀','','腘')
map('gd2 gf0','臀','腘','竖')
map('ge1 ge2','臀','侧','腘')
map('ge6','臀')
map('ia0 ia1 ia4 ia5 ia6 ia8 ib0 ib1 ib2 ib3 ic0 ic2 ic3 id0','二','','臂')
map('ia2 ia3 ia7 ic1','二','臂')
map('ta0 ta1 ta2 ta3 ta4 ta5 tb0 tb1 tb2 tc0 td1','三')
map('td0 te0 te1 tf0 tg0','三','胸','前')
map('td2','三','','胸前')
map('ka0 ka2 kb8','腹','斜')
map('ka1','斜','侧','腹')
map('ka3','腹','','三')
map('ka4','收','斜','腹')
map('kb0 kb1 kb2 kb4 kb7 kc0 kd0 ke2','腹','','斜')
map('kb3','腹斜')
map('kb5 kb6','腹','','斜臂')
map('kb9','竖臀','斜')
map('kb10 kf0 kf1','腹','斜背')
map('kb11','斜','腹','臂背')
map('kb12 kc1 kc2 kd1 ke0','斜','腹')
map('kc3 ke1','斜')
map('va0 va1 va2 vb0 vb1','腿')
map('fa0','臂')
map('fa1','臂二','背')
map('fb0 fb1 fc0 fc1','臂')
map('fb2','臂','二')
export const initial=id=>defaults.get(id)?.map(x=>({...x}))??[]
export function validMapping(rows){
 return Array.isArray(rows)&&new Set(rows.map(r=>r.muscleId)).size===rows.length&&rows.every(r=>byId.has(r.muscleId)&&weights.includes(r.weight))
}
export const ranked=e=>e.muscleContributions.filter(r=>r.weight).sort((a,b)=>b.weight-a.weight)
export function setStimulus(weight,rir,warm=false,alpha=.2){
 if(!weights.includes(weight)||!(rir===null||Number.isInteger(rir)&&rir>=0&&rir<=6)||!Number.isFinite(alpha)||alpha<0)throw RangeError('刺激参数错误')
 return warm?0:weight*Math.exp(-alpha*(rir??2))
}
export function totals(db,start='',id=''){
 const lookup=new Map(db.exercises.map(e=>[e.id,e])),values=new Map()
 let missing=0,estimated=0
 for(const w of db.workouts){
  if(!w.end||w.date<start)continue
  for(const item of w.items){
   if(id&&id!==item.exercise)continue
   const rows=ranked(lookup.get(item.exercise))
   for(const s of item.sets){
    if(!s.done||s.warm)continue
    if(!rows.length){missing++;continue}
    if(s.rir==null)estimated++
    for(const {muscleId,weight} of rows)values.set(muscleId,(values.get(muscleId)||0)+setStimulus(weight,s.rir??null))
   }
  }
 }
 return {values,missing,estimated}
}

// 试用参数（小时），只在设置中保存偏离默认值的部分。
export const defaultHours=Object.freeze({
 anterior_deltoid:24,lateral_deltoid:24,posterior_deltoid:24,
 pectoralis:36,lats:36,upper_traps:24,mid_lower_traps:30,rhomboids:30,
 spinal_erectors:42,biceps:30,triceps:30,forearms:24,
 rectus_abdominis:24,obliques:24,gluteus_maximus:36,gluteus_med_min:30,
 quadriceps:36,hamstrings:42,adductors:36,calves:24
})
export const hourChoices=Array.from({length:16},(_,i)=>(i+1)*6)
export function validHalfLives(map){
 return map===undefined||!!map&&typeof map==='object'&&!Array.isArray(map)&&
  Object.entries(map).every(([id,h])=>byId.has(id)&&hourChoices.includes(h))
}
