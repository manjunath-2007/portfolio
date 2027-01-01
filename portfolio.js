(() => {
 'use strict'
 if('serviceWorker' in navigator && window.isSecureContext){
  const install=()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})
  if(document.readyState==='complete')install()
  else window.addEventListener('load',install,{once:true})
 }
 // Set by tools/setup.mjs after deploying the public events Worker.
 const reports='https://mjk-portfolio-events.mjk-private-analytics.workers.dev'
 if(!reports||location.origin!=='https://manjunath-2007.github.io'||!location.pathname.startsWith('/portfolio/'))return
 const optedOut=()=>{try{return localStorage.getItem('mjk-counts-off')==='1'}catch{return false}}
 const source=()=>{
  try{
   const from=new URL(document.referrer)
   if(from.origin===location.origin)return 'On site'
   const host=from.hostname
   const matches=d=>host===d||host.endsWith('.'+d)
   if(matches('github.com'))return 'GitHub'
   if(matches('linkedin.com')||matches('lnkd.in'))return 'LinkedIn'
   if(['google.com','google.co.in','bing.com','duckduckgo.com','search.yahoo.com','brave.com'].some(matches))return 'Search'
   if(['t.co','x.com','twitter.com','instagram.com','facebook.com','reddit.com'].some(matches))return 'Social'
   return 'Other websites'
  }catch{return 'Direct or unknown'}
 }
 function allowed(){
  return !(optedOut()||navigator.globalPrivacyControl||navigator.doNotTrack==='1'||window.doNotTrack==='1'||
    navigator.onLine===false||window.top!==window.self||document.prerendering)
 }
 const seen='mjk-portfolio-counted-v1'
 async function count(event,replay=false){
  if(!allowed())return
  const endpoint=new URL('/api/count',reports)
  endpoint.searchParams.set('event',event)
  let first=false
  if(event==='home'){
   endpoint.searchParams.set('source',replay?'On site':source())
   // A manual replay is another dashboard view, never a first browser visit.
   if(replay)endpoint.searchParams.set('replay','1')
   try{
    if(!replay&&localStorage.getItem(seen)!=='1'){
     localStorage.setItem(seen,'0')
     first=true
     endpoint.searchParams.set('first','1')
    }
   }catch{/* Storage unavailable. Only report the page view. */}
  }
  try{
   const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',
    keepalive:true,referrerPolicy:'strict-origin',redirect:'error',signal:globalThis.AbortSignal?.timeout?.(7000)})
   if(first&&response.status===204&&response.headers.get('X-Visitor-Accepted')==='1')localStorage.setItem(seen,'1')
  }catch{/* Do not mark failed requests as successful. */}
 }
 let pending=Promise.resolve()
 function page(){
  if(!allowed())return
  if(location.pathname.endsWith('/dermaai.html'))return count('research')
  // Serialize simultaneous tabs where Web Locks are supported.
  pending=navigator.locks?.request?navigator.locks.request(seen,()=>count('home')).catch(()=>{}):count('home')
 }
 document.addEventListener('portfolio:replay',()=>{
  if(!allowed())return
  pending=Promise.all([pending,count('home',true)]).then(()=>undefined)
  pending.then(()=>document.dispatchEvent(new Event('portfolio:refresh')))
 })
 window.readPortfolioViews=async()=>{
  await pending
  const response=await fetch(new URL('/api/views',reports),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    redirect:'error',signal:globalThis.AbortSignal?.timeout?.(7000)})
  if(!response.ok)return null
  const {views}=await response.json()
  return Number.isSafeInteger(views)&&views>=0?{total:views,kind:'view'}:null
 }
 window.readPortfolioVisitors=async()=>{
  await pending
  const response=await fetch(new URL('/api/visitors',reports),{method:'GET',credentials:'omit',cache:'no-store',
   referrerPolicy:'no-referrer',redirect:'error',signal:globalThis.AbortSignal?.timeout?.(7000)})
  if(!response.ok)return null
  const {visitors}=await response.json()
  return Number.isSafeInteger(visitors)&&visitors>=0?visitors:null
 }
 document.addEventListener('portfolio:project',e=>count('project-'+e.detail))
 if(document.prerendering)document.addEventListener('prerenderingchange',page,{once:true})
 else page()
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a')
  if(link?.pathname.endsWith('/Manjunath_JK_Resume.pdf'))count('resume')
 },true)
})()
