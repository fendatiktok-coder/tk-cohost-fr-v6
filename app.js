'use strict';
// OKAVOL V6 • static six-channel console. No local bridge, no autoplay on restore.
const $ = id => document.getElementById(id);
// A sibling Pages site has the same origin. Key names, caches, DB and mutex are V6-specific.
const V6_NS='okavol.v6:'+new URL('./',location.href).pathname+':';
const storage = (() => {
  const volatile = new Map();
  let healthy = true;
  return {
    getItem(key) { try { return volatile.has(key)?volatile.get(key):localStorage.getItem(V6_NS+key); } catch { healthy=false;return null; } },
    setItem(key,value){try{localStorage.setItem(V6_NS+key,String(value));volatile.delete(key);}catch{healthy=false;volatile.set(key,String(value));}},
    healthy:()=>healthy,
    keys(){
      const list=new Set(volatile.keys());
      try{for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key?.startsWith(V6_NS+'cohost_'))list.add(key.slice(V6_NS.length));
      }}catch{healthy=false;}
      return [...list].filter(k=>k.startsWith('cohost_'));
    },
    commit(map){
      if(!isPrimary||!healthy)throw Error('storage');
      const prior=[];
      try{
        for(const [key,val] of map) {
          const name=V6_NS+key;
          prior.push([name,localStorage.getItem(name)]);
          localStorage.setItem(name,val);
        }
      }catch{
        for(const [key,v] of prior.reverse())try{if(v==null)localStorage.removeItem(key);else localStorage.setItem(key,v);}catch{healthy=false;}
        throw Error('storage');
      }
    }
  };
})();
const read=(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,v)=>storage.setItem(key,JSON.stringify(v));
// No V5 read on startup and no shared writes. This switch is deliberately never persisted.
let releasedForSound=false, lastV5Signal=-Infinity;
const recentV5=()=>performance.now()-lastV5Signal<8000;
function requireHandover(){
 if(!isPrimary || recentV5()){report('v5_running');return false;}
 if(!releasedForSound)releasedForSound=confirm(L(
  '切换到 V6 前，请先在所有电脑和浏览器中停止 V5 输出和试听。预录推广不用于 TikTok Shop LIVE。确认 V5 已停止、声卡已空闲？点「取消」不发声。',
  'Avant de passer à la V6, arrêtez la V5 et ses écoutes dans tous les navigateurs et sur tous les ordinateurs. Pas de promotion préenregistrée en LIVE TikTok Shop. Confirmez-vous que la V5 est arrêtée et les sorties libres ? Annuler : aucun son.'
 ));
 return releasedForSound;
}
function watchLegacyTiming(event){
 // V5 has no shared lock. Observe a *change signal* only; never poll or store V5 data.
 if(!/^cohost_seconds_\d{4}-\d\d-\d\d$/.test(event.key||'')||!event.newValue)return;
 try{
  const source=new URL(event.url);
  if(source.origin!==location.origin||!source.pathname.startsWith('/tk-cohost-fr/'))return;
  const was=JSON.parse(event.oldValue||'{}'),next=JSON.parse(event.newValue);
  if(![1,2,3,4,5,6].some(i=>Number(next?.[i]||0)>Number(was?.[i]||0)))return;
 }catch{return;}
 lastV5Signal=performance.now();
 if(releasedForSound){
  stopAll();
  note(0,'v5_running');
  report('v5_running');
 }
}
window.addEventListener('storage',watchLegacyTiming);
const dateFormatter = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const getParisDateStr=(d=new Date())=>dateFormatter.format(d);

const I18N = {
  zh: {
    kpiDate: '巴黎日期',
    kpiCampaign: '32天赛程',
    kpiGoalLabel: '单日目标',
    kpiDone: '今日达标',
    btnUnlock: '🔓 第 1 步：识别全部 USB 声卡线',
    btnStartAll: '▶ 全部开始',
    btnStopAll: '⏸ 全部暂停',
    btnSyncManifest: '🔄 同步最新话术',
    bgmLabel: '🎵 轻音乐',
    bgmOff: '已关（纯净人声）',
    bgmLounge: '巴黎暖音（推荐）',
    bgmBreeze: '午后轻律动',
    monitorLabel: '🎧 监听耳机',
    btnCatalogCsv: '📦 货盘表',
    btnCsv: '📥 32天台账',
    phonePrefix: '📱',
    phoneLabel: (n) => `${n} 号手机`,
    rolePrimary: '主力',
    roleBackup: '备用',
    btnStart: '▶ 开始口播',
    doneTag: (h) => `✅ 今日 ${h} 小时已达标`,
    remainTag: (hms) => `距达标还差 ${hms}`,
    defaultSink: '默认电脑声音（请选不含“默认/通信”的 USB 声卡）',
    unnamedSink: (i) => `USB 声卡 #${i}（点顶部第 1 步显示名称）`,
    btnListen: '🎧 耳机听这台',
    btnListening: '🎧 正在耳机听',
    unavailWarn: '⚠️ 该品接口未入窗，请确认手机小黄车已手动上架，否则建议换其他在窗品',
    modeSingle: '📦 单品播到底',
    modeDual: '🔄 自选2款同盘',
    slotPrimary: '品 ①',
    slotSecondary: '品 ②',
    slotOnly: '主推',
    dualIntervalLabel: '同盘切换',
    btnSwapNow: '⏭ 切另一款',
    toastModeSingle: (n) => `📦 ${n} 号机已设为「单品播到底」，不自动换品`,
    toastModeDual: (n) => `🔄 ${n} 号机已开启「自选 2 款同盘轮播」，将在品①与品②之间自动交替讲解`,
    toastSecondaryChanged: (n, code) => `✅ ${n} 号机展盘品②已设为 [${code}]`,
    toastSwapped: (n, slot, code) => `⏭ ${n} 号机已切至展盘品${slot === 1 ? '①' : '②'} [${code}]`,
    turntableTip: (code, name) => `👋 真人微动作提醒：顺手微调转盘角度或核对展台为 [${code}] ${name}`,
    idleBadge: '待开播',
    qWelcome: '👋 礼貌迎新',
    qShowcase: '🛍️ 导流全橱窗',
    qPrice: '💶 引导看实时价',
    qSpec: '📦 说明真实规格',
    qShip: '🚚 配送与退换',
    qGift: '😊 礼貌致谢',
    qOrder: '🛒 感谢下单',
    drawerTitle: '📡 真实直播间公屏接入 & 客户对症回答',
    drawerTitleOnline: '🎬 观众问答 · 标题 · 贴纸 · 置顶评论',
    packTitleLabel: '📝 法语开播标题（开播前粘贴）',
    packStickerLabel: '🏷️ 手机直播屏幕文字贴纸（用直播间自带【贴纸/文字】放画面上方，无需纸质立牌）',
    packPinLabel: '📌 法语置顶评论建议',
    btnCopyTitle: '📋 复制标题',
    btnCopySticker: '🏷️ 复制贴纸字',
    btnCopyPin: '📌 复制置顶评论',
    toastCopiedTitle: '✅ 已复制法语开播标题，直接贴到手机开播页！',
    toastCopiedSticker: '✅ 已复制直播画面文字贴纸，在手机开播界面点【贴纸→文字】粘贴即可！',
    toastCopiedPin: '✅ 已复制法语置顶评论，发到公屏后长按置顶！',
    statusIdle: '公屏未连接（填入开播 @账号 即可监听）',
    statusConnected: (h, v) => `🟢 已连 @${h} 公屏（在线 ${v} 人）`,
    statusReconnecting: (h, n) => `🟠 @${h} 自动重连中 (#${n})`,
    btnConnect: '连接公屏',
    btnDisconnect: '断开',
    placeholderHandle: '输入正在开播的 @账号',
    placeholderChat: '输入客户法语提问（如 Prix ? / Livraison ? / Autres produits ?）触发对应答疑…',
    btnSendChat: '触发答疑',
    btnCopyReply: '📋 复制法语回评',
    copiedToast: '✅ 已复制法语文字回评，可直接粘贴到直播间发送',
    engineBridge: '🟢 本地实时智能桥已连接（真实公屏点名 + 无限神经语音）',
    toastNoPerm: '⚠️ 未获得浏览器音频权限，仅显示默认输出',
    toastAllStart: '▶ 已启动全部 6 台手机的自然真人节奏口播',
    toastAllStop: '⏸ 已暂停全部机位',
    toastQueued: (n) => `⚡ ${n} 号手机回应已排队，当前句说完自然接上`,
    toastFind: (n) => `🔊 已向 ${n} 号手机发送测试音（提示：插线时手机喇叭静音属正常，请录像后拔线回放或用监听耳机听）`,
    toastListenOn: (n) => `🎧 已切换到耳机监听 ${n} 号手机`,
    toastListenOff: (n) => `🎧 已关闭 ${n} 号手机耳机监听`,
    toastCsv: '📥 32 天多日时长统计台账（CSV）已导出',
    toastCatalogCsv: '📦 OKAVOL 货盘明细表（Excel CSV）已导出',
    toastProductChanged: (n, code) => `✅ ${n} 号手机已切换至货盘 [${code}] 商品话术`,
    toastSynced: (ver) => `✅ 最新线上话术已热更新完成（${ver}），下一句即刻生效！`,
    versionPrefix: '话术版本：'
  },
  fr: {
    kpiDate: 'Date (Paris)',
    kpiCampaign: 'Suivi 32j',
    kpiGoalLabel: 'Objectif/jour',
    kpiDone: 'Atteint',
    btnUnlock: '🔓 Étape 1 : Détecter les cartes son USB',
    btnStartAll: '▶ Tout démarrer',
    btnStopAll: '⏸ Tout arrêter',
    btnSyncManifest: '🔄 Sync scripts',
    bgmLabel: '🎵 Ambiance',
    bgmOff: 'Coupée (voix pure)',
    bgmLounge: 'Lounge Paris (doux)',
    bgmBreeze: 'Rythme léger',
    monitorLabel: '🎧 Casque',
    btnCatalogCsv: '📦 Catalogue',
    btnCsv: '📥 Suivi 32j',
    phonePrefix: '📱',
    phoneLabel: (n) => `Téléphone ${n}`,
    rolePrimary: 'Principal',
    roleBackup: 'Secours',
    btnStart: '▶ Démarrer',
    doneTag: (h) => `✅ Objectif ${h}h atteint`,
    remainTag: (hms) => `Reste ${hms}`,
    defaultSink: 'Sortie par défaut (choisissez une carte USB dédiée)',
    unnamedSink: (i) => `Carte son USB #${i}`,
    btnListen: '🎧 Écouter',
    btnListening: '🎧 À l’écoute',
    unavailWarn: '⚠️ Non ajouté via API : vérifiez que l’article est bien présent dans le panier du téléphone',
    modeSingle: '📦 1 Produit fixe',
    modeDual: '🔄 2 Produits (duo)',
    slotPrimary: 'Art. ①',
    slotSecondary: 'Art. ②',
    slotOnly: 'Fixe',
    dualIntervalLabel: 'Alternance',
    btnSwapNow: '⏭ Changer',
    toastModeSingle: (n) => `📦 Poste ${n} en mode 1 produit fixe`,
    toastModeDual: (n) => `🔄 Poste ${n} en mode duo (alternance auto ① ↔ ②)`,
    toastSecondaryChanged: (n, code) => `✅ Poste ${n} article ② défini : [${code}]`,
    toastSwapped: (n, slot, code) => `⏭ Poste ${n} basculé sur article ${slot === 1 ? '①' : '②'} [${code}]`,
    turntableTip: (code, name) => `👋 Rappel : ajustez légèrement l’article [${code}] ${name} sur le plateau`,
    idleBadge: 'Prêt',
    qWelcome: '👋 Bienvenue',
    qShowcase: '🛍️ Voir la vitrine',
    qPrice: '💶 Voir tarif fiche',
    qSpec: '📦 Format exact',
    qShip: '🚚 Livraison/Retour',
    qGift: '😊 Remerciement',
    qOrder: '🛒 Merci commande',
    drawerTitle: '📡 Connexion Chat & Réponses Clients',
    drawerTitleOnline: '🎬 Questions · Titre · Sticker · Commentaire',
    packTitleLabel: '📝 Titre Live conforme (à copier avant lancement)',
    packStickerLabel: '🏷️ Sticker texte à l’écran (outil Texte du Live, zéro papier sur la table)',
    packPinLabel: '📌 Suggestion de commentaire à épingler',
    btnCopyTitle: '📋 Copier titre',
    btnCopySticker: '🏷️ Copier sticker',
    btnCopyPin: '📌 Copier com.',
    toastCopiedTitle: '✅ Titre Live copié !',
    toastCopiedSticker: '✅ Texte sticker écran copié !',
    toastCopiedPin: '✅ Commentaire épinglé copié !',
    statusIdle: 'Chat non connecté (entrez @pseudo en direct)',
    statusConnected: (h, v) => `🟢 Connecté à @${h} (${v} spectateurs)`,
    statusReconnecting: (h, n) => `🟠 Reconnexion auto @${h} (#${n})`,
    btnConnect: 'Connecter',
    btnDisconnect: 'Couper',
    placeholderHandle: '@pseudo actuellement en direct',
    placeholderChat: 'Question client (ex: Prix ? Format ? Livraison ? Autres produits ?)…',
    btnSendChat: 'Répondre',
    btnCopyReply: '📋 Copier texte',
    copiedToast: '✅ Réponse copiée',
    engineBridge: '🟢 Pont Local Temps Réel Connecté',
    toastNoPerm: '⚠️ Autorisation audio refusée.',
    toastAllStart: '▶ Les 6 téléphones ont démarré.',
    toastAllStop: '⏸ Tous les postes sont en pause.',
    toastQueued: (n) => `⚡ Réponse insérée pour Téléphone ${n}.`,
    toastFind: (n) => `🔊 Test vocal envoyé au Téléphone ${n}.`,
    toastListenOn: (n) => `🎧 Écoute casque activée sur Téléphone ${n}.`,
    toastListenOff: (n) => `🎧 Écoute casque coupée sur Téléphone ${n}.`,
    toastCsv: '📥 Rapport CSV 32 jours téléchargé.',
    toastCatalogCsv: '📦 Catalogue CSV téléchargé.',
    toastProductChanged: (n, code) => `✅ Téléphone ${n} basculé sur [${code}].`,
    toastSynced: (ver) => `✅ Scripts mis à jour à chaud (${ver}) !`,
    versionPrefix: 'Scripts : '
  }
};

const appState = {
  uiLang: storage.getItem('cohost_ui_lang') || (/^zh\b/i.test(navigator.language)?'zh':'fr'),
  mode: 'static',
  apiBase: '',
  buildId: '',
  generatedAt: '',
  goalHours: Number(storage.getItem('cohost_goal_hours') || 6),
  booths: [],
  catalog: [],
  catalogMap: new Map(),
  personaPacks: {},
  liveStatuses: {},
  customerCards: {},
  audioOutputs: [],
  monitorSinkId: storage.getItem('cohost_monitor_sink') || '',
  soloMonitorBoothId: null,
  todayParis: getParisDateStr(),
  ledger32d: loadLedger32d(),
  secondsByBooth: {},
  wakeLock: null,
  sse: null,
  watchdogRecoveries: 0,
  cachedProductCodes: new Set(),
  localCadence: {
    showcaseEveryN: Number(storage.getItem('cohost_showcase_n') ?? 6),
    autoWelcomeEveryN: Number(storage.getItem('cohost_welcome_n') ?? 12)
  }
};

const players = new Map();

function t(key, ...args) {
  const dict = I18N[appState.uiLang] || I18N.zh;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : (val || key);
}

function getParisSlot(d = new Date()) {
  const hStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    hour12: false
  }).format(d);
  const h = Number(hStr || 12);
  if (h >= 6 && h < 12) return 'matin';
  if (h >= 12 && h < 18) return 'apres_midi';
  return 'soir';
}

