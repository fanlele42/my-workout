import './version.js'

const sw=navigator.serviceWorker
const version=self.workoutVersion
let registration,busy=false,message='',refreshing=false
const supported=window.isSecureContext && !!sw
const localTip='当前为临时 HTTP 预览。请在 HTTPS 正式版中检查更新和安装离线资源。'
export function updateCard(){
 return `<section><div class="row between"><b>当前版本</b><span id="version">v${version}</span></div>
 <small id="offline" class="space"></small>
 <button type="button" class="soft" data-a="update">检查更新</button>
 <small id="updateStatus" role="status"></small></section>`
}
function status(value){
 message=value
 showUpdates()
}
export function showUpdates(){
 const button=document.querySelector('[data-a=update]')
 if(!button)return
 const offline=document.getElementById('offline')
 offline.textContent=!supported?localTip:sw.controller?'离线应用已安装':registration?.installing?'正在安装离线资源，请保持联网…':'等待离线安装，请保持联网'
 button.disabled=busy||!supported
 button.textContent=refreshing?'正在切换版本…':busy?'正在检查…':registration?.waiting?'安装更新':'检查更新'
 document.getElementById('updateStatus').textContent=message
}
async function register(){
 const r=await sw.register('./sw.js',{updateViaCache:'none'})
 if(r!==registration){
  registration=r
  const watch=()=>{
   const worker=r.installing
   if(worker)worker.addEventListener('statechange',showUpdates)
   showUpdates()
  }
  r.addEventListener('updatefound',watch)
  watch()
 }
 return r
}
if(supported){
 const cacheMedia=()=>sw.controller?.postMessage('CACHE_MEDIA')
 sw.ready.then(cacheMedia)
 window.addEventListener('online',cacheMedia)
 sw.addEventListener('controllerchange',()=>{
  cacheMedia()
  if(refreshing)location.reload()
  else showUpdates()
 })
 register().catch(()=>status('离线安装失败，请联网后重试。'))
}
function installed(worker){
 return new Promise((resolve,reject)=>{
  function check(){
   if(!['installed','activating','activated','redundant'].includes(worker.state))return
   worker.removeEventListener('statechange',check)
   if(worker.state==='redundant')reject(Error('安装失败'))
   else resolve()
  }
  worker.addEventListener('statechange',check)
  check()
 })
}
function workerVersion(worker){
 return new Promise(resolve=>{
  const pipe=new MessageChannel()
  const timer=setTimeout(()=>finish(''),1500)
  function finish(v){clearTimeout(timer);pipe.port1.close();resolve(v)}
  pipe.port1.onmessage=e=>finish(e.data)
  worker.postMessage('VERSION',[pipe.port2])
 })
}
export async function checkUpdates(flush){
 if(busy||!supported)return
 busy=true
 status('正在连接更新服务…')
 try{
  const r=registration||await register()
  if(!r.waiting&&!r.installing){
   if(!navigator.onLine)return status('当前离线，联网后再检查。')
   await r.update()
  }
  if(r.installing){
   status('正在下载应用文件，请保持联网…')
   await installed(r.installing)
  }
  const worker=r.waiting||r.active
  if(!worker)throw Error()
  const latest=await workerVersion(worker)
  if(!latest)return status('暂时无法确认版本，请稍后重试。')
  if(!r.waiting&&latest===version)return status('已是最新版本。')
  if(!confirm('v'+latest+' 已就绪。现在更新并重新打开应用？训练记录会保留，建议先导出 JSON 备份。'))return status('新版本已就绪，可稍后安装。')
  document.body.inert=true
  try{await flush()}catch{return status('本地保存未完成，暂不更新。')}
  refreshing=true
  status('正在切换版本…')
  if(!r.waiting)return location.reload()
  r.waiting.postMessage('ACTIVATE')
  setTimeout(()=>{
   if(!refreshing)return
   refreshing=busy=document.body.inert=false
   status('请关闭其他窗口后重新打开应用。')
  },10000)
 }catch{
  refreshing=false
  status('检查失败，请确认网络后重试。当前版本仍可使用。')
 }finally{
  if(!refreshing){busy=document.body.inert=false;showUpdates()}
 }
}
