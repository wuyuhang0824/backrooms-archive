const ROOT=self.registration.scope;
const prefix='backrooms-archive-'+new URL(ROOT).pathname+'-';
const version=prefix+'b5-fun-01';
self.addEventListener('install', event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 const page=await fetch(ROOT,{cache:'reload'});
 if(!page.ok||!page.headers.get('content-type')?.includes('text/html'))throw Error('Page unavailable');
 await cache.put(ROOT,page);
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==version).map(n=>caches.delete(n)));
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.headers.has('range')||req.method!=='GET'||!req.url.startsWith(ROOT))return;
 const path=new URL(req.url).pathname.slice(new URL(ROOT).pathname.length);
 const home=(path===''||path==='index.html')&&req.mode==='navigate';
 const party=(path==='fun'||path==='fun.html')&&req.mode==='navigate';
 if(!home&&!party&&!path.startsWith('assets/'))return;
 const key=home?ROOT:party?ROOT+'fun.html':req;
 event.respondWith((async()=>{
  let cache;
  try{
   cache=await caches.open(version);
   const saved=await cache.match(key);
   if(saved&&!home&&!party)return saved
  }catch{}
  let live;
  try{live=await fetch(req);if((home||party)&&!live.ok)throw Error('offline')}
  catch(e){const cached=await cache?.match(key);if(cached)return cached;throw e}
  if(cache&&live.ok&&live.status===200){
   try{await cache.put(key,live.clone())}catch{}
  }
  return live
 })())
});