function getParisDaySeed(dateStr = appState.todayParis) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = ((hash << 5) - hash + dateStr.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function fmtHms(totalSec) {
  const s = Math.max(0, Math.floor(totalSec || 0));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${r}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 3600);
}

function numericRow(v){return v!==null && typeof v==='object'&&!Array.isArray(v);}
function mergeDay(store,day,row){
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||!numericRow(row))return;
 const stamp=new Date(day+'T12:00:00Z');
 if(!Number.isFinite(stamp.getTime())||stamp.toISOString().slice(0,10)!==day)return;
 for(const [k,n] of Object.entries(row)){
  if(!/^[1-6]$/.test(k)||!['number','string'].includes(typeof n)||String(n).trim()===''||!Number.isFinite(Number(n))||Number(n)<0)continue;
  const saved=store[day] ||= {};
  saved[k]=Math.max(saved[k]||0,Number(n));
 }
}
function loadLedger32d(){
 const ledger={},source=read('cohost_ledger_32d',{});
 if(numericRow(source))for(const [day,row] of Object.entries(source))mergeDay(ledger,day,row);
 for(const key of storage.keys())
  if(key.startsWith('cohost_seconds_'))mergeDay(ledger,key.slice('cohost_seconds_'.length),read(key,null));
 return ledger;
}
function saveLedger32d(){
 if(!isPrimary)return;
 appState.ledger32d[appState.todayParis]={...appState.secondsByBooth};
 write('cohost_ledger_32d',appState.ledger32d);
 write('cohost_seconds_'+appState.todayParis,appState.secondsByBooth);
 write('ok6.runtime',runtimeDays);
}
let isPrimary=false;
let unlockTab;
async function reserveTab(){
 if(!navigator.locks?.request){isPrimary=true;return true;}
 return await new Promise(resolve=>{
  navigator.locks.request('okavol-cohost-v6:desk',{ifAvailable:true},lock=>{
   if(!lock){resolve(false);return;}
   isPrimary=true;
   return new Promise(release=>{unlockTab=release;resolve(true);});
  }).catch(()=>resolve(false));
 });
}
function splitSeconds(now,delta,add){
 const from=now-1000*delta,day=getParisDateStr(new Date(now)),prior=getParisDateStr(new Date(from));
 if(prior===day){add(day,delta);return;}
 let low=from,high=now;
 while(high-low>1){
  const t=Math.floor((low+high)/2);
  if(getParisDateStr(new Date(t))===day)high=t;else low=t;
 }
 add(prior,(high-from)/1000);add(day,(now-high)/1000);
}
const runtimeDays={};
for(const [day,row] of Object.entries(read('ok6.runtime',{})))mergeDay(runtimeDays,day,row);
function countRuntime(p){
 if(!p.playing||p.state==='hold')return;
 const now=performance.now(),delta=(now-p.countedAt)/1000;p.countedAt=now;
 if(!(delta>0))return;
 splitSeconds(Date.now(),delta,(day,sec)=>{
  const row=runtimeDays[day] ||= {};
  row[p.id]=(row[p.id]||0)+sec;
 });
}
function receipt(p,sec,simulated){
 if(!p.seg||!p.heard||!Number.isFinite(sec)||sec<=p.accounted)return;
 const delta=sec-p.accounted;p.accounted=sec;
 if(simulated)return;
 checkParisDayRollover();
 splitSeconds(Date.now(),delta,(day,n)=>{
  const map=day===appState.todayParis?appState.secondsByBooth:(appState.ledger32d[day] ||= {});
  map[p.id]=(map[p.id]||0)+n;
  if(day!==appState.todayParis)write('cohost_seconds_'+day,map);
 });
}

function checkParisDayRollover() {
  const nowDay = getParisDateStr();
  if (nowDay === appState.todayParis) return;
  saveLedger32d();
  appState.todayParis = nowDay;
  appState.secondsByBooth = { ...(appState.ledger32d[nowDay] || {}) };
  players.forEach((p) => { p.recentIds = []; });
  saveLedger32d();
  for (const b of appState.booths) {updateProgressDom(b.id);updateBoothProductHeaderDom(b.id);}
  updateTopKpis();
}

function getLoggedCampaignDaysCount() {
  const days = new Set(Object.keys(appState.ledger32d));
  days.add(appState.todayParis);
  let active = 0;
  for (const d of days) {
    const m = d === appState.todayParis ? appState.secondsByBooth : (appState.ledger32d[d] || {});
    if (Object.values(m).some((sec) => Number(sec || 0) >= 60)) active += 1;
  }
  return Math.max(1, active);
}

function formatManifestTimeShort(isoStr) {
  if (!isoStr) return '--';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '--';
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(d);
}
const L=(zh,fr)=>appState.uiLang==='fr'?fr:zh;
Object.assign(I18N.zh,{
 appTitle:'OKAVOL 法国实拍语音助播台 · 纯线上合成语音版 v6.2.1',appSub:'纯线上零配置 · 浏览器离线缓存 · 清透人声与自动闪避轻音乐 · 先停 V5 后切换',
 btnStop:'⏸ 播报中',btnFindCable:'🔊 测音（需录像拔线听）',btnGuide:'📖 接线与防违规指南',volLabel:'🔊 音量',
 idleMeta:'纯线上 v6.2.1 · 就绪',idleFr:'点击右上角「▶ 开始口播」，开始清透自然的法语纯产品讲解与全橱窗低价导流…',idleZh:'这里实时同步显示中文意思，方便值班同事随时了解当前讲到的产品细节。',
 guideTitle:'现场操作',guideSub:'一次只测试一根线，先录手机回放，再确认开播。',
 engineStatic:'🔵 纯线上高稳版 v6.2.1（清透人声 · 自动闪避 · 缓存）',statusOffline:'纯线上模式（标题与评论一键复制）',
 dualOptFast:'每 10 句',dualOptMed:'每 20 句',dualOptSlow:'每 40 句',
 toastNoPerm:'未获得音频权限。请在浏览器授权后再点识别。',toastUnlocked:'设备列表已更新，请逐台核对声卡。',
 toastSyncing:'正在安全下载新版，继续使用现有资源…',toastSyncFail:'未能更新，请检查网络或可用空间。未覆盖当前话术。'
});
Object.assign(I18N.fr,{
 appTitle:'OKAVOL Console Vocale Produits · Édition En Ligne v6.2.1',appSub:'Sans serveur local · Cache hors ligne · Voix de synthèse et musique atténuée · Arrêtez la V5 avant de basculer',
 btnStop:'⏸ En cours',btnFindCable:'🔊 Tester ce câble',btnGuide:'📖 Guide câblage & conformité',volLabel:'🔊 Vol.',
 idleMeta:'En ligne v6.2.1 · Prêt',idleFr:'Cliquez sur « ▶ Démarrer » pour lancer la présentation posée et naturelle du produit…',idleZh:'Traduction affichée ici en temps réel.',
 guideTitle:'Mode d’emploi',guideSub:'Testez un câble à la fois. Vérifiez l’enregistrement sur le téléphone avant le direct.',
 engineStatic:'🔵 Mode En Ligne Natif v6.2.1 (Cache + EQ clair + Mixage)',statusOffline:'Mode en ligne prêt',
 dualOptFast:'10 phrases',dualOptMed:'20 phrases',dualOptSlow:'40 phrases',
 toastUnlocked:'Liste actualisée. Vérifiez chaque sortie.',toastSyncing:'Téléchargement en cours. La version actuelle reste disponible.',toastSyncFail:'Mise à jour impossible. Vérifiez la connexion et l’espace disque. Version actuelle conservée.'
});
appState.uiLang=appState.uiLang==='fr'?'fr':'zh';
appState.goalHours=[6,8,12].includes(appState.goalHours)?appState.goalHours:12;
const issues={
 v5_running:['检测到 V5 仍在计时。请先停止旧版，等 8 秒再试。','Activité V5 détectée. Arrêtez la V5 et attendez 8 secondes.'],
 no_legacy:['本浏览器未找到可导入的 V5 设置或台账。','Aucun réglage ni registre V5 importable dans ce navigateur.'],
 unbound:['请绑定这一路的 USB 声卡。','Choisissez une sortie USB dédiée.'],
 unsupported:['浏览器不支持分路，请用桌面 Chrome 或 Edge。','Utilisez Chrome ou Edge sur ordinateur pour séparer les sorties.'],
 duplicate:['这块声卡已占用，请换独立设备。','Sortie déjà utilisée. Choisissez un autre appareil.'],
 busy:['先暂停本机位再操作。','Mettez ce poste en pause avant de continuer.'],
 device_lost:['找不到原声卡。重新接线并识别后再绑定。','Sortie introuvable. Rebranchez-la, actualisez puis réaffectez-la.'],
 route_changed:['实际输出已变化。暂停后重新绑定。','Sortie modifiée. Mettez en pause et réaffectez-la.'],
 route_stalled:['声卡无响应。检查接线并重启本路。','Sortie bloquée. Vérifiez le câble et relancez ce poste.'],
 context_error:['音频引擎暂停。请回到前台重新启动本路。','Moteur audio suspendu. Revenez à l’onglet et relancez ce poste.'],
 no_monitor:['请选择单独的工作人员耳机。','Choisissez un casque dédié à la régie.'],
 not_running:['请先开始本路，或在音乐面板试听。','Lancez ce poste ou utilisez la préécoute musicale.'],
 missing_track:['请重新选择或导入音乐。','Choisissez ou importez de nouveau le morceau.'],
 invalid_audio:['音频损坏，请重试下载。','Fichier audio illisible. Relancez le téléchargement.'],
 invalid_file:['文件格式无效，请换可解码的音频。','Choisissez un fichier audio lisible.'],
 invalid_backup:['请选择本助播台导出的有效 JSON 备份。','Choisissez une sauvegarde JSON exportée par cette console.'],
 storage:['存储不足或浏览器未允许保存。','Espace insuffisant ou stockage bloqué.'],
 upload_limit:['请选 1 秒到 10 分钟、最多 25 MB 的音频。','Choisissez une piste de 1 s à 10 min, de 25 Mo au maximum.'],
 product:['核对手机购物车中的商品，确认上架或更换。','Vérifiez l’article dans le panier du téléphone, confirmez ou remplacez-le.'],
 empty:['缺少可用的商品音频，请换品。','Aucun enregistrement disponible. Changez d’article.'],
 repeated:['两件商品不能相同。','Les deux articles doivent être différents.'],
 no_secondary:['本机位没有其他可用商品，继续单品。','Pas d’autre article disponible. Mode mono conservé.'],
 silent:['无声演练，不向手机输出，不计台账。','Simulation silencieuse, sans envoi au téléphone ni cumul au registre.'],
 silence:['异常静音，检查声卡和音频。','Silence anormal. Vérifiez le câble et la piste.'],
 playback_failed:['口播中断。检查网络与缓存。','Voix interrompue. Vérifiez la connexion et le cache.'],
 full:['队列已满，请等前几条播完。','File pleine. Attendez la fin des réponses en cours.'],
 default_only:['默认输出仅限单台测试。','La sortie par défaut est réservée au test d’un seul poste.'],
 clipboard:['无法复制，请手动选取。','Copie impossible. Sélectionnez le texte manuellement.'],
 retry:['正在重试当前商品音频。','Nouvel essai pour le même article.']
};
const explain=err=>(issues[err?.message||err]||issues.playback_failed)[appState.uiLang==='fr'?1:0];
Object.assign(I18N.fr,{
 appTitle:'OKAVOL · Régie audio 6 postes · V6.2.1',engineStatic:'6 sorties USB · Voix de synthèse',
 appSub:'Un câble par téléphone · Vérifiez les articles et votre autorisation pour la voix IA préenregistrée',
 btnStop:'⏸ Pause',idleBadge:'Prêt',btnGuide:'Guide de câblage',guideSub:'Contrôlez chaque sortie avec un enregistrement sur le téléphone.',
 idleFr:'Choisissez une sortie USB et un article, puis cliquez sur Démarrer.',idleZh:'Le texte de la voix apparaît ici.',
 dualIntervalLabel:'Alternance',modeDual:'Duo sur table',turntableTip:(code,name)=>'Détail à montrer · '+code+' · '+name
});
Object.assign(I18N.zh,{
 appTitle:'OKAVOL · 六路法语助播台 · V6.2.1',engineStatic:'六路 USB · 合成语音',
 appSub:'一台手机对应一张声卡 · 核对实物与商品卡 · 确认授权覆盖预录 AI 讲解',
 btnStop:'⏸ 暂停',btnGuide:'接线与使用说明',idleBadge:'准备就绪',guideSub:'逐路核对，通过手机录音确认实际接收效果。',
 idleFr:'选好独立声卡和商品，点击开始口播。',turntableTip:(code,name)=>'请展示商品细节 · '+code+' · '+name
});
function report(err,id){
 if(!err || (err.message||err)==='cancelled')return;
 const text=err?.localized ? err.message : explain(err);
 showToast((id?'#'+id+' · ':'')+text);
}
const savedEvents=read('ok6.errors',[]),events=Array.isArray(savedEvents)?savedEvents.slice(-250):[];
function note(id,code){
 events.push({at:new Date().toISOString(),id,code,product:booth(id)?.product?.code||'',build:appState.buildId});
 if(events.length>250)events.splice(0,events.length-250);
 write('ok6.errors',events);
}
let lockPending=false;
async function syncWakeLock(){
 const need=()=> !document.hidden && [...players.values()].some(p=>p.playing);
 if(!need()){
  const old=appState.wakeLock; appState.wakeLock=null;
  if(old) await old.release().catch(()=>{});
 }else if(!lockPending && !appState.wakeLock && navigator.wakeLock){
  lockPending=true;
  try{
   const lock=await navigator.wakeLock.request('screen');
   if(!need())await lock.release();
   else{
    appState.wakeLock=lock;
    lock.addEventListener('release',()=>{if(appState.wakeLock===lock)appState.wakeLock=null;},{once:true});
   }
  }catch{}finally{lockPending=false;}
 }
}
const booth=id=>appState.booths.find(b=>b.id===id);
const byCode=code=>appState.catalogMap.get(code);
const valid=code=>byCode(code)?.showcaseUnavailable===false && !!byCode(code)?.takes?.some(t=>t.audioUrl);
const savedConfirmations=read('ok6.confirmations',{}),confirmations=numericRow(savedConfirmations)?savedConfirmations:{};
function proof(id,code){return [appState.buildId,id,code,byCode(code)?.pid,appState.todayParis].join(':');}
const allowed=(id,code)=>valid(code)&&(!byCode(code).showcaseUnavailable || confirmations[proof(id,code)]===true);
const selected=b=>b.displayMode==='dual'?[b.primaryCode,b.secondaryCode]:[b.primaryCode];
const needs=b=>selected(b).filter(c=>valid(c)&&!allowed(b.id,c));
function getDefaultSecondaryCode(b){
 return [b.preferredSecondary,...(b.basketCodes||[])].find(c=>c!==b.primaryCode&&valid(c)&&Number(byCode(c).boothGroup)===Number(b.id))||'';
}
function setupManifest(m){
 if(m.booths.length!==6||!m.booths.every(b=>Number.isInteger(b.id)&&b.id>=1&&b.id<=6))throw Error('invalid_manifest');
 const old=appState.booths;
 appState.buildId=m.buildId;
 appState.generatedAt=m.generatedAt;
 appState.personaPacks=m.personaPacks;
 appState.catalog=m.catalog;
 appState.catalogMap=new Map(m.catalog.map(p=>[p.code,p]));
 appState.booths=m.booths.map(src=>{
  const b={...src,preferredSecondary:src.secondaryCode};
  const last=old.find(x=>x.id===b.id);
  const get=k=>storage.getItem('cohost_'+k+'_'+b.id);
  const first=last?.primaryCode||get('prod'),second=last?.secondaryCode||get('prod2');
  b.primaryCode=(allowed(b.id,first)?first:null)||[src.primaryCode,src.product?.code,...(b.basketCodes||[])].find(c=>valid(c)&&!byCode(c).showcaseUnavailable)||'';
  b.secondaryCode=second!==b.primaryCode&&allowed(b.id,second)?second:getDefaultSecondaryCode(b);
  b.displayMode=!teamView&&(get('mode')||src.displayMode)==='dual'&&b.primaryCode&&b.secondaryCode?'dual':'single';
  b.rotationEnabled=b.displayMode==='dual';
  b.activeSlot=b.rotationEnabled&&last?.activeSlot===2?2:1;
  b.product=byCode(b.activeSlot===2?b.secondaryCode:b.primaryCode);
  const interval=Number(get('dual_int')||src.dualIntervalSegments);
  b.dualIntervalSegments=[10,20,40].includes(interval)?interval:10;
  return b;
 });
}
// All six timers are local to the running desk. A reminder never changes the product.
let teamView=false;
let pace=Number(storage.getItem('ok6.pace'));
const choices=[1,2,3,30,60];
if(!choices.includes(pace))pace=3;
function suggested(b){
 const pool=(b.basketCodes||[]).filter(c=>allowed(b.id,c)&&Number(byCode(c)?.boothGroup)===Number(b.id));
 const main=pool.find(c=>byCode(c).takes.length>=60);
 if(main&&b.product?.code!==main)return main;
 const extras=pool.filter(c=>c!==main&&c!==b.product?.code);
 return extras.length?extras[(extras.indexOf(ensurePlayer(b.id).lastShortCode)+1)%extras.length]:'';
}
function itemClock(p,b,now=performance.now()){
 const code=b.product?.code;
 if(!p.itemTime||p.itemTime.code!==code)p.itemTime={code,played:0,since:null,extended:0,steps:0,goal:0};
 const t=p.itemTime;
 const elapsed=t.played+(t.since===null?0:Math.max(0,now-t.since));
 const length=b.product?.takes?.length||1;
 const targetRounds=length<30?Math.min(pace,2):pace;
 const byRound=targetRounds<=3;
 const goal=t.goal||targetRounds*length;
 const remaining=byRound?goal-t.steps:pace*60000+t.extended-elapsed;
 const soon=remaining<=(byRound?(length>=60?10:Math.min(5,Math.floor(length/2))):300000);
 const due=remaining<=0;
 if(due)t.dueAt??=now;else t.dueAt=null;
 if(soon)t.prepareAt??=now;else t.prepareAt=null;
 return {t,elapsed,remaining,byRound,length,due,soon,goal,targetRounds};
}
function showPriority(){
 const pending=appState.booths.find(b=>b.offer&&ensurePlayer(b.id).playing&&b.displayMode==='single');
 const priority=pending||appState.booths.filter(b=>b.displayMode==='single'&&ensurePlayer(b.id).playing&&!b.offer&&ensurePlayer(b.id).itemTime?.prepareAt!=null)
 .sort((a,b)=>{
  const x=ensurePlayer(a.id).itemTime,y=ensurePlayer(b.id).itemTime;
  return (x.dueAt??Infinity)-(y.dueAt??Infinity)||x.prepareAt-y.prepareAt||a.id-b.id;
 })[0];
 for(const b of appState.booths){
  const c=$('booth-card-'+b.id);
  if(c)c.dataset.first=b===priority?'yes':'no';
 }
 const label=priority?L('优先看 ','Priorité · ')+L('机位 ','Poste ')+priority.id+' · '+(priority.offer?.code||priority.product.code):
  L('单品手动 · 提醒不会自动切换','1 produit · Changement manuel');
 if($('crew-note').textContent!==label)$('crew-note').textContent=label;
}
function pauseClock(p){
 const t=p.itemTime;
 if(t?.since!=null){
  t.played+=Math.max(0,performance.now()-t.since);
  t.since=null;
 }
}
function showTiming(b){
 const p=ensurePlayer(b.id),el=$('pace-'+b.id);
 if(!el)return;
 const {t,elapsed,remaining,byRound,length,due,soon,goal,targetRounds}=itemClock(p,b);
 const dual=b.displayMode==='dual';
 const phase=dual?'duo':b.offer?'change':due?'due':soon?'soon':'on';
 el.dataset.phase=phase;
 const seconds=Math.floor(elapsed/1000);
 const timer=seconds>=3600?fmtHms(seconds):fmtHms(seconds).slice(-5);
 const time=$('item-time-'+b.id);
 time.textContent=L('本款 ','Article ')+timer;
 const extend=$('extend-'+b.id);
 extend.hidden=dual||!due||!!b.offer;
 extend.textContent=byRound?L('再讲一轮','+ 1 tour'):L('再讲 ','Prolonger ')+pace+' min';
 const note=$('pace-note-'+b.id);
 const suggestion=teamView?suggested(b):'';
 const idea=suggestion?' · '+suggestion:'';
 const step=t.goal?length-remaining:t.steps;
 const tour=t.goal?L('加讲','Tour en plus'):L('第 ','Tour ')+(1+Math.floor(step/length))+'/'+targetRounds;
 const next=$('prepare-'+b.id);
 if(next){
  const target=soon&&!b.offer&&suggestion?byCode(suggestion):null;
  next.hidden=!target;
  const info=target?L('备好 ','À portée de main · ')+L(target.productName,target.shortFr):'';
  if(next.textContent!==info)next.textContent=info;
 }
 const noteText=dual?L('双品轮播 · ','Duo auto · ')+b.dualIntervalSegments+L(' 句',' phrases'):
  b.offer?L('等待换品确认','Changement en attente'):
  due?L('可以换款','Changer ?')+idea:
  soon?L('准备下一款','Préparer')+idea+' · '+(byRound?remaining+L(' 句',remaining===1?' phrase':' phrases'):Math.ceil(remaining/60000)+' min'):
  (byRound?tour+' · '+(step%length+1)+'/'+length:L('提醒还有 ','Rappel dans ')+Math.ceil(remaining/60000)+' min')+
   (length<30?L(' · 短款',' · Court'):'');
 if(note.textContent!==noteText)note.textContent=noteText;
 const line=$('crew-state-'+b.id),a=OKAudio.status(b.id);
 if(line){
  const state=p.fault||a.fault||p.state==='retry'?L('异常，查看设置','Incident · Réglages'):a.simulation?L('无声演练','Simulation'):
  !a.bound?L('请先选声卡','Sortie à régler'):p.state==='hold'?L('待确认','À confirmer'):
  p.playing?L('播放中','En cours'):L('已暂停','En pause');
  if(line.textContent!==state)line.textContent=state;
  line.dataset.alert=(!a.bound||p.fault||a.fault||a.simulation)?'yes':'no';
 }
}
function showControls(){
 document.body.classList.toggle('team-view',teamView);
 const button=$('toggle-crew');
 button.textContent=teamView?L('完整控制台','Réglages'):L('兼职简洁版','Vue équipe');
 button.setAttribute('aria-pressed',String(teamView));
 $('reminder-label').textContent=L('换品提醒','Rappel produit');
 const select=$('reminder-minutes');
 select.options[0].textContent=L('看新品 · 1 轮','Découverte · 1 tour');
 select.options[1].textContent=L('常规 · 2 轮','Standard · 2 tours');
 select.options[2].textContent=L('推荐 · 主推 3 轮','Conseillé · 3 tours');
 select.options[3].textContent=L('主推 · 30 分钟','Principal · 30 min');
 select.options[4].textContent=L('主推 · 60 分钟','Principal · 60 min');
 select.title=L('短款最多两轮就提醒，均可手动延长','Série courte · rappel après deux tours au plus, durée prolongeable');
 select.value=String(pace);
 $('crew-note').textContent=L('单品手动 · 提醒不会自动切换','1 produit · Changement manuel');
 $('crew-help').textContent=L('上手指南','Mode d’emploi');
}
function setTeamView(on){
 // Pin the product already on camera, even if it is currently slot two.
 if(on)for(const b of appState.booths){
  if(b.displayMode!=='dual')continue;
  if(b.offer)clearOffer(b);
  if(b.activeSlot===2)[b.primaryCode,b.secondaryCode]=[b.secondaryCode,b.primaryCode];
  b.activeSlot=1;b.displayMode='single';b.rotationEnabled=false;
  storage.setItem('cohost_mode_'+b.id,'single');
  storage.setItem('cohost_prod_'+b.id,b.primaryCode);
  storage.setItem('cohost_prod2_'+b.id,b.secondaryCode);
  ensurePlayer(b.id).segmentsOnProduct=0;
  updateBoothProductHeaderDom(b.id);
 }
 teamView=on;showControls();
 for(const b of appState.booths){showTiming(b);paintLive(b);}showPriority();
}
function holdForSwitch(p,b){
 if(!b.offer||!p.playing||b.displayMode!=='single')return false;
 clearTimeout(p.timer);p.timer=null;countRuntime(p);pauseClock(p);
 p.state='hold';p.seg=null;p.heard=false;
 updateTeleprompter(b.id,{badge:L('语音已停 · 核对下一款','Voix en pause · Vérifier le produit'),
  text:'',zh:''},p.spokenCount);
 renderOffer(b);showTiming(b);
 return true;
}
function previewAfter(b,p){
 if(b.offer&&b.displayMode==='single')return L('句末暂停','Pause en fin de phrase');
 if(p.queue.length)return L('接着回答','Puis · Réponse');
 const switchNext=b.displayMode==='dual'&&!b.offer&&
  p.segmentsOnProduct+(p.heard&&!p.seg?.isInterject?1:0)>=b.dualIntervalSegments;
 if(switchNext)return L('下一款 ','Puis · ')+(b.activeSlot===2?b.primaryCode:b.secondaryCode);
 const todo=p.programmes?.get(b.product?.code)?.pending;
 const coming=todo?.find(t=>t.id!==p.seg?.id);
 if(coming)return L('接着 · ','Puis · ')+cueText(coming);
 return L('下轮 · 同款','Même article · Nouveau tour');
}
function paintLive(b){
 const p=ensurePlayer(b.id);
 if(p.heard&&p.seg)updateTeleprompter(b.id,p.seg,p.spokenCount);
 else if(p.state==='hold'&&b.offer)holdForSwitch(p,b);
 else if(p.playing&&p.state==='gap'&&p.lastLine?.code===b.product?.code)
  updateTeleprompter(b.id,{...p.lastLine,upcoming:true,badge:nextHint(p,b)},p.spokenCount);
}
function connectPace(){
 $('toggle-crew').addEventListener('click',()=>setTeamView(!teamView));
 $('crew-help').addEventListener('click',()=>$('wiring-backdrop').classList.remove('hidden'));
 $('reminder-minutes').addEventListener('change',e=>{
  const n=Number(e.target.value);
  if(!choices.includes(n))return;
  pace=n;storage.setItem('ok6.pace',n);
  for(const b of appState.booths){
   const t=itemClock(ensurePlayer(b.id),b).t;
   t.extended=t.goal=0;t.dueAt=t.prepareAt=null;showTiming(b);
  }
  showPriority();
 });
}

