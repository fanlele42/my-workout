import {groups,metrics,record,weighted,itemVolume,workoutVolume} from './core.mjs'

function volumeCard(workouts,id,since,end,{date,volumeText,dayVolume,externalOnly,range}){
 const sessions=[]
 for(const w of workouts){
  if(!w.end||w.date<since||w.date>end)continue
  const items=id?w.items.filter(e=>e.exercise===id):w.items
  if(!items.some(e=>e.sets.some(s=>s.done)))continue
  sessions.push({day:w.date,value:id?items.reduce((n,e)=>n+itemVolume(e,w.bodyWeight,externalOnly),0):workoutVolume(w,externalOnly)})
 }
 if(!sessions.length)return '<div class="sub center space">暂无训练记录</div>'
 const total=sessions.reduce((n,s)=>n+s.value,0)
 const first=since||sessions.reduce((d,s)=>s.day<d?s.day:d,end)
 const annual=range==='按年'
 const monthly=annual||range==='今年'||!since&&Date.parse(end)-Date.parse(first)>56*86400000
 const at=d=>new Date(d+'T12:00')
 const key=day=>{
  if(annual)return day.slice(0,4)
  if(monthly)return day.slice(0,7)
  const d=at(day)
  d.setDate(d.getDate()-(d.getDay()+6)%7)
  return date(d)
 }
 const bins=new Map()
 const cursor=at(monthly?first.slice(0,7)+'-01':key(first))
 while(date(cursor)<=end){
  bins.set(key(date(cursor)),0)
  if(annual)cursor.setFullYear(cursor.getFullYear()+1,0,1)
  else if(monthly)cursor.setMonth(cursor.getMonth()+1)
  else cursor.setDate(cursor.getDate()+7)
 }
 for(const {day,value} of sessions){
  const k=key(day)
  bins.set(k,bins.get(k)+value)
 }
 const peak=Math.max(...bins.values(),1)
 const bars=[...bins].reverse().map(([k,v])=>{
  const label=annual?k:monthly?k.slice(2).replace('-','/'):(k<first?first:k).slice(5).replace('-','/')
  return `<div title="${k} · ${volumeText(v)}"><span>${dayVolume(v)}</span><i style="height:${v?Math.max(3,80*v/peak):0}px"></i><small>${label}</small></div>`
 }).join('')
 return `
 <div class="capacityStats">${[['总容量',total],['单次平均',total/sessions.length],['单次最高',Math.max(...sessions.map(s=>s.value))]].map(([label,v])=>`<div><small>${label}</small>${volumeText(v)}</div>`).join('')}</div>
 ${total?`<h3>${annual?'每年':monthly?'每月':'每周'}容量 · kg</h3><div class="capacityBars">${bars}</div>`:''}`
}
export function statistics(db,id,range,threshold,{weightTrend="",externalOnly=false,esc,btn,opts,empty,show,today,date,volumeText,dayVolume}){
 const exercise=db.exercises.find(e=>e.id===id)
 const start=new Date(today()+'T12:00')
 start.setDate(start.getDate()-(range==='近月'?29:89))
 const since=range==='今年'?today().slice(0,4)+'-01-01':['全部','按年'].includes(range)?'':date(start)
 const data=groups(db.workouts,id,since)
 return btn('stats',exercise?esc(exercise.zh)+'　⌄':'选择动作','primary')+(id?btn('allExercises','全部动作'):'')+
 `<section class="capacity"><div class="row between"><h2>训练容量</h2>
 <select id="range" aria-label="统计时间范围">${opts(['近月','三月','今年','全部','按年'],range)}</select></div>
 <div class="volumeModes">${[['total','含自重估算'],['external','仅外重']].map(([key,name])=>`<button data-a="volumeMode" data-id="${key}" aria-pressed="${externalOnly===(key==='external')}">${name}</button>`).join('')}</div>
 ${volumeCard(db.workouts,id,since,today(),{date,volumeText,dayVolume,externalOnly,range})}</section>${weightTrend}`+
 (!data.size?(exercise?empty('此范围内暂无已完成的正式组'):''):
 [...data].map(([key,{mode:m,sessions}])=>{
 const rows=sessions.flatMap(x=>x.rows),weight=weighted(m)
 const label=r=>(weight||m===3&&r.k?show(r.k)+' kg × ':'')+r.n+(m===6?' 秒':' 次')
 const series=sessions.map(x=>{
  const values=metrics(x.rows,m,externalOnly)
  if(m!==6){
   values[externalOnly?'正式组外重容量 · kg':'正式组估算容量 · kg']=values['训练量 · kg×次']
   delete values['训练量 · kg×次']
  }
  return values
 })
 const line=(name,value)=>`<div class="resultLine"><span>${name}</span><span>${value}</span></div>`
 const history=x=>{
  const runs=[]
  for(const r of x.rows){
   const prev=runs.at(-1)
   if(prev&&prev.k===r.k&&prev.n===r.n)prev.count++
   else runs.push({...r,count:1})
  }
  return runs.map((r,i)=>line(i?'':x.w.date,label(r)+(r.count>1?' × '+r.count+' 组':''))).join('')
 }
 const latest=sessions.at(-1)
 const best=recs=>recs.reduce((a,b)=>!a||b.n>=a.n?b:a,null)
 const peak=best(weight?record(rows,m,1):rows)
 const title=m===5?'最少助力':m===6?'最长时间':m===3?'最多次数':m===4?'最大额外负重':'最大重量'
 const perWeight=new Map()
 for(const r of rows){
  if(!perWeight.has(r.k)||r.n>=perWeight.get(r.k).n)perWeight.set(r.k,r)
 }
 const qualifying=best(record(rows,m,threshold))
 return `<section class="results"><div class="row between"><h2>${esc(key)}</h2><small>${sessions.length} 次训练</small></div>
 <h3>最近一次</h3>${history(latest)}
 <h3>${title}</h3>${line(peak.date,label(peak))}
 ${weight?`<details><summary>按次数查${m===5?'最少助力':'最大重量'}</summary>
 <label>每组至少<input class="threshold" type="number" inputmode="numeric" min="1" value="${threshold}">次</label>
 ${qualifying?line(qualifying.date,label(qualifying)):'<small>暂无符合条件的组</small>'}</details>
 <details><summary>各重量最高次数</summary>${[...perWeight.values()].sort((a,b)=>a.k-b.k).map(r=>line(show(r.k)+' kg',r.n+' 次')).join('')}</details>`:''}
 </section><section><h2>每次训练趋势</h2>${Object.keys(series[0]).map(title=>{
 const values=series.map(s=>s[title]),max=Math.max(...values,1),min=Math.min(...values.filter(v=>v!=null),0)
 const x=i=>values.length===1?150:6+288*i/(values.length-1)
 const y=v=>84-76*(v-min)/(max-min)
 return `<h3>${title}</h3>${values.every(v=>v==null)?'<small>暂无适用数据</small>':`<svg viewBox="0 0 300 94" width="100%" style="color:var(--blue)">${values.map((v,i)=>v==null?'':(values[i-1]!=null?`<line x1="${x(i-1)}" y1="${y(values[i-1])}" x2="${x(i)}" y2="${y(v)}" stroke="currentColor" stroke-width="2"/>`:'')+`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="currentColor"><title>${sessions[i].w.date} · ${show(v)}</title></circle>`).join('')}</svg>
 <div class="row between sub">${[...new Set([0,values.length-1])].map(i=>`<span>${sessions[i].w.date} · ${values[i]==null?'—':show(values[i])}</span>`).join('')}</div>`}`
 }).join('')}
 ${'估算 1RM · kg' in series[0]?'<small class="space">2–10 次按 Epley 公式估算。</small>':''}
 <details><summary>逐次趋势数据</summary>${series.map((v,i)=>sessions[i].w.date+'<small>'+Object.entries(v).map(([k,n])=>k+'　'+(n==null?'—':show(n))).join('<br>')+'</small>').join('<br>')}</details></section>
 <section><h2>训练历史</h2>${sessions.slice().reverse().map(x=>'<div class="space">'+history(x)+'</div>').join('')}</section>`
 }).join(''))
}
