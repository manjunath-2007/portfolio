'use strict'
const root=self.registration.scope
const family='mjk-offline:'+root+':'
const current=family+'1a49c486c2acd71d'
const files=["DermaAI-Acceptance-Letter.pdf","DermaAI-Poster.pdf","Manjunath-JK-card.png","Manjunath-JK.vcf","Manjunath_JK_Resume.pdf","apple-touch-icon.png","assets/Lanyard-BdRMAztH.css","assets/Lanyard-DBYNo81B.js","assets/LightRays-C4c0attM.js","assets/LightRays-D31w29qq.css","assets/Previews-DzHO-P-h.js","assets/animation-v_GzllL4.js","assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","assets/framework-DJl-RXbt.js","assets/index-8eDJLPDv.js","assets/index-KPyuZ2ON.css","assets/mono-CPlz6-q7.woff","assets/scroll-BiKpgMyt.js","dermaai-letter.jpg","dermaai-poster.jpg","dermaai.html","digitrescue/strip_0_gaussian_clean.png","digitrescue/strip_0_gaussian_damaged.png","digitrescue/strip_0_gaussian_restored.png","digitrescue/strip_1_salt_pepper_clean.png","digitrescue/strip_1_salt_pepper_damaged.png","digitrescue/strip_1_salt_pepper_restored.png","digitrescue/strip_2_blur_clean.png","digitrescue/strip_2_blur_damaged.png","digitrescue/strip_2_blur_restored.png","digitrescue/strip_3_fading_clean.png","digitrescue/strip_3_fading_damaged.png","digitrescue/strip_3_fading_restored.png","digitrescue/strip_4_erasure_clean.png","digitrescue/strip_4_erasure_damaged.png","digitrescue/strip_4_erasure_restored.png","favicon.png","fonts/space-grotesk-latin-wght-normal.woff2","icon-192.png","icon-512.png","index.html","maasaathi.webp","manjunath-studio.webp","monogram.svg","pass-back.webp","pass-front.webp","portfolio.js","privacy.html","share.jpg","site.webmanifest","strap.svg"]
const urls=new Set(files.map(file=>file==='index.html'?root:new URL(file,root).href))
const home=new URL('index.html',root).href
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(current)
 // Atomic install. A failed upgrade leaves the previous offline copy intact.
 await cache.addAll([...urls].map(url=>new Request(url,{
  cache:'reload',credentials:'omit',redirect:'error',headers:{'X-Portfolio-Cache':'install'}
 })))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys()
 await Promise.all(keys.filter(key=>key.startsWith(family)&&key!==current).map(key=>caches.delete(key)))
 await self.clients.claim()
})()))
async function slicePdf(response,range){
 const match=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!match||!(match[1]||match[2]))return response
 const data=await response.arrayBuffer(),length=data.byteLength
 const start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]))
 const end=match[1]&&match[2]?Math.min(length-1,Number(match[2])):length-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':'application/pdf',
  'Content-Range':'bytes '+start+'-'+end+'/'+length,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 url.hash=url.search=''
 const key=url.href===home?root:url.href
 // The dashboard, analytics, sign-in, third-party APIs and other repositories are never handled.
 if(!urls.has(key))return
 event.respondWith((async()=>{
  if(key===root||key===new URL('portfolio.js',root).href||key.endsWith('.html')||key.endsWith('.pdf')){
   try{
    const live=await fetch(req)
    if(live.status<500)return live
   }catch{}
  }
  const saved=await (await caches.open(current)).match(key)
  if(!saved)return fetch(req)
  if(key.endsWith('.pdf')&&req.headers.has('range'))return slicePdf(saved,req.headers.get('range'))
  return saved
 })())
})