function proposeProduct(id,slot,code){
 const b=booth(id),item=byCode(code);
 if(!valid(code)){updateBoothProductHeaderDom(id);throw Error('empty');}
 if(code===(slot===1?b.primaryCode:b.secondaryCode)){return clearOffer(b);}
 b.offer={slot,code,pid:item.pid,build:appState.buildId};
 updateBoothProductHeaderDom(id);
 const p=ensurePlayer(id);
 if(b.displayMode==='single'&&p.playing&&['gap','hold'].includes(p.state))holdForSwitch(p,b);
 else{renderOffer(b);paintLive(b);}
}
function renderOffer(b){
 const el=$('change-'+b.id);if(!el)return;
 const next=$('booth-card-'+b.id)?.querySelector('[data-action=next-product]');
 if(next)next.disabled=!!b.offer&&b.displayMode==='single';
 el.classList.toggle('hidden',!b.offer);
 if(!b.offer)return;
 const t=byCode(b.offer.code),p=ensurePlayer(b.id);
 const pending=b.displayMode==='single'&&p.playing&&p.state!=='hold';
 el.querySelector('span').textContent=L('待换 ','À préparer · ')+t.code+' · '+L(t.productName,t.shortFr)+' · PID '+t.pid;
 el.querySelector('strong').textContent=pending?L('等当前句结束，暂不换实物','Attendez la fin de la phrase avant de changer l’article.'):
   L('摆好实物，核对手机商品卡，再确认。','Placez l’article et vérifiez la fiche sur le téléphone.');
 el.querySelector('[data-action=accept-product]').disabled=pending;
}
function clearOffer(b){
 const p=ensurePlayer(b.id),held=p.state==='hold';
 b.offer=null;renderOffer(b);updateBoothProductHeaderDom(b.id);
 if(held&&p.playing){
  p.state='gap';p.countedAt=performance.now();schedule(p,120);
 }
 paintLive(b);
}
function acceptOffer(b){
 const p=ensurePlayer(b.id);
 if(b.displayMode==='single'&&p.playing&&p.state!=='hold')return;
 const x=b.offer;clearOffer(b);
 if(!x||x.build!==appState.buildId||!valid(x.code)||byCode(x.code).pid!==x.pid)return;
 if(b.displayMode==='dual'&&x.code===(x.slot===1?b.secondaryCode:b.primaryCode)){
   switchSlot(b,x.slot===1?2:1);return;
 }
 editProduct(b.id,x.slot,x.code);
}
function nextProduct(b){
 if(teamView&&!b.offer){
  const code=suggested(b);
  if(code)return proposeProduct(b.id,1,code);
 }
 const list=appState.catalog.filter(p=>Number(p.boothGroup)===b.id&&valid(p.code));
 const cur=b.offer?.code||b.product?.code;
 const idx=list.findIndex(x=>x.code===cur);
 if(!list.length||list.length===1&&idx===0)return showToast(L('本机暂无下一款','Aucun autre article pour ce poste.'));
 const code=list[(idx+1)%list.length].code;
 if(code===b.product?.code)return clearOffer(b);
 proposeProduct(b.id,b.activeSlot,code);
}
function editProduct(id,slot,code){
 const b=booth(id);
 try{
  if(!valid(code))throw Error('empty');
  if(b.displayMode==='dual'&&code===(slot===1?b.secondaryCode:b.primaryCode))throw Error('repeated');
  if(ensurePlayer(id).playing&&!allowed(id,code)&&!confirm('#'+id+' · '+code+'\n'+L('接口未确认此商品已上架。确定已在这台手机购物车亲眼看到该商品？','La présence de cet article n’est pas confirmée. L’avez-vous vérifiée dans le panier de ce téléphone ?')))return;
  if(ensurePlayer(id).playing&&!allowed(id,code))confirmProduct(id,code);
  if(slot===1){
   b.primaryCode=code;
   if(b.secondaryCode===code)b.secondaryCode=getDefaultSecondaryCode(b);
  }else b.secondaryCode=code;
  storage.setItem('cohost_prod'+(slot===2?'2':'')+'_'+id,code);
  switchSlot(b,slot===1?1:b.activeSlot);
  if(!needs(b).length && ['product','empty'].includes(ensurePlayer(id).fault))ensurePlayer(id).fault='';
 }finally{updateBoothProductHeaderDom(id);}
}
function confirmProduct(id,code){
 if(!valid(code))throw Error('empty');
 confirmations[proof(id,code)]=true;write('ok6.confirmations',confirmations);
 note(id,'manual_confirm:'+code);updateBoothProductHeaderDom(id);
 if(!needs(booth(id)).length&&ensurePlayer(id).fault==='product')ensurePlayer(id).fault='';
}
function setMode(id,mode){
 const b=booth(id);
 if(teamView&&mode==='dual')return;
 if(mode===b.displayMode)return;
 clearOffer(b);
 if(mode==='dual'){
  if(!b.primaryCode)throw Error('empty');
  if(!b.secondaryCode||b.secondaryCode===b.primaryCode||!allowed(id,b.secondaryCode))b.secondaryCode=getDefaultSecondaryCode(b);
  if(!b.secondaryCode)throw Error('no_secondary');
 }
 ensurePlayer(id).segmentsOnProduct=0;
 b.displayMode=mode;b.rotationEnabled=mode==='dual';
 storage.setItem('cohost_mode_'+id,mode);
 switchSlot(b,1);
}
function switchSlot(b,slot){
 const p=ensurePlayer(b.id), old=b.product?.code;
 b.activeSlot=slot;b.product=byCode(slot===2?b.secondaryCode:b.primaryCode);
 if(b.product?.code!==old){
  if(b.product?.takes?.length<60)p.lastShortCode=b.product.code;
  p.queue=[];p.segmentsOnProduct=0;p.lastLine=null;p.itemTime=null;
  appState.customerCards[b.id]=[];renderCustomerFeedDom(b.id);
  const input=$('chat-input-'+b.id);if(input)input.value='';
  cancelVoice(p);
  if(p.playing){
   if(!allowed(b.id,b.product?.code))fail(b.id,'product');
   else if(!p.starting)schedule(p,80);
  }
 }
 updateBoothProductHeaderDom(b.id);OKOffline.select(appState.booths);
}

