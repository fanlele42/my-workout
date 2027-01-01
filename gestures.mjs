// 行内横向滚动使用浏览器的手势方向判断和吸附，删除仍需点按确认。
export function enableTimeline(main){
 function collapseOthers(except){
  for(const row of main.querySelectorAll('.swipe')){
   if(row!==except && row.scrollLeft)row.scrollLeft=0
  }
 }
 document.addEventListener('pointerdown',event=>{
  collapseOthers(event.target.closest('.swipe'))
 },{passive:true})
 main.addEventListener('click',event=>{
  const edit=event.target.closest('[data-a=edit],[data-a=weigh],.setContent')
  if(edit?.closest('.swipe')?.scrollLeft>0){
   event.preventDefault()
   event.stopPropagation()
   collapseOthers()
  }
 })
}

// 只接管从详情顶部开始的向下拖动，保留表单操作和普通滚动。
export function enableSheet(dialog){
 let start,dy=0
 function reset(){
  start=null;dy=0
  dialog.classList.remove('dragging')
  dialog.style.removeProperty('transform')
 }
 dialog.addEventListener('touchstart',event=>{
  reset()
  if(!dialog.querySelector('#exercise')||event.touches.length!==1||
     dialog.scrollTop>0||event.target.closest('button,input,select,a,textarea'))return
  const touch=event.touches[0]
  start={x:touch.clientX,y:touch.clientY}
 },{passive:true})
 dialog.addEventListener('touchmove',event=>{
  if(!start)return
  if(event.touches.length!==1||dialog.scrollTop>0)return reset()
  const touch=event.touches[0],dx=touch.clientX-start.x,delta=touch.clientY-start.y
  if(!dy){
   if(Math.max(Math.abs(dx),Math.abs(delta))<6)return
   if(delta<=Math.abs(dx)||!event.cancelable)return reset()
  }
  event.preventDefault()
  dy=Math.max(0,delta)
  dialog.classList.add('dragging')
  dialog.style.transform='translateY('+dy+'px)'
 },{passive:false})
 dialog.addEventListener('touchend',event=>{
  if(!start)return
  const dismiss=dy>=Math.min(90,dialog.clientHeight*.16)
  if(dy&&event.cancelable)event.preventDefault()
  reset()
  if(dismiss)dialog.close()
 },{passive:false})
 dialog.addEventListener('touchcancel',reset)
 dialog.addEventListener('close',reset)
}
