import {byId,totals} from './muscles.mjs'
function stimulusCard(db,start,id){
 const {values,missing,estimated}=totals(db,start,id)
 if(!values.size&&!missing)return ''
 const rows=[...values].sort((a,b)=>b[1]-a[1])
 return `<section><h2>肌群刺激</h2><small>${id?'所选动作':'全部动作'} · 已结束训练的正式组</small>
 ${rows.map(([key,value])=>`<div class="row between stimulus"><span>${byId.get(key).zh}</span><b>${value.toFixed(3)} AU</b></div>`).join('')}
 ${missing?`<small>${missing} 组肌群待确认，未计入</small>`:''}
 ${estimated?`<small>${estimated} 组未填 RIR，按 2 计算</small>`:''}
 <small>AU 为模型估算的刺激总量，未计算恢复。</small></section>`
}
import {groups,metrics,record,weighted} from './core.mjs'
export function statistics(db,id,range,threshold,{esc,btn,opts,empty,show,today,date}){
 const exercise=db.exercises.find(e=>e.id===id)
 const start=new Date(today()+'T12:00')
 start.setDate(start.getDate()-(range==='近月'?29:89))
 const since=range==='全部'?'':date(start)
 const data=groups(db.workouts,id,since)
 return btn('stats',exercise?esc(exercise.zh)+'　⌄':'选择动作','primary')+(id?btn('allStimuli','全部动作'):'')+
 `<div class="row space"><select id="range">${opts(['近月','三月','全部'],range)}</select></div>`+
 stimulusCard(db,since,id)+
 (!data.size?empty(exercise?'此范围内暂无已完成的正式组':'选择动作后查看正式组纪录和趋势'):
 [...data].map(([key,{mode:m,sessions}])=>{
 const rows=sessions.flatMap(x=>x.rows),weight=weighted(m)
 const label=r=>(weight?show(r.k)+' kg × ':'')+r.n+(m===6?' 秒':' 次')
 const dates=rs=>rs.map(r=>r.date+' '+label(r)).join('、')
 const series=sessions.map(x=>metrics(x.rows,m))
 const peak=weight?record(rows,m,1):rows.filter(r=>r.n===Math.max(...rows.map(v=>v.n)))
 const perWeight=[...new Set(rows.map(r=>r.k))].sort((a,b)=>a-b).map(v=>{
 const rs=rows.filter(r=>r.k===v)
 return dates(rs.filter(r=>r.n===Math.max(...rs.map(x=>x.n))))
 })
 const history=x=>`<b>${x.w.date}</b><small>${x.rows.map(label).join('，')}</small>`
 const span=Math.max(1,Math.floor((Date.parse(today())-Date.parse(sessions[0].w.date))/86400000)+1)
 return `<section><h2>${esc(key)}</h2><small>${sessions.length} 次训练 · 自首次起平均每周 ${show(sessions.length*7/Math.max(7,span))} 次</small>
 <h3>最近一次</h3>${history(sessions.at(-1))}
 <h3>${m===5?'最少助力（越小通常越难）':m===6?'最长时间':m===3?'最多次数':'最大'+(m===4?'额外负重':'重量')}</h3>${dates(peak)}
 ${weight?`<label>至少完成几次 · ${m===5?'最少助力':'最高重量'}<input class="threshold" type="number" inputmode="numeric" min="1" value="${threshold}"></label>${dates(record(rows,m,threshold))||'暂无纪录'}
 <details><summary>各重量最高次数</summary>${perWeight.join('<br>')}</details>`:''}
 </section><section><h2>每次训练趋势</h2>${Object.keys(series[0]).map(title=>{
 const values=series.map(s=>s[title]),max=Math.max(...values,1),min=Math.min(...values.filter(v=>v!=null),0)
 const x=i=>values.length===1?150:6+288*i/(values.length-1)
 const y=v=>84-76*(v-min)/(max-min)
 return `<h3>${title}</h3>${values.every(v=>v==null)?'<small>暂无适用数据</small>':`<svg viewBox="0 0 300 94" width="100%" style="color:var(--blue)">${values.map((v,i)=>v==null?'':(values[i-1]!=null?`<line x1="${x(i-1)}" y1="${y(values[i-1])}" x2="${x(i)}" y2="${y(v)}" stroke="currentColor" stroke-width="2"/>`:'')+`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="currentColor"><title>${sessions[i].w.date} · ${show(v)}</title></circle>`).join('')}</svg>
 <div class="row between sub">${[...new Set([0,values.length-1])].map(i=>`<span>${sessions[i].w.date} · ${values[i]==null?'—':show(values[i])}</span>`).join('')}</div>`}`
 }).join('')}
 ${'估算 1RM · kg' in series[0]?'<small class="space">1 次取实际重量，2–10 次按 Epley 估算。努力程度与器械会影响结果，不能当作实测力量。训练量按当前口径计算，单侧不翻倍。</small>':''}
 <details><summary>逐次趋势数据</summary>${series.map((v,i)=>sessions[i].w.date+'<small>'+Object.entries(v).map(([k,n])=>k+'　'+(n==null?'—':show(n))).join('<br>')+'</small>').join('<br>')}</details></section>
 <section><h2>训练历史</h2>${sessions.slice().reverse().map(x=>'<div class="space">'+history(x)+'</div>').join('')}</section>`
 }).join(''))
}