// One cursor per booth and SKU. Commit only when the audio reaches its end.
function programme(p,prod){
 p.programmes ??= new Map();
 let plan=p.programmes.get(prod.code);
 if(!plan){
  plan={pending:[],round:0,recent:[]};
  p.programmes.set(prod.code,plan);
 }
 if(!plan.pending.length){
  // First pass follows the written scenes. Later passes move intact scenes, never isolated sentences.
  const blocks=[];
  for(const t of prod.takes){
   if(!blocks.length||blocks.at(-1)[0].scene!==t.scene)blocks.push([]);
   blocks.at(-1).push(t);
  }
  if(plan.round){
   for(let i=blocks.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[blocks[i],blocks[j]]=[blocks[j],blocks[i]];
   }
   const recent=plan.recent.slice(-Math.min(8,Math.floor(prod.takes.length/3)));
   const weight=block=>block.some(t=>recent.includes(t.id))?1:0;
   blocks.sort((a,b)=>weight(a)-weight(b));
   if(blocks.length>1&&blocks[0][0].id===plan.recent.at(-1))blocks.push(blocks.shift());
  }
  plan.pending=blocks.flat();
  plan.round++;
 }
 return plan;
}
function markPlayed(p,prod,item){
 if(!prod)return;
 const plan=p.programmes?.get(prod.code);
 if(!plan)return;
 const pos=plan.pending.findIndex(x=>x.id===item.id);
 if(pos>=0)plan.pending.splice(pos,1);
 plan.recent.push(item.id);
 if(plan.recent.length>12)plan.recent.shift();
}
function nextProductFor(b,p){
 const rotate=!b.offer&&b.displayMode==='dual'&&b.primaryCode!==b.secondaryCode&&
  p.segmentsOnProduct>=b.dualIntervalSegments&&selected(b).every(code=>allowed(b.id,code));
 return rotate?byCode(b.activeSlot===2?b.primaryCode:b.secondaryCode):b.product;
}
function pickNextStaticSegment(b,p){
 if(p.queue.length)return p.queue.shift();
 const prod=nextProductFor(b,p);
 if(!prod?.takes?.length)return;
 if(prod.code!==b.product?.code){
  b.activeSlot=b.activeSlot===2?1:2;
  b.product=prod;p.lastLine=null;p.itemTime=null;
  appState.customerCards[b.id]=[];renderCustomerFeedDom(b.id);$('chat-input-'+b.id).value='';
  p.segmentsOnProduct=0;updateBoothProductHeaderDom(b.id);
 }
 const plan=programme(p,prod),clip=plan.pending[0],next=plan.pending[1];
 const question=clip.text.trim().endsWith('?');
 const pauseAfterMs=question?3400:(!next||clip.scene!==next.scene?2600:1550);
 return {...clip,isInterject:false,pauseAfterMs};
}
const cueNames={
 'Face':['展示正面','Montrer la face'], 'Dos':['展示背标','Montrer le dos'],
 'Détail':['拉近细节','Gros plan'], 'Format':['指明规格','Montrer le format'],
 'Démo':['实物演示','Démonstration'], 'Comparaison':['并排对比','Comparer'],
 'Question':['看评论','Voir le chat']
};
const cueText=clip=>L(...(cueNames[clip?.cue]||cueNames.Face));
function nextHint(p,b){
 const queued=p.queue[0];
 if(queued)return L('接下来 · 回应','Ensuite · Réponse');
 const next=nextProductFor(b,p);
 if(!next||!next.takes?.length)return '';
 if(next.code!==b.product?.code)return L('切换到 ','Passer à ')+next.code;
 const plan=p.programmes?.get(next.code);
 if(!plan?.pending.length)return L('同款 · 下一轮','Même article · Nouveau tour');
 return L('接下来 · ','Ensuite · ')+cueText(plan.pending[0]);
}

function showTurntableAlert(boothId, code, name) {
  const el = document.getElementById(`tt-alert-${boothId}`);
  if (!el) return;
  el.textContent = t('turntableTip', code, name);
  el.classList.remove('hidden');
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.add('hidden'), 45000);
}
function ensurePlayer(id){
 if(!players.has(id))players.set(id,{
  id,playing:false,starting:false,epoch:0,session:0,timer:null,since:0,runSec:0,state:'idle',
  queue:[],recentIds:[],spokenCount:0,segmentsOnProduct:0,accounted:0,seg:null,
  failures:0,streak:0,recoveries:0,fault:'',firstFailedAt:0,lastFailedAt:0,faultSeconds:0,
  volumePct:OKAudio.status(id).voicePct
 });
 return players.get(id);
}
function resetPrompt(p){
 p.seg=null;p.accounted=0;p.heard=false;
 updateTeleprompter(p.id,{badge:t('idleBadge'),text:'',zh:''},p.spokenCount);
}
function cancelVoice(p){
 const a=OKAudio.status(p.id);
 receipt(p,a.progressSec,a.simulation);
 ++p.epoch;clearTimeout(p.timer);p.timer=null;
 OKAudio.interrupt(p.id);resetPrompt(p);
 p.state=p.playing?'loading':'idle';
}
function schedule(p,delay){
 clearTimeout(p.timer);const epoch=p.epoch;
 p.timer=setTimeout(()=>{
  p.timer=null;
  if(p.epoch!==epoch||!p.playing)return;
  playLoop(p,epoch).catch(e=>{
   if(p.epoch!==epoch||!p.playing)return;
   onFailed(p,e.message);
  });
 },delay);
}
function onFailed(p,reason){
 pauseClock(p);
 if(!p.firstFailedAt)p.firstFailedAt=Date.now();
 p.lastFailedAt=Date.now();p.failures++;p.streak++;p.state='retry';
 note(p.id,reason||'playback_failed');
 if(p.streak===3)report('playback_failed',p.id);
 schedule(p,Math.min(12000,400*2**Math.min(p.streak,5)));
}
function recovered(p){
 if(!p.streak)return;
 p.recoveries++;p.streak=0;
 p.faultSeconds+=Math.max(0,(Date.now()-p.firstFailedAt)/1000);
 p.firstFailedAt=0;note(p.id,'recovered');
}
async function playLoop(p,epoch){
 const b=booth(p.id);
 if(holdForSwitch(p,b))return;
 if(selected(b).some(code=>!allowed(b.id,code)))return fail(b.id,'product');
 p.queue=p.queue.filter(s=>s.code===b.product?.code);
 const seg=pickNextStaticSegment(b,p);
 if(!seg?.audioUrl)return fail(b.id,'empty');
 seg.code=b.product.code;
 const fresh=()=>p.playing&&p.epoch===epoch&&booth(p.id)?.product?.code===seg.code;
 const play=async item=>{
  if(!fresh())return;
  p.seg=item;p.state='loading';p.heard=false;p.accounted=0;
  updateTeleprompter(p.id,{badge:L('正在载入','Chargement')},p.spokenCount);
  const result=await OKAudio.play(p.id,item.audioUrl,{onStart(){
   if(!fresh()||p.seg!==item)return;
   p.heard=true;p.state='speech';recovered(p);
   itemClock(p,b).t.since??=performance.now();showTiming(b);
   updateTeleprompter(p.id,{...item,badge:appState.uiLang==='fr'?(item.isInterject?'Réponse':'Présentation'):item.badge},p.spokenCount);
  }});
  if(!fresh())return;
  if(result.reason!=='silence')receipt(p,result.progressSec,OKAudio.status(p.id).simulation);
  if(result.ok&&p.heard&&result.progressSec>0){
   recovered(p);p.spokenCount++;
   if(!item.isInterject&&!item.pivot){p.segmentsOnProduct++;itemClock(p,b).t.steps++;showTiming(b);showPriority();}
   markPlayed(p,b.product,item);
   p.recentIds.push(item.id);if(p.recentIds.length>24)p.recentIds.shift();
   if(p.spokenCount%100===0)showTurntableAlert(p.id,b.product.code,L(b.product.productName,b.product.shortFr||b.product.productNameLocal));
   p.lastLine=item;
   if(holdForSwitch(p,b))return true;
   p.state='gap';
   updateTeleprompter(p.id,{...item,upcoming:true,badge:nextHint(p,b)},p.spokenCount);
   p.seg=null;p.heard=false;
   schedule(p,p.queue.length?350:item.pauseAfterMs||1100);return true;
  }
  resetPrompt(p);
  if(['route_changed','route_stalled','context_error','unbound','not_running','device_lost'].includes(result.reason)){
   fail(p.id,result.reason);return true;
  }
  if(['invalid_audio','silence'].includes(result.reason))await OKOffline.invalidate(item.audioUrl).catch(()=>{});
  if(!fresh())return;
  p.lastReason=result.reason||'playback_failed';return false;
 };
 if(await play(seg)||!fresh()||holdForSwitch(p,b))return;
 // A missing answer must never be replaced with an unrelated sales line.
 if(seg.isInterject){
  showToast(L('回应音频未播放，请核对后重试。','Réponse indisponible, vérifiez avant de réessayer.'));
  p.state='gap';schedule(p,650);return;
 }
 const alt=await OKOffline.fallback(b.product,seg.audioUrl).catch(()=>null);
 if(!fresh())return;
 if(alt&&alt.audioUrl!==seg.audioUrl){
  p.failures++;p.streak++;p.firstFailedAt ||=Date.now();
  note(p.id,'fallback:'+p.lastReason);
  if(await play({...alt,code:seg.code,pauseAfterMs:1100})||!fresh())return;
 }
 onFailed(p,p.lastReason);
}
async function startBooth(id){
 const p=ensurePlayer(id),b=booth(id);
 if(p.playing||p.starting)return;
 if(b.offer)return showToast(L('请先确认或取消换品','Confirmez ou annulez le changement.'));
 const a=OKAudio.status(id);
 const problem=['route_changed','device_lost','duplicate'].includes(a.fault)&&a.bound?a.fault:selected(b).some(c=>!valid(c))?'empty':needs(b).length?'product':!a.bound?(a.fault||'unbound'):'';
 if(problem){fail(id,problem);if(a.fault&&a.bound)showToast('#'+id+' · '+explain(a.fault)+' '+L('请重新选线。','Sélectionnez de nouveau la sortie.'));return;}
 if(!a.simulation&&!requireHandover())return;
 const session=++p.session;
 p.starting=true;p.playing=true;p.state='loading';p.fault='';p.runSec=0;p.since=p.countedAt=performance.now();
 p.streak=0;p.firstFailedAt=0;p.queue=[];p.segmentsOnProduct=0;
 updateBoothPlayingUi(id,true);syncWakeLock();
 try{
  await OKAudio.start(id);
  if(p.session!==session||!p.playing)return;
  p.starting=false;schedule(p,0);
 }catch(e){if(p.session===session)fail(id,e.message);}
}
function stopBooth(id,fault=''){
 const p=ensurePlayer(id);
 pauseClock(p);
 if(booth(id)?.offer){booth(id).offer=null;renderOffer(booth(id));updateBoothProductHeaderDom(booth(id).id);}
 countRuntime(p);if(p.playing)p.runSec=(performance.now()-p.since)/1000;
 p.playing=false;p.starting=false;p.session++;p.queue=[];p.segmentsOnProduct=0;
 if(p.firstFailedAt){p.faultSeconds+=(Date.now()-p.firstFailedAt)/1000;p.firstFailedAt=0;}
 p.fault=fault;p.streak=0;
 cancelVoice(p);OKAudio.stop(id);updateBoothPlayingUi(id,false);if(booth(id))showTiming(booth(id));
 const tip=$('tt-alert-'+id);if(tip){clearTimeout(tip._hideTimer);tip.classList.add('hidden');}
 updateProgressDom(id);saveLedger32d();syncWakeLock();
}
function fail(id,reason){
 if(!id||!booth(id)||reason==='cancelled')return;
 const error=reason||'playback_failed';note(id,error);stopBooth(id,error);report(error,id);
}
function stopAll(){
 releasedForSound=false;
 for(const b of appState.booths)stopBooth(b.id);
 OKAudio.stopAll();saveLedger32d();showToast(t('toastAllStop'));
}
async function triggerQuickInterject(boothId,situationKey,comment=''){
 const p=ensurePlayer(boothId),booth=appState.booths.find(b=>b.id===boothId);
 if(!valid(booth?.product?.code))throw Error('empty');
 if(booth.offer&&booth.displayMode==='single')throw Error('busy');

  const prod = appState.catalogMap.get(booth.product?.code) || booth.product || {};
  const clip=replyClip(boothId,prod,situationKey);
  if (!clip || !clip.audioUrl) throw Error('empty');

  const seg = {
    id: clip.id, cue:clip.cue, replyKey:situationKey,
    isInterject: true,
    badge: clip.badge || '⚡ 实时回应',
    text: clip.text,
    zh: clip.zh,
    audioUrl: clip.audioUrl,
    pauseAfterMs: 1100
  };
 seg.code=prod.code;
 if(comment&&p.playing&&p.queue.length>=8)throw Error('full');
 if(comment)pushCustomerCardUi(boothId,{user:'Client',comment,viewerTag:seg.code,chatReplyFr:seg.text,zh:seg.zh});
 if(!p.playing){
  const epoch=p.epoch,trial=p.previewKey=Symbol();
  if(!OKAudio.monitorSink())throw Error('no_monitor');
  updateTeleprompter(boothId,{...seg,badge:L('耳机试听','Préécoute')},p.spokenCount);
  try{
   await OKAudio.preview(boothId,'voice',seg.audioUrl);
   if(epoch===p.epoch&&trial===p.previewKey&&!p.playing)updateTeleprompter(boothId,{...seg,badge:L('耳机试听','Préécoute')},p.spokenCount);
  }finally{if(!p.playing&&trial===p.previewKey&&!OKAudio.status(boothId).preview)resetPrompt(p);}
  return;
 }
 if(p.queue.length>=8)throw Error('full');
 if(p.queue.some(x=>x.id===seg.id||x.replyKey===situationKey)||p.seg?.id===seg.id)return;
 p.queue.push(seg);paintLive(booth);
 if(p.state==='gap'&&$('tp-badge-'+boothId))$('tp-badge-'+boothId).textContent=nextHint(p,booth);
 showToast(t('toastQueued',boothId));
 if(p.state==='gap'&&p.timer)schedule(p,100);
}
function getDeviceRows(selectedId,monitor){
 const rows=[['',monitor?L('选择独立耳机','Choisir un casque'):L('请选择声卡','Choisir une sortie')]];
 if(!monitor)rows.push(['@silent',L('无声演练 · 不计台账','Simulation silencieuse · hors registre')]);
 appState.audioOutputs.forEach((d,i)=>rows.push([d.deviceId,d.label||t('unnamedSink',i+1)]));
 if(selectedId&&!rows.some(x=>x[0]===selectedId))rows.push([selectedId,L('原设备未找到','Appareil introuvable')]);
 return rows;
}
function populateSinkSelectors(){
 function fill(el,id,monitor=false){
  if(!el)return;
  const rows=getDeviceRows(id,monitor);
  el.replaceChildren(...rows.map(([key,label])=>new Option(label,key,false,id===key)));
  el.value=id;
 }
 const a=OKAudio.status(1);
 fill($('monitor-sink-select'),a.monitorReady?a.storedMonitor:'',true);
 for(const {id} of appState.booths){const status=OKAudio.status(id);fill($('sink-'+id),status.bound&&!status.fault?status.sinkId:'');}
}
async function refreshAudioOutputs(unlock=false){
 let denied=false;
 if(unlock){
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   stream.getTracks().forEach(t=>t.stop());
  }catch{denied=true;}
 }
 try{
  const outputs=await navigator.mediaDevices.enumerateDevices();
  appState.audioOutputs=outputs.filter(x=>x.kind==='audiooutput'&&x.deviceId&&!['default','communications'].includes(x.deviceId));
 }catch{appState.audioOutputs=[];denied=true;}
 populateSinkSelectors();
 if(unlock)showToast(t(denied?'toastNoPerm':'toastUnlocked'));
}
async function applySink(id,sink){
 const p=ensurePlayer(id);
 try{
  if(p.playing)throw Error('busy');
  await OKAudio.bind(id,sink);p.fault='';
 }catch(e){if(e.message!=='cancelled')note(id,e.message);throw e;}
 finally{populateSinkSelectors();}
}
function statusText(p,a){
 if(p.fault||a.fault)return L('异常','Incident');
 if(p.starting)return L('启动中','Démarrage');
 if(p.playing){
  if(p.state==='retry'||p.streak>=3)return L('重试中','Nouvel essai');
  if(p.state==='hold')return L('等待换品','Changement en attente');
  if(p.state==='gap')return L('换气','Pause');
  if(a.playing&&p.heard)return L('口播中','Voix active');
  return L('载入中','Chargement');
 }
 return a.preview?L('试听','Préécoute'):a.bound?L('待机','En attente'):L('未绑定','Sans sortie');
}
function getState(){
 const cache=OKOffline.status(),base=OKAudio.status(1),monitor=OKAudio.monitorSink();
 const tracks=OKAudio.catalog(),now=performance.now();
 return {lang:appState.uiLang,online:cache.online,build:appState.buildId,cache,tracks,monitorReady:base.monitorReady,
  monitorLabel:appState.audioOutputs.find(d=>d.deviceId===monitor)?.label||'',
  booths:appState.booths.map(b=>{
   const id=b.id,p=ensurePlayer(id),a=OKAudio.status(id),c=OKOffline.status(id);
   const music=OKAudio.getMusic(id),missing=needs(b);
   const error=p.fault||a.fault||(p.streak>=3?'playback_failed':missing.length?'product':!a.bound?'unbound':null);
   const warn=p.streak?'retry':a.musicFault||(music.enabled&&!tracks.find(t=>t.id===music.trackId)?'missing_track':a.simulation?'silent':a.sinkId==='@default'?'default_only':null);
   const sink=a.bound?getDeviceRows(a.sinkId,false).find(r=>r[0]===a.sinkId)?.[1]:L('未绑定','Sans sortie');
   const issue=error||warn?explain(error||warn):a.routeScanUnknown?L('无法核实声卡列表。请重新识别。','Sorties non vérifiées. Relancez la détection.'):!cache.online?(c.playable?L('已离线，使用本机缓存。','Hors ligne. Cache local en service.'):L('离线资源不完整，请恢复网络。','Cache incomplet. Rétablissez la connexion.')):'';
   return {id,status:statusText(p,a),running:p.playing,issue,severity:error||(!cache.online&&!c.playable)?'error':warn||a.routeScanUnknown||!cache.online||c.failed?'warn':'ok',
    voicePct:a.voicePct,current:b.product?.code||'—',next:b.displayMode==='dual'?(b.activeSlot===2?b.primaryCode:b.secondaryCode):'',
    line:p.heard?p.seg?.text||'':'',sink,levels:a.levels,silentSec:Math.max(a.silenceSec||0,p.firstFailedAt?(Date.now()-p.firstFailedAt)/1000:0),
    failures:p.failures,recoveries:p.recoveries,todaySec:Number(appState.secondsByBooth[id]||0),
    todayRunSec:runtimeDays[appState.todayParis]?.[id]||0,runSec:p.playing?(now-p.since)/1000:p.runSec,cache:c,music,musicPlaying:a.musicPlaying,monitoring:a.monitoring,
    preview:a.preview,simulation:a.simulation,trackId:a.trackId,needsConfirm:missing,spokenCount:p.spokenCount,
    faultSec:p.faultSeconds+(p.firstFailedAt?(Date.now()-p.firstFailedAt)/1000:0),verified:a.bound};
  })};
}

