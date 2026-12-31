/* Scoped to this preview/install. No intercept of third-party origins, API calls or unrelated pages. */
'use strict';
const base=self.registration.scope;
const prefix='okavol-v6@'+base+':';
const headKey=base+'__okavol__/head';
const isDoc=k=>k==='index.html'||k==='ops-guide.html';
const chapter=k=>/^atelier\/[0-9a-f]{22}\.ogg$/.test(k);
const allowed=k=>chapter(k)||isDoc(k)||k==='manifest.json'||k==='music/catalog.json'||
  /^[^/]+\.(js|css)$/.test(k)||/^(music|audio)\/[^/]+\.(mp3|m4a|ogg|wav|jpg|png)$/i.test(k);
async function cached(k) {
  const h=await (await (await caches.open(prefix+'meta')).match(headKey))?.json();
  if(!h) return null;
  for(const name of [h.current,h.previous]) {
    if(typeof name!=='string'||!name.startsWith(prefix+'pack:')||!await caches.has(name)) continue;
    const r=await (await caches.open(name)).match(base+k);
    if(!r||!r.ok) continue;
    const expected=r.headers.get('x-okv-sha256');
    if(!expected) continue;
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())),i=>i.toString(16).padStart(2,'0')).join('');
    if(hash===expected) return r;
  }
  return null;
}
async function serve(req,k) {
  const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),4500);
  let fallback;
  try {
    const network=await fetch(req,{signal:ctrl.signal});
    if(network.status!==200&&network.status!==206) fallback=network;
    else if(!isDoc(k)&&/\btext\/html\b/i.test(network.headers.get('Content-Type')||'')) fallback=null;
    else return network;
  } catch {} finally {clearTimeout(timer);}
  try {
    const r=await cached(k);
    if(r) {
      const range=req.headers.get('range');
      if(range && (chapter(k)||/^(music|audio)\//.test(k))) {
        const buf=await r.arrayBuffer(), match=/^bytes=(\d+)-(\d*)$/.exec(range);
        if(!match) return new Response(null,{status:416});
        const start=Number(match[1]),end=Math.min(buf.byteLength-1,match[2]?Number(match[2]):buf.byteLength-1);
        if(start>end) return new Response(null,{status:416});
        const headers=new Headers(r.headers);
        headers.set('Content-Range','bytes '+start+'-'+end+'/'+buf.byteLength);
        headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
        return new Response(buf.slice(start,end+1),{status:206,headers});
      }
      return r;
    }
  } catch {}
  return fallback||new Response('Offline resource unavailable. Reconnect to prepare this version.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if (req.method!=='GET'||req.headers.get('X-OKV-Direct')||!req.url.startsWith(base)) return;
  const u=new URL(req.url), route=u.pathname.slice(new URL(base).pathname.length)||'index.html';
  const k=route==='ops-guide'&&(location.hostname==='okavol-regie-fr.pages.dev'||location.hostname.endsWith('.okavol-regie-fr.pages.dev'))?'ops-guide.html':route;
  if(!allowed(k)) return;
  event.respondWith(serve(req,k));
});
// Use the browser's normal update lifecycle. Never force-reload a tab or take over an active broadcast.

