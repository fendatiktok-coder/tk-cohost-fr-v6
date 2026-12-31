/* OKAVOL V6 | one isolated graph per route; the earphone gets the actual post-limiter bus.
 * No unverified USB fallback. No production device is opened by init or a preflight check.
 * See qa/engine-api.md for the operator boundary: meters stop at the digital mix.
 */
(() => {
  'use strict';
  const ids = [1,2,3,4,5,6];
  const SILENT = '@silent', DEFAULT = '@default', MON = 0;
  const AC = window.AudioContext || window.webkitAudioContext;
  const clamp = (x,min,max,def) => Number.isFinite(+x) ? Math.min(max,Math.max(min,+x)) : def;
  const lin = db => 10 ** (db / 20);
  const dB = value => Math.max(-90, Math.min(0, 20 * Math.log10(value || 1e-8)));
  const good = (v,choices,d) => choices.includes(v) ? v : d;
  const NS='okavol.v6:'+new URL('./',location.href).pathname+':';
  const read = (key,fallback='') => { try { return localStorage.getItem(NS+key) ?? fallback; } catch { return fallback; } };
  const write = (key,value) => { try { localStorage.setItem(NS+key,String(value)); } catch { storageError=true; } };
  const json = key => { try { return JSON.parse(read(key)) || {}; } catch { return {}; } };
  const fail = reason => { throw new Error(reason); };
  const report = (e, fallback) => errors.includes(e?.message) ? e.message : fallback;
  const errors = ('busy unbound unsupported duplicate device_lost route_changed route_stalled context_error cancelled no_monitor not_running missing_track playback_failed timeout silence stalled invalid_audio invalid_file storage upload_limit').split(' ');
  const assert = (ok,code='cancelled') => { if(!ok) fail(code); };
  function timed(task,ms=5000,signal) {
    return new Promise((resolve,reject) => {
      let done=false;
      const clean=() => { done=true; clearTimeout(timer); signal?.removeEventListener('abort',abort); };
      function abort(){ if(!done) { clean(); reject(new Error('cancelled')); } }
      const timer=setTimeout(() => { if(!done){ clean();reject(new Error('timeout')); } },ms);
      if(signal?.aborted) { abort(); return; }
      signal?.addEventListener('abort',abort,{once:true});
      Promise.resolve(task).then(x=>{ if(!done){ clean();resolve(x); } },e=>{ if(!done){ clean();reject(e); } });
    });
  }
  let storageError = false, config={}, library=[], boot=null, headphone=null, monitorTicket=0;
  const lanes = new Map(), bindings=new Map(), lease=new Map(), revisions=new Map();
  const deviceId = x => x==='default' ? DEFAULT : String(x||'');
  const pick = id => lanes.get(+id) || fail('unbound');
  const notify = () => { try { config.onChange?.(); } catch {} };
  const empty = () => ({voice:-90,music:-90,mix:-90});
  const musicKey = id => 'okavol_v6_music_'+id;
  const legacy = read('cohost_bgm_style','lounge');
  function pref(p={},old={}) {
    const input={...old,...p};
    const defaultTrack = library.find(t=>t.style===(legacy==='breeze'?'shop':'cafe')) || library[0];
    const trackId = typeof input.trackId==='string' && input.trackId || defaultTrack?.id || '';
    return {
      enabled: typeof input.enabled==='boolean' ? input.enabled : false,
      trackId,
      volume:clamp(input.volume,0,100,64),
      mode:good(input.mode,['loop','sequence','shuffle','auto'],'sequence'),
      duck:good(input.duck,['off','weak','medium','strong','custom'],'medium'),
      duckDb:clamp(input.duckDb,0,20,5)
    };
  }
  const sanitizedLabel = val => String(val||'').slice(0,180);
  function stored(id) {
    const key = id===MON ? 'cohost_monitor_sink' : 'cohost_sink_'+id;
    let target=deviceId(read(key));
    // V5's default alias was not an explicit release of a dedicated line.
    if(target===DEFAULT) target='';
    if(target==='communications') target='';
    return {deviceId:target,label:read('cohost_sink_label_'+id),groupId:'',bound:false};
  }
  function lane(id) {
    return { id,voicePct:clamp(read('cohost_vol_'+id,'100'),30,150,100),
      music:pref(json(musicKey(id))),line:null,preview:null,opening:false,fault:'',musicFault:'',
      token:0,trial:0,listen:0,progressSec:0,durationSec:0 };
  }
  async function enumerate(){
    try { return (await timed(navigator.mediaDevices.enumerateDevices(),4000)).filter(d=>d.kind==='audiooutput'); }
    catch { fail('unsupported'); }
  }
  function collide(a,b){
    if(!a?.deviceId || !b?.deviceId || [a.deviceId,b.deviceId].includes(SILENT)) return false;
    return a.deviceId===DEFAULT || b.deviceId===DEFAULT || a.deviceId===b.deviceId ||
      !!(a.groupId && a.groupId===b.groupId);
  }
  function checkDuplicate(id,record){
    if(!record.deviceId||record.deviceId===SILENT) return;
    for(const [other,route] of [...bindings,...lease]){
      if(id!==other && (route.bound || lease.get(other)===route) && collide(route,record)) fail('duplicate');
    }
  }
  async function routeInfo(id,sink,label){
    sink=deviceId(sink);
    if(!sink) return {deviceId:'',label:'',groupId:'',bound:false};
    if(id===MON && [SILENT,DEFAULT,'communications'].includes(sink)) fail('no_monitor');
    if(sink===SILENT) return {deviceId:sink,label:'',groupId:'',bound:true};
    if(sink==='communications') fail('unsupported');
    if(sink===DEFAULT) fail('unsupported');
    const record=(await enumerate()).find(x=>x.deviceId===sink);
    assert(record,'device_lost');
    return {deviceId:sink,label:sanitizedLabel(record.label||label),groupId:record.groupId||'',bound:true};
  }
  function destroySpeaker(el){
    if(!el) return;
    el.onpause=el.onerror=el.onended=null;
    try { el.muted=true;el.pause();el.srcObject=null; } catch {}
  }
  // All sound, including previews, leaves via a muted, verified endpoint or no endpoint.
  // There is no path from our program bus to the context's system default output.
  function isRoute(el,record) {
    if(!el || !record) return false;
    return record.deviceId===DEFAULT ? !el.sinkId : el.sinkId===record.deviceId;
  }
  async function openSpeaker(record,valid,stream=null){
    if(record.deviceId===SILENT) return null;
    assert(record.bound,'unbound');
    const el = new Audio(); el.muted=true;
    try {
      if(record.deviceId!==DEFAULT || el.setSinkId){
        assert(typeof el.setSinkId==='function','unsupported');
        await timed(el.setSinkId(record.deviceId===DEFAULT?'':record.deviceId),4500);
      }
      assert(valid());
      assert(isRoute(el,record),'route_changed');
      if(stream){
        el.srcObject=stream;
        await timed(el.play(),5500);
        assert(valid());
        assert(isRoute(el,record) && !el.paused,'route_stalled');
        el.muted=false;
      }
      return el;
    } catch(e){ destroySpeaker(el); fail(report(e,'route_changed')); }
  }
  async function verify(id,sink,label,restore=false){
    if(id!==MON && (pick(id).line||pick(id).opening||pick(id).preview?.mode==='tone')) fail('busy');
    const revision=(revisions.get(id)||0)+1;
    revisions.set(id,revision);
    const valid=()=>revisions.get(id)===revision;
    let record;
    try{
      record=await routeInfo(id,sink,label);
      assert(valid());
      if(restore && label && record.label && sanitizedLabel(label)!==record.label)fail('route_changed');
      checkDuplicate(id,record);
      lease.set(id,record);
      if(record.bound) {
        const dummy=await openSpeaker(record,valid);
        destroySpeaker(dummy);
      }
      assert(valid());
      if(id!==MON && (pick(id).line||pick(id).opening||pick(id).preview?.mode==='tone')) fail('busy');
      checkDuplicate(id,record);
      bindings.set(id,record);
      if(!restore) {
        write(id===MON?'cohost_monitor_sink':'cohost_sink_'+id,record.deviceId);
        write('cohost_sink_label_'+id,record.label);
      }
      if(id!==MON) pick(id).fault='';
      return {...record};
    } catch(e){
      if(valid()&&(id===MON||!pick(id).line&&!pick(id).opening)){
        if(id!==MON) pick(id).fault=report(e,'route_changed');
        const old=bindings.get(id);
        if(old)old.bound=false;
        if(!restore){
          write(id===MON?'cohost_monitor_sink':'cohost_sink_'+id,'');
          write('cohost_sink_label_'+id,'');
        }
      }
      throw e;
    } finally {
      if(lease.get(id)===record) lease.delete(id);
      if(valid()) notify();
    }
  }
  const bind = (id,sink,label) => verify(+id,sink,label);
  let scan=0, scanRetry=null, routeScanUnknown=false;
  async function checkRoutes(retry=0){
    const ticket=++scan;
    clearTimeout(scanRetry);
    const snapshot=[...bindings];
    let outputs;
    try {outputs=await enumerate();}
    catch {
      // A permissions dialog/slow OS is not evidence that six USB devices disappeared.
      if(ticket!==scan) return false;
      routeScanUnknown=true;notify();
      if(retry<2) scanRetry=setTimeout(()=>checkRoutes(retry+1),800*(1+retry));
      return false;
    }
    if(ticket!==scan) return false;
    const changed=routeScanUnknown;
    routeScanUnknown=false;
    let lost=0;
    for(const [id,record] of snapshot){
      if(record!==bindings.get(id) || !record.bound || !record.deviceId || [DEFAULT,SILENT].includes(record.deviceId)) continue;
      if(outputs.some(x=>x.deviceId===record.deviceId&&(!x.groupId||!record.groupId||x.groupId===record.groupId))) continue;
      ++lost;
      record.bound=false;
      if(id===MON) silenceHeadphone();
      else lostLane(pick(id),'device_lost');
    }
    if(lost||changed) notify();
    return true;
  }
  function lostLane(l,code) {
    if(code.startsWith('route_')||code==='device_lost') bindings.get(l.id).bound=false;
    stop(l.id);
    l.fault=code;
    try { config.onFault?.(l.id,code); } catch {}
    notify();
  }
  // User files are never posted to an external service. Only metadata is retained in memory.
  const customDB = NS+'music';
  function dbAction(mode,work){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){ reject(new Error('storage'));return; }
      const request=indexedDB.open(customDB,1);
      request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
      request.onerror=request.onblocked=()=>reject(new Error('storage'));
      request.onsuccess=()=>{
        const db=request.result, transaction=db.transaction('tracks',mode);
        let result; const set=x=>{ result=x; };
        transaction.oncomplete=()=>{ db.close(); resolve(result); };
        transaction.onerror=transaction.onabort=()=>{ db.close();reject(new Error('storage')); };
        try { work(transaction.objectStore('tracks'),set); }
        catch { transaction.abort(); }
      };
    });
  }
  async function myTracks(){
    return dbAction('readonly',(st,set)=>{
      const cursor=st.openCursor(), rows=[];
      cursor.onsuccess=()=>{
        const c=cursor.result;
        if(!c){ set(rows); return; }
        if(c.value?.meta) rows.push(c.value.meta);
        c.continue();
      };
    });
  }
  async function upload(file){
    assert(file?.size>1024 && (file.type?.startsWith('audio/')||/\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(file.name)),'invalid_file');
    assert(file.size<=25*1024*1024,'upload_limit');
    const id='custom-'+(crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
    const name=sanitizedLabel(file.name.replace(/\.[a-z0-9]{1,6}$/i,'')).replace(/[<>]/g,'');
    let duration=0,rmsDb=-18;
    // Never let a giant decode monopolize the six live channels.
    const probe=new Audio(), temp=URL.createObjectURL(file);
    try {
      probe.muted=true;
      await timed(new Promise((resolve,reject)=>{
        probe.onloadedmetadata=resolve;
        probe.onerror=()=>reject(new Error('invalid_file'));
        probe.preload='metadata'; probe.src=temp;
      }),8000);
      duration=probe.duration;
      assert(Number.isFinite(duration)&&duration>=1 && duration<=600,'upload_limit');
      const offline=new OfflineAudioContext(2,1,12000);
      const decoded=await timed(offline.decodeAudioData(await file.arrayBuffer()),20000);
      rmsDb=measureBuffer(decoded);
      assert(rmsDb>-55,'invalid_file');
    } catch(e){ fail(report(e,'invalid_file')); }
    finally{ probe.onloadedmetadata=probe.onerror=null;probe.removeAttribute('src');probe.load();URL.revokeObjectURL(temp); }
    const meta={id,zh:name,fr:name,style:'custom',src:'',duration,rmsDb};
    await dbAction('readwrite',st=>st.put({id,meta,file}));
    library.push(meta);notify();return {...meta};
  }
  async function locate(url,signal) {
    const resolver=config.resolve||window.OKOffline?.resolve;
    let abandoned=false;
    if(resolver && /^\.\//.test(url)){
      try {
        return await timed(Promise.resolve(resolver(url,signal)).then(r=>{
          if(abandoned||signal.aborted){r?.revoke?.();fail('cancelled');}
          return r;
        }),12000,signal);
      } catch(e){ abandoned=true;throw e; }
    }
    return {playUrl:url};
  }
  async function locateTrack(track,signal){
    if(track.style!=='custom') return locate(track.src,signal);
    const file=await timed(dbAction('readonly',(st,set)=>{
      const r=st.get(track.id);r.onsuccess=()=>set(r.result?.file);
    }),5000,signal);
    assert(file,'missing_track');
    const playUrl=URL.createObjectURL(file);
    return {playUrl,revoke:()=>URL.revokeObjectURL(playUrl)};
  }
  function measureBuffer(buf){
    let sum=0,n=0;
    for(let i=0;i<buf.numberOfChannels;i++){
      const a=buf.getChannelData(i);
      for(let j=0;j<a.length;j+=2){ sum+=a[j]*a[j];n++; }
    }
    return dB(Math.sqrt(sum/Math.max(1,n)));
  }
  function assign(node,values){
    for(const [key,value] of Object.entries(values)){
      if(node[key] && typeof node[key]==='object' && 'value' in node[key]) node[key].value=value;
      else node[key]=value;
    }
    return node;
  }
  function glide(node,value,time=0.05){
    const p=node.gain,now=node.context.currentTime;
    if(typeof p.cancelAndHoldAtTime==='function') p.cancelAndHoldAtTime(now);
    else {const x=p.value;p.cancelScheduledValues(now);p.setValueAtTime(x,now);}
    p.setTargetAtTime(value,now,time);
  }
  const meterSize=2048;
  function readMeter(tap,buffer){
    tap.getFloatTimeDomainData(buffer);
    let sum=0;
    for(let i=0;i<buffer.length;i++) sum+=buffer[i]*buffer[i];
    return dB(Math.sqrt(sum/buffer.length));
  }
  // Smooth-knee peak guard: unity through ±0.68, bounded to < 0.86 even with both stems hot.
  const softCurve=Float32Array.from({length:8193},(_,i)=>{
    const x=(i/4096-1)*2, a=Math.abs(x);
    return a<0.68 ? x : Math.sign(x)*(0.68+0.18*Math.tanh((a-0.68)/0.18));
  });
  const voiceFactor = pct => (pct/100)*0.78;
  function graph(l,mode,route,valid) {
    assert(AC,'unsupported');
    const ctx = new AC({latencyHint:'interactive'});
    try {
      const input=ctx.createGain();
      const hp=assign(ctx.createBiquadFilter(),{type:'highpass',frequency:78,Q:0.707});
      const presence=assign(ctx.createBiquadFilter(),{type:'peaking',frequency:2600,Q:1,gain:0.65});
      const soft=assign(ctx.createBiquadFilter(),{type:'highshelf',frequency:7200,gain:-1.2});
      const comp=assign(ctx.createDynamicsCompressor(),{threshold:-11,knee:14,ratio:2.3,attack:0.008,release:0.18});
      const voice=assign(ctx.createGain(),{gain:voiceFactor(l.voicePct)});
      const music=assign(ctx.createGain(),{gain:0});
      const limiter=assign(ctx.createWaveShaper(),{curve:softCurve,oversample:'2x'});
      const master=assign(ctx.createGain(),{gain:0.5});
      const destination=ctx.createMediaStreamDestination();
      const tap=()=>assign(ctx.createAnalyser(),{fftSize:meterSize});
      const taps={voice:tap(),music:tap(),mix:tap()};
      input.connect(hp).connect(presence).connect(soft).connect(comp).connect(voice).connect(taps.voice).connect(master);
      music.connect(taps.music).connect(master);
      master.connect(limiter).connect(taps.mix).connect(destination);
      // The inaudible keep-alive is never a monitor, nor a fallback path for program audio.
      const silence=ctx.createGain(); silence.gain.value=0;
      silence.connect(ctx.destination);
      const g={l,ctx,mode,route,input,master,voice,music,taps,destination,silence,valid,
        speaker:null,buffer:new Float32Array(meterSize),levels:empty(),control:new AbortController(),
        musicFault:'',decks:new Set(),fadeTasks:new Set(),deck:null,load:null,trackToken:0,
        clip:null,update:null,closed:false,voiceHot:false,lastLoud:0,watchStart:performance.now(),
        previousCtx:0,stale:0,progressSec:0,durationSec:0,silenceSec:0};
      return g;
    } catch(e){ ctx.close().catch(()=>{}); fail('context_error'); }
  }
  function abortGraph(g,reason) {
    if(!g.valid())return;
    if(g.mode==='live') lostLane(g.l,reason);
    else { stopPreview(g.l.id); notify(); }
  }
  async function engage(g){
    const valid=()=>!g.closed&&g.valid();
    const ctx=g.ctx;
    try{
      if(ctx.state!=='running') await timed(ctx.resume(),5000,g.control.signal);
      assert(valid());
      assert(ctx.state==='running','context_error');
      const el=await openSpeaker(g.route,valid,g.destination.stream);
      if(!valid()){ destroySpeaker(el);fail('cancelled'); }
      g.speaker=el;
      if(el) el.onpause=el.onerror=el.onended=()=>abortGraph(g,'route_stalled');
      ctx.onstatechange=()=>{
        if(!valid()) return;
        if(ctx.state==='suspended'||ctx.state==='interrupted') ctx.resume().catch(()=>{});
        if(ctx.state==='closed') abortGraph(g,'context_error');
      };
      g.update=setInterval(()=>tick(g),90);
      g.watchStart=performance.now();
    } catch(e){ close(g);fail(report(e,'context_error')); }
  }
  function close(g) {
    if(!g||g.closed) return;
    g.closed=true;
    g.ctx.onstatechange=null;
    g.master.gain.value=0;
    destroySpeaker(g.speaker);g.speaker=null;
    g.destination.stream.getTracks().forEach(t=>t.stop());
    clearInterval(g.update); clearTimeout(g.expiry);
    g.control.abort(); cancelClip(g); finishMusic(g);
    try { g.taps.mix.disconnect();g.silence.disconnect(); } catch {}
    g.ctx.close().catch(()=>{});
  }

  // Each deck owns its element, gain and object URL until its release envelope ends.
  const wantsBed = g => g.mode==='music'||g.mode==='mix'||(g.mode==='live'&&g.l.music.enabled);
  const active = g => g && !g.closed && g.valid();
  const allGraphs = l => [l.line,l.preview].filter(active);
  const each = (id,fn) => (+id===0 ? ids : [id]).forEach(n=>fn(pick(n)));
  function applyDuck(g) {
    const p=g.l.music;
    const depth={off:0,weak:2,medium:5,strong:9,custom:p.duckDb}[p.duck];
    // Deck calibration reference -20 dBFS. At 64% target approximately -36 dBFS
    // under speech, rising by 5 dB between phrases (medium). No coupling to voice fader.
    const target=wantsBed(g)?lin(-10.5-(g.voiceHot?depth:0))*(p.volume/64)**2:0;
    glide(g.music,target,(!target||g.voiceHot)?0.052:0.25);
  }
  function releaseDeck(g,d) {
    if(!d || !g.decks.delete(d)) return;
    const el=d.el;
    el.onended=el.onerror=el.ontimeupdate=null;
    el.muted=true;el.pause();el.removeAttribute('src');el.load();
    try { d.src?.disconnect();d.fader.disconnect(); } catch {}
    d.data?.revoke?.();
    if(g.deck===d) g.deck=null;
  }
  function finishMusic(g) {
    ++g.trackToken;
    g.load?.abort(); g.load=null;
    g.fadeTasks.forEach(clearTimeout);g.fadeTasks.clear();
    for(const d of g.decks) releaseDeck(g,d);
    g.musicFault='';
  }
  function following(p,delta=1,automatic=false) {
    // Automatic playback on a booth never introduces unrelated personal uploads.
    const own=library.find(t=>t.id===p.trackId);
    const list=library.filter(t=>(t.style==='custom')===(own?.style==='custom'));
    if(!list.length) return '';
    const pos=list.findIndex(x=>x.id===p.trackId);
    if(automatic && pos>=0){
      if(p.mode==='loop') return p.trackId;
      if(p.mode==='shuffle' && list.length>1) delta=1+Math.floor(Math.random()*(list.length-1));
      if(p.mode==='auto'){
        // Deliberately alternate styles when possible. Do not put a custom track
        // in built-in rotations unless selected as part of the user's library.
        const alt=list.filter(x=>x.style!==list[pos].style && x.style!=='custom');
        if(alt.length) return alt[Math.floor(Math.random()*alt.length)].id;
      }
    }
    return list[(Math.max(pos,0)+list.length+(delta<0?-1:delta))%list.length]?.id || '';
  }
  function changeTrack(id,delta=1) {
    each(id,l=>{
      const index=library.findIndex(t=>t.id===l.music.trackId);
      if(!library.length) return;
      const dest=library[(Math.max(index,0)+library.length+(delta<0?-1:1))%library.length];
      setMusic(l.id,{trackId:dest.id});
    });
  }
  // Built-in recordings have a 3.65–4.1 s near-silent coda. Cross before it.
  const overlap = d => d.item.style==='custom' ? 0.85 : 5.5;
  function progressDeck(g,d){
    if(!active(g)||!wantsBed(g)||g.deck!==d||d.advancing||g.load) return;
    d.advancing=true;
    const next=following({...g.l.music,trackId:d.item.id},1,true);
    if(g.mode==='live'){
      g.l.music.trackId=next;
      write(musicKey(g.l.id),JSON.stringify(g.l.music));
    }
    cue(g,next).catch(()=>{});
  }
  async function cue(g,which=g.l.music.trackId) {
    const token=++g.trackToken;
    g.load?.abort();
    const request=g.load=new AbortController(),signal=request.signal;
    const valid=()=>active(g)&&token===g.trackToken&&wantsBed(g)&&!signal.aborted;
    let deck=null,data=null;
    try {
      const item=library.find(t=>t.id===which);
      assert(item,'missing_track');
      data=await locateTrack(item,signal);
      assert(valid());
      const el=new Audio();
      // The media element is attached to Web Audio BEFORE assigning a source or playing.
      // Failed channel setup cannot play through the browser's default device.
      const fader=assign(g.ctx.createGain(),{gain:0});
      const src=g.ctx.createMediaElementSource(el);
      src.connect(fader).connect(g.music);
      deck={el,src,fader,data,item,advancing:false,lastTime:0,lastMove:performance.now()};
      g.decks.add(deck);
      el.preload='auto'; el.src=data.playUrl;
      await timed(el.play(),8000,signal);
      assert(valid());
      const prior=g.deck;
      g.deck=deck;
      if(prior) {
        prior.el.ontimeupdate=prior.el.onended=prior.el.onerror=null;
        glide(prior.fader,0,0.17);
        const fade=setTimeout(()=>{ g.fadeTasks.delete(fade);releaseDeck(g,prior); },950);
        g.fadeTasks.add(fade);
      }
      el.onended=()=>progressDeck(g,deck);
      el.ontimeupdate=()=>{
        if(el.duration>2 && el.duration-el.currentTime<=overlap(deck)) progressDeck(g,deck);
      };
      el.onerror=()=>{
        if(g.deck!==deck) return;
        releaseDeck(g,deck);
        g.musicFault='playback_failed';
        notify();
      };
      g.musicFault='';
      glide(fader,lin(-20-clamp(item.rmsDb,-32,0,-18)),0.15);
      applyDuck(g);
      notify();
    } catch(e) {
      if(deck) releaseDeck(g,deck); else data?.revoke?.();
      if(!valid()) fail('cancelled');
      g.musicFault=report(e,'playback_failed');
      request.abort();
      if(g.deck?.el.ended) releaseDeck(g,g.deck);
      if(g.deck) g.deck.advancing=true; // A failed switch does not silently start another item.
      notify(); fail(g.musicFault);
    } finally { if(g.load===request) g.load=null; }
  }
  function setMusic(id,patch={}) {
    each(id,l=>{
      const prior=l.music;
      l.music=pref(patch,prior);
      write(musicKey(l.id),JSON.stringify(l.music));
      for(const g of allGraphs(l)) {
        if(!g.ready) continue;
        applyDuck(g);
        if(!wantsBed(g)) finishMusic(g);
        else if(prior.trackId!==l.music.trackId || (!g.deck&&!g.load) ||
          (g.musicFault && (patch.trackId || patch.enabled))) cue(g).catch(()=>{});
      }
    });
    notify();
  }
  function setVoice(id,pct) {
    each(id,l=>{
      l.voicePct=clamp(pct,30,150,l.voicePct);
      write('cohost_vol_'+l.id,l.voicePct);
      for(const g of allGraphs(l)) glide(g.voice,voiceFactor(l.voicePct));
    });
    notify();
  }

  function cancelClip(g,reason='cancelled') {
    const c=g?.clip;
    if(!c) return;
    c.finish(reason);
  }
  function markHeard(g,c) {
    if(c.heard) return;
    c.heard=true;
    try { c.options?.onStart?.(); } catch {}
  }
  function tick(g) {
    if(!active(g)) return;
    const now=performance.now();
    const pos=g.ctx.currentTime;
    if(g.speaker&&(!isRoute(g.speaker,g.route)||g.speaker.paused||g.speaker.error)){
      abortGraph(g,'route_changed');return;
    }
    if(g.speaker){
      if(g.speaker.currentTime>(g.sentAt || 0)) {
        g.sentAt=g.speaker.currentTime;g.movedAt=now;
      }
      g.movedAt ??=now;
      if(g.speaker.muted||g.speaker.srcObject!==g.destination.stream||
         !g.destination.stream.active || now-g.movedAt>4500){
        abortGraph(g,'route_stalled');return;
      }
    }
    if(g.mode==='live'&&headphone?.id===g.l.id&&
       (!isRoute(headphone.el,bindings.get(MON))||headphone.el.paused||headphone.el.error)) {
      silenceHeadphone();notify();
    }
    if(pos>g.previousCtx){ g.previousCtx=pos;g.watchStart=now; }
    if(now-g.watchStart>3500){ abortGraph(g,'context_error');return; }
    for(const [key,tap] of Object.entries(g.taps)) g.levels[key]=readMeter(tap,g.buffer);
    if(!g.clip?.src && g.mode!=='tone') g.levels.voice=-90;
    const d=g.deck;
    if(d && !g.load) {
      const t=d.el.currentTime;
      if(t>d.lastTime){ d.lastTime=t; d.lastMove=now; }
      if(!d.advancing && (d.el.ended || (d.el.duration>2 && d.el.duration-t<=overlap(d)))) progressDeck(g,d);
      if((d.advancing && d.el.ended && g.musicFault) || (!d.advancing && now-d.lastMove>4500)){
        g.musicFault=g.musicFault||'stalled';releaseDeck(g,d);notify();
      }
    }
    const c=g.clip;
    if(c?.src) {
      const delta=Math.max(0,pos-c.start);
      g.progressSec=Math.min(g.durationSec,delta);
      if(g.levels.voice>-57 && g.levels.mix>-80 && delta>0) {
        g.lastLoud=pos;
        c.lastSignal=pos;
        markHeard(g,c);
      }
      g.silenceSec=Math.max(0,pos-c.lastSignal);
      if(g.silenceSec>3.5) c.finish('silence');
      else if(delta>g.durationSec+2) c.finish('stalled');
    }
    const hot=!!g.lastLoud&&pos-g.lastLoud<0.28;
    if(hot!==g.voiceHot){ g.voiceHot=hot;applyDuck(g); }
  }
  async function fetchVoice(g,url,signal) {
    const data=await locate(url,signal);
    try {
      const res=await timed(fetch(data.playUrl,{signal}),10000,signal);
      assert(res.ok,'playback_failed');
      const bytes=await timed(res.arrayBuffer(),12000,signal);
      assert(bytes.byteLength>64 && bytes.byteLength<16*1024*1024,'invalid_audio');
      let audio;
      try { audio=await timed(g.ctx.decodeAudioData(bytes),10000,signal); }
      catch(e){ fail(report(e,'invalid_audio')); }
      assert(audio.duration>0 && audio.duration<=240,'invalid_audio');
      assert(measureBuffer(audio)>-58,'silence');
      return audio;
    } catch(e){
      if(g.mode!=='live' && !signal.aborted && ['invalid_audio','silence'].includes(e.message) && window.OKOffline?.invalidate){
        Promise.resolve(window.OKOffline.invalidate(url)).catch(()=>{});
      }
      throw e;
    } finally { data?.revoke?.(); }
  }
  // Decode to an offline context, never to a default hardware output.
  let prepContext=null;
  async function prime(url,signal){
    prepContext??=new OfflineAudioContext(1,1,48000);
    await fetchVoice({ctx:prepContext,mode:'prep'},url,signal);
  }
  function runClip(g,url,options={}) {
    cancelClip(g);
    g.progressSec=g.durationSec=g.silenceSec=0;
    return new Promise(resolve=>{
      const ac=new AbortController();
      const c=g.clip={options,src:null,start:0,lastSignal:0,heard:false,done:false,finish};
      function finish(reason=''){
        if(c.done) return;
        c.done=true;
        ac.abort();
        if(c.src){
          c.src.onended=null;
          try{ c.src.stop();c.src.disconnect(); }catch{}
        }
        if(g.clip===c)g.clip=null;
        if(!reason) g.progressSec=g.durationSec;
        if(reason==='invalid_audio'||reason==='silence')g.chapter=null;
        resolve({ok:!reason,progressSec:g.progressSec,reason});
      }
      const cut=options.cutMs;
      const recording=cut&&g.chapter?.url===url ? Promise.resolve(g.chapter.audio) : fetchVoice(g,url,ac.signal);
      recording.then(buf=>{
        if(c.done||!active(g)||g.clip!==c) return finish('cancelled');
        if(options.beforeStart?.()===false)return finish('parked');
        const src=c.src=g.ctx.createBufferSource();
        src.buffer=buf;
        src.connect(g.input);
        src.onended=()=>{
          if(c.done||!active(g)||g.clip!==c) return finish('cancelled');
          const elapsed=g.ctx.currentTime-c.start;
          if(elapsed+0.04<g.durationSec) return finish('stalled');
          if(!c.heard){
            // Short replies may start and end inside a single rendering tick.
            tick(g);
            if(!c.heard) return finish('silence');
          }
          finish();
        };
        const offset=cut?cut[0]/1000:0,duration=cut?cut[1]/1000:buf.duration;
        assert(Number.isFinite(offset)&&offset>=0&&duration>0&&offset+duration<=buf.duration+.01,'invalid_audio');
        // Only one decoded chapter per output. The same graph, watchdog and
        // post-mix meter process the actual sentence, including on resume.
        g.chapter=cut?{url,audio:buf}:null;
        g.durationSec=duration;
        c.start=c.lastSignal=g.ctx.currentTime;
        if(cut)src.start(0,offset,duration);else src.start();
      }).catch(e=>finish(report(e,'playback_failed')));
    });
  }
  const play=(id,url,options={})=>{
    const g=pick(id).line;
    return active(g)&&g.ready ? runClip(g,url,options) :
      Promise.resolve({ok:false,progressSec:0,reason:'not_running'});
  };
  function interrupt(id) {
    const l=pick(id);
    const g=l.line;
    cancelClip(g);
    if(g){
      // The caller has already obtained the final receipt for the old product.
      // Do not leave that item's duration, arrival or silence on the new one.
      g.progressSec=g.durationSec=g.silenceSec=0;
      g.levels.voice=-90;
    }
    stopPreview(id);
  }
  function stopPreview(id){
    const l=pick(id); ++l.trial;
    const old=l.preview;l.preview=null;
    close(old);
    if(old) notify();
  }
  function silenceHeadphone() {
    ++monitorTicket;
    if(headphone){ destroySpeaker(headphone.el);headphone=null; }
    for(const l of lanes.values()){
      if(l.preview && l.preview.mode!=='tone') stopPreview(l.id);
    }
  }
  function stop(id){
    const l=pick(id);
    ++l.token;++l.listen;
    if(headphone?.id===l.id) silenceHeadphone();
    l.opening=false;
    const old=l.line;l.line=null;
    close(old);
    stopPreview(id);
    notify();
  }
  function stopAll(){
    ++scan;clearTimeout(scanRetry);
    silenceHeadphone();
    for(const l of lanes.values()) stop(l.id);
  }
  async function currentRoute(id){
    const record=bindings.get(id);
    assert(record?.bound && record.deviceId,id===MON?'no_monitor':'unbound');
    if(record.deviceId!==SILENT && config.allowPhysical && !config.allowPhysical())fail('cancelled');
    const route=await routeInfo(id,record.deviceId,record.label);
    assert(bindings.get(id)===record && record.bound && !lease.has(id),'route_changed');
    assert(!record.groupId||!route.groupId||record.groupId===route.groupId,'route_changed');
    checkDuplicate(id,route);
    return route;
  }
  async function start(id){
    const l=pick(id);
    assert(!l.line&&!l.opening,'busy');
    stopPreview(id);
    const token=++l.token, valid=()=>l.token===token;
    l.opening=true;l.fault='';
    let g;
    try {
      const route=await currentRoute(l.id);
      assert(valid());
      g=l.line=graph(l,'live',route,valid);
      await engage(g);
      assert(active(g));
      g.ready=true;
      if(wantsBed(g)) cue(g).catch(()=>{});
      notify();
    } catch(e){
      close(g);
      if(valid()){
        l.line=null;
        l.fault=report(e,'playback_failed');
        if(['device_lost','route_changed','route_stalled'].includes(l.fault)) bindings.get(l.id).bound=false;
        notify();
      }
      fail(valid()?l.fault:'cancelled');
    } finally {
      if(valid()) l.opening=false;
    }
  }

  async function monitor(id,sinkId){
    silenceHeadphone();
    const ticket=monitorTicket, l=id==null?null:pick(id);
    const seq=l?.listen;
    const valid=()=>ticket===monitorTicket && (!l||seq===l.listen);
    if(sinkId!==undefined) await verify(MON,sinkId);
    assert(valid());
    if(!l){ notify();return; }
    const g=l.line;
    assert(active(g)&&g.ready,'not_running');
    const record=await currentRoute(MON);
    assert(valid()&&active(g));
    const el=await openSpeaker(record,valid,g.destination.stream);
    if(!valid()||!active(g)){destroySpeaker(el);fail('cancelled');}
    headphone={id:l.id,el};
    el.onpause=el.onended=el.onerror=()=>{
      if(headphone?.el===el){ silenceHeadphone();notify(); }
    };
    notify();
  }
  async function preview(id,mode,url,cutMs){
    const l=pick(id);
    assert(['voice','music','mix','tone'].includes(mode),'invalid_audio');
    if(mode==='tone') assert(!l.line&&!l.opening,'busy');
    else silenceHeadphone();
    stopPreview(id);
    const trial=++l.trial,ticket=monitorTicket;
    const valid=()=>l.trial===trial && (mode==='tone' ? !l.line&&!l.opening : monitorTicket===ticket);
    let g;
    try {
      const route=await currentRoute(mode==='tone'?l.id:MON);
      assert(valid());
      g=l.preview=graph(l,mode,route,valid);
      await engage(g);
      assert(active(g));g.ready=true;notify();
      if(mode==='tone'){
        const start=g.ctx.currentTime+.045;
        for(const delay of [0,.52]){
          const osc=g.ctx.createOscillator(),env=g.ctx.createGain(),now=start+delay;
          osc.frequency.value=delay?740:620;
          env.gain.setValueAtTime(0,now);
          env.gain.linearRampToValueAtTime(.11,now+.025);
          env.gain.setValueAtTime(.11,now+.28);
          env.gain.linearRampToValueAtTime(0,now+.34);
          osc.connect(env).connect(g.input);
          osc.start(now);osc.stop(now+.36);
        }
        g.expiry=setTimeout(()=>{ if(active(g))stopPreview(id); },1250);
      } else {
        if(wantsBed(g)) await cue(g);
        assert(active(g));
        if(mode==='music'){
          g.expiry=setTimeout(()=>{ if(active(g))stopPreview(id); },30000);
        } else {
          const result=await runClip(g,url,{cutMs});
          if(!result.ok) fail(result.reason);
          if(active(g)) stopPreview(l.id);
        }
      }
    } catch(e){
      close(g);
      const reason=valid()?report(e,'playback_failed'):'cancelled';
      if(g && l.preview===g) stopPreview(id);
      fail(reason);
    }
  }
  function status(id) {
    const l=pick(id), g=l.line||l.preview, b=bindings.get(l.id);
    return {
      sentSignal:!!(g?.ready&&g.speaker&&g.sentAt>0&&performance.now()-g.movedAt<430&&
        isRoute(g.speaker,g.route)&&!g.speaker.paused&&!g.speaker.muted&&!g.speaker.error&&
        g.speaker.srcObject===g.destination.stream&&g.destination.stream.active&&g.levels.mix>-60),
      levels:g?{...g.levels}:empty(),progressSec:g?.progressSec||0,durationSec:g?.durationSec||0,
      sinkId:b?.deviceId||'',sinkLabel:b?.label||'',bound:!!b?.bound,
      running:!!l.line?.ready,preview:l.preview?.mode||'',monitoring:headphone?.id===l.id,
      musicPlaying:!!g?.deck&&!g.deck.el.paused&&!g.deck.el.ended,
      trackId:g?.deck?.item.id||l.music.trackId,silenceSec:g?.silenceSec||0,
      fault:l.fault,musicFault:g?.musicFault||'',simulation:b?.deviceId===SILENT,
      voicePct:l.voicePct,storageError,routeScanUnknown,
      playing:!!g?.clip?.heard,loading:!!g?.clip&&!g.clip.src,
      monitorReady:!!bindings.get(MON)?.bound, storedMonitor:bindings.get(MON)?.deviceId||''
    };
  }
  async function initialize(){
    const custom=timed(myTracks(),6000).catch(()=>{storageError=true;return [];});
    try{
      const ctrl=new AbortController();
      try{
        const response=await timed(fetch('./music/catalog.json',{signal:ctrl.signal}),7000);
        assert(response.ok,'missing_track');
        const data=await timed(response.json(),3000);
        library=data.filter(t=>typeof t.id==='string'&&/^\.\/music\/[a-zA-Z0-9_.-]+\.mp3$/.test(t.src));
      } finally { ctrl.abort(); }
    } catch {library=[];}
    library.push(...await custom);
    for(const id of ids) lanes.set(id,lane(id));
    for(const id of [...ids,MON]) bindings.set(id,stored(id));
    await Promise.all([...bindings].map(async([id,b])=>{
      if(!b.deviceId)return;
      try{await verify(id,b.deviceId,b.label,true);}catch{}
    }));
    navigator.mediaDevices?.addEventListener?.('devicechange',()=>checkRoutes());
    window.addEventListener('pagehide',stopAll);
    window.addEventListener('online',()=>{
      for(const l of lanes.values()){
        const g=l.line;
        if(active(g)&&g.musicFault&&wantsBed(g)&&!g.load) cue(g).catch(()=>{});
      }
    });
    notify();
  }
  function init(opts={}){
    config={...config,...opts};
    return boot ||= initialize();
  }
  window.OKAudio=Object.freeze({
    init,bind,monitor,play,prime,start,stop,stopAll,interrupt,preview,stopPreview,status,
    monitorSink:()=>bindings.get(MON)?.bound?bindings.get(MON).deviceId:'',
    monitored:()=>headphone?.id ?? null,
    getMusic:id=>({...pick(id).music}),setMusic,setVoice,
    catalog:()=>library.map(t=>({...t})),upload,changeTrack,checkRoutes
  });
})();