function simplifyQuestion(s){
 return String(s).toLowerCase().replaceAll('œ','oe').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
function productAnswer(prod,q){
 // Match a whole phrase, preferring the most specific one. No user text is compiled as a regex.
 let best=null,size=0;
 const words=' '+q+' ';
 for(const t of prod.takes){
  if(!t.ask)continue;
  for(const raw of t.ask.split('|')){
   const k=simplifyQuestion(raw);
   if(k.length>size&&words.includes(' '+k+' ')){size=k.length;best=t;}
  }
 }
 return best;
}
function answerKey(prod,comment){
 const s=simplifyQuestion(comment);
 if(/allerg|gluten|lactose|arachide|intoleran|traces de|fruits a coque/.test(s))return 'allergen';
 if(/grossesse|enceinte|soign|gueri|traitement|maladie|medica|effet secondaire|risque|contre indiqu|sans danger|douleur|allait|garanti|halal|vegan|dangereux|efficac|peau sensible|compatible avec ma peau|est ce sur/.test(s))return 'check';
 if(/\b(retour[s]?|rembours\w*|renvoyer|echanger)\b/.test(s))return 'returns';
 if(/suivi|mon colis|commande passee|j ai (commande|achete)|ma commande/.test(s))return 'order';
 if(/livr|exped|frais de port|delai|envoi/.test(s))return /quand|date|delai|jour|temps|arriv|demain/.test(s)&&!/frais|prix|tarif|coute/.test(s)?'delay':'shipping';
 if(/\b(stock|dispo|disponible[s]?|rupture|epuise[e]?|reste t il)\b/.test(s))return 'stock';
 if(/\b(prix|tarif|coupon|cout[e]?|coutent|euros?|promo|reduction|soldes|moins cher)\b/.test(s)&&!/unitaire|par piece|par patch|au litre/.test(s))return 'price';
 if(/de pres|gros plan|rapproch|zoom|montrer le dos|retourne[rz]/.test(s))return 'zoom';
 if(/ingredients?|composition|contient il de|est ce qu il y a du/.test(s)&&[1,2,3,4].includes(prod.boothGroup))return 'label';
 const t=productAnswer(prod,s);
 if(t)return t.id;
 if(/compatible|danger|peau|effet|composition|convient|dure combien|combien de temps|combien de jours|combien de fois|conseil|quel age/.test(s))return 'check';
 if(/\b(quantite|poids|grammes?|contenance|ml|millilitres?|pieces?|taille|format|dimensions?|volume|modele|pointures?|combien de (sachets|feuilles|patchs|tubes|barres|gousses|biscuits))\b/.test(s))return 'spec';
 if(/\bcombien de\b|\bcombien d\b/.test(s))return 'check';
 if(/\bcombien\b/.test(s))return 'price';
 if(/autre|catalogue|vitrine|panier|boutique|liste/.test(s))return 'showcase';
 if(/^(bonjour|salut|bonsoir|hello|coucou)( a tous)?$/.test(s))return 'welcome';
 return 'check';
}
function replyClip(id,prod,key){
 const p=ensurePlayer(id),voice=appState.personaPacks[prod.boothGroup];
 if(key==='spec')return prod.takes.find(t=>t.key==='t2_spec');
 const specific=prod.takes.find(t=>t.id===key&&t.ask);
 if(specific)return specific;
 const clips=[voice?.situations?.[key],voice?.alternates?.[key]].filter(Boolean);
 if(clips.length<2)return clips[0];
 const recent=[...p.recentIds,p.seg?.id,...p.queue.map(t=>t.id)];
 return clips.sort((a,b)=>recent.lastIndexOf(a.id)-recent.lastIndexOf(b.id))[0];
}
function showAnswerPreview(id){
 const input=$('chat-input-'+id),box=$('preview-'+id),prod=booth(id)?.product;
 if(!box||!input)return;
 const q=input.value.trim();
 const clip=q&&prod?replyClip(id,prod,answerKey(prod,q)):null;
 box.hidden=!clip;
 box.textContent=clip?L('待播 · ','Réponse prévue · ')+(appState.uiLang==='fr'?clip.text:clip.zh):'';
}
async function handleSendCustomCustomerQuestion(boothId) {
 const input=$('chat-input-'+boothId),prod=booth(boothId)?.product;
 const comment=input?.value.trim();
 if(!comment||!prod)return;
 const key=answerKey(prod,comment);
 await triggerQuickInterject(boothId,key,comment);
 if(input.value.trim()===comment)input.value='';
 showAnswerPreview(boothId);
}

function export32DayCsv() {
  saveLedger32d();
  const header = ['Date(Paris)', 'Phone', 'PC_VoiceSec_V5Historical', 'Duration(HH:MM:SS)', 'V6_ProgramSec_InclRehearsal','Goal_6h_Baseline', 'Goal_12h_Full'];
  const rows = [header.join(',')];
  const dayKeys = Object.keys(appState.ledger32d).sort().slice(-32);
  for (const day of dayKeys) {
    const dayMap = appState.ledger32d[day] || {};
    for (const b of appState.booths) {
      const sec = Number(dayMap[b.id] || 0);
      rows.push([
        `"${day}"`,
        `"Phone #${b.id}"`,
        Math.floor(sec),
        `"${fmtHms(sec)}"`,
        Math.floor(runtimeDays[day]?.[b.id]||0),
        `"${sec >= 21600 ? 'YES (>=6h)' : 'NO'}"`,
        `"${sec >= 43200 ? 'YES (>=12h)' : 'NO'}"`
      ].join(','));
    }
  }
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `OKAVOL_Live_32Days_Ledger_${appState.todayParis}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(t('toastCsv'));
}

function exportCatalogCsv() {
  const header = ['Code', 'Booth_Group', 'PID', 'Product_ZH', 'Product_FR', 'Regular_EUR'];
  const rows = [header.join(',')];
  for (const p of appState.catalog) {
    rows.push([
      `"${p.code || ''}"`,
      `"Phone #${p.boothGroup || ''}"`,
      `"${p.pid || ''}"`,
      `"${(p.productName || '').replace(/"/g, '""')}"`,
      `"${(p.rawTitleFr || p.productNameLocal || '').replace(/"/g, '""')}"`,
      `"${p.regularPrice || ''}"`
    ].join(','));
  }
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `FR_OKAVOL_Products_${appState.todayParis}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(t('toastCatalogCsv'));
}

function updateBoothPlayingUi(boothId, isPlaying) {
  const card = document.getElementById(`booth-card-${boothId}`);
  const btn = document.getElementById(`btn-toggle-${boothId}`);
  if (card) card.classList.toggle('is-playing', isPlaying);
  if (btn) {
    btn.textContent = isPlaying ? t('btnStop') : t('btnStart');
    btn.className = `btn btn-lg ${isPlaying ? 'btn-danger' : 'btn-primary'}`;
  }
}

function updateBoothProductHeaderDom(boothId) {
  const booth = appState.booths.find((b) => b.id === boothId);
  if (!booth) return;
  const isDual = booth.displayMode === 'dual';
  const activeSlot = isDual ? (booth.activeSlot === 2 ? 2 : 1) : 1;
  const prod = booth.product || {};
  showAnswerPreview(boothId);showTiming(booth);
  const prodSubEl = document.getElementById(`prod-sub-${boothId}`);
  const priceEl = document.getElementById(`price-badge-${boothId}`);
  const pidEl = document.getElementById(`pid-chip-${boothId}`);
  const selEl = document.getElementById(`prod-select-${boothId}`);
  const sel2El = document.getElementById(`prod-select2-${boothId}`);
  const slot1Badge = document.getElementById(`slot1-badge-${boothId}`);
  const slot2Row = document.getElementById(`slot2-row-${boothId}`);
  const slot2Badge = document.getElementById(`slot2-badge-${boothId}`);
  const dualCtrl = document.getElementById(`dual-ctrl-${boothId}`);
  const btnSingle = document.getElementById(`mode-single-${boothId}`);
  const btnDual = document.getElementById(`mode-dual-${boothId}`);
  const unavailEl = document.getElementById(`unavail-warn-${boothId}`);

  const disp = appState.uiLang === 'fr' ? (prod.shortFr || prod.productNameLocal || prod.productName) : prod.productName;
  if (prodSubEl) prodSubEl.textContent = `[${prod.code || 'OKV'}] ${disp || ''}`;
  if (priceEl) priceEl.textContent = L('参考 ','Indic. ')+(prod.regularPrice || '');
  if (pidEl) pidEl.textContent = `PID: ${prod.pid || '--'}`;
  if (selEl && (booth.primaryCode || prod.code)) selEl.value = booth.primaryCode || prod.code;
  if (sel2El && booth.secondaryCode) sel2El.value = booth.secondaryCode;
  if (btnSingle) btnSingle.classList.toggle('active', !isDual);
  if (btnDual) btnDual.classList.toggle('active', isDual);
  if (slot2Row) slot2Row.classList.toggle('hidden', !isDual);
  if (dualCtrl) dualCtrl.classList.toggle('hidden', !isDual);
  if(unavailEl)unavailEl.classList.toggle('hidden',!needs(booth).length);if(selEl&&!booth.primaryCode)selEl.selectedIndex=-1;
  for(const select of [selEl,sel2El]){
   if(!select)continue;
   for(const option of select.options){
    const code=option.value;
    if(!byCode(code)?.showcaseUnavailable)continue;
    if(!option.dataset.original)option.dataset.original=option.textContent;
    option.textContent=allowed(boothId,code)?
     option.dataset.original.replace(/^⚠️ \[[^\]]+\] /,L('[人工已确认] ','[Ajout vérifié] ')):option.dataset.original;
   }
  }
  if (slot1Badge) {
    slot1Badge.textContent = isDual ? t('slotPrimary') : t('slotOnly');
    slot1Badge.classList.toggle('is-active', activeSlot === 1);
  }
  if (slot2Badge) {
    slot2Badge.textContent = t('slotSecondary');
    slot2Badge.classList.toggle('is-active', isDual && activeSlot === 2);
  }
}

function updateTeleprompter(boothId, seg, count) {
  const bEl = document.getElementById(`tp-badge-${boothId}`);
  const mEl = document.getElementById(`tp-meta-${boothId}`);
  const fEl = document.getElementById(`tp-fr-${boothId}`);
  const zEl = document.getElementById(`tp-zh-${boothId}`);
  if (bEl) {
    bEl.textContent = seg.upcoming||!seg.audioUrl ? (seg.badge || 'LIVE') :
      (seg.isInterject ? L('回应 · ','Réponse · ') : '') + cueText(seg);
    bEl.className = `tp-badge ${seg.isInterject ? 'interject' : ''}`;
  }
  const row=booth(boothId),p=ensurePlayer(boothId);
  if (mEl) mEl.textContent = p.heard&&p.seg&&!seg.upcoming?previewAfter(row,p):
   seg.upcoming?L('上一句 ↓','Phrase précédente ↓'):(row?.product?.code||'');
  if(bEl&&p.heard&&p.seg&&!seg.upcoming)bEl.textContent=L('现在 · ','En cours · ')+bEl.textContent;
  if (fEl) fEl.textContent = seg.text || '';
  if (zEl) zEl.textContent = seg.zh || '';
}

function updateProgressDom(boothId) {
  const goalSec = appState.goalHours * 3600;
  const goalHms = `${String(appState.goalHours).padStart(2, '0')}:00:00`;
  const sec = appState.secondsByBooth[boothId] || 0;
  const pct = Math.min(100, (sec / goalSec) * 100);
  const ok = sec >= goalSec;
  const card = document.getElementById(`booth-card-${boothId}`);
  const timeEl = document.getElementById(`prog-time-${boothId}`);
  const fillEl = document.getElementById(`prog-fill-${boothId}`);
  const stEl = document.getElementById(`prog-status-${boothId}`);
  if (card) card.classList.toggle('is-qualified', ok);
  if (timeEl) timeEl.textContent = `${fmtHms(sec)} / ${goalHms}`;
  if (fillEl) {
    fillEl.style.width = `${pct.toFixed(1)}%`;
    fillEl.classList.toggle('qualified', ok);
  }
  if (stEl) {
    stEl.textContent = ok ? t('doneTag', appState.goalHours) : t('remainTag', fmtHms(Math.max(0, goalSec - sec)));
    stEl.style.color = ok ? '#059669' : '#64748b';
  }
}

function updateTopKpis() {
  const goalSec = appState.goalHours * 3600;
  let done = 0;
  for (const b of appState.booths) {
    if ((appState.secondsByBooth[b.id] || 0) >= goalSec) done += 1;
  }
  const dateEl = document.getElementById('kpi-date');
  const campEl = document.getElementById('kpi-campaign');
  const qualEl = document.getElementById('kpi-qualified');
  const engEl = document.getElementById('engine-pill');
  if (dateEl) dateEl.textContent = appState.todayParis;
  if (campEl) {
    const dayNum = getLoggedCampaignDaysCount();
    campEl.textContent = appState.uiLang === 'fr' ? `Jour ${dayNum} / 32` : `第 ${dayNum} / 32 天`;
  }
  if (qualEl) qualEl.textContent = `${done} / ${appState.booths.length}`;
  if (engEl) {
    engEl.textContent = appState.mode === 'local' ? t('engineBridge') : t('engineStatic');
    engEl.classList.toggle('live-bridge', appState.mode === 'local');
  }
  const verEl = document.getElementById('version-pill');
  if (verEl) {
    verEl.textContent = `${t('versionPrefix')}${formatManifestTimeShort(appState.generatedAt)}`;
  }
}

function updateBoothLiveStatusDom(boothId) {
  const dot = document.getElementById(`live-dot-${boothId}`);
  const btn = document.getElementById(`btn-live-conn-${boothId}`);
  if (!dot) return;
  if (appState.mode !== 'local') {
    dot.textContent = t('statusOffline');
    dot.className = 'live-status-dot';
    if (btn) btn.textContent = t('btnConnect');
    return;
  }
}
function pushCustomerCardUi(boothId, card) {
  if (!appState.customerCards[boothId]) appState.customerCards[boothId] = [];
  const list = appState.customerCards[boothId];
  list.unshift(card);
  if (list.length > 10) list.pop();
  renderCustomerFeedDom(boothId);
}

function renderCustomerFeedDom(boothId) {
  const feedEl = document.getElementById(`customer-feed-${boothId}`);
  if (!feedEl) return;
  const list = appState.customerCards[boothId] || [];
  if (list.length === 0) {
    feedEl.innerHTML = '';
    return;
  }
  feedEl.innerHTML = list.map((c, idx) => `
    <div class="customer-card">
      <div class="cc-head">
        <span class="cc-tag">${escapeHtml(c.viewerTag || '💬 客户')} · @${escapeHtml(c.user || 'Spectateur')}</span>
        <button class="btn btn-sm btn-outline" data-action="copy-reply" data-booth="${boothId}" data-idx="${idx}">${escapeHtml(t('btnCopyReply'))}</button>
      </div>
      ${c.comment ? `<div class="cc-comment">"${escapeHtml(c.comment)}"</div>` : ''}
      <div class="cc-reply">${escapeHtml(c.chatReplyFr || c.spokenFr || '')}</div>
      <div class="cc-zh">${escapeHtml(c.zh || '')}</div>
    </div>
  `).join('');
}

function buildProductOptionsHtml(booth, selectedCodeOverride) {
  const currentCode = selectedCodeOverride || booth.primaryCode || booth.product?.code || '';
  const all = appState.catalog.length > 0 ? appState.catalog : (booth.product ? [booth.product] : []);
  const sortAvailFirst = (arr) => [...arr].sort((a, b) => Number(Boolean(a.showcaseUnavailable)) - Number(Boolean(b.showcaseUnavailable)));
  const mine = sortAvailFirst(all.filter((p) => Number(p.boothGroup) === Number(booth.id)));
  const others = sortAvailFirst(all.filter((p) => Number(p.boothGroup) !== Number(booth.id)));

  const renderOpt = (p) => {
    const title = appState.uiLang === 'fr' ? (p.shortFr || p.productNameLocal) : p.productName;
    const prefix = p.showcaseUnavailable ? (appState.uiLang === 'fr' ? '⚠️ [Hors API] ' : '⚠️ [未入窗] ') : '';
    const sel = p.code === currentCode ? 'selected' : '';
    return `<option value="${escapeHtml(p.code)}" ${valid(p.code)?'':'disabled'} ${sel}>${prefix}[${escapeHtml(p.code)}] ${escapeHtml(title)} (${escapeHtml(p.regularPrice)})</option>`;
  };

  if (others.length === 0) return mine.map(renderOpt).join('');
  const g1 = appState.uiLang === 'fr' ? `⭐ Sélection Téléphone ${booth.id} (${mine.length})` : `⭐ ${booth.id}号机专场 (${mine.length}款)`;
  const g2 = appState.uiLang === 'fr' ? `📦 Autres produits OKAVOL (${others.length})` : `📦 其他 OKAVOL 货盘 (${others.length}款)`;
  return `<optgroup label="${escapeHtml(g1)}">${mine.map(renderOpt).join('')}</optgroup><optgroup label="${escapeHtml(g2)}">${others.map(renderOpt).join('')}</optgroup>`;
}

function renderStaticI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  });
  document.getElementById('btn-lang-zh').classList.toggle('active', appState.uiLang === 'zh');
  document.getElementById('btn-lang-fr').classList.toggle('active', appState.uiLang === 'fr');
  const goalSel = document.getElementById('goal-hours-select');
  if (goalSel) goalSel.value = String(appState.goalHours);
  showControls();renderGuideContent();
  updateTopKpis();
}
function renderBooths() {
  const grid = document.getElementById('booths-grid');
  grid.innerHTML = appState.booths.map((b) => {
    const p = ensurePlayer(b.id);
    const prod = b.product || {};
    const prodDisplay = appState.uiLang === 'fr'
      ? (prod.shortFr || prod.productNameLocal || prod.productName || '')
      : (prod.productName || '');

    return `
      <article id="booth-card-${b.id}" class="booth-card ${p.playing ? 'is-playing' : ''}">
        <div class="card-top">
          <div class="card-title-group">
            <div class="card-title-line">
              <button type="button" class="live-dot v6-status-dot" data-v6="detail" data-id="${b.id}" aria-controls="v6-dialog" aria-haspopup="dialog" aria-label="${L('运行详情','Détails du poste')}"></button>
              <span class="card-title">${t('phonePrefix')} ${escapeHtml(t('phoneLabel', b.id))}</span>
              <span id="crew-state-${b.id}" class="crew-state"></span>
              <span class="role-tag ${b.role === 'backup' ? 'role-backup' : 'role-primary'}">${b.role === 'backup' ? t('roleBackup') : t('rolePrimary')}</span>
              <span id="price-badge-${b.id}" class="price-badge">${L('参考 ','Indic. ')}${escapeHtml(prod.regularPrice || '')}</span>
            </div>
            <div id="prod-sub-${b.id}" class="prod-sub">[${escapeHtml(prod.code || 'OKV')}] ${escapeHtml(prodDisplay)}</div>
          </div>
          <button id="btn-toggle-${b.id}" class="btn btn-lg ${p.playing ? 'btn-danger' : 'btn-primary'}" data-action="toggle" data-booth="${b.id}">${p.playing ? t('btnStop') : t('btnStart')}</button>
        </div>

        <div class="pace-line" id="pace-${b.id}">
          <span id="item-time-${b.id}"></span><span id="pace-note-${b.id}" role="status"></span>
          <button class="btn btn-sm btn-outline" type="button" id="extend-${b.id}" data-action="extend" data-booth="${b.id}" hidden></button>
          <span id="prepare-${b.id}" class="prepare-label" hidden></span>
        </div>
        <div class="product-picker-box">
          <div class="tray-mode-bar">
            <div class="mode-seg" role="group">
              <button id="mode-single-${b.id}" type="button" class="mode-seg-btn ${b.displayMode !== 'dual' ? 'active' : ''}" data-action="set-display-mode" data-mode="single" data-booth="${b.id}">${escapeHtml(t('modeSingle'))}</button>
              <button id="mode-dual-${b.id}" type="button" class="mode-seg-btn ${b.displayMode === 'dual' ? 'active' : ''}" data-action="set-display-mode" data-mode="dual" data-booth="${b.id}">${escapeHtml(t('modeDual'))}</button>
            </div>
            <button type="button" data-action="next-product" data-booth="${b.id}" class="btn btn-sm btn-outline">${L("下一款","Suivant")}</button>
            <span id="pid-chip-${b.id}" class="pid-chip">PID: ${escapeHtml(prod.pid || '--')}</span>
          </div>
          <div class="slot-row">
            <span id="slot1-badge-${b.id}" class="slot-badge ${(b.displayMode !== 'dual' || b.activeSlot !== 2) ? 'is-active' : ''}">${escapeHtml(b.displayMode === 'dual' ? t('slotPrimary') : t('slotOnly'))}</span>
            <select id="prod-select-${b.id}" class="product-select" data-action="select-product" data-booth="${b.id}">
              ${buildProductOptionsHtml(b, b.primaryCode || prod.code)}
            </select>
          </div>
          <div id="slot2-row-${b.id}" class="slot-row slot-secondary ${b.displayMode === 'dual' ? '' : 'hidden'}">
            <span id="slot2-badge-${b.id}" class="slot-badge ${(b.displayMode === 'dual' && b.activeSlot === 2) ? 'is-active' : ''}">${escapeHtml(t('slotSecondary'))}</span>
            <select id="prod-select2-${b.id}" class="product-select" data-action="select-secondary-product" data-booth="${b.id}">
              ${buildProductOptionsHtml(b, b.secondaryCode || getDefaultSecondaryCode(b))}
            </select>
          </div>
          <div id="dual-ctrl-${b.id}" class="dual-ctrl-row ${b.displayMode === 'dual' ? '' : 'hidden'}">
            <label class="dual-interval-wrap">
              <span>${escapeHtml(t('dualIntervalLabel'))}</span>
              <select class="dual-interval-select" data-action="dual-interval" data-booth="${b.id}">
                <option value="10" ${(Number(b.dualIntervalSegments) || 10) === 10 ? 'selected' : ''}>${escapeHtml(t('dualOptFast'))}</option>
                <option value="20" ${Number(b.dualIntervalSegments) === 20 ? 'selected' : ''}>${escapeHtml(t('dualOptMed'))}</option>
                <option value="40" ${Number(b.dualIntervalSegments) === 40 ? 'selected' : ''}>${escapeHtml(t('dualOptSlow'))}</option>
              </select>
            </label>
            <button type="button" class="btn btn-sm btn-outline" data-action="swap-dual-now" data-booth="${b.id}">${escapeHtml(t('btnSwapNow'))}</button>
          </div>
          <div id="change-${b.id}" class="unavail-warn change-confirm hidden" role="status"><span></span><strong></strong> <button class="btn btn-sm btn-primary" data-booth="${b.id}" data-action="accept-product">${L('确认切换','Confirmer')}</button> <button class="btn btn-sm btn-outline" data-booth="${b.id}" data-action="decline-product">${L('取消','Annuler')}</button></div>
          <div id="unavail-warn-${b.id}" class="unavail-warn ${prod.showcaseUnavailable ? '' : 'hidden'}">${escapeHtml(t('unavailWarn'))}</div>
        </div>

        <div id="tt-alert-${b.id}" class="turntable-alert hidden"></div>

        <div class="progress-box">
          <div class="progress-head">
            <span id="prog-time-${b.id}" class="progress-time">00:00:00 / 12:00:00</span>
            <span id="prog-status-${b.id}"></span>
          </div>
          <div class="progress-track"><div id="prog-fill-${b.id}" class="progress-fill"></div></div>
        </div>

        <div class="cable-box">
          <div class="cable-row">
            <select id="sink-${b.id}" class="sink-select" data-action="sink" data-booth="${b.id}"></select>
            <button class="btn btn-sm btn-outline" data-action="find" data-booth="${b.id}">${t('btnFindCable')}</button>
          </div>
          <div class="cable-row">
            <canvas id="vu-${b.id}" class="vu-canvas" width="180" height="18" tabindex="0" role="button" data-v6="detail" data-id="${b.id}" aria-controls="v6-dialog" aria-haspopup="dialog" aria-label="${L('查看人声、音乐和混音电平','Voir les niveaux voix, musique et mix')}"></canvas>
            <button class="btn btn-sm btn-outline btn-monitor ${appState.soloMonitorBoothId === b.id ? 'active' : ''}" data-action="monitor" data-booth="${b.id}">${appState.soloMonitorBoothId === b.id ? t('btnListening') : t('btnListen')}</button>
          </div>
          <label class="vol-row">
            <span>${escapeHtml(t('volLabel'))}</span>
            <input id="vol-${b.id}" type="range" min="30" max="150" step="5" value="${p.volumePct}" data-action="volume" data-booth="${b.id}" />
            <span id="vol-val-${b.id}" class="vol-val">${p.volumePct}%</span>
          </label>
        </div>

        <div class="teleprompter">
          <div class="tp-top">
            <span id="tp-badge-${b.id}" class="tp-badge">${t('idleBadge')}</span>
            <span id="tp-meta-${b.id}">${t('idleMeta')}</span>
          </div>
          <div id="tp-fr-${b.id}" class="tp-fr">${t('idleFr')}</div>
          <div id="tp-zh-${b.id}" class="tp-zh">${t('idleZh')}</div>
        </div>

        <div class="quick-actions">
          <button class="quick-btn showcase-btn" data-action="quick" data-type="showcase" data-booth="${b.id}">${t('qShowcase')}</button>
          <button class="quick-btn" data-action="quick" data-type="price" data-booth="${b.id}">${t('qPrice')}</button>
          <button class="quick-btn" data-action="quick" data-type="spec" data-booth="${b.id}">${t('qSpec')}</button>
          <button class="quick-btn" data-action="quick" data-type="shipping" data-booth="${b.id}">${t('qShip')}</button>
          <button class="quick-btn" data-action="quick" data-type="welcome" data-booth="${b.id}">${t('qWelcome')}</button>
          <button class="quick-btn order-btn" data-action="quick" data-type="order" data-booth="${b.id}">${t('qOrder')}</button>
        </div>

        <details class="live-drawer">
          <summary>
            <span>${escapeHtml(appState.mode === 'local' ? t('drawerTitle') : t('drawerTitleOnline'))}</span>
            <span id="live-dot-${b.id}" class="live-status-dot"></span>
          </summary>
          <div class="live-drawer-body">
            <div class="pack-box">
              <div class="pack-item">
                <div class="pack-item-head">
                  <span>${escapeHtml(t('packTitleLabel'))}</span>
                  <button type="button" class="btn btn-sm btn-outline" data-action="copy-live-title" data-booth="${b.id}">${escapeHtml(t('btnCopyTitle'))}</button>
                </div>
                <div id="pack-title-${b.id}" class="pack-item-text">${escapeHtml(b.liveTitleFr || '')}</div>
              </div>
              <div class="pack-item">
                <div class="pack-item-head">
                  <span>${escapeHtml(t('packStickerLabel'))}</span>
                  <button type="button" class="btn btn-sm btn-outline" data-action="copy-screen-sticker" data-booth="${b.id}">${escapeHtml(t('btnCopySticker'))}</button>
                </div>
                <div id="pack-sticker-${b.id}" class="pack-item-text" style="white-space:pre-line">${escapeHtml(b.screenStickerFr || '')}</div>
              </div>
              <div class="pack-item">
                <div class="pack-item-head">
                  <span>${escapeHtml(t('packPinLabel'))}</span>
                  <button type="button" class="btn btn-sm btn-outline" data-action="copy-pinned-comment" data-booth="${b.id}">${escapeHtml(t('btnCopyPin'))}</button>
                </div>
                <div id="pack-pin-${b.id}" class="pack-item-text">${escapeHtml(b.pinnedCommentFr || '')}</div>
              </div>
            </div>
            <div class="live-input-row">
              <input id="chat-input-${b.id}" class="live-input" type="text" placeholder="${escapeHtml(t('placeholderChat'))}" data-booth="${b.id}" />
              <button class="btn btn-sm btn-amber" data-action="send-chat" data-booth="${b.id}">${escapeHtml(t('btnSendChat'))}</button>
            </div>
            <div class="answer-preview" id="preview-${b.id}" aria-live="polite" hidden></div>
            <div id="customer-feed-${b.id}" class="customer-feed"></div>
          </div>
        </details>
      </article>
    `;
  }).join('');

  populateSinkSelectors();
  for (const b of appState.booths) {
    showTiming(b);updateProgressDom(b.id);
    updateBoothLiveStatusDom(b.id);
    renderCustomerFeedDom(b.id);
  }
  updateTopKpis();
}
function restoreFile(){
 const chooser=document.createElement('input');
 chooser.type='file';chooser.accept='.json,application/json';
 chooser.onchange=async()=>{
  if(!chooser.files?.length)return;
  try{
   const file=chooser.files[0];
   if(file.size>2*1024*1024)throw Error('invalid_backup');
   const archive=JSON.parse(await file.text());
   if(archive?.schema!=='okavol-settings-6'||!numericRow(archive.current))throw Error('invalid_backup');
   restoreApproved(archive.current,false);
  }catch(err){report(err instanceof SyntaxError?'invalid_backup':err);}
 };
 chooser.click();
}
function idleForImport(){
 return isPrimary && appState.booths.every(({id})=>{
  const p=ensurePlayer(id),a=OKAudio.status(id);
  return !p.playing&&!p.starting&&!a.preview&&!a.running&&!a.monitoring;
 })&&!$('btn-sync-manifest').disabled;
}
function importV5(){
 if(!idleForImport())throw Error('busy');
 if(recentV5())throw Error('v5_running');
 if(!confirm(L('先停止 V5 和 V6，并备份当前设置。是否只读导入同一浏览器的 V5 语言、目标、选品、人声音量及台账并重载 V6？覆盖对应设置，台账按日逐台取较大值。不会导入声卡、上架确认、音乐或改变 V5。',
  'Arrêtez les deux versions et sauvegardez la V6. Copier depuis la V5 de ce navigateur : langue, objectif, articles, volume des voix et registre, puis recharger la V6 ? Ces réglages seront remplacés. Le maximum par jour et par poste est conservé. Ni sortie, ni confirmation, ni musique ne sont importées. La V5 reste intacte.')))return;
 const current=Object.create(null);
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(!/^cohost_(ui_lang|goal_hours|ledger_32d|seconds_\d{4}-\d\d-\d\d|(vol|prod2?|mode|dual_int)_[1-6])$/.test(key||''))continue;
   const value=localStorage.getItem(key);
   if(typeof value!=='string'||value.length>1024*1024)continue;
   if(key==='cohost_ledger_32d'||key.startsWith('cohost_seconds_')){try{if(!numericRow(JSON.parse(value)))continue;}catch{continue;}}
   current[key]=value;
  }
 }catch{throw Error('storage');}
 restoreApproved(current,true);
}
function restoreApproved(current,fromV5){
   if(!idleForImport())throw Error('busy');
   const restored=new Map(),days={};
   const builtin=new Set(OKAudio.catalog().filter(t=>t.style!=='custom').map(t=>t.id));
   for(const [key,v] of Object.entries(current)){
    if(typeof v!=='string')continue;
    if(key==='cohost_ledger_32d'){
     const led=JSON.parse(v);if(numericRow(led))for(const [day,row] of Object.entries(led))mergeDay(days,day,row);
    }else if(/^cohost_seconds_\d{4}-\d\d-\d\d$/.test(key))mergeDay(days,key.slice('cohost_seconds_'.length),JSON.parse(v));
    else if(/^(cohost_ui_lang)$/.test(key)&&['zh','fr'].includes(v)
     ||key==='cohost_goal_hours'&&['6','8','12'].includes(v)
     ||/^cohost_vol_[1-6]$/.test(key)&&Number.isFinite(+v)&&+v>=30&&+v<=150
     ||/^cohost_prod2?_[1-6]$/.test(key)&&valid(v)&&!byCode(v).showcaseUnavailable
     ||/^cohost_mode_[1-6]$/.test(key)&&['single','dual'].includes(v)
     ||/^cohost_dual_int_[1-6]$/.test(key)&&['10','20','40'].includes(v))restored.set(key,v);
    else if(/^okavol_v6_music_[1-6]$/.test(key)){
     const m=JSON.parse(v);
     if(numericRow(m)&&typeof m.enabled==='boolean'&&builtin.has(m.trackId)&&Number.isFinite(m.volume)&&m.volume>=0&&m.volume<=100&&
      ['sequence','loop','shuffle','auto'].includes(m.mode)&&['weak','off','medium','strong','custom'].includes(m.duck)&&
      Number.isFinite(m.duckDb)&&m.duckDb>=0&&m.duckDb<=20)
      restored.set(key,JSON.stringify({enabled:m.enabled,trackId:m.trackId,volume:m.volume,mode:m.mode,duck:m.duck,duckDb:m.duckDb}));
    }
   }
   if(!restored.size&&!Object.keys(days).length)throw Error(fromV5?'no_legacy':'invalid_backup');
   if(!fromV5&&!confirm(L('恢复本机的语言、选品和音量设置并重新载入？台账逐日逐机取较大值，不导入声卡、人工上架确认或个人音乐文件。请先保存当前备份。','Restaurer les réglages et recharger ? Le registre conserve le maximum par jour et par poste. Aucune sortie, confirmation manuelle ni musique personnelle ne sera importée. Sauvegardez d’abord les réglages actuels.')))return;
   if(!idleForImport())throw Error('busy');
   const ledger=loadLedger32d();
   for(const [day,row] of Object.entries(days))mergeDay(ledger,day,row);
   restored.set('cohost_ledger_32d',JSON.stringify(ledger));
   const runtime=JSON.parse(JSON.stringify(runtimeDays));
   if(!fromV5 && typeof current['ok6.runtime']==='string'){
    const old=JSON.parse(current['ok6.runtime']);
    if(numericRow(old))for(const [day,row] of Object.entries(old))mergeDay(runtime,day,row);
    restored.set('ok6.runtime',JSON.stringify(runtime));
   }
   storage.commit(restored);
   Object.assign(runtimeDays,runtime);
   appState.ledger32d=ledger;appState.secondsByBooth={...(ledger[appState.todayParis]||{})};
   location.reload();
}

async function preflight(){
 await refreshAudioOutputs(false);
 const result=[];
 const add=(id,level,label,message)=>result.push({id,level,label,message});
 if(recentV5())add(0,'error',L('双版本保护','Protection V5 / V6'),explain('v5_running'));
 let permission;
 try{permission=(await navigator.permissions.query({name:'microphone'})).state;}catch{}
 const {cache,tracks,booths,monitorReady}=getState();
 if(!navigator.locks?.request)add(0,'warn',L('多开保护不可用','Verrou indisponible'),L('只开一个助播台标签页。','N’ouvrez qu’un seul onglet de régie.'));
 const available=window.isSecureContext && !!navigator.mediaDevices?.enumerateDevices && !!HTMLMediaElement.prototype.setSinkId;
 const engine=!!(window.AudioContext||window.webkitAudioContext)&&!!window.MediaStream;
 add(0,available&&permission==='granted'?'ok':available?'warn':'error',L('浏览器声卡权限','Accès aux sorties audio'),
  !available?explain('unsupported'):permission==='granted'?L('已允许识别音频设备。','Accès aux appareils accordé.'):L('点击「识别声卡」并授权，逐一核对独立输出。','Autorisez la détection des appareils, puis vérifiez chaque sortie.'));
 add(0,engine?'ok':'error',L('混音引擎','Moteur de mixage'),engine?L('已加载。未发测试音，也未验证手机端。','Chargé. Aucun son émis, téléphones non vérifiés.'):explain('context_error'));
 add(0,cache.online?'ok':cache.playable?'warn':'error',L('网络','Connexion'),cache.online?L('浏览器在线。','Navigateur connecté.'):L('网络不可用。请确认缓存可离线使用。','Réseau indisponible. Vérifiez le cache local.'));
 add(0,cache.ready?'ok':cache.failed&&!cache.online?'error':'warn',L('缓存与重新打开','Cache et réouverture'),
  cache.done+'/'+cache.total+' · '+(cache.ready?L('可离线重开。','Réouverture hors ligne prête.'):cache.busy?L('下载中，请保持本页打开。','Téléchargement en cours. Gardez cet onglet ouvert.'):L('工具 → 重试缓存；准备完成前别关闭页面。','Outils → relancez le téléchargement. Ne fermez pas l’onglet.')));
 add(0,cache.updateAvailable?'warn':'ok',L('版本与话术','Version et scripts'),'V6.2.1 · '+appState.buildId+' · '+(cache.updateAvailable?L('有新版，打开工具同步。','Nouvelle version. Synchronisez via Outils.'):L('当前加载的清单。','Catalogue chargé.')));
 if(!storage.healthy()||OKAudio.status(1).storageError)add(0,'warn',L('配置保存','Stockage des réglages'),explain('storage'));
 add(0,monitorReady?'ok':'warn',L('独立耳机','Casque dédié'),monitorReady?L('已验证电脑端监听输出。','Sortie de contrôle vérifiée.'):explain('no_monitor'));
 const seen=new Set();
 for(const row of booths){
  const id=row.id,b=booth(id),a=OKAudio.status(id),sel=selected(b);
  const has=a.bound&&(a.sinkId.startsWith('@')||appState.audioOutputs.some(d=>d.deviceId===a.sinkId));
  const scanUnknown=a.routeScanUnknown&&!a.sinkId.startsWith('@')&&a.bound;
  
  const conflict=!a.simulation&&!!a.sinkId&&seen.has(a.sinkId);seen.add(a.sinkId);
  add(id,scanUnknown?'warn':!has||conflict||a.fault?'error':a.simulation||a.sinkId==='@default'?'warn':'ok',L('声卡与输出','Carte et sortie'),scanUnknown?L('无法核实设备，请重查。','Sortie non vérifiée. Relancez le contrôle.'):conflict?explain('duplicate'):!has?explain(a.sinkId?'device_lost':'unbound'):a.fault?explain(a.fault):row.sink+' · '+(a.simulation?explain('silent'):a.sinkId==='@default'?explain('default_only'):L('已回读','Sortie vérifiée')));
  const ok=sel.every(c=>allowed(id,c))&&new Set(sel).size===sel.length;
  add(id,ok?'ok':'error',L('商品与购物车','Articles et panier'),sel.join(' + ')+' · '+(ok?L('清单或本地确认有效，不代表手机实时状态。','Catalogue ou confirmation locale, pas de lecture du téléphone.'):explain('product')));
  const c=row.cache,validVoice=sel.every(code=>valid(code)&&byCode(code).takes.every(x=>x.audioUrl));
  const failed=c.failedPaths?.some(k=>k.startsWith('audio/'));
  add(id,!validVoice||failed||(!c.playable&&!cache.online)||ensurePlayer(id).streak>=3?'error':!c.playable?'warn':'ok',
   L('话术与本路资源','Voix et ressources'),!validVoice?explain('empty'):failed||ensurePlayer(id).streak>=3?L('部分音频不可用，请重试下载。','Piste indisponible. Relancez le téléchargement.'):c.done+'/'+c.total+' · '+(c.playable?L('资源就绪','Ressources prêtes'):L('缓存未完成','Cache incomplet')));
  const music=row.music,missing=music.enabled&&(!tracks.find(s=>s.id===music.trackId)||a.musicFault);
  add(id,missing||music.enabled&&!music.volume?'warn':'ok',L('音乐','Musique'),missing?explain('missing_track'):music.enabled?music.volume+'% · '+music.trackId:L('主动关闭','Désactivée'));
 }
 return result;
}
async function action(name,id,payload){
 try{
  switch(name){
   case 'preflight':return await preflight();
   case 'retryCache':return await OKOffline.retry(payload===true);
   case 'voice':{
    OKAudio.setVoice(id,Number(payload));
    for(const b of appState.booths)if(!id||b.id===id){
     const pct=ensurePlayer(b.id).volumePct=OKAudio.status(b.id).voicePct;
     $('vol-'+b.id).value=String(pct);$('vol-val-'+b.id).textContent=pct+'%';
    }
    return;
   }
   case 'config':return OKAudio.setMusic(id,payload);
   case 'copyMusic':return OKAudio.setMusic(0,OKAudio.getMusic(id));
   case 'prev':case 'next':return OKAudio.changeTrack(id,name==='next'?1:-1);
   case 'upload':{
    const track=await OKAudio.upload(payload);
    OKAudio.setMusic(id,{trackId:track.id});return track;
   }
   case 'preview':if(payload==='stop')return OKAudio.stopPreview(id);
    if(!['music','mix','voice'].includes(payload))throw Error('invalid_audio');
    return await OKAudio.preview(id,payload,booth(id).product?.takes?.[0]?.audioUrl);
   case 'confirmProduct':if(needs(booth(id)).includes(payload))confirmProduct(id,payload);return;
   case 'restart':stopBooth(id);return await startBooth(id);
   case 'reload':{
    const p=ensurePlayer(id);cancelVoice(p);
    if(p.playing&&!p.starting)schedule(p,60);
    if(!p.playing||OKOffline.status(id).failed)await OKOffline.retry();
    return;
   }
  }
 }catch(e){if(e.message!=='cancelled')throw Object.assign(Error(explain(e)),{localized:true});}
}
function refreshShell(){
 const saved=new Map(appState.booths.map(({id})=>[id,[$('chat-input-'+id)?.value,$('booth-card-'+id)?.querySelector('details')?.open]]));
 renderStaticI18n();renderBooths();
 for(const {id} of appState.booths){
  const p=ensurePlayer(id),[draft,open]=saved.get(id);
  if(draft){$('chat-input-'+id).value=draft;showAnswerPreview(id);}
  if(open)$('booth-card-'+id).querySelector('details').open=true;
  if(p.seg&&p.heard)updateTeleprompter(id,{...p.seg,badge:L(p.seg.badge||'口播','Présentation')},p.spokenCount);
  updateBoothProductHeaderDom(id);renderOffer(booth(id));paintLive(booth(id));
 }
 V6UI.refresh();
}
async function syncLatestManifest(){
 const btn=$('btn-sync-manifest');if(btn.disabled)return;
 btn.disabled=true;showToast(t('toastSyncing'));
 try{
  const next=await OKOffline.sync(appState.booths);
  if(next.buildId===appState.buildId){showToast(t('toastSynced',appState.buildId));return;}
  const old=new Map(appState.booths.map(b=>[b.id,b.product]));
  setupManifest(next);
  for(const b of appState.booths){
   const p=ensurePlayer(b.id),prev=old.get(b.id);
   if(prev?.code===b.product?.code&&prev?.pid===b.product?.pid){
    const compatible=new Set(b.product?.takes?.map(t=>t.audioUrl)||[]);
    p.queue=p.queue.filter(q=>q.code===b.product?.code&&compatible.has(q.audioUrl));
   }else p.queue=[];
   p.recentIds=[];p.programmes?.clear();p.queue=[];appState.customerCards[b.id]=[];
   if(prev?.code!==b.product?.code||prev?.pid!==b.product?.pid){
    appState.customerCards[b.id]=[];if($('chat-input-'+b.id))$('chat-input-'+b.id).value='';
    cancelVoice(p);p.segmentsOnProduct=0;
    if(p.playing)fail(b.id,'product');
   }else{
    p.lastLine=null;p.countedAt=performance.now();cancelVoice(p);if(p.playing&&!p.starting)schedule(p,80);
   }
  }
  OKOffline.select(appState.booths);refreshShell();showToast(t('toastSynced',appState.buildId));
 }catch(e){note(0,'sync_failed');showToast(t('toastSyncFail'));}
 finally{btn.disabled=false;}
}
function renderGuideContent(){
 document.title=t('appTitle');
 document.documentElement.lang=L('zh-CN','fr');
 const items=[
  L('接好声卡后点「兼职简洁版」，每路固定当前商品。回到完整控制台也不会自动恢复双品。','Après le réglage USB, choisissez « Vue équipe ». Chaque poste garde un seul article. Pour réactiver le duo, passez par Réglages.'),
  L('认机位和 OKV 编号，看深色区域的当前讲解。提示是展示建议，不必每句换手势。','Repérez le téléphone et le code OKV. Le bandeau sombre affiche la phrase en cours. Adaptez vos gestes au produit, sans bouger à chaque phrase.'),
  L('推荐主推三轮、短款两轮。30 或 60 分钟只对主推生效。先处理高亮机位。只提醒，不会自动切换。','Trois tours pour le produit principal, deux pour les séries courtes. Les rappels de 30 et 60 min concernent le produit principal. Commencez par le poste surligné. Rien ne change tout seul.'),
  L('点下一款或自选，等语音停下。换实物和手机商品卡，核对后确认。取消继续原商品。','Choisissez Suivant ou la liste et attendez la pause. Changez le produit et sa fiche sur le téléphone. Vérifiez, puis confirmez. Annuler reprend le même article.'),
  L('本网站播放预先合成的法语录音。TikTok Shop 法国站禁止直播使用预录推广音频及 AI 旁白，请仅在允许的场合使用。','La régie diffuse des voix de synthèse préenregistrées. TikTok Shop interdit les enregistrements promotionnels et les voix IA en LIVE. Réservez la diffusion aux usages autorisés.'),
  L('换品请核对实物和商品卡后确认。双品仅限两款同时在镜头内，按所选句数自动交替。','Vérifiez l’article et sa fiche avant de confirmer. En duo, gardez les deux articles visibles ensemble. Les présentations alternent au rythme choisi.'),
  L('V5 和 V6 不得同时出声。先在所有设备暂停 V5，等待 8 秒，再开启 V6。切回时先在 V6 全部暂停。','N’utilisez jamais les sorties des deux versions en même temps. Arrêtez la V5 sur tous les appareils et attendez 8 secondes. Pour revenir à la V5, arrêtez d’abord toute la V6.'),
  L('先把六张声卡与手机逐一编号。点识别并授权，再选对应的独立声卡。','Numérotez les cartes et les téléphones. Autorisez la détection, puis attribuez une sortie distincte à chaque poste.'),
  L('开播前用找线测音，录一段手机视频并拔线回听。直播期间不发测试音。','Avant le direct, testez chaque câble. Enregistrez une vidéo sur le téléphone, débranchez et réécoutez. Aucun test pendant le direct.'),
  L('先核对购物车主副品。预听与监听走工作人员专用耳机，听到的是电脑混音，不代表观众端。','Vérifiez les articles dans le panier. Le casque restitue le mix de la régie, pas le son reçu par le public.'),
  L('电脑接电、关闭自动睡眠、保持本页可见。开播体检后再开始。全部暂停也会关闭试听和监听。','Branchez l’ordinateur, empêchez la veille, gardez l’onglet visible et lancez la vérification avant le direct. L’arrêt général coupe aussi les écoutes.'),
  L('台账只记录电脑端非演练口播进度，不含换气、故障和纯音乐；旧版历史保留原口径，并非 TikTok 直播时长。','Le registre ajoute uniquement la voix diffusée sur ordinateur, hors simulation, pauses, incidents et musique seule. L’historique conserve son ancien calcul. Ce n’est pas la durée TikTok.')
 ];
 $('guide-body').innerHTML='<ol>'+items.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</ol><p><a href="./ops-guide.html?lang='+appState.uiLang+'" target="_blank" rel="noopener">'+L('完整中法指南','Guide complet en français et en chinois')+'</a></p>';
 const goals={12:L('12h 长播','12 h'),8:L('8h 进阶','8 h'),6:L('6h 保底','6 h')};
 for(const opt of $('goal-hours-select').options)opt.textContent=goals[opt.value];
 $('btn-snapshot').textContent=L('备份配置和台账','Sauvegarder les réglages et le registre');
 $('importV5').textContent=L('单向导入 V5 设置和台账','Importer les réglages et le registre V5');
 $('btn-restore').textContent=L('恢复设置与台账','Restaurer les réglages et le registre');
 $('btn-diagnose').textContent=L('导出故障记录','Exporter le journal');
}
function downloadJson(name,data){
 const a=document.createElement('a');a.download='OKAVOL-'+name+'-'+appState.todayParis+'.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function snapshot(){
 for(const {id} of appState.booths){storage.setItem('okavol_v6_music_'+id,JSON.stringify(OKAudio.getMusic(id)));}
 saveLedger32d();
 const keys=['ok6.runtime',...storage.keys().filter(k=>/^cohost_(ui_lang|goal_hours|ledger_32d|seconds_\d{4}-\d\d-\d\d|(vol|prod2?|mode|dual_int)_[1-6])$/.test(k)),...appState.booths.map(b=>'okavol_v6_music_'+b.id)];
 downloadJson('settings',{schema:'okavol-settings-6',date:new Date().toISOString(),build:appState.buildId,
  current:Object.fromEntries(keys.filter(k=>storage.getItem(k)!=null).map(k=>[k,storage.getItem(k)]))});
}
function bindEvents(){
 connectPace();
 const hook=(id,fn,event='click')=>$(id).addEventListener(event,e=>{try{Promise.resolve(fn(e)).catch(err=>report(err));}catch(err){report(err);}});
 for(const lang of ['zh','fr'])hook('btn-lang-'+lang,()=>{
  appState.uiLang=lang;storage.setItem('cohost_ui_lang',lang);refreshShell();
 });
 hook('btn-unlock-audio',()=>refreshAudioOutputs(true));
 hook('btn-start-all',()=>{
  const physical=appState.booths.some(({id})=>{const a=OKAudio.status(id);return a.bound&&!a.simulation;});
  if(physical&&!requireHandover())return;
  return Promise.allSettled(appState.booths.map(b=>startBooth(b.id)));
 });
 hook('btn-stop-all',stopAll);
 hook('btn-sync-manifest',syncLatestManifest);
 hook('btn-wiring-guide',()=>$('wiring-backdrop').classList.remove('hidden'));
 hook('btn-close-wiring',()=>$('wiring-backdrop').classList.add('hidden'));
 hook('wiring-backdrop',e=>{if(e.target.id==='wiring-backdrop')$('btn-close-wiring').click();});
 hook('btn-export-csv',export32DayCsv);hook('btn-export-catalog',exportCatalogCsv);
 hook('btn-snapshot',snapshot);hook('btn-restore',restoreFile);hook('importV5',importV5);
 hook('btn-diagnose',()=>downloadJson('diagnostics',{build:appState.buildId,events,stats:getState().booths.map(({id,runSec,todaySec,faultSec,failures,recoveries,silentSec,simulation})=>({id,runSec,todaySec,faultSec,failures,recoveries,silentSec,simulation}))}));
 hook('goal-hours-select',e=>{
  appState.goalHours=Number(e.target.value);storage.setItem('cohost_goal_hours',appState.goalHours);
  appState.booths.forEach(b=>updateProgressDom(b.id));updateTopKpis();
 },'change');
 hook('monitor-sink-select',async e=>{
  try{await OKAudio.monitor(null,e.target.value);}
  finally{populateSinkSelectors();}
 },'change');
 const grid=$('booths-grid');
 grid.addEventListener('click',async e=>{
  const btn=e.target.closest('button[data-action]');if(!btn)return;
  const {action,booth:raw,type,mode,idx}=btn.dataset,id=Number(raw),b=booth(id);if(!b)return;
  try{
   switch(action){
    case 'toggle':if(ensurePlayer(id).playing)stopBooth(id);else await startBooth(id);break;
    case 'monitor':await OKAudio.monitor(OKAudio.monitored()===id?null:id);break;
    case 'find':{
     if(ensurePlayer(id).playing)throw Error('busy');
     if(!OKAudio.status(id).bound)throw Error('unbound');
     if(confirm('#'+id+' · '+L('确认此手机没有直播？将向所选声卡发送一声短测试音。','Ce téléphone est-il bien hors direct ? Un bref signal sera envoyé à la sortie choisie.')))await OKAudio.preview(id,'tone');
     break;
    }
    case 'quick':await triggerQuickInterject(id,type);break;
    case 'set-display-mode':setMode(id,mode);break;
    case 'next-product':nextProduct(b);break;
    case 'extend':{
     const p=ensurePlayer(id),clock=itemClock(p,b);
     if(!b.offer&&clock.due){
      if(clock.byRound)clock.t.goal=clock.t.steps+clock.length;
      else clock.t.extended=clock.elapsed;
     }
     showTiming(b);showPriority();break;
    }
    case 'accept-product':acceptOffer(b);break;
    case 'decline-product':clearOffer(b);break;
    case 'swap-dual-now':clearOffer(b);if(b.displayMode==='dual')switchSlot(b,b.activeSlot===1?2:1);break;
    case 'send-chat':await handleSendCustomCustomerQuestion(id);break;
    default:{
     const text={'copy-live-title':b.liveTitleFr,'copy-screen-sticker':b.screenStickerFr,'copy-pinned-comment':b.pinnedCommentFr,'copy-reply':appState.customerCards[id]?.[Number(idx)]?.chatReplyFr}[action];
     if(text){try{await navigator.clipboard.writeText(text);}catch{throw Error('clipboard');}showToast(L('已复制','Copié'));}
    }
   }
  }catch(err){report(err,id);}
 });
 grid.addEventListener('change',async e=>{
  const {action,booth:raw}=e.target.dataset,id=Number(raw),b=booth(id),value=e.target.value;if(!b)return;
  try{
   if(action==='sink')await applySink(id,value);
   if(action==='select-product')proposeProduct(id,1,value);
   if(action==='select-secondary-product')proposeProduct(id,2,value);
   if(action==='dual-interval'&&[10,20,40].includes(+value)){
    b.dualIntervalSegments=+value;storage.setItem('cohost_dual_int_'+id,value);
   }
  }catch(err){report(err,id);}
 });
 grid.addEventListener('input',e=>{
  if(e.target.id.startsWith('chat-input-')){showAnswerPreview(+e.target.dataset.booth);return;}
  const id=Number(e.target.dataset.booth);if(e.target.dataset.action!=='volume'||!booth(id))return;
  OKAudio.setVoice(id,Number(e.target.value));const pct=ensurePlayer(id).volumePct=OKAudio.status(id).voicePct;
  $('vol-val-'+id).textContent=pct+'%';
 });
 grid.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.repeat&&!e.isComposing&&e.target.id.startsWith('chat-input-')){
   const id=+e.target.dataset.booth;handleSendCustomCustomerQuestion(id).catch(err=>report(err,id));
  }
 });
 navigator.mediaDevices?.addEventListener('devicechange',()=>refreshAudioOutputs(false));
 document.addEventListener('visibilitychange',()=>{syncWakeLock();saveLedger32d();});
 window.addEventListener('online',()=>{for(const p of players.values())if(p.playing&&p.state==='retry'&&p.timer)schedule(p,100);});
 window.addEventListener('pagehide',()=>{stopAll();isPrimary=false;unlockTab?.();});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}
function updateMeters(){
 for(const {id} of appState.booths){
  const p=ensurePlayer(id),a=OKAudio.status(id),canvas=$('vu-'+id);
  countRuntime(p);if(p.playing&&a.silenceSec<=1.4)receipt(p,a.progressSec,a.simulation);
  if(canvas){
   const cx=canvas.getContext('2d');if(!cx)continue;
   cx.clearRect(0,0,180,18);
   const n=Math.min(18,Math.max(0,Math.round((a.levels.mix+60)*.3)));
   for(let i=0;i<18;i++){
    cx.fillStyle=i>=n?'#e2e8f0':i<14?'#10b981':i<17?'#eab308':'#dc2626';
    cx.fillRect(i*10+1,2,8,14);
   }
   if (p.playing || a.preview) {
    const len=k=>Math.min(178,Math.max(0,Math.round((a.levels[k]+72)*2.47)));
    cx.fillStyle='#60a5fa';cx.fillRect(1,13,len('voice'),2);
    cx.fillStyle='#a78bfa';cx.fillRect(1,15,len('music'),2);
   }
  }
  const listen=$('booth-card-'+id)?.querySelector('[data-action="monitor"]');
  if(listen&&listen.classList.contains('active')!==a.monitoring){
   listen.classList.toggle('active',a.monitoring);listen.textContent=t(a.monitoring?'btnListening':'btnListen');
  }
 }
}
function heartbeat(){
 checkParisDayRollover();updateMeters();
 for(const b of appState.booths){showTiming(b);updateProgressDom(b.id);}showPriority();
 updateTopKpis();saveLedger32d();
 $('watchdog-badge').dataset.awake=String(!!appState.wakeLock);
}
async function bootstrap(){
 if(!await reserveTab()){
  $('engine-pill').textContent=L('另一标签页已打开本台，请回到原页面。','Une autre régie est ouverte. Revenez au premier onglet.');
  $('btn-start-all').disabled=true;$('btn-stop-all').disabled=true;
  $('btn-sync-manifest').textContent=L('原台关闭后重试','Réessayer après fermeture');$('btn-sync-manifest').onclick=()=>location.reload();
  return;
 }
 const m=await OKOffline.bootstrap();setupManifest(m);
 appState.secondsByBooth={...(appState.ledger32d[appState.todayParis]||{})};
 await OKAudio.init({allowPhysical:requireHandover,resolve:OKOffline.resolve,onFault:fail,onChange:()=>{appState.soloMonitorBoothId=OKAudio.monitored();}});
 renderStaticI18n();renderBooths();bindEvents();
 V6UI.mount({getState,action});
 window.V6Desk=Object.freeze({state:getState,preflight});
 refreshAudioOutputs(false);heartbeat();
 setInterval(heartbeat,1000);
 OKOffline.prepare(m,appState.booths).catch(()=>note(0,'cache_failed'));
}
bootstrap().catch(err=>{
 console.error(err);
 $('engine-pill').textContent=L('打开失败：请联网后点重试，直播期间不要刷新其他页面。','Connexion nécessaire. Réessayez en ligne sans recharger une régie en direct.');
 $('btn-start-all').disabled=true;
 const retry=$('btn-sync-manifest');retry.textContent=L('重试加载','Réessayer');retry.onclick=()=>location.reload();
});
