/* Same update controller for the installed reader and the static discovery page. */
(() => {
  if (!('serviceWorker' in navigator) || !document.currentScript) return
  const workerURL = new URL('sw.js', document.currentScript.src)
  const scope = new URL('./', workerURL)
  let registration, checking = false, lastCheck = 0, previous = navigator.serviceWorker.controller, pending = null, reloadStarted = false, timer
  const dirty = new Map()
  const textField = el => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && ['text','search','url','email','number','tel','password'].includes(el.type)) || el?.isContentEditable
  const fieldValue = el => el.isContentEditable ? el.textContent : el.value
  const trackStart = e => { if (textField(e.target) && !dirty.has(e.target)) dirty.set(e.target, fieldValue(e.target)) }
  document.addEventListener('focusin', trackStart, true)
  // Content inputs edited without a focus event (e.g. browser autofill) are still protected.
  document.addEventListener('input', e => { if (textField(e.target) && !dirty.has(e.target)) dirty.set(e.target, Symbol('edited')) }, true)
  document.addEventListener('kh:saved', e => { for (const field of e.detail || []) dirty.delete(field); scheduleRefresh() })
  function busy() {
    for (const [el, initial] of dirty) {
      if (!el.isConnected || fieldValue(el) === initial) dirty.delete(el)
    }
    return textField(document.activeElement) || document.querySelector('dialog[open]') || [...dirty.keys()].some(el => el.isConnected)
  }
  function notice() {
    if (document.getElementById('kh-update-notice') || !document.body) return
    const n = document.createElement('aside'); n.id = 'kh-update-notice'; n.setAttribute('role','status')
    n.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top));z-index:2147483000;width:min(440px,calc(100% - 24px));box-sizing:border-box;background:#174c3a;color:#fff;padding:12px 15px;border-radius:12px;box-shadow:0 6px 24px #0004;display:flex;align-items:center;gap:12px;font:14px/1.35 system-ui'
    const msg = document.createElement('span');msg.style.flex='1';msg.textContent='Yeni sürüm hazır. Çalışmanızı kaydedip güncelleyebilirsiniz.'
    const button = document.createElement('button');button.type='button';button.textContent='Güncelle';button.style.cssText='border:1px solid #fff8;border-radius:8px;background:#fff;color:#174c3a;padding:8px 10px;font:600 14px system-ui;cursor:pointer'
    button.onclick=()=>{if(busy()&&!window.confirm('Kaydedilmemiş girişler varsa kaybolabilir. Şimdi güncellensin mi?'))return;refresh(true)}
    n.append(msg,button);document.body.append(n)
  }
  function refresh(force=false) {
    if (!pending || reloadStarted || document.visibilityState==='hidden') return
    if (!force && busy()) { notice(); return }
    reloadStarted=true
    try { sessionStorage.setItem('kh:update-version', pending) } catch {}
    // Stable URL, route hash, favorites, notes and settings are retained.
    location.reload()
  }
  function scheduleRefresh() { clearTimeout(timer); if(pending)timer=setTimeout(()=>refresh(),400) }
  function requestVersion(worker) {
    return new Promise(resolve=>{
      const channel=new MessageChannel(), timeout=setTimeout(()=>{channel.port1.close();resolve(null)},1500)
      channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();resolve(e.data?.version||null)}
      try {worker.postMessage({type:'KH_VERSION'},[channel.port2])} catch{clearTimeout(timeout);channel.port1.close();resolve(null)}
    })
  }
  navigator.serviceWorker.addEventListener('controllerchange', async ()=>{
    const current=navigator.serviceWorker.controller, hadPrevious=!!previous
    if(!current||current===previous)return
    previous=current
    if(!hadPrevious)return // First installation is not an update.
    const version=await requestVersion(current)
    if(current!==navigator.serviceWorker.controller)return
    const key=version||'worker-'+Date.now()
    try{if(version&&sessionStorage.getItem('kh:update-version')===version)return}catch{}
    pending=key;scheduleRefresh()
  })
  async function check(force=false) {
    if (!registration || checking || !navigator.onLine || (!force && Date.now()-lastCheck<15000)) return
    checking=true;lastCheck=Date.now()
    try { await registration.update() } catch{} finally{checking=false}
  }
  navigator.serviceWorker.register(workerURL.href,{scope:scope.href,updateViaCache:'none'}).then(r=>{registration=r;check(true)}).catch(()=>{})
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){check();scheduleRefresh()}})
  window.addEventListener('focus',()=>{check();scheduleRefresh()})
  window.addEventListener('pageshow',()=>{check();scheduleRefresh()})
  window.addEventListener('online',()=>check(true))
  document.addEventListener('focusout',scheduleRefresh,true)
  document.addEventListener('input',scheduleRefresh,true)
  document.addEventListener('click',scheduleRefresh,true)
  setInterval(()=>{if(document.visibilityState==='visible'){check();scheduleRefresh()}},120000)
})()
