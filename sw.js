const FILES={"index.html":"ef1e01a6a6e9f563","engine.js":"ce3f37a1e04c4d61","app.js":"3bbf85983cd13545","style.css":"3a041ffe4eaf7fac","manifest.webmanifest":"a798d653a5e4a332","icon.svg":"58df4b5a80448a9f","icon-192.png":"7e4e091d001d0234","icon-512.png":"696a48ec75e69e06","version.json":"683416d24733f7c2"};
const CACHE='tryline-asset-bodies-v1';
const key=p=>new URL(p+'?rev='+FILES[p],self.registration.scope).href;
function pathOf(url){const u=new URL(url),base=new URL(self.registration.scope);if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;const p=u.pathname.slice(base.pathname.length)||'index.html';return FILES[p]?p:null;}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const p of Object.keys(FILES)){if(await c.match(key(p)))continue;const response=await fetch(new URL(p,self.registration.scope),{cache:'no-cache'});if(!response.ok)throw Error('Missing offline asset '+p);await c.put(key(p),response);}})()));
self.addEventListener('message',e=>{if(e.data==='ACTIVATE')self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE),keep=new Set(Object.keys(FILES).map(key));for(const q of await c.keys())if(!keep.has(q.url))await c.delete(q);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;let p=pathOf(e.request.url);if(!p&&e.request.mode==='navigate'&&new URL(e.request.url).href.startsWith(self.registration.scope))p='index.html';if(!p)return;e.respondWith((async()=>{const c=await caches.open(CACHE),cached=await c.match(key(p));if(cached)return cached;const r=await fetch(new URL(p,self.registration.scope));if(r.ok)await c.put(key(p),r.clone());return r;})());});

