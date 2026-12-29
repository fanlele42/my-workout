import './media.js'

export function demoCard(e,esc){
 if(!e || e.custom || !Object.hasOwn(self.exerciseMedia,e.id))return ''
 return `<section class="demo"><div class="row between"><b>${esc(e.zh)}</b><button type="button" class="mini" disabled>加载中</button></div>
 <canvas role="img" aria-label="${esc(e.zh)}动作演示" width="512" height="384"></canvas>
 <div class="row center"><small class="legend"><i></i>主练</small><small class="legend assist"><i></i>辅助</small></div>
 <a class="credit" href="./credits.html" target="_blank" rel="noopener">Open Exercises Dataset · Laurent Wu · CC BY 4.0</a></section>`
}

// WebP 的 img 元素没有暂停接口。按 ANMF 帧边界读取本地文件，
// 将压缩数据交给浏览器原生解码，按原时长和偏移在画布上合成。
function frames(buffer){
 const view=new DataView(buffer),bytes=new Uint8Array(buffer),result=[]
 const u24=i=>view.getUint32(i,true)&0xffffff
 for(let i=12;i+8<=bytes.length;){
  const size=view.getUint32(i+4,true),start=i+8
  if(view.getUint32(i)===0x414e4d46){
   const payload=bytes.subarray(start+16,start+size)
   const header=new Uint8Array(30),h=new DataView(header.buffer)
   h.setUint32(0,0x52494646);h.setUint32(4,22+payload.length,true)
   h.setUint32(8,0x57454250);h.setUint32(12,0x56503858);h.setUint32(16,10,true)
   header[20]=payload[0]===65?16:0
   header.set(bytes.subarray(start+6,start+12),24)
   result.push({file:new Blob([header,payload],{type:'image/webp'}),x:u24(start)*2,y:u24(start+3)*2,ms:u24(start+12),flags:bytes[start+15]})
  }
  i=start+size+(size%2)
 }
 if(!result.length)throw Error('无动画帧')
 return result
}
export async function animateDemo(id){
 const canvas=document.querySelector('.demo canvas')
 if(!canvas)return
 const card=canvas.parentElement,button=card.querySelector('button')
 const src='./media/'+self.exerciseMedia[id]+'.webp'
 const ctx=canvas.getContext('2d'),images=[]
 let timer,running=!matchMedia('(prefers-reduced-motion: reduce)').matches
 function release(){
  clearTimeout(timer)
  for(const image of images)image.close()
  images.length=0
 }
 const dialog=canvas.closest('dialog')
 dialog.addEventListener('close',release,{once:true})
 try{
  const response=await fetch(src)
  if(!response.ok)throw Error()
  const data=frames(await response.arrayBuffer())
  for(const frame of data){
   if(!canvas.isConnected)return release()
   images.push(await createImageBitmap(frame.file))
  }
  if(!canvas.isConnected)return release()
  canvas.width=images[0].width;canvas.height=images[0].height
  let i=0
  function draw(){
   const f=data[i],image=images[i]
   if(f.flags&2)ctx.clearRect(f.x,f.y,image.width,image.height)
   ctx.drawImage(image,f.x,f.y)
   i=(i+1)%images.length
   if(running)timer=setTimeout(draw,f.ms)
  }
  function label(){button.textContent=running?'暂停':'播放'}
  button.disabled=false
  button.onclick=()=>{
   running=!running;clearTimeout(timer);label()
   if(running)draw()
  }
  label();draw()
 }catch{
  release()
  if(!canvas.isConnected)return
  // 缺少分帧解码支持的浏览器使用原生 WebP 播放。
  const img=new Image()
  img.alt=canvas.getAttribute('aria-label')
  img.onerror=()=>card.remove()
  button.remove();canvas.replaceWith(img);img.src=src
 }
}
