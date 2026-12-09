const C="mt-1"; // v104: nur erfolgreiche Antworten speichern, sonst wird eine Fehlerseite zur Offline-Startseite
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["./","./manifest.json","./icon-v2.png"])).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.pathname.includes("/entwurf/"))return;
  if(r.mode==="navigate"){if(!/\/(index\.html)?$/.test(u.pathname))return; // v109: nur die Startseite, andere Seiten (vorschlaege.html) direkt aus dem Netz
    const n=fetch(r).then(res=>{if(res.ok&&!res.redirected){const cp=res.clone();return caches.open(C).then(c=>c.put("./",cp)).then(()=>res)}return res});
    if(u.searchParams.has("v")){e.respondWith(n.catch(()=>caches.match("./")));return} // Neuladen über version.json: frisch aus dem Netz
    e.waitUntil(n.catch(()=>{}));e.respondWith(caches.match("./").then(m=>m||n));return} // v109: sofort aus dem Speicher, neue Fassung im Hintergrund
  if(u.origin===location.origin){if(u.searchParams.has("c"))return;e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})));return}
  if(/fonts\.googleapis\.com$|fonts\.gstatic\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));return}});
