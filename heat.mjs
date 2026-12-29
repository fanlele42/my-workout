import {byId,ranked,setStimulus,defaultHours,hourChoices} from './muscles.mjs'

export function halfLifeSheet(settings){
 const custom=settings.halfLives??{}
 return `<header class="sheet-title halfHeader" tabindex="-1" autofocus><h2>肌群半衰期</h2><button data-a="close">完成</button></header>
 <small>半衰期越长，刺激消退越慢。调整后会自动保存，并按新参数重算热力图。默认值为试用估计。</small>
 <section class="halfList">${[...byId].map(([id,{zh}])=>{
  const hours=custom[id]??defaultHours[id]
  return `<div class="halfRow"><label for="life-${id}">${zh}<small>默认 ${defaultHours[id]} 小时</small></label>
  <select id="life-${id}" data-life="${id}">${hourChoices.map(n=>`<option value="${n}" ${n===hours?'selected':''}>${n} 小时</option>`).join('')}</select>
  <button aria-label="恢复${zh}默认值" data-a="resetLife" data-id="${id}" ${hours===defaultHours[id]?'disabled':''}>恢复</button></div>`
 }).join('')}</section>
 <button class="soft" data-a="resetLives">全部恢复默认值</button>`
}

export function fatigue(db,time=Date.now()){
 const hours={...defaultHours,...db.settings.halfLives}
 const mapping=new Map(db.exercises.map(e=>[e.id,ranked(e)]))
 const values=new Map()
 let missing=0,estimated=0
 for(const w of db.workouts){
  if(w.start>time)continue
  for(const item of w.items){
   const rows=mapping.get(item.exercise)
   for(const s of item.sets){
    if(!s.done||s.warm)continue
    // 补录或改过训练时间时，组的录入时刻可能落在训练之外。
    const exact=s.at!=null&&s.at>=w.start&&s.at<=(w.end??Infinity)
    const at=exact?s.at:w.end??w.start
    if(at>time)continue
    if(!rows?.length){missing++;continue}
    if(!exact)estimated++
    const elapsed=(time-at)/3600000
    for(const {muscleId,weight} of rows){
     const decay=2**(-elapsed/hours[muscleId])
     values.set(muscleId,(values.get(muscleId)||0)+setStimulus(weight,s.rir??null)*decay)
    }
   }
  }
 }
 return {values,missing,estimated}
}

