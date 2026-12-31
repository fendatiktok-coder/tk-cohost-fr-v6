(()=>{
 'use strict';
 /* A topic is indivisible. This content plan is shared by the local review page and desk. */
function parisDate(now=new Date()) {
  const d=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  return [d.year,d.month,d.day].join('-');
}
function dateOffset(day,base) {return Math.max(1,1+Math.round((Date.parse(day)-Date.parse(base))/86400000));}
function planTopics(product,day,lane,cycle=1,recent=[]) {
  const roster=product.groups.filter(g=>g.open<=day);
  if(!roster.length)return [];
  const fresh=roster.filter(g=>g.open===day && cycle===1);
  const catalog=roster.filter(g=>!fresh.includes(g));
  const rotate=(a,k)=>a.length?a.slice(k%a.length).concat(a.slice(0,k%a.length)):[];
  const offset=Number(product.sku)+day*7+(cycle-1)*11;
  const older=catalog.filter(g=>g.open<0), newer=catalog.filter(g=>g.open>=0);
  // Spread additions over the programme. Cycle through themes at different points on each lane.
  const weave=(a,b)=>{
    const slots=[];
    for(const [idx,list] of [a,b].entries()) for(let i=0;i<list.length;i++) slots.push({at:(i+(idx ? .3 : .65))/list.length,g:list[i]});
    return slots.sort((u,v)=>u.at-v.at).map(s=>s.g);
  };
  const deck=weave(rotate(older,offset),rotate(newer,day*3+cycle*5));
  const sections=[[],[],[]];
  // Rotate whole chapters, preserving setup, details and conclusions.
  for(let j=0;j<deck.length;j++)sections[Math.floor(3*j/deck.length)].push(deck[j]);
  const thirds=rotate(sections,(lane-1+Math.floor((day-1)/2)+(cycle-1))%3);
  let out=thirds.flatMap((s,i)=>rotate(s,(lane>3?5:0)+i+day+cycle));
  // Recent topics are moved to the end, never discarded.
  const back=new Set(recent.slice(-6));
  out=out.filter(g=>!back.has(g.id)).concat(out.filter(g=>back.has(g.id)));
  // Use a different opening chapter for each lane and date, including
  // products with only a handful of chapters that open with the brand.
  const openings=product.groups.filter(g=>g.open===0&&g.intro);
  const pick=openings.length>=6?rotate(openings,5*(day-1)+lane-1+7*(cycle-1)).find(g=>!back.has(g.id)):null;
  const intro=pick?out.indexOf(pick):out.findIndex(g=>g.intro&&!back.has(g.id));
  if(intro>0)out.unshift(...out.splice(intro,1));
  if(fresh.length){
    const at=1+((lane-1+day-1)%3)*3+(lane>3?1:0);
    for(let k=0;k<fresh.length;k++)out.splice(Math.min(out.length,at+Math.floor(out.length*k/fresh.length)),0,fresh[k]);
  }
  return out;
}

 const library={"03":{"file":"bbf2b3d14f1a0c618927.json","times":[5302613,5343955,5384748,5425697,5466584,5511344,5551096,5593736],"n":"Nutella Biscuits · Tube","p":"1729970102964427472","w":false,"hint":"Tube de biscuits. Vérifiez le poids et le nombre de pièces. La série longue concerne le format 12 biscuits, 166 g."},"05":{"file":"abe56acbc821a1831769.json","times":[4220286,4220286,4265254,4265254,4310509,4310509,4352781,4352781],"n":"Kinder Bueno Dark · Chocolat noir","p":"1729997230048385744","w":false,"hint":"Cherchez la mention Dark. Vérifiez le nombre de sachets vendus et le total avec les frais de livraison."},"13":{"file":"65bb315451de650074e8.json","times":[5338035,5381882,5422079,5468059,5511381,5552599,5593696,5633675],"n":"Sensodyne · Soin Anti-Caries","p":"1729963157027134160","w":false,"hint":"Sur la boîte orange, lisez « Soin Anti-Caries ». La série longue concerne un tube de 75 ml. Ne pas confondre avec le 14."},"09":{"file":"09b149f433bc3192d6b2.json","times":[172851,172851,172851,172851,172851,172851,172851,172851],"n":"ASSIL · Gingembre, miel et moringa","p":"1729870235753159010","w":true,"hint":"Boisson instantanée. La fiche regroupe plusieurs variantes. Vérifiez la présence des trois ingrédients dans le nom de l’option."},"21":{"file":"25a70239ffb94a60b832.json","times":[169292,169292,169292,169292,169292,169292,169292,169292],"n":"Evoluderm · Lait corps vitamine C · 500 ml","p":"1729870031898187903","w":true,"hint":"Le flacon à pompe est identifié. La disponibilité de la fiche reste à confirmer."},"45a":{"file":"893b844d0416ee7a56aa.json","times":[163876,163876,163876,163876,163876,163876,163876,163876],"n":"Garnier Fructis · 1 · Shampooing","p":"1729707029103614551","w":true,"hint":"Méthode Boucles. Vérifiez si la fiche propose ce produit seul ou dans un lot avant de le présenter."},"45b":{"file":"72f7f8ecc39e1ad27166.json","times":[163217,163217,163217,163217,163217,163217,163217,163217],"n":"Garnier Fructis · 2 · Masque","p":"1729707029103614551","w":true,"hint":"Méthode Boucles. Vérifiez si la fiche propose ce produit seul ou dans un lot avant de le présenter."},"45c":{"file":"0cca5b43cb1071ca8997.json","times":[161505,161505,161505,161505,161505,161505,161505,161505],"n":"Garnier Fructis · 3 · Gelée coiffante","p":"1729707029103614551","w":true,"hint":"Méthode Boucles. Vérifiez si la fiche propose ce produit seul ou dans un lot avant de le présenter."},"45d":{"file":"390584a7a2b969084c3c.json","times":[165089,165089,165089,165089,165089,165089,165089,165089],"n":"Garnier Fructis · 4 · Spray raviveur","p":"1729707029103614551","w":true,"hint":"Méthode Boucles. Vérifiez si la fiche propose ce produit seul ou dans un lot avant de le présenter."},"34":{"file":"2a7a956ece0111173da4.json","times":[4555376,4555376,4599062,4599062,4641977,4641977,4685535,4685535],"n":"Gummy · Cire Casual Look · 150 ml","p":"1729768368283949630","w":false,"hint":""},"35":{"file":"d461538c7619e3f83970.json","times":[4680612,4680612,4680612,4724516,4724516,4775004,4775004,4819106],"n":"RedOne · Cire Olive · 150 ml","p":"1729770171375458878","w":false,"hint":""},"36":{"file":"45f0af7aa00cd05d24b1.json","times":[4709417,4709417,4750437,4750437,4791805,4791805,4833986,4833986],"n":"RedOne · Gel Argan · 400 ml","p":"1729770193142127166","w":false,"hint":""},"19":{"file":"4c23f9d59b8d2a6e709a.json","times":[4476516,4476516,4523489,4523489,4571911,4571911,4622045,4622045],"n":"Tahiti · Grenade et huile de coco · 250 ml","p":"1729962981224585936","w":false,"hint":""},"20":{"file":"081c68bb58950a5494d3.json","times":[4477469,4477469,4477469,4526631,4526631,4579686,4579686,4629798],"n":"Le Petit Marseillais · Fleur d’oranger · 250 ml","p":"1729963015439096528","w":false,"hint":""},"17":{"file":"80118b3527e29188a0bf.json","times":[4311128,4311128,4311128,4363698,4363698,4413403,4413403,4460788],"n":"Sence · Shampooing bébé · 250 ml","p":"1729963334595615440","w":false,"hint":""},"08":{"file":"eb5b35fd756bfb0d0ea1.json","times":[4863965,4863965,4863965,4906942,4906942,4948925,4948925,4992800],"n":"Vanille Bourbon · 10 gousses · 13 à 15 cm","p":"1729721166543100733","w":false,"hint":""},"26":{"file":"6e5469c71720952e09d6.json","times":[4766195,4766195,4813725,4813725,4867519,4867519,4916741,4916741],"n":"Alya · Jacinthe (Hyacinth) · 100 ml","p":"1729957063032085325","w":false,"hint":""},"37":{"file":"08cf8476129b0baf9bc1.json","times":[4538197,4538197,4538197,4584624,4584624,4630628,4630628,4679162],"n":"Peigne colorant · Noir naturel","p":"1729988333624007209","w":false,"hint":""},"42":{"file":"42c92050729c264452a5.json","times":[4524031,4524031,4566913,4566913,4610888,4610888,4655368,4655368],"n":"Sence Barbie · Coffret lèvres · 4 produits","p":"1729989986920143568","w":false,"hint":""},"52":{"file":"ae4705d62d3855e3c601.json","times":[4655920,4694418,4735822,4773458,4815517,4857417,4895907,4934843],"n":"Canson · 12 feuilles blanches · 24 × 32 cm","p":"1729922980837628056","w":false,"hint":""},"02":{"file":"fc7a2f4cbeb290bd1f7c.json","times":[5325801,5367337,5409355,5453013,5492468,5535727,5576180,5616387],"n":"Nutella B-ready · 220 g","p":"1729970092185328336","w":false,"hint":""},"12":{"file":"740f9568074160f62ab7.json","times":[5359322,5397715,5440057,5479868,5521445,5562103,5601104,5641683],"n":"Nutella · Pot familial · 1 kg","p":"1729982838723877492","w":false,"hint":""},"14":{"file":"3a519d8f366e7f466408.json","times":[5332234,5375743,5418700,5460522,5500952,5540403,5582645,5623983],"n":"Sensodyne · Soin Blancheur Triple Action · 75 ml","p":"1729963152493353680","w":false,"hint":""},"48":{"file":"a692ac1fbb32e7f2fb8e.json","times":[1874159,1913711,1956425,1997923,2040163,2081320,2120994,2160397],"n":"Coque transparente · iPhone 16 Pro Max","p":"1729991904227792954","w":false,"hint":"Vérifiez le modèle exact. Cette coque ne correspond pas à une protection pour objectif."}},day=()=>Math.max(0,1+Math.round((Date.parse(parisDate())-Date.parse("2026-12-30"))/86400000));
 let today=day();
 const duration=ms=>{const seconds=Math.floor(ms/1000),minutes=Math.floor(seconds/60);
   return minutes>=60?Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0')+' min':minutes+' min '+String(seconds%60).padStart(2,'0')+' s'};
 const size=k=>duration(library[k].times[Math.min(today,library[k].times.length-1)]);
 window.SampleRoom=Object.freeze({day:()=>today=day(),plan:planTopics,summary:code=>{const k=code?.slice(-2);return library[k]?size(k):''}});
 const dialog=document.createElement('dialog');dialog.id='sample-dialog';
 dialog.setAttribute('aria-labelledby','sample-heading');
 dialog.innerHTML='<header><div><small>OKAVOL &nbsp; / &nbsp; STUDIO FR</small><h2 id="sample-heading"></h2></div><button type="button" id="sample-close">✕</button></header>'+
 '<div class="room-body"><select id="sample-product"></select><div class="room-reference"><span id="sample-size"></span><a id="sample-card" target="_blank" rel="noopener noreferrer"></a></div>'+
 '<p id="sample-hint"></p><section><small id="sample-part"></small><h3 id="sample-title"></h3><p id="sample-line" lang="fr"></p>'+
 '<div class="room-controls"><button type="button" id="sample-play" disabled></button><input id="sample-progress" type="range" min="0" max="1000" value="0"><span id="sample-clock"></span></div>'+
 '<audio id="sample-audio" preload="none"></audio></section>'+
 '<div class="room-menu"><label for="sample-chapter" id="sample-label"></label><select id="sample-chapter"></select></div>'+
 '<div class="room-tail"><label><input type="checkbox" id="sample-continue"><span id="sample-roll"></span></label><button id="sample-next" type="button"></button></div>'+
 '<div id="sample-note" role="status"></div></div>';
 document.body.append(dialog);
 const $=key=>dialog.querySelector('#sample-'+key),put=(k,v)=>{$(k).textContent=v};
 const a=$('audio'),product=$('product'),choice=$('chapter'),play=$('play'),slider=$('progress');
 const keys=['03','05','13','08','17','19','20','26','34','35','36','37','42','52','02','12','14','48','09','21','45a','45b','45c','45d'];
 let fr=true,token=0,generation=0,posts=1,lessons=[],part=0,sub=0,track=0,media=[],timer,preflight=0,ready=false,done=false;
 const tr=(f,z)=>fr?f:z;
 const idle=()=>tr('Écoute interne sur la sortie du PC. Branchez un casque, déconnectez les téléphones. Pas de diffusion en direct.','仅供内部试听。请断开直播手机，使用电脑耳机。');
 const playing=()=>!a.paused||timer!=null;
 function buttons(){put('play',playing()?tr('Pause','暂停'):tr(done?'Réécouter':'Écouter',done?'重听':'试听'))}
 function stop(){
  generation++;clearTimeout(timer);timer=null;a.pause();a.removeAttribute('src');a.load();ready=false;done=false;buttons();
 }
 function boardSafe(){
   const state=window.V6Desk.state();
   if(state.booths.some(p=>p.running))throw Error(tr('Un poste est en cours de lecture. Écoutez sur un autre ordinateur.','已有机位运行，请用另一台电脑试听。'));
   const bound=state.booths.map(b=>OKAudio.status(b.id)).filter(s=>s.bound&&!s.simulation).map(s=>s.sinkId);
   const id=OKAudio.monitorSink();
   if(id&&!id.startsWith('@')&&id!=='default'&&!bound.includes(id))return id;
   if(bound.length)throw Error(tr('Sélectionnez un casque distinct dans « Écoute » ou utilisez un autre ordinateur.','已绑定声卡，请选独立监听耳机或用另一台电脑试听。'));
   return '';
 }
 const tm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function paint(){
   const item=media[track];if(!item)return;
   const elapsed=Math.max(0,a.currentTime*1000);
   const start=media.slice(0,track).reduce((n,e)=>n+e.m+(e.g||0),0);
   let phrase=item.t;
   if(item.x){let ms=0;phrase=item.x.find(([s,d])=>{ms+=d;return ms>elapsed})?.[0]||item.x.at(-1)[0]}
   if($('line').textContent!==phrase)put('line',phrase);
   const pos=done?lessons[part].m:Math.min(lessons[part].m,start+elapsed);
   slider.value=Math.round(1000*pos/lessons[part].m);
   put('clock',tm(pos/1000)+' / '+tm(lessons[part].m/1000));
 }
 function prepare(){
  ++generation;ready=false;done=false;
  const item=media[track];a.src=item.s?'./'+item.s:'./atelier/'+item.f+'.ogg';
  a.preload='none';paint();buttons();
 }
 function loadLesson(n){
  stop();part=n;choice.value=String(n);const lesson=lessons[n];
  media=lesson.items.flatMap(t=>t.legacy||[t]);track=0;
  put('part',tr('CHAPITRE ','章节 ')+(part+1)+' / '+lessons.length+'   ·   '+duration(lesson.m));
  put('title',lesson.items[0].t);
  $('next').disabled=part+1===lessons.length;slider.disabled=false;play.disabled=false;
  put('note',idle());prepare();
 }
 function failure(message){
   clearTimeout(timer);timer=null;a.pause();ready=false;
   put('note',message||tr('Audio indisponible. Vérifiez votre connexion et réessayez.','音频未能加载，请检查网络并重试。'));buttons();
 }
 async function start(){
  if(done)loadLesson(part);
  const marker=++preflight,version=generation;
  try{
    const sink=boardSafe();
    if((a.sinkId||'')!==sink){if(!a.setSinkId)throw Error('Sortie audio non disponible');await a.setSinkId(sink)}
    if(marker!==preflight||version!==generation||!dialog.open)return;
    if(a.error)a.load();
    put('note',idle());ready=true;await a.play();
  }catch(e){if(marker===preflight&&version===generation&&dialog.open)failure(e instanceof DOMException?null:e.message)}
  buttons();
 }
 a.addEventListener('timeupdate',paint);
 a.addEventListener('play',buttons);a.addEventListener('pause',buttons);
 a.addEventListener('error',()=>{if(ready&&dialog.open)failure()});
 a.addEventListener('ended',()=>{
  if(!dialog.open||!ready)return;
  if(track+1<media.length){
    const gap=media[track].g||0;const marker=generation;
    timer=setTimeout(()=>{timer=null;if(generation!==marker||!dialog.open)return;track++;prepare();start()},gap);
  }else if($('continue').checked&&part+1<lessons.length){loadLesson(part+1);start()}
  else {done=true;ready=false;paint();buttons()}
 });
 play.onclick=()=>{
  if(!playing()){start();return}
  preflight++;ready=false;a.pause();
  if(timer!=null){clearTimeout(timer);timer=null;track++;prepare()}buttons();
 };
 slider.onchange=()=>{
   let ms=Math.min(lessons[part].m-80,lessons[part].m*Number(slider.value)/1000),i=0;
   for(;i<media.length-1&&ms>=media[i].m+(media[i].g||0);i++)ms-=media[i].m+(media[i].g||0);
   const resume=playing();stop();track=i;prepare();
   a.currentTime=Math.max(0,Math.min(ms,media[i].m-80))/1000;paint();if(resume)start();
 };
 choice.onchange=()=>loadLesson(Number(choice.value));
 $('next').onclick=()=>{if(part+1<lessons.length)loadLesson(part+1)};
 async function choose(){
  today=day();
  const k=product.value,item=library[k],seq=++token;
  stop();lessons=[];media=[];choice.replaceChildren();play.disabled=slider.disabled=choice.disabled=$('next').disabled=true;
  $('continue').checked=false;put('part','');put('title',tr('Chargement…','加载中…'));put('clock','');slider.value=0;put('line','');put('note',idle());
  put('size',size(k)+'  ·  ID '+item.p);
  $('card').href='https://shop.tiktok.com/view/product/'+item.p+'?region=FR&locale=fr-FR';
  put('card',tr('Vérifier la fiche ↗','核对商品卡 ↗'));
  $('hint').classList.toggle('pending',item.w);
  put('hint',(item.w?tr('Fiche à confirmer · ','待核对商品卡 · '):'')+(item.hint||tr('Comparez la référence exacte sur le produit et sur la fiche. Vérifiez le total avec la livraison avant de valider.','核对商品规格和实物，付款前确认含运费总额。')));
  try{
   const response=await fetch('./atelier/'+item.file);if(!response.ok)throw Error();
   const data=await response.json();if(seq!==token||!dialog.open)return;
   const opening=data.filter(d=>d.head);
   const groups=data.filter(d=>!d.head).map((d,i)=>({...d,open:d.d,id:String(i)}));
   let list=planTopics({sku:parseInt(k,10),groups},today,posts);
   if(opening.length)lessons.push({items:opening,m:opening.reduce((n,v)=>n+v.m,0)});
   if(list.length&&list[0].legacy){const ix=list.findIndex(d=>d.f);if(ix>=0)list.unshift(...list.splice(ix,1))}
   while(list.length){
     const lesson={items:[],m:0};
     do {const c=list.shift();lesson.items.push(c);lesson.m+=c.m}while(list.length&&lesson.m<144000&&lesson.m+list[0].m<=240000);
     lessons.push(lesson);
   }
   if(!lessons.length)throw Error();
   lessons.forEach((lesson,n)=>choice.add(new Option(String(n+1).padStart(2,'0')+' · '+lesson.items[0].t+' · '+tm(lesson.m/1000),String(n))));
   choice.disabled=lessons.length===1;$('continue').disabled=lessons.length===1;
   loadLesson(0);
  }catch{
   if(seq!==token)return;
   put('title',tr('Connexion nécessaire','需要联网'));put('note',tr('Fermez puis rouvrez l’écoute pour réessayer.','关闭试听后重试。'));
  }
 }
 product.onchange=choose;
 function close(){token++;stop();media=[];if(dialog.open)dialog.close()}
 $('close').onclick=close;dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()});
 addEventListener('pagehide',close);
 document.addEventListener('click',e=>{
   const el=e.target.closest('#dt-samples,[id^="dt-listen-"]');if(!el)return;
   const st=window.V6Desk.state();fr=st.lang==='fr';
   const id=Number(el.id.split('-').at(-1));posts=id||1;
   const code=id?st.booths.find(x=>x.id===id)?.current?.slice(-2):'03';
   put('heading',tr('Écoute des échantillons','法国样品试听'));
   put('label',tr('Chapitre','章节'));put('roll',tr('Enchaîner les chapitres','按顺序连听'));
   put('next',tr('Chapitre suivant →','下一章 →'));
   $('close').ariaLabel=tr('Fermer','关闭');product.ariaLabel=tr('Article à écouter','试听商品');slider.ariaLabel=tr('Position','进度');
   product.replaceChildren();
   for(const k of keys)product.add(new Option(k.toUpperCase()+' · '+library[k].n+(library[k].w?tr('  (à vérifier)','（待核）'):''),k));
   product.value=library[code]?code:'03';
   dialog.showModal();choose();
 });
})();
