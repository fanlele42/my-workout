// 保留原生 select 的值、表单关联、键盘操作以及旧浏览器回退。
export function enableMenus(){
 if(!HTMLElement.prototype.showPopover)return
 const menu=document.createElement('div')
 menu.className='roundMenu'
 menu.popover='auto'
 menu.setAttribute('role','group')
 let source
 function place(){
  if(!source?.isConnected)return menu.hidePopover()
  const box=source.getBoundingClientRect()
  const viewport=window.visualViewport
  const top=(viewport?.offsetTop??0)+10
  const bottom=top+(viewport?.height??innerHeight)-20
  const left=(viewport?.offsetLeft??0)+10
  const right=left+(viewport?.width??innerWidth)-20
  const width=Math.min(right-left,Math.max(166,Math.min(240,box.width)))
  const below=bottom-box.bottom-6,above=box.top-top-6
  const upward=below<Math.min(366,menu.childElementCount*44+14)&&above>below
  menu.style.width=width+'px'
  menu.style.left=Math.max(left,Math.min(right-width,box.right-width))+'px'
  const available=Math.min(366,Math.max(above,below,96),bottom-top)
  menu.style.maxHeight=(14+44*Math.floor((available-14)/44))+'px'
  const y=upward?box.top-6-menu.offsetHeight:box.bottom+6
  menu.style.top=Math.max(top,Math.min(bottom-menu.offsetHeight,y))+'px'
 }
 function open(select){
  source=select
  menu.setAttribute('aria-label',select.getAttribute('aria-label')||select.labels[0]?.firstChild?.textContent||'选择')
  menu.replaceChildren(...Array.from(select.options,(option,i)=>{
   const b=document.createElement('button')
   b.type='button'
   b.textContent=select.dataset.key==='rir'&&!i?'默认 2':option.text
   b.disabled=option.disabled
   b.setAttribute('aria-pressed',String(option.selected))
   b.onclick=()=>{
    menu.hidePopover()
    if(!select.isConnected||select.selectedIndex===i)return
    select.selectedIndex=i
    for(const name of ['input','change'])select.dispatchEvent(new Event(name,{bubbles:true}))
   }
   return b
  }))
  ;(select.closest('dialog')||document.body).append(menu)
  menu.showPopover()
  place()
  const current=menu.children[select.selectedIndex]
  if(current)menu.scrollTop=44*Math.round((current.offsetTop-(menu.clientHeight-current.offsetHeight)/2)/44)
 }
 document.addEventListener('mousedown',e=>{
  if(e.button===0&&e.target.matches('select:enabled'))e.preventDefault()
 })
 document.addEventListener('click',e=>{
  if(!e.target.matches('select:enabled'))return
  e.preventDefault()
  document.activeElement?.blur()
  open(e.target)
 })
 document.addEventListener('scroll',e=>{
  if(menu.matches(':popover-open')&&e.target!==menu)menu.hidePopover()
 },true)
 window.visualViewport?.addEventListener('resize',()=>{
  if(menu.matches(':popover-open'))place()
 })
}