// 固定色阶，避免一天中最高值改变导致其他分区颜色跳变。
function color(n=0){
 return n<.01?'var(--rest)':n<.5?'#ffdd9b':n<1.5?'#ffae55':n<3?'#ff7547':n<5?'#f44045':'#b81750'
}
// 右半身轮廓，沿中线镜像。肩胛区按肌群分区示意，深层区域投影到体表。
const outline='M0 33H10L11 48Q14 53 37 58C51 59 57 70 58 88Q65 102 65 122C69 131 75 136 76 153L81 176L89 191L88 207Q84 219 81 211L76 199L76 208Q72 208 71 195L72 180Q64 168 57 157Q51 148 52 136Q44 120 42 100L37 94Q36 108 30 129L29 150C37 165 43 183 42 203C44 224 36 249 33 265L32 281C41 302 33 323 29 351L29 370L41 386Q43 393 35 393H16Q10 393 13 382L15 365Q13 348 9 326C4 309 9 298 12 281L10 265C6 247 2 227 2 208L0 201Z'
const shared=[
 ['forearms','M54 132Q59 136 65 125Q74 135 75 154L80 176L73 179Q66 165 59 155Q52 145 54 132Z'],
 ['forearms','M64 130Q64 149 76 174Q71 153 70 139Z']
]
const front=[
 ['lateral_deltoid','M40 60Q58 61 57 88L52 84Q51 72 40 60Z'],
 ['anterior_deltoid','M33 59Q49 57 53 85L41 78L29 63Z'],
 ['pectoralis','M2 67Q14 63 29 63L41 80Q31 100 4 93Q0 82 2 67Z'],
 ['biceps','M42 81L54 87Q64 105 59 127Q43 120 42 81Z'],
 ['triceps','M56 87Q66 100 64 122L60 128Q63 109 56 87Z'],
 ['obliques','M16 99L36 88Q33 114 29 130L28 150L13 163Q19 131 16 99Z'],
 ['rectus_abdominis','M2 97L14 98L15 112L2 111ZM2 114L15 115L14 129L2 128ZM2 131L14 132L12 145L2 145ZM2 148L12 148L9 167L2 175Z'],
 ['adductors','M2 198L12 181Q23 201 9 235L5 223Z'],
 ['quadriceps','M30 160Q47 192 35 245L29 260Q21 226 30 160Z'],
 ['quadriceps','M28 165Q29 207 22 251Q9 219 16 189Z'],
 ['quadriceps','M14 222Q17 244 26 259Q15 274 10 254L8 240Z'],
 ['calves','M13 286L20 290Q13 317 18 352Q5 320 10 300Z'],
 ['calves','M30 284Q41 304 28 349L24 358L23 312Z']
]
const back=[
 ['upper_traps','M1 43L10 42Q13 54 37 59L20 67L1 70Z'],
 ['mid_lower_traps','M1 72L21 68L9 92L2 110Z'],
 ['rhomboids','M11 95L24 69L29 85L18 99Z'],
 ['posterior_deltoid','M26 65Q41 53 49 67L54 82Q37 83 26 65Z'],
 ['lateral_deltoid','M45 61Q57 65 57 87L53 81Z'],
 ['triceps','M41 83L56 85Q64 105 61 127L54 131Q45 118 41 83Z'],
 ['triceps','M48 86Q49 110 57 120L58 104Z'],
 ['lats','M32 82L40 86L34 111Q30 130 10 148L9 102L19 101Z'],
 ['spinal_erectors','M2 115L7 99L9 146L16 161L2 165Z'],
 ['gluteus_med_min','M17 151Q36 151 39 180Q29 168 10 169Z'],
 ['gluteus_maximus','M2 170Q24 165 39 184Q45 214 8 206L2 202Z'],
 ['adductors','M4 208L14 211L9 240Q4 225 4 208Z'],
 ['hamstrings','M16 211L29 209L17 258L12 268L10 246Z'],
 ['hamstrings','M31 208L40 201Q42 229 31 266L21 249Z'],
 ['calves','M13 280Q23 287 21 320L14 333Q2 316 13 280Z'],
 ['calves','M30 280Q41 308 25 330Q22 295 23 291Z']
]
function figure(rear,values){
 const label=rear?'背面':'正面'
 const paths=[...shared,...(rear?back:front)].map(([id,d])=>
  `<path fill="${color(values.get(id))}" d="${d}"><title>${byId.get(id).zh}</title></path>`).join('')
 const half=`<path d="${outline}" fill="var(--body)"/>${paths}`
 return `<figure><svg role="img" aria-label="${label}肌群示意图" viewBox="-94 0 188 400">
 <g stroke="var(--card)" stroke-width="1.3" stroke-linejoin="round">${half}<g transform="scale(-1 1)">${half}</g>
 <path fill="var(--body)" d="M0 3Q22 3 17 28Q12 47 0 47Q-12 47 -17 28Q-22 3 0 3Z"/></g>
 </svg><figcaption>${label}</figcaption></figure>`
}
export function heatView(db){
 const {values,missing,estimated}=fatigue(db)
 const rows=[...values].filter(([,v])=>v>=.01).sort((a,b)=>b[1]-a[1])
 return `<section class="heat">
 <div class="figures">${figure(false,values)}${figure(true,values)}</div>
 <div class="scale">低 ${[0,.01,.5,1.5,3,5].map(n=>`<i style="background:${color(n)}"></i>`).join('')} 高</div>
 <small class="center">模型估算，非实测恢复程度</small>
 <button class="lifeLink" data-a="lives">肌群半衰期设置 ›</button>
 </section>
 <section><div class="row between"><h2>当前刺激</h2><small>衰减后 · AU</small></div>
 ${rows.map(([id,v])=>`<div class="load"><span>${byId.get(id).zh}</span><div><i style="width:${Math.min(100,v*20)}%;background:${color(v)}"></i></div><b>${v.toFixed(2)}</b></div>`).join('')||'<p class="sub space">暂无达到 0.01 AU 的刺激。完成正式组后会在这里显示。</p>'}
 ${missing?`<small>${missing} 组肌群待确认，未计入。</small>`:''}
 ${estimated?`<small>${estimated} 组按训练时间估算。</small>`:''}
 <details><summary>衰减说明</summary>
 <small>每组按肌群权重和 RIR 计算，随时间指数衰减后相加。未填 RIR 按 2 计算，热身组不计。灰色低于 0.01 AU，深红色为 5 AU 及以上。图中左右合并，位置仅作示意。各肌群按独立半衰期计算。</small></details></section>`
}
