'use strict';
const PREFIX='winter-arc-shell:';
const CACHE=PREFIX+self.registration.scope+':v37-manual-routine-start';
const SHELL=['./','./index.html','./style.css','./main.js','./data.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png'];
const urls=new Set(SHELL.map(p=>new URL(p,self.registration.scope).href));
// A new version takes over as soon as it's downloaded; the page reloads once to use it.
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const own=PREFIX+self.registration.scope+':';
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(own)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 // Keep each installed shell internally consistent; a new cache activates on next close/reopen.
 if(request.mode==='navigate'&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL('index.html',self.registration.scope).pathname)){
  event.respondWith(caches.open(CACHE).then(cache=>cache.match('./index.html')).then(hit=>hit||fetch(request)));
 }else if(urls.has(url.href)){
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(request)).then(hit=>hit||fetch(request)));
 }
});
