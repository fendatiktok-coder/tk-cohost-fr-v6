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
  '仅供排练。其他工作台已停止、声卡已空闲吗？',
  'Hors direct uniquement. Les autres régies sont-elles arrêtées et les sorties libres ?'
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
    unnamedSink: (i) => `设备名称未知 · 点识别声卡`,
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
    unnamedSink: (i) => `Nom inconnu · Détecter les sorties`,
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
  tableDesk.newDay();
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
 appTitle:'OKAVOL 法国实拍语音助播台 · 纯线上合成语音版 v6.9',appSub:'纯线上零配置 · 浏览器离线缓存 · 清透人声与自动闪避轻音乐 · 先停 V5 后切换',
 btnStop:'⏸ 播报中',btnFindCable:'🔊 测音（需录像拔线听）',btnGuide:'📖 接线与防违规指南',volLabel:'🔊 音量',
 idleMeta:'纯线上 v7.5 · 就绪',idleFr:'点击右上角「▶ 开始口播」，开始清透自然的法语纯产品讲解与全橱窗低价导流…',idleZh:'这里实时同步显示中文意思，方便值班同事随时了解当前讲到的产品细节。',
 guideTitle:'现场操作',guideSub:'一次只测试一根线，先录手机回放，再确认开播。',
 engineStatic:'🔵 纯线上高稳版 v6.9（清透人声 · 自动闪避 · 缓存）',statusOffline:'纯线上模式（标题与评论一键复制）',
 dualOptFast:'每 10 句',dualOptMed:'每 20 句',dualOptSlow:'每 40 句',
 toastNoPerm:'未获得音频权限。请在浏览器授权后再点识别。',toastUnlocked:'设备列表已更新，请逐台核对声卡。',
 toastSyncing:'正在安全下载新版，继续使用现有资源…',toastSyncFail:'未能更新，请检查网络或可用空间。未覆盖当前话术。'
});
Object.assign(I18N.fr,{
 appTitle:'OKAVOL Console Vocale Produits · Édition En Ligne v6.9',appSub:'Sans serveur local · Cache hors ligne · Voix de synthèse et musique atténuée · Arrêtez la V5 avant de basculer',
 btnStop:'⏸ En cours',btnFindCable:'🔊 Tester ce câble',btnGuide:'📖 Guide câblage & conformité',volLabel:'🔊 Vol.',
 idleMeta:'En ligne v7.5 · Prêt',idleFr:'Cliquez sur « ▶ Démarrer » pour lancer la présentation posée et naturelle du produit…',idleZh:'Traduction affichée ici en temps réel.',
 guideTitle:'Mode d’emploi',guideSub:'Testez un câble à la fois. Vérifiez l’enregistrement sur le téléphone avant le direct.',
 engineStatic:'🔵 Mode En Ligne Natif v7.5 (Cache + EQ clair + Mixage)',statusOffline:'Mode en ligne prêt',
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
 appTitle:'OKAVOL · Régie audio 6 postes · V7.5',engineStatic:'6 sorties USB · Voix de synthèse',
 appSub:'Un câble par téléphone · Vérifiez les articles et votre autorisation pour la voix IA préenregistrée',
 btnStop:'⏸ Pause',idleBadge:'Prêt',btnGuide:'Guide de câblage',guideSub:'Contrôlez chaque sortie avec un enregistrement sur le téléphone.',
 idleFr:'Choisissez une sortie USB et un article, puis cliquez sur Démarrer.',idleZh:'Le texte de la voix apparaît ici.',
 dualIntervalLabel:'Alternance',modeDual:'Duo sur table',turntableTip:(code,name)=>'Détail à montrer · '+code+' · '+name
});
Object.assign(I18N.zh,{
 appTitle:'OKAVOL · 六路法语助播台 · V7.5',engineStatic:'六路 USB · 合成语音',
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
 appState.catalog=tableDesk.activate(m.catalog);
 appState.catalogMap=new Map(appState.catalog.map(p=>[p.code,p]));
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
 document.body.classList.toggle('team-view',teamView&&!tableDesk.enabled());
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
 $('crew-help').textContent=L('上手指南','Mode d’emploi');tableDesk.labels();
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
 if(tableDesk.hold(p,b))return true;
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
 if(prod.studio||tableDesk.inTable(p.id))return tableDesk.plan(p,prod);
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
 if(item.isInterject&&prod.studio)return;
 const pos=plan.pending.findIndex(x=>x.id===item.id);
 if(pos>=0){plan.pending.splice(pos,1);if(prod.studio||tableDesk.inTable(p.id))tableDesk.remember(p,prod,plan,item);}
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
 const pauseAfterMs=prod.studio||tableDesk.inTable(p.id)?clip.gapMs:question?3400:(!next||clip.scene!==next.scene?2600:1550);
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
  const result=await OKAudio.play(p.id,item.audioUrl,{
   cutMs:item.cutMs,beforeStart:()=>fresh()&&!tableDesk.taking(p.id),
   onStart(){
   if(!fresh()||p.seg!==item)return;
   p.heard=true;p.state='speech';recovered(p);
   itemClock(p,b).t.since??=performance.now();showTiming(b);tableDesk.render();
   updateTeleprompter(p.id,{...item,badge:appState.uiLang==='fr'?(item.isInterject?'Réponse':'Présentation'):item.badge},p.spokenCount);
  }});
  if(!fresh())return;
  if(result.reason!=='silence')receipt(p,result.progressSec,OKAudio.status(p.id).simulation);
  if(result.ok&&p.heard&&result.progressSec>0){
   recovered(p);p.spokenCount++;
   if(!item.isInterject&&!item.pivot){p.segmentsOnProduct++;itemClock(p,b).t.steps++;showTiming(b);showPriority();}
   markPlayed(p,b.product,item);
   p.recentIds.push(item.id);if(p.recentIds.length>24)p.recentIds.shift();
   if(!tableDesk.inTable(p.id)&&p.spokenCount%100===0)showTurntableAlert(p.id,b.product.code,L(b.product.productName,b.product.shortFr||b.product.productNameLocal));
   p.lastLine=item;
   if(holdForSwitch(p,b))return true;
   p.state='gap';
   updateTeleprompter(p.id,{...item,upcoming:true,badge:nextHint(p,b)},p.spokenCount);
   p.seg=null;p.heard=false;
   tableDesk.render();schedule(p,p.queue.length?350:item.pauseAfterMs||1100);return true;
  }
  resetPrompt(p);
  if(result.reason==='parked'){
   if(item.isInterject)p.queue.unshift(item);
   if(!holdForSwitch(p,b)){p.state='gap';schedule(p,100);}
   return true;
  }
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
 const alt=await Promise.resolve(b.product.studio||tableDesk.inTable(p.id)?tableDesk.alternate(p.id,b.product,seg.audioUrl):OKOffline.fallback(b.product,seg.audioUrl)).catch(()=>null);
 if(!fresh()||holdForSwitch(p,b))return;
 if(alt&&alt.audioUrl!==seg.audioUrl){
  p.failures++;p.streak++;p.firstFailedAt ||=Date.now();
  note(p.id,'fallback:'+p.lastReason);
  if(await play({...alt,code:seg.code,pauseAfterMs:alt.gapMs||1100})||!fresh())return;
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
 cancelVoice(p);OKAudio.stop(id);updateBoothPlayingUi(id,false);if(booth(id))showTiming(booth(id));tableDesk.render();
 const tip=$('tt-alert-'+id);if(tip){clearTimeout(tip._hideTimer);tip.classList.add('hidden');}
 updateProgressDom(id);saveLedger32d();syncWakeLock();
}
function fail(id,reason){
 if(!id||!booth(id)||reason==='cancelled')return;
 const error=reason||'playback_failed';note(id,error);stopBooth(id,error);report(error,id);
}
function stopAll(){
 usbDesk.cancel();
 tableDesk.stoppedAll();releasedForSound=false;
 for(const b of appState.booths)stopBooth(b.id);
 OKAudio.stopAll();saveLedger32d();showToast(t('toastAllStop'));
}
async function triggerQuickInterject(boothId,situationKey,comment=''){
 const p=ensurePlayer(boothId),booth=appState.booths.find(b=>b.id===boothId);
 if(!valid(booth?.product?.code))throw Error('empty');
 if(tableDesk.taking(boothId)||booth.offer&&booth.displayMode==='single')throw Error('busy');

  const prod = appState.catalogMap.get(booth.product?.code) || booth.product || {};
  const clip=replyClip(boothId,prod,situationKey);
  if (!clip || !clip.audioUrl) throw Error('empty');

  const seg = {
    id: clip.id, cue:clip.cue, replyKey:situationKey,
    isInterject: true,
    badge: clip.badge || '⚡ 实时回应',
    text: clip.text,
    zh: clip.zh,
    audioUrl: clip.audioUrl,cutMs:clip.cutMs,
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
   await OKAudio.preview(boothId,'voice',seg.audioUrl,seg.cutMs);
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
let refreshedUSB=0;async function refreshAudioOutputs(unlock=false){
 const sequence=++refreshedUSB;
 let denied=false;
 if(unlock){
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   stream.getTracks().forEach(t=>t.stop());
  }catch{denied=true;}
 }
 try{
  await OKAudio.checkRoutes();
  const outputs=await navigator.mediaDevices.enumerateDevices();
  if(sequence!==refreshedUSB)return;
  appState.audioOutputs=outputs.filter(x=>x.kind==='audiooutput'&&x.deviceId&&!['default','communications'].includes(x.deviceId));
 }catch{if(sequence!==refreshedUSB)return;appState.audioOutputs=[];denied=true;}
 populateSinkSelectors();
 tableDesk.refreshDevices();
 if(unlock)showToast(t(denied?'toastNoPerm':'toastUnlocked'));
}
async function applySink(id,sink){
 usbDesk.reset(id);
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
    voicePct:a.voicePct,current:tableDesk.product(b.id)?.code||b.product?.code||'—',next:tableDesk.enabled()?tableDesk.next(b.id):b.displayMode==='dual'?(b.activeSlot===2?b.primaryCode:b.secondaryCode):'',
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
 for(const t of prod.answers||prod.takes){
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
 if(key==='spec')return (prod.answers||prod.takes).find(t=>t.key==='t2_spec');
 const specific=(prod.answers||prod.takes).find(t=>t.id===key&&t.ask);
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
 add(0,cache.updateAvailable?'warn':'ok',L('版本与话术','Version et scripts'),'V7.5 · '+appState.buildId+' · '+(cache.updateAvailable?L('有新版，打开工具同步。','Nouvelle version. Synchronisez via Outils.'):L('当前加载的清单。','Catalogue chargé.')));
 if(!storage.healthy()||OKAudio.status(1).storageError)add(0,'warn',L('配置保存','Stockage des réglages'),explain('storage'));
 add(0,monitorReady?'ok':'warn',L('独立耳机','Casque dédié'),monitorReady?L('已验证电脑端监听输出。','Sortie de contrôle vérifiée.'):explain('no_monitor'));
 const seen=new Set();
 for(const row of booths){
  if(!tableDesk.participating(row.id))continue;
  const id=row.id,b=booth(id),a=OKAudio.status(id),deskItem=tableDesk.product(id),sel=deskItem?[deskItem.code]:selected(b);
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
    return await OKAudio.preview(id,payload,booth(id).product?.takes?.[0]?.audioUrl,booth(id).product?.takes?.[0]?.cutMs);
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
 if(tableDesk.enabled())return;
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
  L('每台独立选商品和声卡。先逐台测音，核对每台的实物和商品卡，点启动。','Choisissez un article et une sortie par poste. Testez le son, vérifiez le produit et sa fiche, puis démarrez.'),
  L('预选下一款不会打断当前讲解。要换品时点对应机位的换商品，等这台收句后换实物和商品卡，再点已换好，继续讲。','Prévoir la suite ne coupe pas la voix. Cliquez sur Changer et attendez la fin de la phrase sur ce poste. Changez l’article et sa fiche, puis cliquez sur Reprendre.'),
  L('A 桌五款齐全时，先点准备 6 小时。按表分四轮换，每轮依次换三台，相隔五分钟。换下的放回备用区。','Avec les cinq articles, cliquez sur Préparer 6 h avant de démarrer. Suivez le planning et remettez chaque article retiré en réserve.'),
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
 const visibleItems=tableDesk.enabled()?[L('点样品试听，选实物并核对规格。选品后直接点启动。单卡试音只发两声。','Ouvrez Écouter les échantillons, vérifiez la variante et écoutez au casque avant de brancher les téléphones. Choisissez le produit et cliquez sur Démarrer. Le test USB émet deux bips.'),...items.slice(0,4),items[7],items[9]]:items.slice(3);
 $('guide-body').innerHTML='<ol>'+visibleItems.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</ol><p><a href="./ops-guide.html?v=1798857720726&lang='+appState.uiLang+'" target="_blank" rel="noopener">'+L('完整中法指南','Guide complet en français et en chinois')+'</a></p>';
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
 connectPace();tableDesk.connect();
 const hook=(id,fn,event='click')=>$(id).addEventListener(event,e=>{try{Promise.resolve(fn(e)).catch(err=>report(err));}catch(err){report(err);}});
 for(const lang of ['zh','fr'])hook('btn-lang-'+lang,()=>{
  appState.uiLang=lang;storage.setItem('cohost_ui_lang',lang);refreshShell();
 });
 hook('btn-unlock-audio',()=>refreshAudioOutputs(true));
 hook('btn-start-all',()=>{
  if(tableDesk.enabled())return;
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
     if(confirm('#'+id+' · '+L('确认此手机没有直播？将向所选声卡发送两声短测试音。','Ce téléphone est-il bien hors direct ? Deux bips seront envoyés à la sortie choisie.')))await OKAudio.preview(id,'tone');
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
 navigator.mediaDevices?.addEventListener('devicechange',()=>{usbDesk.invalidate();refreshAudioOutputs(false)});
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
 updateTopKpis();saveLedger32d();tableDesk.render();
 $('watchdog-badge').dataset.awake=String(!!appState.wakeLock);
}
const usbDesk=(()=>{
 const records=new Map(), ids=[1,2,3,4,5,6];
 let probe=0, scan=0, timeout=0;
 const item=id=>{if(!records.has(id))records.set(id,{phone:String(read('phone.v72.'+id,'')).slice(0,12),msg:'',stage:'',sink:'',peak:-90});return records.get(id)};
 const el=(id,k)=>$('dt-'+k+'-'+id);
 const fmt=id=>String(id).padStart(2,'0');
 const actual=()=>appState.audioOutputs.filter(x=>x.deviceId&&x.label&&!['default','communications'].includes(x.deviceId)&&!x.deviceId.startsWith('@'));
 const alone=()=>{const usb=actual().filter(x=>/usb/i.test(x.label)&&!/(?:hdmi|displayport|bluetooth|webcam|casque sans fil)/i.test(x.label));return usb.length===1?usb[0]:null};
 const same=(dev,key)=>!!key&&(dev.deviceId===key||!!dev.groupId&&actual().some(v=>v.deviceId===key&&v.groupId===dev.groupId));
 const holder=(d,id)=>ids.find(n=>n!==id&&OKAudio.status(n).bound&&same(d,OKAudio.status(n).sinkId));
 const outputName=d=>d.label||L('名称未知，请点识别声卡','Nom inconnu · Détecter les sorties');
 function hint(id,msg,stage='warn'){const r=item(id);r.msg=msg;r.stage=stage;render(id)}
 function reset(id){const t=item(id);Object.assign(t,{msg:'',stage:'',sink:'',peak:-90})}
 function markup(id){return '<div class="phone-map"><label for="dt-phone-'+id+'">'+L('手机','Téléphone')+'</label><input id="dt-phone-'+id+'" maxlength="12" autocomplete="off" placeholder="—" aria-label="'+L('手机编号','N° du téléphone')+'"><span id="dt-link-'+id+'"></span></div>'}
 function panel(id){
   const button=(k,caption)=>'<button type="button" id="dt-'+k+'-'+id+'" data-usb="'+k+'" class="dt-button">'+caption+'</button>';
   return '<div id="dt-wire-'+id+'" class="wire-info"><div role="status" id="dt-proof-'+id+'"></div>'+
    '<div id="dt-check-'+id+'" class="phone-answers" hidden>'+button('heard',L('手机录到两声','2 bips entendus'))+button('missing',L('没听见','Aucun son'))+'</div>'+
    '<div id="dt-ear-'+id+'" class="dt-routing" hidden><select id="dt-headset-'+id+'" aria-label="'+L('独立耳机','Casque indépendant')+'"></select>'+button('listenPC',L('电脑监听','Écouter le PC'))+'</div></div>';
 }
 function describe(id){
   const t=item(id);
   return (t.phone?L('手机 ','Téléphone ')+t.phone+' · ':'')+L('机位 ','Poste ')+fmt(id);
 }
 function render(id){
   const inp=el(id,'phone');if(!inp)return;
   const r=item(id),s=OKAudio.status(id),live=ensurePlayer(id).playing;
   if(inp!==document.activeElement&&inp.value!==r.phone)inp.value=r.phone;
   inp.disabled=live||probe===id;
   const dest=el(id,'link'),quick=el(id,'quick'),one=alone();
   const k=ids.find(n=>n!==id&&r.phone&&item(n).phone.toLowerCase()===r.phone.toLowerCase());
   const destText=k?L('同名 · 机位 ','Même nom · poste ')+fmt(k):s.bound&&!s.simulation?'Windows · '+(s.sinkLabel||L('已选择','Sortie choisie')):s.simulation?L('无声演练','Simulation'):L('未选择输出','Sortie à choisir');
   if(dest.textContent!==destText)dest.textContent=destText;
   dest.title=destText;dest.classList.toggle('dup',!!k);
   if(r.sink&&(!s.bound||s.sinkId!==r.sink||s.fault||s.routeScanUnknown))reset(id);
   const lost=!s.bound&&(!!s.sinkId||!!s.fault);
   const status=el(id,'proof');
   const detail=r.msg||(s.routeScanUnknown?L('设备暂时无法识别，请重新识别。','Sorties inconnues. Relancez la détection.'):lost?L('声卡断开或绑定失效，请重选并试音。','Sortie déconnectée. Rebranchez, choisissez la carte puis testez.'):live?L('电脑音量不代表手机收音。','Niveau du PC uniquement.'):!s.bound&&one?L('单张 USB 可试音，先用手机录像。','Une carte USB. Filmez le test sur le téléphone.'):s.bound&&!s.simulation?L('先用手机录像，再点试音。','Filmez le test, puis écoutez la vidéo sur le téléphone.'):'');
   status.hidden=!detail;if(status.textContent!==detail)status.textContent=detail;
   status.dataset.check=r.stage||((lost||s.routeScanUnknown)?'warn':'');
   const visible=r.stage==='ask'&&r.sink===s.sinkId&&s.bound&&!live;
   el(id,'check').hidden=!visible;
   quick.disabled=!!probe||live||s.simulation||!!s.preview||el(id,'sink').disabled;
   const quickText=probe===id?L('测音中…','Test…'):!s.bound&&one&&!lost?L('单卡试音','Tester USB'):L('试音','Tester');
   if(quick.textContent!==quickText)quick.textContent=quickText;
   const monitor=el(id,'ear');monitor.hidden=!live||s.simulation||!s.bound;
   if(!monitor.hidden){
    const select=el(id,'headset');
    const choices=actual().filter(d=>!holder(d,0));
    const hash=JSON.stringify(choices.map(x=>[x.deviceId,x.label]));
    if(hash!==select.dataset.set){select.dataset.set=hash;select.replaceChildren(new Option(L('独立监听耳机','Casque distinct'),''),...choices.map(d=>new Option(outputName(d),d.deviceId)));select.value=OKAudio.monitorSink()||''}
    const button=el(id,'listenPC');button.disabled=!s.monitoring&&!choices.length;
    const title=s.monitoring?L('关闭监听','Couper l’écoute'):L('电脑监听','Écouter le PC');
    if(button.textContent!==title)button.textContent=title;
    select.disabled=s.monitoring;
   }
 }
 function cancel(){scan++;clearTimeout(timeout);if(probe){const id=probe;probe=0;OKAudio.stopPreview(id);reset(id)}}
 function invalidate(){
   cancel();
   for(const id of ids){const s=OKAudio.status(id),r=item(id);if(r.stage==='taken'){reset(id);render(id)}else if(r.stage==='ok'||r.stage==='ask'||s.bound&&!s.simulation&&!ensurePlayer(id).playing){reset(id);hint(id,L('设备已变动，请核对声卡，重新试音。','Sorties modifiées. Vérifiez la carte et refaites le test.'))}}
 }
 async function test(id){
  if(probe||ensurePlayer(id).playing)return;
  const seq=++scan;probe=id;reset(id);render(id);
  const r=item(id);
  try{
   let s=OKAudio.status(id);
   if(s.simulation||s.running||s.preview)throw Error('busy');
   if(!actual().length||(!s.bound&&!alone()))await refreshAudioOutputs(!actual().length);
   if(seq!==scan)return;
   s=OKAudio.status(id);
   const d=s.bound?actual().find(x=>x.deviceId===s.sinkId):alone();
   if(!d||s.sinkId&&d.deviceId!==s.sinkId&&!s.bound){
    hint(id,L('请在下拉框选择对应声卡，再试音。','Choisissez la bonne sortie Windows dans la liste, puis testez.'));return;
   }
   if(same(d,OKAudio.monitorSink())){hint(id,L('该设备用作监听，另选一张声卡。','Sortie réservée au casque. Choisissez une autre carte.'));return}
   const other=holder(d,id);
   if(other){
    hint(id,L('已分配给机位 ','Déjà affectée au poste ')+fmt(other)+L('。若该机位闲置，先在该机位取消选择。',' · Libérez la sortie sur ce poste s’il est arrêté.'),'taken');return;
   }
   if(!isPrimary||recentV5()){report('v5_running');return}
   const ok=confirm(describe(id)+'\nWindows · '+outputName(d)+'\n\n'+L('确认手机未开播，其他工作台已停止，当前手机已开启录像。仅这一路发送两声短音。','Hors direct, autres régies arrêtées et sortie libre. Lancez la vidéo sur ce téléphone. Envoyer deux bips ?'));
   if(!ok||seq!==scan)return;
   if(!isPrimary||recentV5()||seq!==scan)return;
   releasedForSound=true;
   if(!s.bound||s.fault){await applySink(id,d.deviceId);tableDesk.refreshDevices()}
   if(seq!==scan)return;
   s=OKAudio.status(id);
   if(!s.bound||s.sinkId!==d.deviceId||s.fault||s.routeScanUnknown||ensurePlayer(id).playing)throw Error('route_changed');
   r.sink=d.deviceId;
   await OKAudio.preview(id,'tone');
   if(seq!==scan){if(OKAudio.status(id).preview==='tone')OKAudio.stopPreview(id);return}
   const started=performance.now();
   await new Promise(resolve=>{
    const watch=()=>{
     const a=OKAudio.status(id);
     if(seq!==scan||a.preview!=='tone'||!a.bound||a.sinkId!==d.deviceId||a.fault||performance.now()-started>2100)return resolve();
     if(a.sentSignal&&a.levels.mix>-60)r.peak=Math.max(r.peak,a.levels.mix);
     setTimeout(watch,45);
    };watch();
   });
   if(seq!==scan)return;
   s=OKAudio.status(id);
   if(!s.bound||s.sinkId!==d.deviceId||s.fault||s.routeScanUnknown||s.running||r.peak<=-60){
     hint(id,L('未测到稳定的电脑输出，请检查声卡、音量后重试。','Signal PC non confirmé. Vérifiez la sortie et le volume, puis réessayez.'));return;
   }
   hint(id,L('电脑测到信号。手机录像里听到两声了吗？','Signal mesuré sur le PC. Deux bips dans la vidéo du téléphone ?'),'ask');
  }catch(e){if(seq===scan)hint(id,explain(e.message)||L('请重新识别。','Relancez la détection.'))}
  finally{if(seq===scan){probe=0;for(const n of ids)render(n)}}
 }
 function action(id,op){
  if(op==='quick')return test(id);
  const r=item(id),s=OKAudio.status(id);
  if(op==='listenPC'){
    const value=el(id,'headset').value;
    if(s.monitoring)return OKAudio.monitor(null);
    if(!value){hint(id,L('请另选独立耳机。','Choisissez un casque distinct.'));return}
    return OKAudio.monitor(id,value).then(()=>{hint(id,L('耳机监听电脑混音，手机端需另核。','Casque · Mix du PC, pas le son reçu par le téléphone.'),'info');populateSinkSelectors()});
  }
  if(r.stage!=='ask'||r.sink!==s.sinkId||!s.bound||s.fault||ensurePlayer(id).playing)return;
  if(op==='heard')hint(id,L('已由你确认手机录像有声。','Vidéo du téléphone vérifiée par vous.'),'ok');
  if(op==='missing')hint(id,L('未听到。检查手机转接头、输入线和 Windows 音量，重新试音。','Pas de son. Vérifiez l’adaptateur du téléphone, le câble et le volume Windows. Refaites le test.'));
 }
 function phone(id,value){const r=item(id);if(ensurePlayer(id).playing)return;r.phone=value.trim().slice(0,12);write('phone.v72.'+id,r.phone);reset(id);for(const n of ids)render(n)}
 return {action,markup,panel,render,reset,phone,invalidate,cancel};
})();

const tableDesk=(()=>{
 const roleIndex={"OKV-01":[["OKV-01_more_4_1","OKV-01_1_3_1","OKV-01_1_46_1","OKV-01_1_5_1","OKV-01_long1_1_1","OKV-01_long1_2_1","OKV-01_long1_3_1","OKV-01_long1_4_1","OKV-01_long1_6_1","OKV-01_long1_7_1","OKV-01_long2_3_1","OKV-01_long2_4_1","OKV-01_long2_5_1","OKV-01_long2_6_1","OKV-01_long2_7_1","OKV-01_1_6_1","OKV-01_1_29_1","OKV-01_1_30_1","OKV-01_1_32_1","OKV-01_long3_1_1","OKV-01_long3_2_1","OKV-01_long3_3_1","OKV-01_long3_4_1","OKV-01_long3_5_1","OKV-01_long3_6_1","OKV-01_long4_1_1","OKV-01_long4_2_1","OKV-01_long4_3_1","OKV-01_long4_4_1","OKV-01_long4_5_1","OKV-01_long4_6_1","OKV-01_long5_1_1","OKV-01_long5_2_1","OKV-01_long5_3_1","OKV-01_long5_4_1","OKV-01_long5_5_1","OKV-01_long5_6_1","OKV-01_1_31_1","OKV-01_1_40_1","OKV-01_1_38_1","OKV-01_1_39_1","OKV-01_long6_1_1","OKV-01_long6_2_1","OKV-01_long6_3_1","OKV-01_long6_4_1","OKV-01_long6_5_1","OKV-01_long6_6_1","OKV-01_long1_8_1","OKV-01_long1_9_1","OKV-01_long1_10_1","OKV-01_long1_11_1","OKV-01_long1_12_1","OKV-01_long1_13_1","OKV-01_1_68_1","OKV-01_1_12_1","OKV-01_1_35_1","OKV-01_1_24_1","OKV-01_long2_8_1","OKV-01_long2_9_1","OKV-01_long2_10_1","OKV-01_long2_11_1","OKV-01_long2_12_1","OKV-01_long3_7_1","OKV-01_long3_8_1","OKV-01_long3_9_1","OKV-01_long3_10_1","OKV-01_long3_11_1","OKV-01_long3_12_1","OKV-01_1_8_1","OKV-01_1_9_1","OKV-01_1_55_1","OKV-01_1_33_1","OKV-01_long4_7_1","OKV-01_long4_8_1","OKV-01_long4_9_1","OKV-01_long4_10_1","OKV-01_long4_11_1","OKV-01_long4_12_1","OKV-01_long5_7_1","OKV-01_long5_8_1","OKV-01_long5_9_1","OKV-01_long5_10_1","OKV-01_long5_11_1","OKV-01_long5_12_1","OKV-01_1_28_1","OKV-01_1_14_1","OKV-01_1_15_1","OKV-01_1_16_1","OKV-01_long6_7_1","OKV-01_long6_8_1","OKV-01_long6_9_1","OKV-01_long6_10_1","OKV-01_long6_11_1","OKV-01_long6_12_1","OKV-01_long1_14_1","OKV-01_long1_15_1","OKV-01_long1_16_1","OKV-01_long1_17_1","OKV-01_long1_18_1","OKV-01_1_7_1","OKV-01_1_37_1","OKV-01_1_25_1","OKV-01_1_26_1","OKV-01_long2_13_1","OKV-01_long2_14_1","OKV-01_long2_15_1","OKV-01_long2_16_1","OKV-01_long2_17_1","OKV-01_long2_18_1","OKV-01_1_36_1","OKV-01_1_53_1","OKV-01_1_54_1","OKV-01_1_22_1","OKV-01_long3_13_1","OKV-01_long3_14_1","OKV-01_long3_15_1","OKV-01_long3_16_1","OKV-01_long3_17_1","OKV-01_long3_18_1","OKV-01_long4_13_1","OKV-01_long4_14_1","OKV-01_long4_15_1","OKV-01_long4_17_1","OKV-01_long4_18_1","OKV-01_1_23_1","OKV-01_1_47_1","OKV-01_1_49_1","OKV-01_1_10_1","OKV-01_long5_13_1","OKV-01_long5_14_1","OKV-01_long5_15_1","OKV-01_long5_16_1","OKV-01_long5_17_1","OKV-01_1_11_1","OKV-01_more_1_1","OKV-01_phrases_1_1","OKV-01_1_62_1","OKV-01_long6_13_1","OKV-01_long6_14_1","OKV-01_long6_15_1","OKV-01_long6_16_1","OKV-01_long6_17_1","OKV-01_long1_19_1","OKV-01_long1_20_1","OKV-01_long1_21_1","OKV-01_long1_22_1","OKV-01_long1_23_1","OKV-01_long1_24_1","OKV-01_1_63_1","OKV-01_1_56_1","OKV-01_1_57_1","OKV-01_1_17_1","OKV-01_long2_19_1","OKV-01_long2_20_1","OKV-01_long2_21_1","OKV-01_long2_23_1","OKV-01_long2_24_1","OKV-01_1_18_1","OKV-01_1_19_1","OKV-01_1_34_1","OKV-01_more_3_1","OKV-01_long3_19_1","OKV-01_long3_20_1","OKV-01_long3_21_1","OKV-01_long3_22_1","OKV-01_long3_23_1","OKV-01_long3_24_1","OKV-01_1_42_1","OKV-01_1_43_1","OKV-01_1_20_1","OKV-01_1_21_1","OKV-01_long4_19_1","OKV-01_long4_20_1","OKV-01_long4_21_1","OKV-01_long4_22_1","OKV-01_long4_23_1","OKV-01_long4_24_1","OKV-01_phrases_2_1","OKV-01_1_66_1","OKV-01_1_67_1","OKV-01_1_58_1","OKV-01_1_59_1","OKV-01_1_50_1","OKV-01_long5_18_1","OKV-01_long5_20_1","OKV-01_long5_21_1","OKV-01_long5_22_1","OKV-01_long5_23_1","OKV-01_long5_24_1","OKV-01_long6_18_1","OKV-01_long6_19_1","OKV-01_long6_20_1","OKV-01_long6_22_1","OKV-01_long6_23_1","OKV-01_long6_24_1"],["OKV-01_1_8_1","OKV-01_1_9_1","OKV-01_1_55_1","OKV-01_1_33_1","OKV-01_long4_7_1","OKV-01_long4_8_1","OKV-01_long4_9_1","OKV-01_long4_10_1","OKV-01_long4_11_1","OKV-01_long4_12_1","OKV-01_long5_7_1","OKV-01_long5_8_1","OKV-01_long5_9_1","OKV-01_long5_10_1","OKV-01_long5_11_1","OKV-01_long5_12_1","OKV-01_1_28_1","OKV-01_1_14_1","OKV-01_1_15_1","OKV-01_1_16_1","OKV-01_long6_7_1","OKV-01_long6_8_1","OKV-01_long6_9_1","OKV-01_long6_10_1","OKV-01_long6_11_1","OKV-01_long6_12_1","OKV-01_long1_14_1","OKV-01_long1_15_1","OKV-01_long1_16_1","OKV-01_long1_17_1","OKV-01_long1_18_1","OKV-01_1_7_1","OKV-01_1_37_1","OKV-01_1_25_1","OKV-01_1_26_1","OKV-01_long2_13_1","OKV-01_long2_14_1","OKV-01_long2_15_1","OKV-01_long2_16_1","OKV-01_long2_17_1","OKV-01_long2_18_1","OKV-01_1_36_1","OKV-01_1_53_1","OKV-01_1_54_1","OKV-01_1_22_1","OKV-01_long3_13_1","OKV-01_long3_14_1","OKV-01_long3_15_1","OKV-01_long3_16_1","OKV-01_long3_17_1","OKV-01_long3_18_1","OKV-01_long4_13_1","OKV-01_long4_14_1","OKV-01_long4_15_1","OKV-01_long4_17_1","OKV-01_long4_18_1","OKV-01_1_23_1","OKV-01_1_47_1","OKV-01_1_49_1","OKV-01_1_10_1","OKV-01_long5_13_1","OKV-01_long5_14_1","OKV-01_long5_15_1","OKV-01_long5_16_1","OKV-01_long5_17_1","OKV-01_1_11_1","OKV-01_more_1_1","OKV-01_phrases_1_1","OKV-01_1_62_1","OKV-01_long6_13_1","OKV-01_long6_14_1","OKV-01_long6_15_1","OKV-01_long6_16_1","OKV-01_long6_17_1","OKV-01_long1_19_1","OKV-01_long1_20_1","OKV-01_long1_21_1","OKV-01_long1_22_1","OKV-01_long1_23_1","OKV-01_long1_24_1","OKV-01_1_63_1","OKV-01_1_56_1","OKV-01_1_57_1","OKV-01_1_17_1","OKV-01_long2_19_1","OKV-01_long2_20_1","OKV-01_long2_21_1","OKV-01_long2_23_1","OKV-01_long2_24_1","OKV-01_1_18_1","OKV-01_1_19_1","OKV-01_1_34_1","OKV-01_more_3_1","OKV-01_long3_19_1","OKV-01_long3_20_1","OKV-01_long3_21_1","OKV-01_long3_22_1","OKV-01_long3_23_1","OKV-01_long3_24_1","OKV-01_1_42_1","OKV-01_1_43_1","OKV-01_1_20_1","OKV-01_1_21_1","OKV-01_long4_19_1","OKV-01_long4_20_1","OKV-01_long4_21_1","OKV-01_long4_22_1","OKV-01_long4_23_1","OKV-01_long4_24_1","OKV-01_phrases_2_1","OKV-01_1_66_1","OKV-01_1_67_1","OKV-01_1_58_1","OKV-01_1_59_1","OKV-01_1_50_1","OKV-01_long5_18_1","OKV-01_long5_20_1","OKV-01_long5_21_1","OKV-01_long5_22_1","OKV-01_long5_23_1","OKV-01_long5_24_1","OKV-01_long6_18_1","OKV-01_long6_19_1","OKV-01_long6_20_1","OKV-01_long6_22_1","OKV-01_long6_23_1","OKV-01_long6_24_1","OKV-01_more_4_1","OKV-01_1_3_1","OKV-01_1_46_1","OKV-01_1_5_1","OKV-01_long1_1_1","OKV-01_long1_2_1","OKV-01_long1_3_1","OKV-01_long1_4_1","OKV-01_long1_6_1","OKV-01_long1_7_1","OKV-01_long2_3_1","OKV-01_long2_4_1","OKV-01_long2_5_1","OKV-01_long2_6_1","OKV-01_long2_7_1","OKV-01_1_6_1","OKV-01_1_29_1","OKV-01_1_30_1","OKV-01_1_32_1","OKV-01_long3_1_1","OKV-01_long3_2_1","OKV-01_long3_3_1","OKV-01_long3_4_1","OKV-01_long3_5_1","OKV-01_long3_6_1","OKV-01_long4_1_1","OKV-01_long4_2_1","OKV-01_long4_3_1","OKV-01_long4_4_1","OKV-01_long4_5_1","OKV-01_long4_6_1","OKV-01_long5_1_1","OKV-01_long5_2_1","OKV-01_long5_3_1","OKV-01_long5_4_1","OKV-01_long5_5_1","OKV-01_long5_6_1","OKV-01_1_31_1","OKV-01_1_40_1","OKV-01_1_38_1","OKV-01_1_39_1","OKV-01_long6_1_1","OKV-01_long6_2_1","OKV-01_long6_3_1","OKV-01_long6_4_1","OKV-01_long6_5_1","OKV-01_long6_6_1","OKV-01_long1_8_1","OKV-01_long1_9_1","OKV-01_long1_10_1","OKV-01_long1_11_1","OKV-01_long1_12_1","OKV-01_long1_13_1","OKV-01_1_68_1","OKV-01_1_12_1","OKV-01_1_35_1","OKV-01_1_24_1","OKV-01_long2_8_1","OKV-01_long2_9_1","OKV-01_long2_10_1","OKV-01_long2_11_1","OKV-01_long2_12_1","OKV-01_long3_7_1","OKV-01_long3_8_1","OKV-01_long3_9_1","OKV-01_long3_10_1","OKV-01_long3_11_1","OKV-01_long3_12_1"],["OKV-01_1_11_1","OKV-01_more_1_1","OKV-01_phrases_1_1","OKV-01_1_62_1","OKV-01_long6_13_1","OKV-01_long6_14_1","OKV-01_long6_15_1","OKV-01_long6_16_1","OKV-01_long6_17_1","OKV-01_long1_19_1","OKV-01_long1_20_1","OKV-01_long1_21_1","OKV-01_long1_22_1","OKV-01_long1_23_1","OKV-01_long1_24_1","OKV-01_1_63_1","OKV-01_1_56_1","OKV-01_1_57_1","OKV-01_1_17_1","OKV-01_long2_19_1","OKV-01_long2_20_1","OKV-01_long2_21_1","OKV-01_long2_23_1","OKV-01_long2_24_1","OKV-01_1_18_1","OKV-01_1_19_1","OKV-01_1_34_1","OKV-01_more_3_1","OKV-01_long3_19_1","OKV-01_long3_20_1","OKV-01_long3_21_1","OKV-01_long3_22_1","OKV-01_long3_23_1","OKV-01_long3_24_1","OKV-01_1_42_1","OKV-01_1_43_1","OKV-01_1_20_1","OKV-01_1_21_1","OKV-01_long4_19_1","OKV-01_long4_20_1","OKV-01_long4_21_1","OKV-01_long4_22_1","OKV-01_long4_23_1","OKV-01_long4_24_1","OKV-01_phrases_2_1","OKV-01_1_66_1","OKV-01_1_67_1","OKV-01_1_58_1","OKV-01_1_59_1","OKV-01_1_50_1","OKV-01_long5_18_1","OKV-01_long5_20_1","OKV-01_long5_21_1","OKV-01_long5_22_1","OKV-01_long5_23_1","OKV-01_long5_24_1","OKV-01_long6_18_1","OKV-01_long6_19_1","OKV-01_long6_20_1","OKV-01_long6_22_1","OKV-01_long6_23_1","OKV-01_long6_24_1","OKV-01_more_4_1","OKV-01_1_3_1","OKV-01_1_46_1","OKV-01_1_5_1","OKV-01_long1_1_1","OKV-01_long1_2_1","OKV-01_long1_3_1","OKV-01_long1_4_1","OKV-01_long1_6_1","OKV-01_long1_7_1","OKV-01_long2_3_1","OKV-01_long2_4_1","OKV-01_long2_5_1","OKV-01_long2_6_1","OKV-01_long2_7_1","OKV-01_1_6_1","OKV-01_1_29_1","OKV-01_1_30_1","OKV-01_1_32_1","OKV-01_long3_1_1","OKV-01_long3_2_1","OKV-01_long3_3_1","OKV-01_long3_4_1","OKV-01_long3_5_1","OKV-01_long3_6_1","OKV-01_long4_1_1","OKV-01_long4_2_1","OKV-01_long4_3_1","OKV-01_long4_4_1","OKV-01_long4_5_1","OKV-01_long4_6_1","OKV-01_long5_1_1","OKV-01_long5_2_1","OKV-01_long5_3_1","OKV-01_long5_4_1","OKV-01_long5_5_1","OKV-01_long5_6_1","OKV-01_1_31_1","OKV-01_1_40_1","OKV-01_1_38_1","OKV-01_1_39_1","OKV-01_long6_1_1","OKV-01_long6_2_1","OKV-01_long6_3_1","OKV-01_long6_4_1","OKV-01_long6_5_1","OKV-01_long6_6_1","OKV-01_long1_8_1","OKV-01_long1_9_1","OKV-01_long1_10_1","OKV-01_long1_11_1","OKV-01_long1_12_1","OKV-01_long1_13_1","OKV-01_1_68_1","OKV-01_1_12_1","OKV-01_1_35_1","OKV-01_1_24_1","OKV-01_long2_8_1","OKV-01_long2_9_1","OKV-01_long2_10_1","OKV-01_long2_11_1","OKV-01_long2_12_1","OKV-01_long3_7_1","OKV-01_long3_8_1","OKV-01_long3_9_1","OKV-01_long3_10_1","OKV-01_long3_11_1","OKV-01_long3_12_1","OKV-01_1_8_1","OKV-01_1_9_1","OKV-01_1_55_1","OKV-01_1_33_1","OKV-01_long4_7_1","OKV-01_long4_8_1","OKV-01_long4_9_1","OKV-01_long4_10_1","OKV-01_long4_11_1","OKV-01_long4_12_1","OKV-01_long5_7_1","OKV-01_long5_8_1","OKV-01_long5_9_1","OKV-01_long5_10_1","OKV-01_long5_11_1","OKV-01_long5_12_1","OKV-01_1_28_1","OKV-01_1_14_1","OKV-01_1_15_1","OKV-01_1_16_1","OKV-01_long6_7_1","OKV-01_long6_8_1","OKV-01_long6_9_1","OKV-01_long6_10_1","OKV-01_long6_11_1","OKV-01_long6_12_1","OKV-01_long1_14_1","OKV-01_long1_15_1","OKV-01_long1_16_1","OKV-01_long1_17_1","OKV-01_long1_18_1","OKV-01_1_7_1","OKV-01_1_37_1","OKV-01_1_25_1","OKV-01_1_26_1","OKV-01_long2_13_1","OKV-01_long2_14_1","OKV-01_long2_15_1","OKV-01_long2_16_1","OKV-01_long2_17_1","OKV-01_long2_18_1","OKV-01_1_36_1","OKV-01_1_53_1","OKV-01_1_54_1","OKV-01_1_22_1","OKV-01_long3_13_1","OKV-01_long3_14_1","OKV-01_long3_15_1","OKV-01_long3_16_1","OKV-01_long3_17_1","OKV-01_long3_18_1","OKV-01_long4_13_1","OKV-01_long4_14_1","OKV-01_long4_15_1","OKV-01_long4_17_1","OKV-01_long4_18_1","OKV-01_1_23_1","OKV-01_1_47_1","OKV-01_1_49_1","OKV-01_1_10_1","OKV-01_long5_13_1","OKV-01_long5_14_1","OKV-01_long5_15_1","OKV-01_long5_16_1","OKV-01_long5_17_1"]],"OKV-02":[["OKV-02_more_1_1","OKV-02_more_2_1","OKV-02_phrases_2_1","OKV-02_1_1_1","OKV-02_long1_3_1","OKV-02_long1_4_1","OKV-02_long1_6_1","OKV-02_long1_7_1","OKV-02_long1_8_1","OKV-02_long2_2_1","OKV-02_long2_3_1","OKV-02_long2_5_1","OKV-02_long2_6_1","OKV-02_long2_7_1","OKV-02_long2_8_1","OKV-02_long3_1_1","OKV-02_long3_2_1","OKV-02_long3_4_1","OKV-02_long3_5_1","OKV-02_long3_6_1","OKV-02_long3_7_1","OKV-02_long4_1_1","OKV-02_long4_2_1","OKV-02_long4_3_1","OKV-02_long4_4_1","OKV-02_long4_5_1","OKV-02_long4_6_1","OKV-02_long5_1_1","OKV-02_long5_2_1","OKV-02_long5_3_1","OKV-02_long5_4_1","OKV-02_long5_5_1","OKV-02_long5_6_1","OKV-02_long6_1_1","OKV-02_long6_2_1","OKV-02_long6_3_1","OKV-02_long6_4_1","OKV-02_long6_5_1","OKV-02_long6_6_1","OKV-02_long7_1_1","OKV-02_long7_2_1","OKV-02_long7_3_1","OKV-02_long7_4_1","OKV-02_long7_5_1","OKV-02_long7_6_1","OKV-02_long8_1_1","OKV-02_long8_2_1","OKV-02_long8_3_1","OKV-02_long8_4_1","OKV-02_long8_5_1","OKV-02_long8_6_1","OKV-02_long9_1_1","OKV-02_long9_2_1","OKV-02_long9_3_1","OKV-02_long9_4_1","OKV-02_long9_5_1","OKV-02_long9_6_1","OKV-02_long10_1_1","OKV-02_long10_2_1","OKV-02_long10_3_1","OKV-02_long10_4_1","OKV-02_long10_5_1","OKV-02_long10_6_1","OKV-02_long11_1_1","OKV-02_long11_2_1","OKV-02_long11_3_1","OKV-02_long11_4_1","OKV-02_long11_5_1","OKV-02_long11_6_1","OKV-02_long12_1_1","OKV-02_long12_2_1","OKV-02_long12_3_1","OKV-02_long12_4_1","OKV-02_long12_5_1","OKV-02_long12_6_1","OKV-02_long13_1_1","OKV-02_long13_2_1","OKV-02_long13_3_1","OKV-02_long13_4_1","OKV-02_long13_5_1","OKV-02_long13_6_1","OKV-02_long14_9_1","OKV-02_long14_10_1","OKV-02_long14_11_1","OKV-02_long14_12_1","OKV-02_long14_13_1","OKV-02_long14_14_1","OKV-02_long15_1_1","OKV-02_long15_2_1","OKV-02_long15_3_1","OKV-02_long15_4_1","OKV-02_long15_5_1","OKV-02_long15_6_1","OKV-02_long16_1_1","OKV-02_long16_2_1","OKV-02_long16_4_1","OKV-02_long16_5_1","OKV-02_long16_6_1","OKV-02_long16_7_1","OKV-02_long17_2_1","OKV-02_long17_3_1","OKV-02_long17_4_1","OKV-02_long17_5_1","OKV-02_long17_6_1","OKV-02_long17_7_1","OKV-02_long18_1_1","OKV-02_long18_2_1","OKV-02_long18_3_1","OKV-02_long18_4_1","OKV-02_long18_5_1","OKV-02_long18_6_1","OKV-02_long1_9_1","OKV-02_long1_10_1","OKV-02_long1_11_1","OKV-02_long1_12_1","OKV-02_long1_13_1","OKV-02_long2_9_1","OKV-02_long2_10_1","OKV-02_long2_11_1","OKV-02_long2_12_1","OKV-02_long2_13_1","OKV-02_long2_14_1","OKV-02_long2_15_1","OKV-02_long3_8_1","OKV-02_long3_9_1","OKV-02_long3_10_1","OKV-02_long3_11_1","OKV-02_long3_12_1","OKV-02_long3_13_1","OKV-02_long4_7_1","OKV-02_long4_8_1","OKV-02_long4_9_1","OKV-02_long4_11_1","OKV-02_long4_12_1","OKV-02_long4_13_1","OKV-02_long5_7_1","OKV-02_long5_8_1","OKV-02_long5_9_1","OKV-02_long5_10_1","OKV-02_long5_11_1","OKV-02_long5_12_1","OKV-02_1_4_1","OKV-02_1_5_1","OKV-02_phrases_1_1","OKV-02_1_2_1","OKV-02_long6_7_1","OKV-02_long6_8_1","OKV-02_long6_9_1","OKV-02_long6_12_1","OKV-02_long6_13_1","OKV-02_long7_7_1","OKV-02_long7_8_1","OKV-02_long7_9_1","OKV-02_long7_10_1","OKV-02_long7_11_1","OKV-02_long7_12_1","OKV-02_long8_7_1","OKV-02_long8_8_1","OKV-02_long8_9_1","OKV-02_long8_10_1","OKV-02_long8_11_1","OKV-02_long8_12_1","OKV-02_long9_7_1","OKV-02_long9_8_1","OKV-02_long9_9_1","OKV-02_long9_10_1","OKV-02_long9_11_1","OKV-02_long9_12_1","OKV-02_long10_7_1","OKV-02_long10_8_1","OKV-02_long10_9_1","OKV-02_long10_10_1","OKV-02_long10_11_1","OKV-02_long10_13_1","OKV-02_long11_7_1","OKV-02_long11_8_1","OKV-02_long11_9_1","OKV-02_long11_10_1","OKV-02_long11_11_1","OKV-02_long11_12_1","OKV-02_long12_7_1","OKV-02_long12_8_1","OKV-02_long12_9_1","OKV-02_long12_10_1","OKV-02_long12_11_1","OKV-02_long12_12_1","OKV-02_long13_7_1","OKV-02_long13_8_1","OKV-02_long13_9_1","OKV-02_long13_10_1","OKV-02_long13_12_1","OKV-02_long13_13_1","OKV-02_long14_15_1","OKV-02_long14_16_1","OKV-02_long14_17_1","OKV-02_long14_18_1","OKV-02_long14_19_1","OKV-02_long14_20_1","OKV-02_long15_7_1","OKV-02_long15_8_1","OKV-02_long15_9_1","OKV-02_long15_10_1","OKV-02_long15_11_1","OKV-02_long15_12_1","OKV-02_long16_8_1","OKV-02_long16_9_1","OKV-02_long16_10_1","OKV-02_long16_11_1","OKV-02_long16_12_1","OKV-02_long16_13_1","OKV-02_long17_8_1","OKV-02_long17_9_1","OKV-02_long17_10_1","OKV-02_long17_11_1","OKV-02_long17_12_1","OKV-02_long17_13_1","OKV-02_long18_7_1","OKV-02_long18_8_1","OKV-02_long18_9_1","OKV-02_long18_10_1","OKV-02_long18_11_1","OKV-02_long18_12_1","OKV-02_long1_14_1","OKV-02_long1_15_1","OKV-02_long1_16_1","OKV-02_long1_17_1","OKV-02_long1_18_1","OKV-02_long1_19_1","OKV-02_long2_16_1","OKV-02_long2_18_1","OKV-02_long2_19_1","OKV-02_long2_20_1","OKV-02_long2_21_1","OKV-02_long2_23_1","OKV-02_long3_14_1","OKV-02_long3_15_1","OKV-02_long3_16_1","OKV-02_long3_17_1","OKV-02_long3_18_1","OKV-02_long4_14_1","OKV-02_long4_15_1","OKV-02_long4_16_1","OKV-02_long4_17_1","OKV-02_long4_18_1","OKV-02_long5_13_1","OKV-02_long5_14_1","OKV-02_long5_15_1","OKV-02_long5_16_1","OKV-02_long5_17_1","OKV-02_long6_14_1","OKV-02_long6_15_1","OKV-02_long6_16_1","OKV-02_long6_17_1","OKV-02_long6_18_1","OKV-02_long7_13_1","OKV-02_long7_14_1","OKV-02_long7_15_1","OKV-02_long7_16_1","OKV-02_long7_17_1","OKV-02_long7_18_1","OKV-02_long8_13_1","OKV-02_long8_14_1","OKV-02_long8_15_1","OKV-02_long8_16_1","OKV-02_long8_17_1","OKV-02_long9_13_1","OKV-02_long9_14_1","OKV-02_long9_15_1","OKV-02_long9_16_1","OKV-02_long9_17_1","OKV-02_long10_14_1","OKV-02_long10_15_1","OKV-02_long10_16_1","OKV-02_long10_17_1","OKV-02_long10_18_1","OKV-02_1_3_1","OKV-02_long11_13_1","OKV-02_long11_14_1","OKV-02_long11_15_1","OKV-02_long11_16_1","OKV-02_long11_17_1","OKV-02_long11_18_1","OKV-02_long12_13_1","OKV-02_long12_14_1","OKV-02_long12_15_1","OKV-02_long12_16_1","OKV-02_long12_17_1","OKV-02_long12_18_1","OKV-02_long13_14_1","OKV-02_long13_15_1","OKV-02_long13_16_1","OKV-02_long13_17_1","OKV-02_long13_18_1","OKV-02_long15_13_1","OKV-02_long15_14_1","OKV-02_long15_15_1","OKV-02_long15_16_1","OKV-02_long15_17_1","OKV-02_long15_18_1","OKV-02_long16_14_1","OKV-02_long16_15_1","OKV-02_long16_16_1","OKV-02_long16_17_1","OKV-02_long16_18_1","OKV-02_long17_14_1","OKV-02_long17_15_1","OKV-02_long17_16_1","OKV-02_long17_17_1","OKV-02_long17_18_1","OKV-02_long18_13_1","OKV-02_long18_14_1","OKV-02_long18_15_1","OKV-02_long18_16_1","OKV-02_long18_17_1","OKV-02_long18_18_1","OKV-02_long1_20_1","OKV-02_long1_21_1","OKV-02_long1_22_1","OKV-02_long1_23_1","OKV-02_long1_24_1","OKV-02_long3_19_1","OKV-02_long3_20_1","OKV-02_long3_21_1","OKV-02_long3_22_1","OKV-02_long3_23_1","OKV-02_long3_24_1","OKV-02_long4_19_1","OKV-02_long4_20_1","OKV-02_long4_21_1","OKV-02_long4_22_1","OKV-02_long4_23_1","OKV-02_long4_24_1","OKV-02_long5_18_1","OKV-02_long5_19_1","OKV-02_long5_20_1","OKV-02_long5_22_1","OKV-02_long5_23_1","OKV-02_long5_24_1","OKV-02_long6_19_1","OKV-02_long6_20_1","OKV-02_long6_21_1","OKV-02_long6_22_1","OKV-02_long6_23_1","OKV-02_long6_24_1","OKV-02_long7_19_1","OKV-02_long7_20_1","OKV-02_long7_21_1","OKV-02_long7_22_1","OKV-02_long7_23_1","OKV-02_long7_24_1","OKV-02_long8_18_1","OKV-02_long8_19_1","OKV-02_long8_20_1","OKV-02_long8_21_1","OKV-02_long8_22_1","OKV-02_long8_24_1","OKV-02_long9_18_1","OKV-02_long9_19_1","OKV-02_long9_21_1","OKV-02_long9_22_1","OKV-02_long9_23_1","OKV-02_long9_24_1","OKV-02_long10_19_1","OKV-02_long10_20_1","OKV-02_long10_21_1","OKV-02_long10_22_1","OKV-02_long10_23_1","OKV-02_long10_24_1","OKV-02_long11_19_1","OKV-02_long11_20_1","OKV-02_long11_21_1","OKV-02_long11_22_1","OKV-02_long11_23_1","OKV-02_long11_24_1","OKV-02_long12_19_1","OKV-02_long12_20_1","OKV-02_long12_21_1","OKV-02_long12_22_1","OKV-02_long12_23_1","OKV-02_long12_24_1","OKV-02_long13_19_1","OKV-02_long13_20_1","OKV-02_long13_21_1","OKV-02_long13_22_1","OKV-02_long13_23_1","OKV-02_long13_24_1","OKV-02_long15_19_1","OKV-02_long15_20_1","OKV-02_long15_21_1","OKV-02_long15_22_1","OKV-02_long15_23_1","OKV-02_long15_24_1","OKV-02_long16_19_1","OKV-02_long16_20_1","OKV-02_long16_21_1","OKV-02_long16_22_1","OKV-02_long16_23_1","OKV-02_long16_24_1","OKV-02_long17_19_1","OKV-02_long17_20_1","OKV-02_long17_21_1","OKV-02_long17_22_1","OKV-02_long17_23_1","OKV-02_long17_24_1","OKV-02_long18_19_1","OKV-02_long18_20_1","OKV-02_long18_21_1","OKV-02_long18_22_1","OKV-02_long18_23_1","OKV-02_long18_24_1"],["OKV-02_1_4_1","OKV-02_1_5_1","OKV-02_phrases_1_1","OKV-02_1_2_1","OKV-02_long6_7_1","OKV-02_long6_8_1","OKV-02_long6_9_1","OKV-02_long6_12_1","OKV-02_long6_13_1","OKV-02_long7_7_1","OKV-02_long7_8_1","OKV-02_long7_9_1","OKV-02_long7_10_1","OKV-02_long7_11_1","OKV-02_long7_12_1","OKV-02_long8_7_1","OKV-02_long8_8_1","OKV-02_long8_9_1","OKV-02_long8_10_1","OKV-02_long8_11_1","OKV-02_long8_12_1","OKV-02_long9_7_1","OKV-02_long9_8_1","OKV-02_long9_9_1","OKV-02_long9_10_1","OKV-02_long9_11_1","OKV-02_long9_12_1","OKV-02_long10_7_1","OKV-02_long10_8_1","OKV-02_long10_9_1","OKV-02_long10_10_1","OKV-02_long10_11_1","OKV-02_long10_13_1","OKV-02_long11_7_1","OKV-02_long11_8_1","OKV-02_long11_9_1","OKV-02_long11_10_1","OKV-02_long11_11_1","OKV-02_long11_12_1","OKV-02_long12_7_1","OKV-02_long12_8_1","OKV-02_long12_9_1","OKV-02_long12_10_1","OKV-02_long12_11_1","OKV-02_long12_12_1","OKV-02_long13_7_1","OKV-02_long13_8_1","OKV-02_long13_9_1","OKV-02_long13_10_1","OKV-02_long13_12_1","OKV-02_long13_13_1","OKV-02_long14_15_1","OKV-02_long14_16_1","OKV-02_long14_17_1","OKV-02_long14_18_1","OKV-02_long14_19_1","OKV-02_long14_20_1","OKV-02_long15_7_1","OKV-02_long15_8_1","OKV-02_long15_9_1","OKV-02_long15_10_1","OKV-02_long15_11_1","OKV-02_long15_12_1","OKV-02_long16_8_1","OKV-02_long16_9_1","OKV-02_long16_10_1","OKV-02_long16_11_1","OKV-02_long16_12_1","OKV-02_long16_13_1","OKV-02_long17_8_1","OKV-02_long17_9_1","OKV-02_long17_10_1","OKV-02_long17_11_1","OKV-02_long17_12_1","OKV-02_long17_13_1","OKV-02_long18_7_1","OKV-02_long18_8_1","OKV-02_long18_9_1","OKV-02_long18_10_1","OKV-02_long18_11_1","OKV-02_long18_12_1","OKV-02_long1_14_1","OKV-02_long1_15_1","OKV-02_long1_16_1","OKV-02_long1_17_1","OKV-02_long1_18_1","OKV-02_long1_19_1","OKV-02_long2_16_1","OKV-02_long2_18_1","OKV-02_long2_19_1","OKV-02_long2_20_1","OKV-02_long2_21_1","OKV-02_long2_23_1","OKV-02_long3_14_1","OKV-02_long3_15_1","OKV-02_long3_16_1","OKV-02_long3_17_1","OKV-02_long3_18_1","OKV-02_long4_14_1","OKV-02_long4_15_1","OKV-02_long4_16_1","OKV-02_long4_17_1","OKV-02_long4_18_1","OKV-02_long5_13_1","OKV-02_long5_14_1","OKV-02_long5_15_1","OKV-02_long5_16_1","OKV-02_long5_17_1","OKV-02_long6_14_1","OKV-02_long6_15_1","OKV-02_long6_16_1","OKV-02_long6_17_1","OKV-02_long6_18_1","OKV-02_long7_13_1","OKV-02_long7_14_1","OKV-02_long7_15_1","OKV-02_long7_16_1","OKV-02_long7_17_1","OKV-02_long7_18_1","OKV-02_long8_13_1","OKV-02_long8_14_1","OKV-02_long8_15_1","OKV-02_long8_16_1","OKV-02_long8_17_1","OKV-02_long9_13_1","OKV-02_long9_14_1","OKV-02_long9_15_1","OKV-02_long9_16_1","OKV-02_long9_17_1","OKV-02_long10_14_1","OKV-02_long10_15_1","OKV-02_long10_16_1","OKV-02_long10_17_1","OKV-02_long10_18_1","OKV-02_1_3_1","OKV-02_long11_13_1","OKV-02_long11_14_1","OKV-02_long11_15_1","OKV-02_long11_16_1","OKV-02_long11_17_1","OKV-02_long11_18_1","OKV-02_long12_13_1","OKV-02_long12_14_1","OKV-02_long12_15_1","OKV-02_long12_16_1","OKV-02_long12_17_1","OKV-02_long12_18_1","OKV-02_long13_14_1","OKV-02_long13_15_1","OKV-02_long13_16_1","OKV-02_long13_17_1","OKV-02_long13_18_1","OKV-02_long15_13_1","OKV-02_long15_14_1","OKV-02_long15_15_1","OKV-02_long15_16_1","OKV-02_long15_17_1","OKV-02_long15_18_1","OKV-02_long16_14_1","OKV-02_long16_15_1","OKV-02_long16_16_1","OKV-02_long16_17_1","OKV-02_long16_18_1","OKV-02_long17_14_1","OKV-02_long17_15_1","OKV-02_long17_16_1","OKV-02_long17_17_1","OKV-02_long17_18_1","OKV-02_long18_13_1","OKV-02_long18_14_1","OKV-02_long18_15_1","OKV-02_long18_16_1","OKV-02_long18_17_1","OKV-02_long18_18_1","OKV-02_long1_20_1","OKV-02_long1_21_1","OKV-02_long1_22_1","OKV-02_long1_23_1","OKV-02_long1_24_1","OKV-02_long3_19_1","OKV-02_long3_20_1","OKV-02_long3_21_1","OKV-02_long3_22_1","OKV-02_long3_23_1","OKV-02_long3_24_1","OKV-02_long4_19_1","OKV-02_long4_20_1","OKV-02_long4_21_1","OKV-02_long4_22_1","OKV-02_long4_23_1","OKV-02_long4_24_1","OKV-02_long5_18_1","OKV-02_long5_19_1","OKV-02_long5_20_1","OKV-02_long5_22_1","OKV-02_long5_23_1","OKV-02_long5_24_1","OKV-02_long6_19_1","OKV-02_long6_20_1","OKV-02_long6_21_1","OKV-02_long6_22_1","OKV-02_long6_23_1","OKV-02_long6_24_1","OKV-02_long7_19_1","OKV-02_long7_20_1","OKV-02_long7_21_1","OKV-02_long7_22_1","OKV-02_long7_23_1","OKV-02_long7_24_1","OKV-02_long8_18_1","OKV-02_long8_19_1","OKV-02_long8_20_1","OKV-02_long8_21_1","OKV-02_long8_22_1","OKV-02_long8_24_1","OKV-02_long9_18_1","OKV-02_long9_19_1","OKV-02_long9_21_1","OKV-02_long9_22_1","OKV-02_long9_23_1","OKV-02_long9_24_1","OKV-02_long10_19_1","OKV-02_long10_20_1","OKV-02_long10_21_1","OKV-02_long10_22_1","OKV-02_long10_23_1","OKV-02_long10_24_1","OKV-02_long11_19_1","OKV-02_long11_20_1","OKV-02_long11_21_1","OKV-02_long11_22_1","OKV-02_long11_23_1","OKV-02_long11_24_1","OKV-02_long12_19_1","OKV-02_long12_20_1","OKV-02_long12_21_1","OKV-02_long12_22_1","OKV-02_long12_23_1","OKV-02_long12_24_1","OKV-02_long13_19_1","OKV-02_long13_20_1","OKV-02_long13_21_1","OKV-02_long13_22_1","OKV-02_long13_23_1","OKV-02_long13_24_1","OKV-02_long15_19_1","OKV-02_long15_20_1","OKV-02_long15_21_1","OKV-02_long15_22_1","OKV-02_long15_23_1","OKV-02_long15_24_1","OKV-02_long16_19_1","OKV-02_long16_20_1","OKV-02_long16_21_1","OKV-02_long16_22_1","OKV-02_long16_23_1","OKV-02_long16_24_1","OKV-02_long17_19_1","OKV-02_long17_20_1","OKV-02_long17_21_1","OKV-02_long17_22_1","OKV-02_long17_23_1","OKV-02_long17_24_1","OKV-02_long18_19_1","OKV-02_long18_20_1","OKV-02_long18_21_1","OKV-02_long18_22_1","OKV-02_long18_23_1","OKV-02_long18_24_1","OKV-02_more_1_1","OKV-02_more_2_1","OKV-02_phrases_2_1","OKV-02_1_1_1","OKV-02_long1_3_1","OKV-02_long1_4_1","OKV-02_long1_6_1","OKV-02_long1_7_1","OKV-02_long1_8_1","OKV-02_long2_2_1","OKV-02_long2_3_1","OKV-02_long2_5_1","OKV-02_long2_6_1","OKV-02_long2_7_1","OKV-02_long2_8_1","OKV-02_long3_1_1","OKV-02_long3_2_1","OKV-02_long3_4_1","OKV-02_long3_5_1","OKV-02_long3_6_1","OKV-02_long3_7_1","OKV-02_long4_1_1","OKV-02_long4_2_1","OKV-02_long4_3_1","OKV-02_long4_4_1","OKV-02_long4_5_1","OKV-02_long4_6_1","OKV-02_long5_1_1","OKV-02_long5_2_1","OKV-02_long5_3_1","OKV-02_long5_4_1","OKV-02_long5_5_1","OKV-02_long5_6_1","OKV-02_long6_1_1","OKV-02_long6_2_1","OKV-02_long6_3_1","OKV-02_long6_4_1","OKV-02_long6_5_1","OKV-02_long6_6_1","OKV-02_long7_1_1","OKV-02_long7_2_1","OKV-02_long7_3_1","OKV-02_long7_4_1","OKV-02_long7_5_1","OKV-02_long7_6_1","OKV-02_long8_1_1","OKV-02_long8_2_1","OKV-02_long8_3_1","OKV-02_long8_4_1","OKV-02_long8_5_1","OKV-02_long8_6_1","OKV-02_long9_1_1","OKV-02_long9_2_1","OKV-02_long9_3_1","OKV-02_long9_4_1","OKV-02_long9_5_1","OKV-02_long9_6_1","OKV-02_long10_1_1","OKV-02_long10_2_1","OKV-02_long10_3_1","OKV-02_long10_4_1","OKV-02_long10_5_1","OKV-02_long10_6_1","OKV-02_long11_1_1","OKV-02_long11_2_1","OKV-02_long11_3_1","OKV-02_long11_4_1","OKV-02_long11_5_1","OKV-02_long11_6_1","OKV-02_long12_1_1","OKV-02_long12_2_1","OKV-02_long12_3_1","OKV-02_long12_4_1","OKV-02_long12_5_1","OKV-02_long12_6_1","OKV-02_long13_1_1","OKV-02_long13_2_1","OKV-02_long13_3_1","OKV-02_long13_4_1","OKV-02_long13_5_1","OKV-02_long13_6_1","OKV-02_long14_9_1","OKV-02_long14_10_1","OKV-02_long14_11_1","OKV-02_long14_12_1","OKV-02_long14_13_1","OKV-02_long14_14_1","OKV-02_long15_1_1","OKV-02_long15_2_1","OKV-02_long15_3_1","OKV-02_long15_4_1","OKV-02_long15_5_1","OKV-02_long15_6_1","OKV-02_long16_1_1","OKV-02_long16_2_1","OKV-02_long16_4_1","OKV-02_long16_5_1","OKV-02_long16_6_1","OKV-02_long16_7_1","OKV-02_long17_2_1","OKV-02_long17_3_1","OKV-02_long17_4_1","OKV-02_long17_5_1","OKV-02_long17_6_1","OKV-02_long17_7_1","OKV-02_long18_1_1","OKV-02_long18_2_1","OKV-02_long18_3_1","OKV-02_long18_4_1","OKV-02_long18_5_1","OKV-02_long18_6_1","OKV-02_long1_9_1","OKV-02_long1_10_1","OKV-02_long1_11_1","OKV-02_long1_12_1","OKV-02_long1_13_1","OKV-02_long2_9_1","OKV-02_long2_10_1","OKV-02_long2_11_1","OKV-02_long2_12_1","OKV-02_long2_13_1","OKV-02_long2_14_1","OKV-02_long2_15_1","OKV-02_long3_8_1","OKV-02_long3_9_1","OKV-02_long3_10_1","OKV-02_long3_11_1","OKV-02_long3_12_1","OKV-02_long3_13_1","OKV-02_long4_7_1","OKV-02_long4_8_1","OKV-02_long4_9_1","OKV-02_long4_11_1","OKV-02_long4_12_1","OKV-02_long4_13_1","OKV-02_long5_7_1","OKV-02_long5_8_1","OKV-02_long5_9_1","OKV-02_long5_10_1","OKV-02_long5_11_1","OKV-02_long5_12_1"],["OKV-02_1_3_1","OKV-02_long11_13_1","OKV-02_long11_14_1","OKV-02_long11_15_1","OKV-02_long11_16_1","OKV-02_long11_17_1","OKV-02_long11_18_1","OKV-02_long12_13_1","OKV-02_long12_14_1","OKV-02_long12_15_1","OKV-02_long12_16_1","OKV-02_long12_17_1","OKV-02_long12_18_1","OKV-02_long13_14_1","OKV-02_long13_15_1","OKV-02_long13_16_1","OKV-02_long13_17_1","OKV-02_long13_18_1","OKV-02_long15_13_1","OKV-02_long15_14_1","OKV-02_long15_15_1","OKV-02_long15_16_1","OKV-02_long15_17_1","OKV-02_long15_18_1","OKV-02_long16_14_1","OKV-02_long16_15_1","OKV-02_long16_16_1","OKV-02_long16_17_1","OKV-02_long16_18_1","OKV-02_long17_14_1","OKV-02_long17_15_1","OKV-02_long17_16_1","OKV-02_long17_17_1","OKV-02_long17_18_1","OKV-02_long18_13_1","OKV-02_long18_14_1","OKV-02_long18_15_1","OKV-02_long18_16_1","OKV-02_long18_17_1","OKV-02_long18_18_1","OKV-02_long1_20_1","OKV-02_long1_21_1","OKV-02_long1_22_1","OKV-02_long1_23_1","OKV-02_long1_24_1","OKV-02_long3_19_1","OKV-02_long3_20_1","OKV-02_long3_21_1","OKV-02_long3_22_1","OKV-02_long3_23_1","OKV-02_long3_24_1","OKV-02_long4_19_1","OKV-02_long4_20_1","OKV-02_long4_21_1","OKV-02_long4_22_1","OKV-02_long4_23_1","OKV-02_long4_24_1","OKV-02_long5_18_1","OKV-02_long5_19_1","OKV-02_long5_20_1","OKV-02_long5_22_1","OKV-02_long5_23_1","OKV-02_long5_24_1","OKV-02_long6_19_1","OKV-02_long6_20_1","OKV-02_long6_21_1","OKV-02_long6_22_1","OKV-02_long6_23_1","OKV-02_long6_24_1","OKV-02_long7_19_1","OKV-02_long7_20_1","OKV-02_long7_21_1","OKV-02_long7_22_1","OKV-02_long7_23_1","OKV-02_long7_24_1","OKV-02_long8_18_1","OKV-02_long8_19_1","OKV-02_long8_20_1","OKV-02_long8_21_1","OKV-02_long8_22_1","OKV-02_long8_24_1","OKV-02_long9_18_1","OKV-02_long9_19_1","OKV-02_long9_21_1","OKV-02_long9_22_1","OKV-02_long9_23_1","OKV-02_long9_24_1","OKV-02_long10_19_1","OKV-02_long10_20_1","OKV-02_long10_21_1","OKV-02_long10_22_1","OKV-02_long10_23_1","OKV-02_long10_24_1","OKV-02_long11_19_1","OKV-02_long11_20_1","OKV-02_long11_21_1","OKV-02_long11_22_1","OKV-02_long11_23_1","OKV-02_long11_24_1","OKV-02_long12_19_1","OKV-02_long12_20_1","OKV-02_long12_21_1","OKV-02_long12_22_1","OKV-02_long12_23_1","OKV-02_long12_24_1","OKV-02_long13_19_1","OKV-02_long13_20_1","OKV-02_long13_21_1","OKV-02_long13_22_1","OKV-02_long13_23_1","OKV-02_long13_24_1","OKV-02_long15_19_1","OKV-02_long15_20_1","OKV-02_long15_21_1","OKV-02_long15_22_1","OKV-02_long15_23_1","OKV-02_long15_24_1","OKV-02_long16_19_1","OKV-02_long16_20_1","OKV-02_long16_21_1","OKV-02_long16_22_1","OKV-02_long16_23_1","OKV-02_long16_24_1","OKV-02_long17_19_1","OKV-02_long17_20_1","OKV-02_long17_21_1","OKV-02_long17_22_1","OKV-02_long17_23_1","OKV-02_long17_24_1","OKV-02_long18_19_1","OKV-02_long18_20_1","OKV-02_long18_21_1","OKV-02_long18_22_1","OKV-02_long18_23_1","OKV-02_long18_24_1","OKV-02_more_1_1","OKV-02_more_2_1","OKV-02_phrases_2_1","OKV-02_1_1_1","OKV-02_long1_3_1","OKV-02_long1_4_1","OKV-02_long1_6_1","OKV-02_long1_7_1","OKV-02_long1_8_1","OKV-02_long2_2_1","OKV-02_long2_3_1","OKV-02_long2_5_1","OKV-02_long2_6_1","OKV-02_long2_7_1","OKV-02_long2_8_1","OKV-02_long3_1_1","OKV-02_long3_2_1","OKV-02_long3_4_1","OKV-02_long3_5_1","OKV-02_long3_6_1","OKV-02_long3_7_1","OKV-02_long4_1_1","OKV-02_long4_2_1","OKV-02_long4_3_1","OKV-02_long4_4_1","OKV-02_long4_5_1","OKV-02_long4_6_1","OKV-02_long5_1_1","OKV-02_long5_2_1","OKV-02_long5_3_1","OKV-02_long5_4_1","OKV-02_long5_5_1","OKV-02_long5_6_1","OKV-02_long6_1_1","OKV-02_long6_2_1","OKV-02_long6_3_1","OKV-02_long6_4_1","OKV-02_long6_5_1","OKV-02_long6_6_1","OKV-02_long7_1_1","OKV-02_long7_2_1","OKV-02_long7_3_1","OKV-02_long7_4_1","OKV-02_long7_5_1","OKV-02_long7_6_1","OKV-02_long8_1_1","OKV-02_long8_2_1","OKV-02_long8_3_1","OKV-02_long8_4_1","OKV-02_long8_5_1","OKV-02_long8_6_1","OKV-02_long9_1_1","OKV-02_long9_2_1","OKV-02_long9_3_1","OKV-02_long9_4_1","OKV-02_long9_5_1","OKV-02_long9_6_1","OKV-02_long10_1_1","OKV-02_long10_2_1","OKV-02_long10_3_1","OKV-02_long10_4_1","OKV-02_long10_5_1","OKV-02_long10_6_1","OKV-02_long11_1_1","OKV-02_long11_2_1","OKV-02_long11_3_1","OKV-02_long11_4_1","OKV-02_long11_5_1","OKV-02_long11_6_1","OKV-02_long12_1_1","OKV-02_long12_2_1","OKV-02_long12_3_1","OKV-02_long12_4_1","OKV-02_long12_5_1","OKV-02_long12_6_1","OKV-02_long13_1_1","OKV-02_long13_2_1","OKV-02_long13_3_1","OKV-02_long13_4_1","OKV-02_long13_5_1","OKV-02_long13_6_1","OKV-02_long14_9_1","OKV-02_long14_10_1","OKV-02_long14_11_1","OKV-02_long14_12_1","OKV-02_long14_13_1","OKV-02_long14_14_1","OKV-02_long15_1_1","OKV-02_long15_2_1","OKV-02_long15_3_1","OKV-02_long15_4_1","OKV-02_long15_5_1","OKV-02_long15_6_1","OKV-02_long16_1_1","OKV-02_long16_2_1","OKV-02_long16_4_1","OKV-02_long16_5_1","OKV-02_long16_6_1","OKV-02_long16_7_1","OKV-02_long17_2_1","OKV-02_long17_3_1","OKV-02_long17_4_1","OKV-02_long17_5_1","OKV-02_long17_6_1","OKV-02_long17_7_1","OKV-02_long18_1_1","OKV-02_long18_2_1","OKV-02_long18_3_1","OKV-02_long18_4_1","OKV-02_long18_5_1","OKV-02_long18_6_1","OKV-02_long1_9_1","OKV-02_long1_10_1","OKV-02_long1_11_1","OKV-02_long1_12_1","OKV-02_long1_13_1","OKV-02_long2_9_1","OKV-02_long2_10_1","OKV-02_long2_11_1","OKV-02_long2_12_1","OKV-02_long2_13_1","OKV-02_long2_14_1","OKV-02_long2_15_1","OKV-02_long3_8_1","OKV-02_long3_9_1","OKV-02_long3_10_1","OKV-02_long3_11_1","OKV-02_long3_12_1","OKV-02_long3_13_1","OKV-02_long4_7_1","OKV-02_long4_8_1","OKV-02_long4_9_1","OKV-02_long4_11_1","OKV-02_long4_12_1","OKV-02_long4_13_1","OKV-02_long5_7_1","OKV-02_long5_8_1","OKV-02_long5_9_1","OKV-02_long5_10_1","OKV-02_long5_11_1","OKV-02_long5_12_1","OKV-02_1_4_1","OKV-02_1_5_1","OKV-02_phrases_1_1","OKV-02_1_2_1","OKV-02_long6_7_1","OKV-02_long6_8_1","OKV-02_long6_9_1","OKV-02_long6_12_1","OKV-02_long6_13_1","OKV-02_long7_7_1","OKV-02_long7_8_1","OKV-02_long7_9_1","OKV-02_long7_10_1","OKV-02_long7_11_1","OKV-02_long7_12_1","OKV-02_long8_7_1","OKV-02_long8_8_1","OKV-02_long8_9_1","OKV-02_long8_10_1","OKV-02_long8_11_1","OKV-02_long8_12_1","OKV-02_long9_7_1","OKV-02_long9_8_1","OKV-02_long9_9_1","OKV-02_long9_10_1","OKV-02_long9_11_1","OKV-02_long9_12_1","OKV-02_long10_7_1","OKV-02_long10_8_1","OKV-02_long10_9_1","OKV-02_long10_10_1","OKV-02_long10_11_1","OKV-02_long10_13_1","OKV-02_long11_7_1","OKV-02_long11_8_1","OKV-02_long11_9_1","OKV-02_long11_10_1","OKV-02_long11_11_1","OKV-02_long11_12_1","OKV-02_long12_7_1","OKV-02_long12_8_1","OKV-02_long12_9_1","OKV-02_long12_10_1","OKV-02_long12_11_1","OKV-02_long12_12_1","OKV-02_long13_7_1","OKV-02_long13_8_1","OKV-02_long13_9_1","OKV-02_long13_10_1","OKV-02_long13_12_1","OKV-02_long13_13_1","OKV-02_long14_15_1","OKV-02_long14_16_1","OKV-02_long14_17_1","OKV-02_long14_18_1","OKV-02_long14_19_1","OKV-02_long14_20_1","OKV-02_long15_7_1","OKV-02_long15_8_1","OKV-02_long15_9_1","OKV-02_long15_10_1","OKV-02_long15_11_1","OKV-02_long15_12_1","OKV-02_long16_8_1","OKV-02_long16_9_1","OKV-02_long16_10_1","OKV-02_long16_11_1","OKV-02_long16_12_1","OKV-02_long16_13_1","OKV-02_long17_8_1","OKV-02_long17_9_1","OKV-02_long17_10_1","OKV-02_long17_11_1","OKV-02_long17_12_1","OKV-02_long17_13_1","OKV-02_long18_7_1","OKV-02_long18_8_1","OKV-02_long18_9_1","OKV-02_long18_10_1","OKV-02_long18_11_1","OKV-02_long18_12_1","OKV-02_long1_14_1","OKV-02_long1_15_1","OKV-02_long1_16_1","OKV-02_long1_17_1","OKV-02_long1_18_1","OKV-02_long1_19_1","OKV-02_long2_16_1","OKV-02_long2_18_1","OKV-02_long2_19_1","OKV-02_long2_20_1","OKV-02_long2_21_1","OKV-02_long2_23_1","OKV-02_long3_14_1","OKV-02_long3_15_1","OKV-02_long3_16_1","OKV-02_long3_17_1","OKV-02_long3_18_1","OKV-02_long4_14_1","OKV-02_long4_15_1","OKV-02_long4_16_1","OKV-02_long4_17_1","OKV-02_long4_18_1","OKV-02_long5_13_1","OKV-02_long5_14_1","OKV-02_long5_15_1","OKV-02_long5_16_1","OKV-02_long5_17_1","OKV-02_long6_14_1","OKV-02_long6_15_1","OKV-02_long6_16_1","OKV-02_long6_17_1","OKV-02_long6_18_1","OKV-02_long7_13_1","OKV-02_long7_14_1","OKV-02_long7_15_1","OKV-02_long7_16_1","OKV-02_long7_17_1","OKV-02_long7_18_1","OKV-02_long8_13_1","OKV-02_long8_14_1","OKV-02_long8_15_1","OKV-02_long8_16_1","OKV-02_long8_17_1","OKV-02_long9_13_1","OKV-02_long9_14_1","OKV-02_long9_15_1","OKV-02_long9_16_1","OKV-02_long9_17_1","OKV-02_long10_14_1","OKV-02_long10_15_1","OKV-02_long10_16_1","OKV-02_long10_17_1","OKV-02_long10_18_1"]],"OKV-03":[["OKV-03_plus_1_1","OKV-03_more_2_1","OKV-03_1_5_1","OKV-03_more_1_1","OKV-03_long1_1_1","OKV-03_long1_2_1","OKV-03_long1_3_1","OKV-03_long1_4_1","OKV-03_long1_5_1","OKV-03_long1_6_1","OKV-03_long2_1_1","OKV-03_long2_3_1","OKV-03_long2_4_1","OKV-03_long2_5_1","OKV-03_long2_6_1","OKV-03_long3_1_1","OKV-03_long3_2_1","OKV-03_long3_3_1","OKV-03_long3_4_1","OKV-03_long3_5_1","OKV-03_long3_6_1","OKV-03_long4_1_1","OKV-03_long4_2_1","OKV-03_long4_3_1","OKV-03_long4_4_1","OKV-03_long4_5_1","OKV-03_long4_6_1","OKV-03_long5_1_1","OKV-03_long5_2_1","OKV-03_long5_3_1","OKV-03_long5_4_1","OKV-03_long5_5_1","OKV-03_long5_6_1","OKV-03_long6_1_1","OKV-03_long6_2_1","OKV-03_long6_3_1","OKV-03_long6_4_1","OKV-03_long6_5_1","OKV-03_long6_6_1","OKV-03_long7_1_1","OKV-03_long7_2_1","OKV-03_long7_3_1","OKV-03_long7_4_1","OKV-03_long7_5_1","OKV-03_long7_6_1","OKV-03_long8_1_1","OKV-03_long8_2_1","OKV-03_long8_3_1","OKV-03_long8_4_1","OKV-03_long8_5_1","OKV-03_long8_6_1","OKV-03_long9_2_1","OKV-03_long9_3_1","OKV-03_long9_4_1","OKV-03_long9_5_1","OKV-03_long9_6_1","OKV-03_long9_7_1","OKV-03_long10_1_1","OKV-03_long10_2_1","OKV-03_long10_3_1","OKV-03_long10_4_1","OKV-03_long10_5_1","OKV-03_long10_6_1","OKV-03_long11_1_1","OKV-03_long11_2_1","OKV-03_long11_3_1","OKV-03_long11_4_1","OKV-03_long11_5_1","OKV-03_long11_6_1","OKV-03_long12_1_1","OKV-03_long12_2_1","OKV-03_long12_3_1","OKV-03_long12_4_1","OKV-03_long12_5_1","OKV-03_long12_6_1","OKV-03_long13_1_1","OKV-03_long13_2_1","OKV-03_long13_3_1","OKV-03_long13_4_1","OKV-03_long13_5_1","OKV-03_long13_6_1","OKV-03_long14_1_1","OKV-03_long14_2_1","OKV-03_long14_3_1","OKV-03_long14_4_1","OKV-03_long14_5_1","OKV-03_long14_6_1","OKV-03_long15_1_1","OKV-03_long15_3_1","OKV-03_long15_4_1","OKV-03_long15_5_1","OKV-03_long15_6_1","OKV-03_long15_7_1","OKV-03_long16_1_1","OKV-03_long16_2_1","OKV-03_long16_3_1","OKV-03_long16_4_1","OKV-03_long16_5_1","OKV-03_long16_6_1","OKV-03_long1_7_1","OKV-03_long1_8_1","OKV-03_long1_10_1","OKV-03_long1_11_1","OKV-03_long1_12_1","OKV-03_long2_7_1","OKV-03_long2_8_1","OKV-03_long2_9_1","OKV-03_long2_10_1","OKV-03_long2_11_1","OKV-03_long3_7_1","OKV-03_long3_8_1","OKV-03_long3_9_1","OKV-03_long3_10_1","OKV-03_long3_11_1","OKV-03_long3_12_1","OKV-03_long4_7_1","OKV-03_long4_8_1","OKV-03_long4_9_1","OKV-03_long4_10_1","OKV-03_long4_11_1","OKV-03_long4_12_1","OKV-03_long5_7_1","OKV-03_long5_8_1","OKV-03_long5_9_1","OKV-03_long5_10_1","OKV-03_long5_11_1","OKV-03_long5_12_1","OKV-03_long6_7_1","OKV-03_long6_8_1","OKV-03_long6_9_1","OKV-03_long6_10_1","OKV-03_long6_11_1","OKV-03_long6_12_1","OKV-03_1_1_1","OKV-03_1_4_1","OKV-03_phrases_1_1","OKV-03_1_3_1","OKV-03_long7_7_1","OKV-03_long7_9_1","OKV-03_long7_10_1","OKV-03_long7_11_1","OKV-03_long7_13_1","OKV-03_long8_7_1","OKV-03_long8_8_1","OKV-03_long8_9_1","OKV-03_long8_10_1","OKV-03_long8_11_1","OKV-03_long8_12_1","OKV-03_long9_8_1","OKV-03_long9_9_1","OKV-03_long9_10_1","OKV-03_long9_11_1","OKV-03_long9_12_1","OKV-03_long9_13_1","OKV-03_long10_7_1","OKV-03_long10_8_1","OKV-03_long10_9_1","OKV-03_long10_10_1","OKV-03_long10_11_1","OKV-03_long10_12_1","OKV-03_long11_7_1","OKV-03_long11_8_1","OKV-03_long11_9_1","OKV-03_long11_10_1","OKV-03_long11_11_1","OKV-03_long12_7_1","OKV-03_long12_8_1","OKV-03_long12_9_1","OKV-03_long12_10_1","OKV-03_long12_11_1","OKV-03_long12_12_1","OKV-03_long13_7_1","OKV-03_long13_9_1","OKV-03_long13_10_1","OKV-03_long13_11_1","OKV-03_long13_12_1","OKV-03_long13_13_1","OKV-03_long14_7_1","OKV-03_long14_8_1","OKV-03_long14_9_1","OKV-03_long14_10_1","OKV-03_long14_11_1","OKV-03_long14_12_1","OKV-03_long15_8_1","OKV-03_long15_9_1","OKV-03_long15_10_1","OKV-03_long15_11_1","OKV-03_long15_12_1","OKV-03_long15_13_1","OKV-03_long16_7_1","OKV-03_long16_8_1","OKV-03_long16_9_1","OKV-03_long16_10_1","OKV-03_long16_11_1","OKV-03_long16_12_1","OKV-03_long1_13_1","OKV-03_long1_15_1","OKV-03_long1_16_1","OKV-03_long1_17_1","OKV-03_long1_18_1","OKV-03_long2_12_1","OKV-03_long2_13_1","OKV-03_long2_15_1","OKV-03_long2_16_1","OKV-03_long2_18_1","OKV-03_long2_19_1","OKV-03_long3_13_1","OKV-03_long3_14_1","OKV-03_long3_15_1","OKV-03_long3_16_1","OKV-03_long3_17_1","OKV-03_long3_18_1","OKV-03_long4_13_1","OKV-03_long4_14_1","OKV-03_long4_15_1","OKV-03_long4_16_1","OKV-03_long4_17_1","OKV-03_long5_13_1","OKV-03_long5_14_1","OKV-03_long5_15_1","OKV-03_long5_16_1","OKV-03_long5_17_1","OKV-03_long5_18_1","OKV-03_long6_13_1","OKV-03_long6_14_1","OKV-03_long6_15_1","OKV-03_long6_16_1","OKV-03_long6_17_1","OKV-03_long6_18_1","OKV-03_long7_14_1","OKV-03_long7_15_1","OKV-03_long7_16_1","OKV-03_long7_17_1","OKV-03_long7_18_1","OKV-03_long8_13_1","OKV-03_long8_15_1","OKV-03_long8_16_1","OKV-03_long8_17_1","OKV-03_long8_18_1","OKV-03_long9_14_1","OKV-03_long9_15_1","OKV-03_long9_16_1","OKV-03_long9_17_1","OKV-03_long9_18_1","OKV-03_long10_13_1","OKV-03_long10_14_1","OKV-03_long10_15_1","OKV-03_long10_16_1","OKV-03_long10_17_1","OKV-03_long10_18_1","OKV-03_long11_12_1","OKV-03_long11_13_1","OKV-03_long11_14_1","OKV-03_long11_15_1","OKV-03_long11_16_1","OKV-03_phrases_2_1","OKV-03_1_2_1","OKV-03_long12_13_1","OKV-03_long12_15_1","OKV-03_long12_16_1","OKV-03_long12_17_1","OKV-03_long12_18_1","OKV-03_long13_14_1","OKV-03_long13_15_1","OKV-03_long13_16_1","OKV-03_long13_17_1","OKV-03_long13_18_1","OKV-03_long14_13_1","OKV-03_long14_14_1","OKV-03_long14_15_1","OKV-03_long14_16_1","OKV-03_long14_17_1","OKV-03_long15_14_1","OKV-03_long15_15_1","OKV-03_long15_16_1","OKV-03_long15_17_1","OKV-03_long15_18_1","OKV-03_long16_13_1","OKV-03_long16_14_1","OKV-03_long16_15_1","OKV-03_long16_16_1","OKV-03_long16_17_1","OKV-03_long16_18_1","OKV-03_long1_19_1","OKV-03_long1_20_1","OKV-03_long1_21_1","OKV-03_long1_22_1","OKV-03_long1_23_1","OKV-03_long1_24_1","OKV-03_long2_20_1","OKV-03_long2_21_1","OKV-03_long2_22_1","OKV-03_long2_23_1","OKV-03_long2_24_1","OKV-03_long3_19_1","OKV-03_long3_20_1","OKV-03_long3_21_1","OKV-03_long3_22_1","OKV-03_long3_23_1","OKV-03_long3_24_1","OKV-03_long4_19_1","OKV-03_long4_20_1","OKV-03_long4_21_1","OKV-03_long4_22_1","OKV-03_long4_23_1","OKV-03_long4_24_1","OKV-03_long5_19_1","OKV-03_long5_20_1","OKV-03_long5_21_1","OKV-03_long5_22_1","OKV-03_long5_23_1","OKV-03_long5_24_1","OKV-03_long6_19_1","OKV-03_long6_20_1","OKV-03_long6_21_1","OKV-03_long6_22_1","OKV-03_long6_23_1","OKV-03_long6_24_1","OKV-03_long7_19_1","OKV-03_long7_20_1","OKV-03_long7_21_1","OKV-03_long7_22_1","OKV-03_long7_23_1","OKV-03_long7_24_1","OKV-03_long8_19_1","OKV-03_long8_20_1","OKV-03_long8_21_1","OKV-03_long8_22_1","OKV-03_long8_23_1","OKV-03_long8_24_1","OKV-03_long9_19_1","OKV-03_long9_20_1","OKV-03_long9_21_1","OKV-03_long9_22_1","OKV-03_long9_23_1","OKV-03_long9_24_1","OKV-03_long10_19_1","OKV-03_long10_20_1","OKV-03_long10_21_1","OKV-03_long10_22_1","OKV-03_long10_23_1","OKV-03_long10_24_1","OKV-03_long11_17_1","OKV-03_long11_18_1","OKV-03_long11_21_1","OKV-03_long11_22_1","OKV-03_long11_23_1","OKV-03_long11_24_1","OKV-03_long12_19_1","OKV-03_long12_20_1","OKV-03_long12_21_1","OKV-03_long12_22_1","OKV-03_long12_23_1","OKV-03_long12_24_1","OKV-03_long13_19_1","OKV-03_long13_20_1","OKV-03_long13_21_1","OKV-03_long13_22_1","OKV-03_long13_23_1","OKV-03_long13_24_1","OKV-03_long14_18_1","OKV-03_long14_19_1","OKV-03_long14_20_1","OKV-03_long14_21_1","OKV-03_long14_22_1","OKV-03_long14_24_1","OKV-03_long15_19_1","OKV-03_long15_20_1","OKV-03_long15_21_1","OKV-03_long15_22_1","OKV-03_long15_23_1","OKV-03_long15_24_1","OKV-03_long16_19_1","OKV-03_long16_20_1","OKV-03_long16_21_1","OKV-03_long16_22_1","OKV-03_long16_23_1","OKV-03_long16_24_1"],["OKV-03_long6_7_1","OKV-03_long6_8_1","OKV-03_long6_9_1","OKV-03_long6_10_1","OKV-03_long6_11_1","OKV-03_long6_12_1","OKV-03_1_1_1","OKV-03_1_4_1","OKV-03_phrases_1_1","OKV-03_1_3_1","OKV-03_long7_7_1","OKV-03_long7_9_1","OKV-03_long7_10_1","OKV-03_long7_11_1","OKV-03_long7_13_1","OKV-03_long8_7_1","OKV-03_long8_8_1","OKV-03_long8_9_1","OKV-03_long8_10_1","OKV-03_long8_11_1","OKV-03_long8_12_1","OKV-03_long9_8_1","OKV-03_long9_9_1","OKV-03_long9_10_1","OKV-03_long9_11_1","OKV-03_long9_12_1","OKV-03_long9_13_1","OKV-03_long10_7_1","OKV-03_long10_8_1","OKV-03_long10_9_1","OKV-03_long10_10_1","OKV-03_long10_11_1","OKV-03_long10_12_1","OKV-03_long11_7_1","OKV-03_long11_8_1","OKV-03_long11_9_1","OKV-03_long11_10_1","OKV-03_long11_11_1","OKV-03_long12_7_1","OKV-03_long12_8_1","OKV-03_long12_9_1","OKV-03_long12_10_1","OKV-03_long12_11_1","OKV-03_long12_12_1","OKV-03_long13_7_1","OKV-03_long13_9_1","OKV-03_long13_10_1","OKV-03_long13_11_1","OKV-03_long13_12_1","OKV-03_long13_13_1","OKV-03_long14_7_1","OKV-03_long14_8_1","OKV-03_long14_9_1","OKV-03_long14_10_1","OKV-03_long14_11_1","OKV-03_long14_12_1","OKV-03_long15_8_1","OKV-03_long15_9_1","OKV-03_long15_10_1","OKV-03_long15_11_1","OKV-03_long15_12_1","OKV-03_long15_13_1","OKV-03_long16_7_1","OKV-03_long16_8_1","OKV-03_long16_9_1","OKV-03_long16_10_1","OKV-03_long16_11_1","OKV-03_long16_12_1","OKV-03_long1_13_1","OKV-03_long1_15_1","OKV-03_long1_16_1","OKV-03_long1_17_1","OKV-03_long1_18_1","OKV-03_long2_12_1","OKV-03_long2_13_1","OKV-03_long2_15_1","OKV-03_long2_16_1","OKV-03_long2_18_1","OKV-03_long2_19_1","OKV-03_long3_13_1","OKV-03_long3_14_1","OKV-03_long3_15_1","OKV-03_long3_16_1","OKV-03_long3_17_1","OKV-03_long3_18_1","OKV-03_long4_13_1","OKV-03_long4_14_1","OKV-03_long4_15_1","OKV-03_long4_16_1","OKV-03_long4_17_1","OKV-03_long5_13_1","OKV-03_long5_14_1","OKV-03_long5_15_1","OKV-03_long5_16_1","OKV-03_long5_17_1","OKV-03_long5_18_1","OKV-03_long6_13_1","OKV-03_long6_14_1","OKV-03_long6_15_1","OKV-03_long6_16_1","OKV-03_long6_17_1","OKV-03_long6_18_1","OKV-03_long7_14_1","OKV-03_long7_15_1","OKV-03_long7_16_1","OKV-03_long7_17_1","OKV-03_long7_18_1","OKV-03_long8_13_1","OKV-03_long8_15_1","OKV-03_long8_16_1","OKV-03_long8_17_1","OKV-03_long8_18_1","OKV-03_long9_14_1","OKV-03_long9_15_1","OKV-03_long9_16_1","OKV-03_long9_17_1","OKV-03_long9_18_1","OKV-03_long10_13_1","OKV-03_long10_14_1","OKV-03_long10_15_1","OKV-03_long10_16_1","OKV-03_long10_17_1","OKV-03_long10_18_1","OKV-03_long11_12_1","OKV-03_long11_13_1","OKV-03_long11_14_1","OKV-03_long11_15_1","OKV-03_long11_16_1","OKV-03_phrases_2_1","OKV-03_1_2_1","OKV-03_long12_13_1","OKV-03_long12_15_1","OKV-03_long12_16_1","OKV-03_long12_17_1","OKV-03_long12_18_1","OKV-03_long13_14_1","OKV-03_long13_15_1","OKV-03_long13_16_1","OKV-03_long13_17_1","OKV-03_long13_18_1","OKV-03_long14_13_1","OKV-03_long14_14_1","OKV-03_long14_15_1","OKV-03_long14_16_1","OKV-03_long14_17_1","OKV-03_long15_14_1","OKV-03_long15_15_1","OKV-03_long15_16_1","OKV-03_long15_17_1","OKV-03_long15_18_1","OKV-03_long16_13_1","OKV-03_long16_14_1","OKV-03_long16_15_1","OKV-03_long16_16_1","OKV-03_long16_17_1","OKV-03_long16_18_1","OKV-03_long1_19_1","OKV-03_long1_20_1","OKV-03_long1_21_1","OKV-03_long1_22_1","OKV-03_long1_23_1","OKV-03_long1_24_1","OKV-03_long2_20_1","OKV-03_long2_21_1","OKV-03_long2_22_1","OKV-03_long2_23_1","OKV-03_long2_24_1","OKV-03_long3_19_1","OKV-03_long3_20_1","OKV-03_long3_21_1","OKV-03_long3_22_1","OKV-03_long3_23_1","OKV-03_long3_24_1","OKV-03_long4_19_1","OKV-03_long4_20_1","OKV-03_long4_21_1","OKV-03_long4_22_1","OKV-03_long4_23_1","OKV-03_long4_24_1","OKV-03_long5_19_1","OKV-03_long5_20_1","OKV-03_long5_21_1","OKV-03_long5_22_1","OKV-03_long5_23_1","OKV-03_long5_24_1","OKV-03_long6_19_1","OKV-03_long6_20_1","OKV-03_long6_21_1","OKV-03_long6_22_1","OKV-03_long6_23_1","OKV-03_long6_24_1","OKV-03_long7_19_1","OKV-03_long7_20_1","OKV-03_long7_21_1","OKV-03_long7_22_1","OKV-03_long7_23_1","OKV-03_long7_24_1","OKV-03_long8_19_1","OKV-03_long8_20_1","OKV-03_long8_21_1","OKV-03_long8_22_1","OKV-03_long8_23_1","OKV-03_long8_24_1","OKV-03_long9_19_1","OKV-03_long9_20_1","OKV-03_long9_21_1","OKV-03_long9_22_1","OKV-03_long9_23_1","OKV-03_long9_24_1","OKV-03_long10_19_1","OKV-03_long10_20_1","OKV-03_long10_21_1","OKV-03_long10_22_1","OKV-03_long10_23_1","OKV-03_long10_24_1","OKV-03_long11_17_1","OKV-03_long11_18_1","OKV-03_long11_21_1","OKV-03_long11_22_1","OKV-03_long11_23_1","OKV-03_long11_24_1","OKV-03_long12_19_1","OKV-03_long12_20_1","OKV-03_long12_21_1","OKV-03_long12_22_1","OKV-03_long12_23_1","OKV-03_long12_24_1","OKV-03_long13_19_1","OKV-03_long13_20_1","OKV-03_long13_21_1","OKV-03_long13_22_1","OKV-03_long13_23_1","OKV-03_long13_24_1","OKV-03_long14_18_1","OKV-03_long14_19_1","OKV-03_long14_20_1","OKV-03_long14_21_1","OKV-03_long14_22_1","OKV-03_long14_24_1","OKV-03_long15_19_1","OKV-03_long15_20_1","OKV-03_long15_21_1","OKV-03_long15_22_1","OKV-03_long15_23_1","OKV-03_long15_24_1","OKV-03_long16_19_1","OKV-03_long16_20_1","OKV-03_long16_21_1","OKV-03_long16_22_1","OKV-03_long16_23_1","OKV-03_long16_24_1","OKV-03_plus_1_1","OKV-03_more_2_1","OKV-03_1_5_1","OKV-03_more_1_1","OKV-03_long1_1_1","OKV-03_long1_2_1","OKV-03_long1_3_1","OKV-03_long1_4_1","OKV-03_long1_5_1","OKV-03_long1_6_1","OKV-03_long2_1_1","OKV-03_long2_3_1","OKV-03_long2_4_1","OKV-03_long2_5_1","OKV-03_long2_6_1","OKV-03_long3_1_1","OKV-03_long3_2_1","OKV-03_long3_3_1","OKV-03_long3_4_1","OKV-03_long3_5_1","OKV-03_long3_6_1","OKV-03_long4_1_1","OKV-03_long4_2_1","OKV-03_long4_3_1","OKV-03_long4_4_1","OKV-03_long4_5_1","OKV-03_long4_6_1","OKV-03_long5_1_1","OKV-03_long5_2_1","OKV-03_long5_3_1","OKV-03_long5_4_1","OKV-03_long5_5_1","OKV-03_long5_6_1","OKV-03_long6_1_1","OKV-03_long6_2_1","OKV-03_long6_3_1","OKV-03_long6_4_1","OKV-03_long6_5_1","OKV-03_long6_6_1","OKV-03_long7_1_1","OKV-03_long7_2_1","OKV-03_long7_3_1","OKV-03_long7_4_1","OKV-03_long7_5_1","OKV-03_long7_6_1","OKV-03_long8_1_1","OKV-03_long8_2_1","OKV-03_long8_3_1","OKV-03_long8_4_1","OKV-03_long8_5_1","OKV-03_long8_6_1","OKV-03_long9_2_1","OKV-03_long9_3_1","OKV-03_long9_4_1","OKV-03_long9_5_1","OKV-03_long9_6_1","OKV-03_long9_7_1","OKV-03_long10_1_1","OKV-03_long10_2_1","OKV-03_long10_3_1","OKV-03_long10_4_1","OKV-03_long10_5_1","OKV-03_long10_6_1","OKV-03_long11_1_1","OKV-03_long11_2_1","OKV-03_long11_3_1","OKV-03_long11_4_1","OKV-03_long11_5_1","OKV-03_long11_6_1","OKV-03_long12_1_1","OKV-03_long12_2_1","OKV-03_long12_3_1","OKV-03_long12_4_1","OKV-03_long12_5_1","OKV-03_long12_6_1","OKV-03_long13_1_1","OKV-03_long13_2_1","OKV-03_long13_3_1","OKV-03_long13_4_1","OKV-03_long13_5_1","OKV-03_long13_6_1","OKV-03_long14_1_1","OKV-03_long14_2_1","OKV-03_long14_3_1","OKV-03_long14_4_1","OKV-03_long14_5_1","OKV-03_long14_6_1","OKV-03_long15_1_1","OKV-03_long15_3_1","OKV-03_long15_4_1","OKV-03_long15_5_1","OKV-03_long15_6_1","OKV-03_long15_7_1","OKV-03_long16_1_1","OKV-03_long16_2_1","OKV-03_long16_3_1","OKV-03_long16_4_1","OKV-03_long16_5_1","OKV-03_long16_6_1","OKV-03_long1_7_1","OKV-03_long1_8_1","OKV-03_long1_10_1","OKV-03_long1_11_1","OKV-03_long1_12_1","OKV-03_long2_7_1","OKV-03_long2_8_1","OKV-03_long2_9_1","OKV-03_long2_10_1","OKV-03_long2_11_1","OKV-03_long3_7_1","OKV-03_long3_8_1","OKV-03_long3_9_1","OKV-03_long3_10_1","OKV-03_long3_11_1","OKV-03_long3_12_1","OKV-03_long4_7_1","OKV-03_long4_8_1","OKV-03_long4_9_1","OKV-03_long4_10_1","OKV-03_long4_11_1","OKV-03_long4_12_1","OKV-03_long5_7_1","OKV-03_long5_8_1","OKV-03_long5_9_1","OKV-03_long5_10_1","OKV-03_long5_11_1","OKV-03_long5_12_1"],["OKV-03_long11_12_1","OKV-03_long11_13_1","OKV-03_long11_14_1","OKV-03_long11_15_1","OKV-03_long11_16_1","OKV-03_phrases_2_1","OKV-03_1_2_1","OKV-03_long12_13_1","OKV-03_long12_15_1","OKV-03_long12_16_1","OKV-03_long12_17_1","OKV-03_long12_18_1","OKV-03_long13_14_1","OKV-03_long13_15_1","OKV-03_long13_16_1","OKV-03_long13_17_1","OKV-03_long13_18_1","OKV-03_long14_13_1","OKV-03_long14_14_1","OKV-03_long14_15_1","OKV-03_long14_16_1","OKV-03_long14_17_1","OKV-03_long15_14_1","OKV-03_long15_15_1","OKV-03_long15_16_1","OKV-03_long15_17_1","OKV-03_long15_18_1","OKV-03_long16_13_1","OKV-03_long16_14_1","OKV-03_long16_15_1","OKV-03_long16_16_1","OKV-03_long16_17_1","OKV-03_long16_18_1","OKV-03_long1_19_1","OKV-03_long1_20_1","OKV-03_long1_21_1","OKV-03_long1_22_1","OKV-03_long1_23_1","OKV-03_long1_24_1","OKV-03_long2_20_1","OKV-03_long2_21_1","OKV-03_long2_22_1","OKV-03_long2_23_1","OKV-03_long2_24_1","OKV-03_long3_19_1","OKV-03_long3_20_1","OKV-03_long3_21_1","OKV-03_long3_22_1","OKV-03_long3_23_1","OKV-03_long3_24_1","OKV-03_long4_19_1","OKV-03_long4_20_1","OKV-03_long4_21_1","OKV-03_long4_22_1","OKV-03_long4_23_1","OKV-03_long4_24_1","OKV-03_long5_19_1","OKV-03_long5_20_1","OKV-03_long5_21_1","OKV-03_long5_22_1","OKV-03_long5_23_1","OKV-03_long5_24_1","OKV-03_long6_19_1","OKV-03_long6_20_1","OKV-03_long6_21_1","OKV-03_long6_22_1","OKV-03_long6_23_1","OKV-03_long6_24_1","OKV-03_long7_19_1","OKV-03_long7_20_1","OKV-03_long7_21_1","OKV-03_long7_22_1","OKV-03_long7_23_1","OKV-03_long7_24_1","OKV-03_long8_19_1","OKV-03_long8_20_1","OKV-03_long8_21_1","OKV-03_long8_22_1","OKV-03_long8_23_1","OKV-03_long8_24_1","OKV-03_long9_19_1","OKV-03_long9_20_1","OKV-03_long9_21_1","OKV-03_long9_22_1","OKV-03_long9_23_1","OKV-03_long9_24_1","OKV-03_long10_19_1","OKV-03_long10_20_1","OKV-03_long10_21_1","OKV-03_long10_22_1","OKV-03_long10_23_1","OKV-03_long10_24_1","OKV-03_long11_17_1","OKV-03_long11_18_1","OKV-03_long11_21_1","OKV-03_long11_22_1","OKV-03_long11_23_1","OKV-03_long11_24_1","OKV-03_long12_19_1","OKV-03_long12_20_1","OKV-03_long12_21_1","OKV-03_long12_22_1","OKV-03_long12_23_1","OKV-03_long12_24_1","OKV-03_long13_19_1","OKV-03_long13_20_1","OKV-03_long13_21_1","OKV-03_long13_22_1","OKV-03_long13_23_1","OKV-03_long13_24_1","OKV-03_long14_18_1","OKV-03_long14_19_1","OKV-03_long14_20_1","OKV-03_long14_21_1","OKV-03_long14_22_1","OKV-03_long14_24_1","OKV-03_long15_19_1","OKV-03_long15_20_1","OKV-03_long15_21_1","OKV-03_long15_22_1","OKV-03_long15_23_1","OKV-03_long15_24_1","OKV-03_long16_19_1","OKV-03_long16_20_1","OKV-03_long16_21_1","OKV-03_long16_22_1","OKV-03_long16_23_1","OKV-03_long16_24_1","OKV-03_plus_1_1","OKV-03_more_2_1","OKV-03_1_5_1","OKV-03_more_1_1","OKV-03_long1_1_1","OKV-03_long1_2_1","OKV-03_long1_3_1","OKV-03_long1_4_1","OKV-03_long1_5_1","OKV-03_long1_6_1","OKV-03_long2_1_1","OKV-03_long2_3_1","OKV-03_long2_4_1","OKV-03_long2_5_1","OKV-03_long2_6_1","OKV-03_long3_1_1","OKV-03_long3_2_1","OKV-03_long3_3_1","OKV-03_long3_4_1","OKV-03_long3_5_1","OKV-03_long3_6_1","OKV-03_long4_1_1","OKV-03_long4_2_1","OKV-03_long4_3_1","OKV-03_long4_4_1","OKV-03_long4_5_1","OKV-03_long4_6_1","OKV-03_long5_1_1","OKV-03_long5_2_1","OKV-03_long5_3_1","OKV-03_long5_4_1","OKV-03_long5_5_1","OKV-03_long5_6_1","OKV-03_long6_1_1","OKV-03_long6_2_1","OKV-03_long6_3_1","OKV-03_long6_4_1","OKV-03_long6_5_1","OKV-03_long6_6_1","OKV-03_long7_1_1","OKV-03_long7_2_1","OKV-03_long7_3_1","OKV-03_long7_4_1","OKV-03_long7_5_1","OKV-03_long7_6_1","OKV-03_long8_1_1","OKV-03_long8_2_1","OKV-03_long8_3_1","OKV-03_long8_4_1","OKV-03_long8_5_1","OKV-03_long8_6_1","OKV-03_long9_2_1","OKV-03_long9_3_1","OKV-03_long9_4_1","OKV-03_long9_5_1","OKV-03_long9_6_1","OKV-03_long9_7_1","OKV-03_long10_1_1","OKV-03_long10_2_1","OKV-03_long10_3_1","OKV-03_long10_4_1","OKV-03_long10_5_1","OKV-03_long10_6_1","OKV-03_long11_1_1","OKV-03_long11_2_1","OKV-03_long11_3_1","OKV-03_long11_4_1","OKV-03_long11_5_1","OKV-03_long11_6_1","OKV-03_long12_1_1","OKV-03_long12_2_1","OKV-03_long12_3_1","OKV-03_long12_4_1","OKV-03_long12_5_1","OKV-03_long12_6_1","OKV-03_long13_1_1","OKV-03_long13_2_1","OKV-03_long13_3_1","OKV-03_long13_4_1","OKV-03_long13_5_1","OKV-03_long13_6_1","OKV-03_long14_1_1","OKV-03_long14_2_1","OKV-03_long14_3_1","OKV-03_long14_4_1","OKV-03_long14_5_1","OKV-03_long14_6_1","OKV-03_long15_1_1","OKV-03_long15_3_1","OKV-03_long15_4_1","OKV-03_long15_5_1","OKV-03_long15_6_1","OKV-03_long15_7_1","OKV-03_long16_1_1","OKV-03_long16_2_1","OKV-03_long16_3_1","OKV-03_long16_4_1","OKV-03_long16_5_1","OKV-03_long16_6_1","OKV-03_long1_7_1","OKV-03_long1_8_1","OKV-03_long1_10_1","OKV-03_long1_11_1","OKV-03_long1_12_1","OKV-03_long2_7_1","OKV-03_long2_8_1","OKV-03_long2_9_1","OKV-03_long2_10_1","OKV-03_long2_11_1","OKV-03_long3_7_1","OKV-03_long3_8_1","OKV-03_long3_9_1","OKV-03_long3_10_1","OKV-03_long3_11_1","OKV-03_long3_12_1","OKV-03_long4_7_1","OKV-03_long4_8_1","OKV-03_long4_9_1","OKV-03_long4_10_1","OKV-03_long4_11_1","OKV-03_long4_12_1","OKV-03_long5_7_1","OKV-03_long5_8_1","OKV-03_long5_9_1","OKV-03_long5_10_1","OKV-03_long5_11_1","OKV-03_long5_12_1","OKV-03_long6_7_1","OKV-03_long6_8_1","OKV-03_long6_9_1","OKV-03_long6_10_1","OKV-03_long6_11_1","OKV-03_long6_12_1","OKV-03_1_1_1","OKV-03_1_4_1","OKV-03_phrases_1_1","OKV-03_1_3_1","OKV-03_long7_7_1","OKV-03_long7_9_1","OKV-03_long7_10_1","OKV-03_long7_11_1","OKV-03_long7_13_1","OKV-03_long8_7_1","OKV-03_long8_8_1","OKV-03_long8_9_1","OKV-03_long8_10_1","OKV-03_long8_11_1","OKV-03_long8_12_1","OKV-03_long9_8_1","OKV-03_long9_9_1","OKV-03_long9_10_1","OKV-03_long9_11_1","OKV-03_long9_12_1","OKV-03_long9_13_1","OKV-03_long10_7_1","OKV-03_long10_8_1","OKV-03_long10_9_1","OKV-03_long10_10_1","OKV-03_long10_11_1","OKV-03_long10_12_1","OKV-03_long11_7_1","OKV-03_long11_8_1","OKV-03_long11_9_1","OKV-03_long11_10_1","OKV-03_long11_11_1","OKV-03_long12_7_1","OKV-03_long12_8_1","OKV-03_long12_9_1","OKV-03_long12_10_1","OKV-03_long12_11_1","OKV-03_long12_12_1","OKV-03_long13_7_1","OKV-03_long13_9_1","OKV-03_long13_10_1","OKV-03_long13_11_1","OKV-03_long13_12_1","OKV-03_long13_13_1","OKV-03_long14_7_1","OKV-03_long14_8_1","OKV-03_long14_9_1","OKV-03_long14_10_1","OKV-03_long14_11_1","OKV-03_long14_12_1","OKV-03_long15_8_1","OKV-03_long15_9_1","OKV-03_long15_10_1","OKV-03_long15_11_1","OKV-03_long15_12_1","OKV-03_long15_13_1","OKV-03_long16_7_1","OKV-03_long16_8_1","OKV-03_long16_9_1","OKV-03_long16_10_1","OKV-03_long16_11_1","OKV-03_long16_12_1","OKV-03_long1_13_1","OKV-03_long1_15_1","OKV-03_long1_16_1","OKV-03_long1_17_1","OKV-03_long1_18_1","OKV-03_long2_12_1","OKV-03_long2_13_1","OKV-03_long2_15_1","OKV-03_long2_16_1","OKV-03_long2_18_1","OKV-03_long2_19_1","OKV-03_long3_13_1","OKV-03_long3_14_1","OKV-03_long3_15_1","OKV-03_long3_16_1","OKV-03_long3_17_1","OKV-03_long3_18_1","OKV-03_long4_13_1","OKV-03_long4_14_1","OKV-03_long4_15_1","OKV-03_long4_16_1","OKV-03_long4_17_1","OKV-03_long5_13_1","OKV-03_long5_14_1","OKV-03_long5_15_1","OKV-03_long5_16_1","OKV-03_long5_17_1","OKV-03_long5_18_1","OKV-03_long6_13_1","OKV-03_long6_14_1","OKV-03_long6_15_1","OKV-03_long6_16_1","OKV-03_long6_17_1","OKV-03_long6_18_1","OKV-03_long7_14_1","OKV-03_long7_15_1","OKV-03_long7_16_1","OKV-03_long7_17_1","OKV-03_long7_18_1","OKV-03_long8_13_1","OKV-03_long8_15_1","OKV-03_long8_16_1","OKV-03_long8_17_1","OKV-03_long8_18_1","OKV-03_long9_14_1","OKV-03_long9_15_1","OKV-03_long9_16_1","OKV-03_long9_17_1","OKV-03_long9_18_1","OKV-03_long10_13_1","OKV-03_long10_14_1","OKV-03_long10_15_1","OKV-03_long10_16_1","OKV-03_long10_17_1","OKV-03_long10_18_1"]],"OKV-05":[["OKV-05_phrases_2_1","OKV-05_long21_26_1","OKV-05_long21_13_1","OKV-05_long21_10_1","OKV-05_more_2_1","OKV-05_long21_11_1","OKV-05_long21_8_1","OKV-05_long27_4_1","OKV-05_long32_3_1","OKV-05_1_5_1","OKV-05_long32_2_1","OKV-05_long21_27_1","OKV-05_long21_15_1","OKV-05_more_1_1","OKV-05_long32_4_1","OKV-05_long21_14_1","OKV-05_long32_6_1","OKV-05_long32_5_1","OKV-05_long32_8_1","OKV-05_1_2_1","OKV-05_long32_9_1","OKV-05_long21_17_1","OKV-05_long21_18_1","OKV-05_long32_11_1","OKV-05_1_1_1","OKV-05_long27_7_1","OKV-05_long21_20_1","OKV-05_long27_6_1","OKV-05_long32_12_1","OKV-05_long21_16_1","OKV-05_long32_13_1","OKV-05_long21_4_1","OKV-05_long27_8_1","OKV-05_long27_5_1","OKV-05_long21_5_1","OKV-05_long21_24_1","OKV-05_long21_6_1","OKV-05_long21_7_1","OKV-05_1_4_1","OKV-05_long27_2_1","OKV-05_long21_25_1","OKV-05_long21_22_1","OKV-05_long21_23_1"],["OKV-05_more_2_1","OKV-05_long21_11_1","OKV-05_long21_8_1","OKV-05_long27_4_1","OKV-05_long32_3_1","OKV-05_1_5_1","OKV-05_long32_2_1","OKV-05_long21_27_1","OKV-05_long21_15_1","OKV-05_more_1_1","OKV-05_long32_4_1","OKV-05_long21_14_1","OKV-05_long32_6_1","OKV-05_long32_5_1","OKV-05_long32_8_1","OKV-05_1_2_1","OKV-05_long32_9_1","OKV-05_long21_17_1","OKV-05_long21_18_1","OKV-05_long32_11_1","OKV-05_1_1_1","OKV-05_long27_7_1","OKV-05_long21_20_1","OKV-05_long27_6_1","OKV-05_long32_12_1","OKV-05_long21_16_1","OKV-05_long32_13_1","OKV-05_long21_4_1","OKV-05_long27_8_1","OKV-05_long27_5_1","OKV-05_long21_5_1","OKV-05_long21_24_1","OKV-05_long21_6_1","OKV-05_long21_7_1","OKV-05_1_4_1","OKV-05_long27_2_1","OKV-05_long21_25_1","OKV-05_long21_22_1","OKV-05_long21_23_1","OKV-05_phrases_2_1","OKV-05_long21_26_1","OKV-05_long21_13_1","OKV-05_long21_10_1"],["OKV-05_1_5_1","OKV-05_long32_2_1","OKV-05_long21_27_1","OKV-05_long21_15_1","OKV-05_more_1_1","OKV-05_long32_4_1","OKV-05_long21_14_1","OKV-05_long32_6_1","OKV-05_long32_5_1","OKV-05_long32_8_1","OKV-05_1_2_1","OKV-05_long32_9_1","OKV-05_long21_17_1","OKV-05_long21_18_1","OKV-05_long32_11_1","OKV-05_1_1_1","OKV-05_long27_7_1","OKV-05_long21_20_1","OKV-05_long27_6_1","OKV-05_long32_12_1","OKV-05_long21_16_1","OKV-05_long32_13_1","OKV-05_long21_4_1","OKV-05_long27_8_1","OKV-05_long27_5_1","OKV-05_long21_5_1","OKV-05_long21_24_1","OKV-05_long21_6_1","OKV-05_long21_7_1","OKV-05_1_4_1","OKV-05_long27_2_1","OKV-05_long21_25_1","OKV-05_long21_22_1","OKV-05_long21_23_1","OKV-05_phrases_2_1","OKV-05_long21_26_1","OKV-05_long21_13_1","OKV-05_long21_10_1","OKV-05_more_2_1","OKV-05_long21_11_1","OKV-05_long21_8_1","OKV-05_long27_4_1","OKV-05_long32_3_1"]],"OKV-06":[["OKV-06_1_3_1","OKV-06_long27_17_1","OKV-06_long32_9_1","OKV-06_long32_8_1","OKV-06_plus_1_1","OKV-06_long21_14_1","OKV-06_long32_6_1","OKV-06_long32_12_1","OKV-06_long21_15_1","OKV-06_phrases_2_1","OKV-06_long32_11_1","OKV-06_long27_10_1","OKV-06_long32_13_1","OKV-06_long21_4_1","OKV-06_more_1_1","OKV-06_long21_5_1","OKV-06_long21_13_1","OKV-06_long27_18_1","OKV-06_1_1_1","OKV-06_long21_6_1","OKV-06_long21_17_1","OKV-06_long21_7_1","OKV-06_long27_11_1","OKV-06_long21_20_1","OKV-06_1_2_1","OKV-06_long32_15_1","OKV-06_long27_13_1","OKV-06_long21_18_1","OKV-06_long21_8_1","OKV-06_1_5_1","OKV-06_long21_10_1","OKV-06_long21_16_1","OKV-06_long32_16_1","OKV-06_phrases_1_1","OKV-06_long21_11_1","OKV-06_long32_2_1","OKV-06_long32_17_1","OKV-06_more_2_1","OKV-06_long32_4_1","OKV-06_long32_18_1","OKV-06_long27_16_1","OKV-06_long32_3_1","OKV-06_1_4_1","OKV-06_long27_12_1","OKV-06_long32_5_1","OKV-06_long27_15_1","OKV-06_long27_14_1"],["OKV-06_plus_1_1","OKV-06_long21_14_1","OKV-06_long32_6_1","OKV-06_long32_12_1","OKV-06_long21_15_1","OKV-06_phrases_2_1","OKV-06_long32_11_1","OKV-06_long27_10_1","OKV-06_long32_13_1","OKV-06_long21_4_1","OKV-06_more_1_1","OKV-06_long21_5_1","OKV-06_long21_13_1","OKV-06_long27_18_1","OKV-06_1_1_1","OKV-06_long21_6_1","OKV-06_long21_17_1","OKV-06_long21_7_1","OKV-06_long27_11_1","OKV-06_long21_20_1","OKV-06_1_2_1","OKV-06_long32_15_1","OKV-06_long27_13_1","OKV-06_long21_18_1","OKV-06_long21_8_1","OKV-06_1_5_1","OKV-06_long21_10_1","OKV-06_long21_16_1","OKV-06_long32_16_1","OKV-06_phrases_1_1","OKV-06_long21_11_1","OKV-06_long32_2_1","OKV-06_long32_17_1","OKV-06_more_2_1","OKV-06_long32_4_1","OKV-06_long32_18_1","OKV-06_long27_16_1","OKV-06_long32_3_1","OKV-06_1_4_1","OKV-06_long27_12_1","OKV-06_long32_5_1","OKV-06_long27_15_1","OKV-06_long27_14_1","OKV-06_1_3_1","OKV-06_long27_17_1","OKV-06_long32_9_1","OKV-06_long32_8_1"],["OKV-06_phrases_2_1","OKV-06_long32_11_1","OKV-06_long27_10_1","OKV-06_long32_13_1","OKV-06_long21_4_1","OKV-06_more_1_1","OKV-06_long21_5_1","OKV-06_long21_13_1","OKV-06_long27_18_1","OKV-06_1_1_1","OKV-06_long21_6_1","OKV-06_long21_17_1","OKV-06_long21_7_1","OKV-06_long27_11_1","OKV-06_long21_20_1","OKV-06_1_2_1","OKV-06_long32_15_1","OKV-06_long27_13_1","OKV-06_long21_18_1","OKV-06_long21_8_1","OKV-06_1_5_1","OKV-06_long21_10_1","OKV-06_long21_16_1","OKV-06_long32_16_1","OKV-06_phrases_1_1","OKV-06_long21_11_1","OKV-06_long32_2_1","OKV-06_long32_17_1","OKV-06_more_2_1","OKV-06_long32_4_1","OKV-06_long32_18_1","OKV-06_long27_16_1","OKV-06_long32_3_1","OKV-06_1_4_1","OKV-06_long27_12_1","OKV-06_long32_5_1","OKV-06_long27_15_1","OKV-06_long27_14_1","OKV-06_1_3_1","OKV-06_long27_17_1","OKV-06_long32_9_1","OKV-06_long32_8_1","OKV-06_plus_1_1","OKV-06_long21_14_1","OKV-06_long32_6_1","OKV-06_long32_12_1","OKV-06_long21_15_1"]],"OKV-07":[["OKV-07_t4_feat2","OKV-07_long21_5_1","OKV-07_long27_22_1","OKV-07_long21_6_1","OKV-07_more_2_1","OKV-07_long21_7_1","OKV-07_long32_16_1","OKV-07_long32_20_1","OKV-07_long32_17_1","OKV-07_long32_18_1","OKV-07_1_5_1","OKV-07_long21_8_1","OKV-07_long21_10_1","OKV-07_long32_21_1","OKV-07_long32_2_1","OKV-07_1_1_1","OKV-07_long21_11_1","OKV-07_long27_24_1","OKV-07_long21_29_1","OKV-07_phrases_2_1","OKV-07_long27_23_1","OKV-07_long32_5_1","OKV-07_long32_4_1","OKV-07_long21_30_1","OKV-07_1_2_1","OKV-07_long32_3_1","OKV-07_long21_31_1","OKV-07_long21_32_1","OKV-07_long32_8_1","OKV-07_phrases_1_1","OKV-07_long21_33_1","OKV-07_long32_6_1","OKV-07_long27_27_1","OKV-07_long32_9_1","OKV-07_long32_11_1","OKV-07_1_3_1","OKV-07_long32_12_1","OKV-07_long27_25_1","OKV-07_long21_35_1","OKV-07_1_4_1","OKV-07_long27_21_1","OKV-07_long27_20_1","OKV-07_long32_15_1","OKV-07_long21_36_1","OKV-07_more_1_1","OKV-07_long27_26_1","OKV-07_long32_13_1","OKV-07_long21_4_1","OKV-07_long21_34_1"],["OKV-07_more_2_1","OKV-07_long21_7_1","OKV-07_long32_16_1","OKV-07_long32_20_1","OKV-07_long32_17_1","OKV-07_long32_18_1","OKV-07_1_5_1","OKV-07_long21_8_1","OKV-07_long21_10_1","OKV-07_long32_21_1","OKV-07_long32_2_1","OKV-07_1_1_1","OKV-07_long21_11_1","OKV-07_long27_24_1","OKV-07_long21_29_1","OKV-07_phrases_2_1","OKV-07_long27_23_1","OKV-07_long32_5_1","OKV-07_long32_4_1","OKV-07_long21_30_1","OKV-07_1_2_1","OKV-07_long32_3_1","OKV-07_long21_31_1","OKV-07_long21_32_1","OKV-07_long32_8_1","OKV-07_phrases_1_1","OKV-07_long21_33_1","OKV-07_long32_6_1","OKV-07_long27_27_1","OKV-07_long32_9_1","OKV-07_long32_11_1","OKV-07_1_3_1","OKV-07_long32_12_1","OKV-07_long27_25_1","OKV-07_long21_35_1","OKV-07_1_4_1","OKV-07_long27_21_1","OKV-07_long27_20_1","OKV-07_long32_15_1","OKV-07_long21_36_1","OKV-07_more_1_1","OKV-07_long27_26_1","OKV-07_long32_13_1","OKV-07_long21_4_1","OKV-07_long21_34_1","OKV-07_t4_feat2","OKV-07_long21_5_1","OKV-07_long27_22_1","OKV-07_long21_6_1"],["OKV-07_1_5_1","OKV-07_long21_8_1","OKV-07_long21_10_1","OKV-07_long32_21_1","OKV-07_long32_2_1","OKV-07_1_1_1","OKV-07_long21_11_1","OKV-07_long27_24_1","OKV-07_long21_29_1","OKV-07_phrases_2_1","OKV-07_long27_23_1","OKV-07_long32_5_1","OKV-07_long32_4_1","OKV-07_long21_30_1","OKV-07_1_2_1","OKV-07_long32_3_1","OKV-07_long21_31_1","OKV-07_long21_32_1","OKV-07_long32_8_1","OKV-07_phrases_1_1","OKV-07_long21_33_1","OKV-07_long32_6_1","OKV-07_long27_27_1","OKV-07_long32_9_1","OKV-07_long32_11_1","OKV-07_1_3_1","OKV-07_long32_12_1","OKV-07_long27_25_1","OKV-07_long21_35_1","OKV-07_1_4_1","OKV-07_long27_21_1","OKV-07_long27_20_1","OKV-07_long32_15_1","OKV-07_long21_36_1","OKV-07_more_1_1","OKV-07_long27_26_1","OKV-07_long32_13_1","OKV-07_long21_4_1","OKV-07_long21_34_1","OKV-07_t4_feat2","OKV-07_long21_5_1","OKV-07_long27_22_1","OKV-07_long21_6_1","OKV-07_more_2_1","OKV-07_long21_7_1","OKV-07_long32_16_1","OKV-07_long32_20_1","OKV-07_long32_17_1","OKV-07_long32_18_1"]],"OKV-08":[["OKV-08_more_1_1","OKV-08_long28_10_1","OKV-08_long21_10_1","OKV-08_long21_8_1","OKV-08_1_3_1","OKV-08_long28_17_1","OKV-08_long21_7_1","OKV-08_long28_16_1","OKV-08_long28_18_1","OKV-08_long28_11_1","OKV-08_1_5_1","OKV-08_long21_11_1","OKV-08_long28_3_1","OKV-08_long32_2_1","OKV-08_1_1_1","OKV-08_long28_4_1","OKV-08_long32_3_1","OKV-08_long28_19_1","OKV-08_long32_4_1","OKV-08_1_2_1","OKV-08_long28_5_1","OKV-08_long32_5_1","OKV-08_long32_6_1","OKV-08_long28_22_1","OKV-08_1_4_1","OKV-08_long28_2_1","OKV-08_long28_20_1","OKV-08_long32_9_1","OKV-08_long32_8_1","OKV-08_phrases_1_1","OKV-08_long28_6_1","OKV-08_long28_8_1","OKV-08_long21_4_1","OKV-08_long28_24_1","OKV-08_long28_7_1","OKV-08_more_2_1","OKV-08_long21_5_1","OKV-08_long28_13_1","OKV-08_long21_6_1","OKV-08_phrases_2_1","OKV-08_long28_26_1","OKV-08_long28_14_1","OKV-08_long28_25_1","OKV-08_long28_9_1"],["OKV-08_1_3_1","OKV-08_long28_17_1","OKV-08_long21_7_1","OKV-08_long28_16_1","OKV-08_long28_18_1","OKV-08_long28_11_1","OKV-08_1_5_1","OKV-08_long21_11_1","OKV-08_long28_3_1","OKV-08_long32_2_1","OKV-08_1_1_1","OKV-08_long28_4_1","OKV-08_long32_3_1","OKV-08_long28_19_1","OKV-08_long32_4_1","OKV-08_1_2_1","OKV-08_long28_5_1","OKV-08_long32_5_1","OKV-08_long32_6_1","OKV-08_long28_22_1","OKV-08_1_4_1","OKV-08_long28_2_1","OKV-08_long28_20_1","OKV-08_long32_9_1","OKV-08_long32_8_1","OKV-08_phrases_1_1","OKV-08_long28_6_1","OKV-08_long28_8_1","OKV-08_long21_4_1","OKV-08_long28_24_1","OKV-08_long28_7_1","OKV-08_more_2_1","OKV-08_long21_5_1","OKV-08_long28_13_1","OKV-08_long21_6_1","OKV-08_phrases_2_1","OKV-08_long28_26_1","OKV-08_long28_14_1","OKV-08_long28_25_1","OKV-08_long28_9_1","OKV-08_more_1_1","OKV-08_long28_10_1","OKV-08_long21_10_1","OKV-08_long21_8_1"],["OKV-08_1_5_1","OKV-08_long21_11_1","OKV-08_long28_3_1","OKV-08_long32_2_1","OKV-08_1_1_1","OKV-08_long28_4_1","OKV-08_long32_3_1","OKV-08_long28_19_1","OKV-08_long32_4_1","OKV-08_1_2_1","OKV-08_long28_5_1","OKV-08_long32_5_1","OKV-08_long32_6_1","OKV-08_long28_22_1","OKV-08_1_4_1","OKV-08_long28_2_1","OKV-08_long28_20_1","OKV-08_long32_9_1","OKV-08_long32_8_1","OKV-08_phrases_1_1","OKV-08_long28_6_1","OKV-08_long28_8_1","OKV-08_long21_4_1","OKV-08_long28_24_1","OKV-08_long28_7_1","OKV-08_more_2_1","OKV-08_long21_5_1","OKV-08_long28_13_1","OKV-08_long21_6_1","OKV-08_phrases_2_1","OKV-08_long28_26_1","OKV-08_long28_14_1","OKV-08_long28_25_1","OKV-08_long28_9_1","OKV-08_more_1_1","OKV-08_long28_10_1","OKV-08_long21_10_1","OKV-08_long21_8_1","OKV-08_1_3_1","OKV-08_long28_17_1","OKV-08_long21_7_1","OKV-08_long28_16_1","OKV-08_long28_18_1","OKV-08_long28_11_1"]],"OKV-09":[["OKV-09_more_1_1","OKV-09_long28_41_1","OKV-09_long32_5_1","OKV-09_long32_6_1","OKV-09_1_3_1","OKV-09_long28_7_1","OKV-09_long28_30_1","OKV-09_long28_29_1","OKV-09_long32_9_1","OKV-09_1_5_1","OKV-09_long32_8_1","OKV-09_long28_31_1","OKV-09_long28_8_1","OKV-09_long21_4_1","OKV-09_1_1_1","OKV-09_long28_9_1","OKV-09_long28_32_1","OKV-09_long28_10_1","OKV-09_more_2_1","OKV-09_long28_28_1","OKV-09_long21_5_1","OKV-09_long28_11_1","OKV-09_long28_33_1","OKV-09_long21_7_1","OKV-09_phrases_2_1","OKV-09_long28_35_1","OKV-09_long28_34_1","OKV-09_long28_36_1","OKV-09_phrases_1_1","OKV-09_long21_8_1","OKV-09_long28_3_1","OKV-09_long21_10_1","OKV-09_1_2_1","OKV-09_long28_4_1","OKV-09_long21_6_1","OKV-09_long28_38_1","OKV-09_long28_5_1","OKV-09_long21_11_1","OKV-09_1_4_1","OKV-09_long32_2_1","OKV-09_long28_39_1","OKV-09_long32_3_1","OKV-09_t4_feat2","OKV-09_long32_4_1","OKV-09_long28_6_1","OKV-09_long28_40_1","OKV-09_long28_2_1"],["OKV-09_1_3_1","OKV-09_long28_7_1","OKV-09_long28_30_1","OKV-09_long28_29_1","OKV-09_long32_9_1","OKV-09_1_5_1","OKV-09_long32_8_1","OKV-09_long28_31_1","OKV-09_long28_8_1","OKV-09_long21_4_1","OKV-09_1_1_1","OKV-09_long28_9_1","OKV-09_long28_32_1","OKV-09_long28_10_1","OKV-09_more_2_1","OKV-09_long28_28_1","OKV-09_long21_5_1","OKV-09_long28_11_1","OKV-09_long28_33_1","OKV-09_long21_7_1","OKV-09_phrases_2_1","OKV-09_long28_35_1","OKV-09_long28_34_1","OKV-09_long28_36_1","OKV-09_phrases_1_1","OKV-09_long21_8_1","OKV-09_long28_3_1","OKV-09_long21_10_1","OKV-09_1_2_1","OKV-09_long28_4_1","OKV-09_long21_6_1","OKV-09_long28_38_1","OKV-09_long28_5_1","OKV-09_long21_11_1","OKV-09_1_4_1","OKV-09_long32_2_1","OKV-09_long28_39_1","OKV-09_long32_3_1","OKV-09_t4_feat2","OKV-09_long32_4_1","OKV-09_long28_6_1","OKV-09_long28_40_1","OKV-09_long28_2_1","OKV-09_more_1_1","OKV-09_long28_41_1","OKV-09_long32_5_1","OKV-09_long32_6_1"],["OKV-09_1_5_1","OKV-09_long32_8_1","OKV-09_long28_31_1","OKV-09_long28_8_1","OKV-09_long21_4_1","OKV-09_1_1_1","OKV-09_long28_9_1","OKV-09_long28_32_1","OKV-09_long28_10_1","OKV-09_more_2_1","OKV-09_long28_28_1","OKV-09_long21_5_1","OKV-09_long28_11_1","OKV-09_long28_33_1","OKV-09_long21_7_1","OKV-09_phrases_2_1","OKV-09_long28_35_1","OKV-09_long28_34_1","OKV-09_long28_36_1","OKV-09_phrases_1_1","OKV-09_long21_8_1","OKV-09_long28_3_1","OKV-09_long21_10_1","OKV-09_1_2_1","OKV-09_long28_4_1","OKV-09_long21_6_1","OKV-09_long28_38_1","OKV-09_long28_5_1","OKV-09_long21_11_1","OKV-09_1_4_1","OKV-09_long32_2_1","OKV-09_long28_39_1","OKV-09_long32_3_1","OKV-09_t4_feat2","OKV-09_long32_4_1","OKV-09_long28_6_1","OKV-09_long28_40_1","OKV-09_long28_2_1","OKV-09_more_1_1","OKV-09_long28_41_1","OKV-09_long32_5_1","OKV-09_long32_6_1","OKV-09_1_3_1","OKV-09_long28_7_1","OKV-09_long28_30_1","OKV-09_long28_29_1","OKV-09_long32_9_1"]],"OKV-10":[["OKV-10_more_1_1","OKV-10_long27_30_1","OKV-10_long21_11_1","OKV-10_long21_23_1","OKV-10_long27_31_1","OKV-10_1_3_1","OKV-10_long32_2_1","OKV-10_long21_24_1","OKV-10_long27_32_1","OKV-10_long32_3_1","OKV-10_1_5_1","OKV-10_long21_10_1","OKV-10_long32_4_1","OKV-10_long21_25_1","OKV-10_1_2_1","OKV-10_long32_6_1","OKV-10_long32_5_1","OKV-10_long21_27_1","OKV-10_long27_33_1","OKV-10_long21_13_1","OKV-10_1_4_1","OKV-10_long21_26_1","OKV-10_long21_14_1","OKV-10_long32_9_1","OKV-10_long32_8_1","OKV-10_phrases_2_1","OKV-10_long21_22_1","OKV-10_long32_12_1","OKV-10_long32_11_1","OKV-10_long27_34_1","OKV-10_long21_15_1","OKV-10_phrases_1_1","OKV-10_long21_4_1","OKV-10_long32_13_1","OKV-10_long21_16_1","OKV-10_long21_6_1","OKV-10_more_2_1","OKV-10_long21_17_1","OKV-10_long21_7_1","OKV-10_long27_29_1","OKV-10_long21_20_1","OKV-10_1_1_1","OKV-10_long21_5_1","OKV-10_long21_18_1","OKV-10_long27_35_1","OKV-10_long21_8_1"],["OKV-10_1_3_1","OKV-10_long32_2_1","OKV-10_long21_24_1","OKV-10_long27_32_1","OKV-10_long32_3_1","OKV-10_1_5_1","OKV-10_long21_10_1","OKV-10_long32_4_1","OKV-10_long21_25_1","OKV-10_1_2_1","OKV-10_long32_6_1","OKV-10_long32_5_1","OKV-10_long21_27_1","OKV-10_long27_33_1","OKV-10_long21_13_1","OKV-10_1_4_1","OKV-10_long21_26_1","OKV-10_long21_14_1","OKV-10_long32_9_1","OKV-10_long32_8_1","OKV-10_phrases_2_1","OKV-10_long21_22_1","OKV-10_long32_12_1","OKV-10_long32_11_1","OKV-10_long27_34_1","OKV-10_long21_15_1","OKV-10_phrases_1_1","OKV-10_long21_4_1","OKV-10_long32_13_1","OKV-10_long21_16_1","OKV-10_long21_6_1","OKV-10_more_2_1","OKV-10_long21_17_1","OKV-10_long21_7_1","OKV-10_long27_29_1","OKV-10_long21_20_1","OKV-10_1_1_1","OKV-10_long21_5_1","OKV-10_long21_18_1","OKV-10_long27_35_1","OKV-10_long21_8_1","OKV-10_more_1_1","OKV-10_long27_30_1","OKV-10_long21_11_1","OKV-10_long21_23_1","OKV-10_long27_31_1"],["OKV-10_1_5_1","OKV-10_long21_10_1","OKV-10_long32_4_1","OKV-10_long21_25_1","OKV-10_1_2_1","OKV-10_long32_6_1","OKV-10_long32_5_1","OKV-10_long21_27_1","OKV-10_long27_33_1","OKV-10_long21_13_1","OKV-10_1_4_1","OKV-10_long21_26_1","OKV-10_long21_14_1","OKV-10_long32_9_1","OKV-10_long32_8_1","OKV-10_phrases_2_1","OKV-10_long21_22_1","OKV-10_long32_12_1","OKV-10_long32_11_1","OKV-10_long27_34_1","OKV-10_long21_15_1","OKV-10_phrases_1_1","OKV-10_long21_4_1","OKV-10_long32_13_1","OKV-10_long21_16_1","OKV-10_long21_6_1","OKV-10_more_2_1","OKV-10_long21_17_1","OKV-10_long21_7_1","OKV-10_long27_29_1","OKV-10_long21_20_1","OKV-10_1_1_1","OKV-10_long21_5_1","OKV-10_long21_18_1","OKV-10_long27_35_1","OKV-10_long21_8_1","OKV-10_more_1_1","OKV-10_long27_30_1","OKV-10_long21_11_1","OKV-10_long21_23_1","OKV-10_long27_31_1","OKV-10_1_3_1","OKV-10_long32_2_1","OKV-10_long21_24_1","OKV-10_long27_32_1","OKV-10_long32_3_1"]],"OKV-11":[["OKV-11_more_1_1","OKV-11_long32_8_1","OKV-11_long32_9_1","OKV-11_long32_16_1","OKV-11_1_2_1","OKV-11_long32_17_1","OKV-11_long32_18_1","OKV-11_long27_45_1","OKV-11_long32_20_1","OKV-11_long32_11_1","OKV-11_1_3_1","OKV-11_long32_12_1","OKV-11_long21_4_1","OKV-11_long27_38_1","OKV-11_long32_13_1","OKV-11_phrases_1_1","OKV-11_long32_21_1","OKV-11_long21_5_1","OKV-11_long27_39_1","OKV-11_phrases_2_1","OKV-11_long21_29_1","OKV-11_long21_8_1","OKV-11_long21_30_1","OKV-11_long21_7_1","OKV-11_1_4_1","OKV-11_long21_6_1","OKV-11_long21_31_1","OKV-11_long27_40_1","OKV-11_long21_10_1","OKV-11_plus_1_1","OKV-11_long21_32_1","OKV-11_long21_11_1","OKV-11_long27_42_1","OKV-11_long32_2_1","OKV-11_long21_35_1","OKV-11_1_5_1","OKV-11_long21_34_1","OKV-11_long32_4_1","OKV-11_long21_36_1","OKV-11_1_1_1","OKV-11_long32_3_1","OKV-11_long21_33_1","OKV-11_long32_6_1","OKV-11_long27_41_1","OKV-11_more_2_1","OKV-11_long32_5_1","OKV-11_long32_15_1","OKV-11_long27_44_1","OKV-11_long27_43_1"],["OKV-11_1_2_1","OKV-11_long32_17_1","OKV-11_long32_18_1","OKV-11_long27_45_1","OKV-11_long32_20_1","OKV-11_long32_11_1","OKV-11_1_3_1","OKV-11_long32_12_1","OKV-11_long21_4_1","OKV-11_long27_38_1","OKV-11_long32_13_1","OKV-11_phrases_1_1","OKV-11_long32_21_1","OKV-11_long21_5_1","OKV-11_long27_39_1","OKV-11_phrases_2_1","OKV-11_long21_29_1","OKV-11_long21_8_1","OKV-11_long21_30_1","OKV-11_long21_7_1","OKV-11_1_4_1","OKV-11_long21_6_1","OKV-11_long21_31_1","OKV-11_long27_40_1","OKV-11_long21_10_1","OKV-11_plus_1_1","OKV-11_long21_32_1","OKV-11_long21_11_1","OKV-11_long27_42_1","OKV-11_long32_2_1","OKV-11_long21_35_1","OKV-11_1_5_1","OKV-11_long21_34_1","OKV-11_long32_4_1","OKV-11_long21_36_1","OKV-11_1_1_1","OKV-11_long32_3_1","OKV-11_long21_33_1","OKV-11_long32_6_1","OKV-11_long27_41_1","OKV-11_more_2_1","OKV-11_long32_5_1","OKV-11_long32_15_1","OKV-11_long27_44_1","OKV-11_long27_43_1","OKV-11_more_1_1","OKV-11_long32_8_1","OKV-11_long32_9_1","OKV-11_long32_16_1"],["OKV-11_1_3_1","OKV-11_long32_12_1","OKV-11_long21_4_1","OKV-11_long27_38_1","OKV-11_long32_13_1","OKV-11_phrases_1_1","OKV-11_long32_21_1","OKV-11_long21_5_1","OKV-11_long27_39_1","OKV-11_phrases_2_1","OKV-11_long21_29_1","OKV-11_long21_8_1","OKV-11_long21_30_1","OKV-11_long21_7_1","OKV-11_1_4_1","OKV-11_long21_6_1","OKV-11_long21_31_1","OKV-11_long27_40_1","OKV-11_long21_10_1","OKV-11_plus_1_1","OKV-11_long21_32_1","OKV-11_long21_11_1","OKV-11_long27_42_1","OKV-11_long32_2_1","OKV-11_long21_35_1","OKV-11_1_5_1","OKV-11_long21_34_1","OKV-11_long32_4_1","OKV-11_long21_36_1","OKV-11_1_1_1","OKV-11_long32_3_1","OKV-11_long21_33_1","OKV-11_long32_6_1","OKV-11_long27_41_1","OKV-11_more_2_1","OKV-11_long32_5_1","OKV-11_long32_15_1","OKV-11_long27_44_1","OKV-11_long27_43_1","OKV-11_more_1_1","OKV-11_long32_8_1","OKV-11_long32_9_1","OKV-11_long32_16_1","OKV-11_1_2_1","OKV-11_long32_17_1","OKV-11_long32_18_1","OKV-11_long27_45_1","OKV-11_long32_20_1","OKV-11_long32_11_1"]],"OKV-12":[["OKV-12_more_1_1","OKV-12_1_5_1","OKV-12_phrases_2_1","OKV-12_1_1_1","OKV-12_long1_1_1","OKV-12_long1_2_1","OKV-12_long1_3_1","OKV-12_long1_4_1","OKV-12_long1_5_1","OKV-12_long1_6_1","OKV-12_long2_1_1","OKV-12_long2_2_1","OKV-12_long2_3_1","OKV-12_long2_4_1","OKV-12_long2_5_1","OKV-12_long2_6_1","OKV-12_long3_1_1","OKV-12_long3_2_1","OKV-12_long3_3_1","OKV-12_long3_4_1","OKV-12_long3_5_1","OKV-12_long3_6_1","OKV-12_long4_1_1","OKV-12_long4_2_1","OKV-12_long4_3_1","OKV-12_long4_4_1","OKV-12_long4_5_1","OKV-12_long4_6_1","OKV-12_long5_1_1","OKV-12_long5_2_1","OKV-12_long5_3_1","OKV-12_long5_4_1","OKV-12_long5_5_1","OKV-12_long5_6_1","OKV-12_long6_1_1","OKV-12_long6_2_1","OKV-12_long6_3_1","OKV-12_long6_4_1","OKV-12_long6_5_1","OKV-12_long7_1_1","OKV-12_long7_2_1","OKV-12_long7_3_1","OKV-12_long7_4_1","OKV-12_long7_5_1","OKV-12_long7_6_1","OKV-12_long8_1_1","OKV-12_long8_2_1","OKV-12_long8_3_1","OKV-12_long8_4_1","OKV-12_long8_5_1","OKV-12_long8_6_1","OKV-12_long9_1_1","OKV-12_long9_2_1","OKV-12_long9_3_1","OKV-12_long9_4_1","OKV-12_long9_5_1","OKV-12_long9_6_1","OKV-12_long10_1_1","OKV-12_long10_2_1","OKV-12_long10_3_1","OKV-12_long10_4_1","OKV-12_long10_5_1","OKV-12_long10_6_1","OKV-12_long11_2_1","OKV-12_long11_3_1","OKV-12_long11_4_1","OKV-12_long11_5_1","OKV-12_long11_6_1","OKV-12_long11_7_1","OKV-12_long12_1_1","OKV-12_long12_2_1","OKV-12_long12_3_1","OKV-12_long12_4_1","OKV-12_long12_5_1","OKV-12_long12_7_1","OKV-12_long13_1_1","OKV-12_long13_2_1","OKV-12_long13_4_1","OKV-12_long13_5_1","OKV-12_long13_6_1","OKV-12_long13_7_1","OKV-12_long14_1_1","OKV-12_long14_3_1","OKV-12_long14_4_1","OKV-12_long14_5_1","OKV-12_long14_6_1","OKV-12_long14_7_1","OKV-12_long15_2_1","OKV-12_long15_3_1","OKV-12_long15_4_1","OKV-12_long15_5_1","OKV-12_long15_6_1","OKV-12_long15_7_1","OKV-12_long16_1_1","OKV-12_long16_2_1","OKV-12_long16_3_1","OKV-12_long16_4_1","OKV-12_long16_5_1","OKV-12_long16_6_1","OKV-12_long17_1_1","OKV-12_long17_2_1","OKV-12_long17_3_1","OKV-12_long17_4_1","OKV-12_long17_5_1","OKV-12_long17_6_1","OKV-12_long18_1_1","OKV-12_long18_3_1","OKV-12_long18_4_1","OKV-12_long18_5_1","OKV-12_long18_6_1","OKV-12_long1_7_1","OKV-12_long1_8_1","OKV-12_long1_9_1","OKV-12_long1_10_1","OKV-12_long1_13_1","OKV-12_long2_7_1","OKV-12_long2_8_1","OKV-12_long2_9_1","OKV-12_long2_10_1","OKV-12_long2_11_1","OKV-12_long2_12_1","OKV-12_long3_7_1","OKV-12_long3_8_1","OKV-12_long3_9_1","OKV-12_long3_10_1","OKV-12_long3_11_1","OKV-12_long3_12_1","OKV-12_long4_7_1","OKV-12_long4_8_1","OKV-12_long4_9_1","OKV-12_long4_10_1","OKV-12_long4_11_1","OKV-12_long4_12_1","OKV-12_long5_7_1","OKV-12_long5_9_1","OKV-12_long5_10_1","OKV-12_long5_11_1","OKV-12_long5_12_1","OKV-12_long5_13_1","OKV-12_long6_7_1","OKV-12_long6_8_1","OKV-12_long6_9_1","OKV-12_long6_10_1","OKV-12_long6_12_1","OKV-12_1_3_1","OKV-12_1_4_1","OKV-12_phrases_1_1","OKV-12_1_2_1","OKV-12_long7_7_1","OKV-12_long7_8_1","OKV-12_long7_9_1","OKV-12_long7_10_1","OKV-12_long7_11_1","OKV-12_long7_12_1","OKV-12_long8_7_1","OKV-12_long8_8_1","OKV-12_long8_9_1","OKV-12_long8_10_1","OKV-12_long8_11_1","OKV-12_long8_12_1","OKV-12_long9_7_1","OKV-12_long9_8_1","OKV-12_long9_9_1","OKV-12_long9_10_1","OKV-12_long9_11_1","OKV-12_long9_12_1","OKV-12_long10_7_1","OKV-12_long10_8_1","OKV-12_long10_9_1","OKV-12_long10_10_1","OKV-12_long10_11_1","OKV-12_long10_12_1","OKV-12_long11_8_1","OKV-12_long11_9_1","OKV-12_long11_10_1","OKV-12_long11_11_1","OKV-12_long11_12_1","OKV-12_long12_8_1","OKV-12_long12_9_1","OKV-12_long12_10_1","OKV-12_long12_11_1","OKV-12_long12_12_1","OKV-12_long12_13_1","OKV-12_long13_8_1","OKV-12_long13_9_1","OKV-12_long13_10_1","OKV-12_long13_11_1","OKV-12_long13_12_1","OKV-12_long14_8_1","OKV-12_long14_9_1","OKV-12_long14_10_1","OKV-12_long14_11_1","OKV-12_long14_12_1","OKV-12_long14_13_1","OKV-12_long15_8_1","OKV-12_long15_9_1","OKV-12_long15_10_1","OKV-12_long15_11_1","OKV-12_long15_13_1","OKV-12_long16_7_1","OKV-12_long16_8_1","OKV-12_long16_9_1","OKV-12_long16_10_1","OKV-12_long16_11_1","OKV-12_long16_12_1","OKV-12_long17_7_1","OKV-12_long17_8_1","OKV-12_long17_9_1","OKV-12_long17_10_1","OKV-12_long17_11_1","OKV-12_long17_12_1","OKV-12_long18_8_1","OKV-12_long18_9_1","OKV-12_long18_10_1","OKV-12_long18_11_1","OKV-12_long18_13_1","OKV-12_long1_14_1","OKV-12_long1_15_1","OKV-12_long1_16_1","OKV-12_long1_17_1","OKV-12_long1_18_1","OKV-12_long2_13_1","OKV-12_long2_14_1","OKV-12_long2_15_1","OKV-12_long2_16_1","OKV-12_long2_17_1","OKV-12_long2_18_1","OKV-12_long3_13_1","OKV-12_long3_14_1","OKV-12_long3_15_1","OKV-12_long3_16_1","OKV-12_long3_17_1","OKV-12_long3_18_1","OKV-12_long4_13_1","OKV-12_long4_14_1","OKV-12_long4_15_1","OKV-12_long4_16_1","OKV-12_long4_17_1","OKV-12_long5_14_1","OKV-12_long5_15_1","OKV-12_long5_16_1","OKV-12_long5_17_1","OKV-12_long5_18_1","OKV-12_long6_13_1","OKV-12_long6_15_1","OKV-12_long6_16_1","OKV-12_long6_17_1","OKV-12_long6_18_1","OKV-12_long6_19_1","OKV-12_long7_14_1","OKV-12_long7_15_1","OKV-12_long7_16_1","OKV-12_long7_17_1","OKV-12_long7_18_1","OKV-12_long8_13_1","OKV-12_long8_14_1","OKV-12_long8_15_1","OKV-12_long8_16_1","OKV-12_long8_17_1","OKV-12_long8_18_1","OKV-12_long9_13_1","OKV-12_long9_14_1","OKV-12_long9_15_1","OKV-12_long9_16_1","OKV-12_long9_17_1","OKV-12_long9_18_1","OKV-12_long10_13_1","OKV-12_long10_14_1","OKV-12_long10_15_1","OKV-12_long10_16_1","OKV-12_long10_17_1","OKV-12_long10_18_1","OKV-12_long11_14_1","OKV-12_long11_15_1","OKV-12_long11_16_1","OKV-12_long11_17_1","OKV-12_long11_18_1","OKV-12_long12_14_1","OKV-12_long12_15_1","OKV-12_long12_16_1","OKV-12_long12_17_1","OKV-12_long12_18_1","OKV-12_more_2_1","OKV-12_long13_13_1","OKV-12_long13_14_1","OKV-12_long13_15_1","OKV-12_long13_16_1","OKV-12_long13_17_1","OKV-12_long14_14_1","OKV-12_long14_15_1","OKV-12_long14_16_1","OKV-12_long14_17_1","OKV-12_long14_18_1","OKV-12_long15_14_1","OKV-12_long15_15_1","OKV-12_long15_16_1","OKV-12_long15_17_1","OKV-12_long15_18_1","OKV-12_long16_13_1","OKV-12_long16_14_1","OKV-12_long16_15_1","OKV-12_long16_16_1","OKV-12_long16_17_1","OKV-12_long16_18_1","OKV-12_long17_13_1","OKV-12_long17_14_1","OKV-12_long17_15_1","OKV-12_long17_16_1","OKV-12_long17_17_1","OKV-12_long17_18_1","OKV-12_long18_14_1","OKV-12_long18_16_1","OKV-12_long18_17_1","OKV-12_long18_18_1","OKV-12_long18_19_1","OKV-12_long1_19_1","OKV-12_long1_20_1","OKV-12_long1_21_1","OKV-12_long1_22_1","OKV-12_long1_23_1","OKV-12_long1_24_1","OKV-12_long2_19_1","OKV-12_long2_20_1","OKV-12_long2_21_1","OKV-12_long2_22_1","OKV-12_long2_23_1","OKV-12_long2_24_1","OKV-12_long3_19_1","OKV-12_long3_20_1","OKV-12_long3_21_1","OKV-12_long3_22_1","OKV-12_long3_23_1","OKV-12_long3_24_1","OKV-12_long4_18_1","OKV-12_long4_19_1","OKV-12_long4_20_1","OKV-12_long4_22_1","OKV-12_long4_23_1","OKV-12_long4_24_1","OKV-12_long5_19_1","OKV-12_long5_20_1","OKV-12_long5_21_1","OKV-12_long5_22_1","OKV-12_long5_23_1","OKV-12_long5_24_1","OKV-12_long6_20_1","OKV-12_long6_21_1","OKV-12_long6_22_1","OKV-12_long6_23_1","OKV-12_long6_24_1","OKV-12_long7_19_1","OKV-12_long7_20_1","OKV-12_long7_21_1","OKV-12_long7_22_1","OKV-12_long7_23_1","OKV-12_long7_24_1","OKV-12_long8_19_1","OKV-12_long8_20_1","OKV-12_long8_21_1","OKV-12_long8_22_1","OKV-12_long8_23_1","OKV-12_long8_24_1","OKV-12_long9_19_1","OKV-12_long9_20_1","OKV-12_long9_21_1","OKV-12_long9_22_1","OKV-12_long9_23_1","OKV-12_long9_24_1","OKV-12_long10_19_1","OKV-12_long10_20_1","OKV-12_long10_21_1","OKV-12_long10_22_1","OKV-12_long10_23_1","OKV-12_long10_24_1","OKV-12_long11_19_1","OKV-12_long11_20_1","OKV-12_long11_21_1","OKV-12_long11_22_1","OKV-12_long11_23_1","OKV-12_long11_24_1","OKV-12_long12_19_1","OKV-12_long12_20_1","OKV-12_long12_21_1","OKV-12_long12_22_1","OKV-12_long12_23_1","OKV-12_long12_24_1","OKV-12_long13_19_1","OKV-12_long13_20_1","OKV-12_long13_21_1","OKV-12_long13_22_1","OKV-12_long13_23_1","OKV-12_long13_24_1","OKV-12_long14_19_1","OKV-12_long14_20_1","OKV-12_long14_21_1","OKV-12_long14_22_1","OKV-12_long14_23_1","OKV-12_long14_24_1","OKV-12_long15_19_1","OKV-12_long15_20_1","OKV-12_long15_21_1","OKV-12_long15_22_1","OKV-12_long15_23_1","OKV-12_long15_24_1","OKV-12_long16_19_1","OKV-12_long16_20_1","OKV-12_long16_21_1","OKV-12_long16_22_1","OKV-12_long16_23_1","OKV-12_long16_24_1","OKV-12_long17_19_1","OKV-12_long17_20_1","OKV-12_long17_21_1","OKV-12_long17_22_1","OKV-12_long17_23_1","OKV-12_long17_24_1","OKV-12_long18_20_1","OKV-12_long18_21_1","OKV-12_long18_22_1","OKV-12_long18_23_1","OKV-12_long18_24_1"],["OKV-12_1_3_1","OKV-12_1_4_1","OKV-12_phrases_1_1","OKV-12_1_2_1","OKV-12_long7_7_1","OKV-12_long7_8_1","OKV-12_long7_9_1","OKV-12_long7_10_1","OKV-12_long7_11_1","OKV-12_long7_12_1","OKV-12_long8_7_1","OKV-12_long8_8_1","OKV-12_long8_9_1","OKV-12_long8_10_1","OKV-12_long8_11_1","OKV-12_long8_12_1","OKV-12_long9_7_1","OKV-12_long9_8_1","OKV-12_long9_9_1","OKV-12_long9_10_1","OKV-12_long9_11_1","OKV-12_long9_12_1","OKV-12_long10_7_1","OKV-12_long10_8_1","OKV-12_long10_9_1","OKV-12_long10_10_1","OKV-12_long10_11_1","OKV-12_long10_12_1","OKV-12_long11_8_1","OKV-12_long11_9_1","OKV-12_long11_10_1","OKV-12_long11_11_1","OKV-12_long11_12_1","OKV-12_long12_8_1","OKV-12_long12_9_1","OKV-12_long12_10_1","OKV-12_long12_11_1","OKV-12_long12_12_1","OKV-12_long12_13_1","OKV-12_long13_8_1","OKV-12_long13_9_1","OKV-12_long13_10_1","OKV-12_long13_11_1","OKV-12_long13_12_1","OKV-12_long14_8_1","OKV-12_long14_9_1","OKV-12_long14_10_1","OKV-12_long14_11_1","OKV-12_long14_12_1","OKV-12_long14_13_1","OKV-12_long15_8_1","OKV-12_long15_9_1","OKV-12_long15_10_1","OKV-12_long15_11_1","OKV-12_long15_13_1","OKV-12_long16_7_1","OKV-12_long16_8_1","OKV-12_long16_9_1","OKV-12_long16_10_1","OKV-12_long16_11_1","OKV-12_long16_12_1","OKV-12_long17_7_1","OKV-12_long17_8_1","OKV-12_long17_9_1","OKV-12_long17_10_1","OKV-12_long17_11_1","OKV-12_long17_12_1","OKV-12_long18_8_1","OKV-12_long18_9_1","OKV-12_long18_10_1","OKV-12_long18_11_1","OKV-12_long18_13_1","OKV-12_long1_14_1","OKV-12_long1_15_1","OKV-12_long1_16_1","OKV-12_long1_17_1","OKV-12_long1_18_1","OKV-12_long2_13_1","OKV-12_long2_14_1","OKV-12_long2_15_1","OKV-12_long2_16_1","OKV-12_long2_17_1","OKV-12_long2_18_1","OKV-12_long3_13_1","OKV-12_long3_14_1","OKV-12_long3_15_1","OKV-12_long3_16_1","OKV-12_long3_17_1","OKV-12_long3_18_1","OKV-12_long4_13_1","OKV-12_long4_14_1","OKV-12_long4_15_1","OKV-12_long4_16_1","OKV-12_long4_17_1","OKV-12_long5_14_1","OKV-12_long5_15_1","OKV-12_long5_16_1","OKV-12_long5_17_1","OKV-12_long5_18_1","OKV-12_long6_13_1","OKV-12_long6_15_1","OKV-12_long6_16_1","OKV-12_long6_17_1","OKV-12_long6_18_1","OKV-12_long6_19_1","OKV-12_long7_14_1","OKV-12_long7_15_1","OKV-12_long7_16_1","OKV-12_long7_17_1","OKV-12_long7_18_1","OKV-12_long8_13_1","OKV-12_long8_14_1","OKV-12_long8_15_1","OKV-12_long8_16_1","OKV-12_long8_17_1","OKV-12_long8_18_1","OKV-12_long9_13_1","OKV-12_long9_14_1","OKV-12_long9_15_1","OKV-12_long9_16_1","OKV-12_long9_17_1","OKV-12_long9_18_1","OKV-12_long10_13_1","OKV-12_long10_14_1","OKV-12_long10_15_1","OKV-12_long10_16_1","OKV-12_long10_17_1","OKV-12_long10_18_1","OKV-12_long11_14_1","OKV-12_long11_15_1","OKV-12_long11_16_1","OKV-12_long11_17_1","OKV-12_long11_18_1","OKV-12_long12_14_1","OKV-12_long12_15_1","OKV-12_long12_16_1","OKV-12_long12_17_1","OKV-12_long12_18_1","OKV-12_more_2_1","OKV-12_long13_13_1","OKV-12_long13_14_1","OKV-12_long13_15_1","OKV-12_long13_16_1","OKV-12_long13_17_1","OKV-12_long14_14_1","OKV-12_long14_15_1","OKV-12_long14_16_1","OKV-12_long14_17_1","OKV-12_long14_18_1","OKV-12_long15_14_1","OKV-12_long15_15_1","OKV-12_long15_16_1","OKV-12_long15_17_1","OKV-12_long15_18_1","OKV-12_long16_13_1","OKV-12_long16_14_1","OKV-12_long16_15_1","OKV-12_long16_16_1","OKV-12_long16_17_1","OKV-12_long16_18_1","OKV-12_long17_13_1","OKV-12_long17_14_1","OKV-12_long17_15_1","OKV-12_long17_16_1","OKV-12_long17_17_1","OKV-12_long17_18_1","OKV-12_long18_14_1","OKV-12_long18_16_1","OKV-12_long18_17_1","OKV-12_long18_18_1","OKV-12_long18_19_1","OKV-12_long1_19_1","OKV-12_long1_20_1","OKV-12_long1_21_1","OKV-12_long1_22_1","OKV-12_long1_23_1","OKV-12_long1_24_1","OKV-12_long2_19_1","OKV-12_long2_20_1","OKV-12_long2_21_1","OKV-12_long2_22_1","OKV-12_long2_23_1","OKV-12_long2_24_1","OKV-12_long3_19_1","OKV-12_long3_20_1","OKV-12_long3_21_1","OKV-12_long3_22_1","OKV-12_long3_23_1","OKV-12_long3_24_1","OKV-12_long4_18_1","OKV-12_long4_19_1","OKV-12_long4_20_1","OKV-12_long4_22_1","OKV-12_long4_23_1","OKV-12_long4_24_1","OKV-12_long5_19_1","OKV-12_long5_20_1","OKV-12_long5_21_1","OKV-12_long5_22_1","OKV-12_long5_23_1","OKV-12_long5_24_1","OKV-12_long6_20_1","OKV-12_long6_21_1","OKV-12_long6_22_1","OKV-12_long6_23_1","OKV-12_long6_24_1","OKV-12_long7_19_1","OKV-12_long7_20_1","OKV-12_long7_21_1","OKV-12_long7_22_1","OKV-12_long7_23_1","OKV-12_long7_24_1","OKV-12_long8_19_1","OKV-12_long8_20_1","OKV-12_long8_21_1","OKV-12_long8_22_1","OKV-12_long8_23_1","OKV-12_long8_24_1","OKV-12_long9_19_1","OKV-12_long9_20_1","OKV-12_long9_21_1","OKV-12_long9_22_1","OKV-12_long9_23_1","OKV-12_long9_24_1","OKV-12_long10_19_1","OKV-12_long10_20_1","OKV-12_long10_21_1","OKV-12_long10_22_1","OKV-12_long10_23_1","OKV-12_long10_24_1","OKV-12_long11_19_1","OKV-12_long11_20_1","OKV-12_long11_21_1","OKV-12_long11_22_1","OKV-12_long11_23_1","OKV-12_long11_24_1","OKV-12_long12_19_1","OKV-12_long12_20_1","OKV-12_long12_21_1","OKV-12_long12_22_1","OKV-12_long12_23_1","OKV-12_long12_24_1","OKV-12_long13_19_1","OKV-12_long13_20_1","OKV-12_long13_21_1","OKV-12_long13_22_1","OKV-12_long13_23_1","OKV-12_long13_24_1","OKV-12_long14_19_1","OKV-12_long14_20_1","OKV-12_long14_21_1","OKV-12_long14_22_1","OKV-12_long14_23_1","OKV-12_long14_24_1","OKV-12_long15_19_1","OKV-12_long15_20_1","OKV-12_long15_21_1","OKV-12_long15_22_1","OKV-12_long15_23_1","OKV-12_long15_24_1","OKV-12_long16_19_1","OKV-12_long16_20_1","OKV-12_long16_21_1","OKV-12_long16_22_1","OKV-12_long16_23_1","OKV-12_long16_24_1","OKV-12_long17_19_1","OKV-12_long17_20_1","OKV-12_long17_21_1","OKV-12_long17_22_1","OKV-12_long17_23_1","OKV-12_long17_24_1","OKV-12_long18_20_1","OKV-12_long18_21_1","OKV-12_long18_22_1","OKV-12_long18_23_1","OKV-12_long18_24_1","OKV-12_more_1_1","OKV-12_1_5_1","OKV-12_phrases_2_1","OKV-12_1_1_1","OKV-12_long1_1_1","OKV-12_long1_2_1","OKV-12_long1_3_1","OKV-12_long1_4_1","OKV-12_long1_5_1","OKV-12_long1_6_1","OKV-12_long2_1_1","OKV-12_long2_2_1","OKV-12_long2_3_1","OKV-12_long2_4_1","OKV-12_long2_5_1","OKV-12_long2_6_1","OKV-12_long3_1_1","OKV-12_long3_2_1","OKV-12_long3_3_1","OKV-12_long3_4_1","OKV-12_long3_5_1","OKV-12_long3_6_1","OKV-12_long4_1_1","OKV-12_long4_2_1","OKV-12_long4_3_1","OKV-12_long4_4_1","OKV-12_long4_5_1","OKV-12_long4_6_1","OKV-12_long5_1_1","OKV-12_long5_2_1","OKV-12_long5_3_1","OKV-12_long5_4_1","OKV-12_long5_5_1","OKV-12_long5_6_1","OKV-12_long6_1_1","OKV-12_long6_2_1","OKV-12_long6_3_1","OKV-12_long6_4_1","OKV-12_long6_5_1","OKV-12_long7_1_1","OKV-12_long7_2_1","OKV-12_long7_3_1","OKV-12_long7_4_1","OKV-12_long7_5_1","OKV-12_long7_6_1","OKV-12_long8_1_1","OKV-12_long8_2_1","OKV-12_long8_3_1","OKV-12_long8_4_1","OKV-12_long8_5_1","OKV-12_long8_6_1","OKV-12_long9_1_1","OKV-12_long9_2_1","OKV-12_long9_3_1","OKV-12_long9_4_1","OKV-12_long9_5_1","OKV-12_long9_6_1","OKV-12_long10_1_1","OKV-12_long10_2_1","OKV-12_long10_3_1","OKV-12_long10_4_1","OKV-12_long10_5_1","OKV-12_long10_6_1","OKV-12_long11_2_1","OKV-12_long11_3_1","OKV-12_long11_4_1","OKV-12_long11_5_1","OKV-12_long11_6_1","OKV-12_long11_7_1","OKV-12_long12_1_1","OKV-12_long12_2_1","OKV-12_long12_3_1","OKV-12_long12_4_1","OKV-12_long12_5_1","OKV-12_long12_7_1","OKV-12_long13_1_1","OKV-12_long13_2_1","OKV-12_long13_4_1","OKV-12_long13_5_1","OKV-12_long13_6_1","OKV-12_long13_7_1","OKV-12_long14_1_1","OKV-12_long14_3_1","OKV-12_long14_4_1","OKV-12_long14_5_1","OKV-12_long14_6_1","OKV-12_long14_7_1","OKV-12_long15_2_1","OKV-12_long15_3_1","OKV-12_long15_4_1","OKV-12_long15_5_1","OKV-12_long15_6_1","OKV-12_long15_7_1","OKV-12_long16_1_1","OKV-12_long16_2_1","OKV-12_long16_3_1","OKV-12_long16_4_1","OKV-12_long16_5_1","OKV-12_long16_6_1","OKV-12_long17_1_1","OKV-12_long17_2_1","OKV-12_long17_3_1","OKV-12_long17_4_1","OKV-12_long17_5_1","OKV-12_long17_6_1","OKV-12_long18_1_1","OKV-12_long18_3_1","OKV-12_long18_4_1","OKV-12_long18_5_1","OKV-12_long18_6_1","OKV-12_long1_7_1","OKV-12_long1_8_1","OKV-12_long1_9_1","OKV-12_long1_10_1","OKV-12_long1_13_1","OKV-12_long2_7_1","OKV-12_long2_8_1","OKV-12_long2_9_1","OKV-12_long2_10_1","OKV-12_long2_11_1","OKV-12_long2_12_1","OKV-12_long3_7_1","OKV-12_long3_8_1","OKV-12_long3_9_1","OKV-12_long3_10_1","OKV-12_long3_11_1","OKV-12_long3_12_1","OKV-12_long4_7_1","OKV-12_long4_8_1","OKV-12_long4_9_1","OKV-12_long4_10_1","OKV-12_long4_11_1","OKV-12_long4_12_1","OKV-12_long5_7_1","OKV-12_long5_9_1","OKV-12_long5_10_1","OKV-12_long5_11_1","OKV-12_long5_12_1","OKV-12_long5_13_1","OKV-12_long6_7_1","OKV-12_long6_8_1","OKV-12_long6_9_1","OKV-12_long6_10_1","OKV-12_long6_12_1"],["OKV-12_more_2_1","OKV-12_long13_13_1","OKV-12_long13_14_1","OKV-12_long13_15_1","OKV-12_long13_16_1","OKV-12_long13_17_1","OKV-12_long14_14_1","OKV-12_long14_15_1","OKV-12_long14_16_1","OKV-12_long14_17_1","OKV-12_long14_18_1","OKV-12_long15_14_1","OKV-12_long15_15_1","OKV-12_long15_16_1","OKV-12_long15_17_1","OKV-12_long15_18_1","OKV-12_long16_13_1","OKV-12_long16_14_1","OKV-12_long16_15_1","OKV-12_long16_16_1","OKV-12_long16_17_1","OKV-12_long16_18_1","OKV-12_long17_13_1","OKV-12_long17_14_1","OKV-12_long17_15_1","OKV-12_long17_16_1","OKV-12_long17_17_1","OKV-12_long17_18_1","OKV-12_long18_14_1","OKV-12_long18_16_1","OKV-12_long18_17_1","OKV-12_long18_18_1","OKV-12_long18_19_1","OKV-12_long1_19_1","OKV-12_long1_20_1","OKV-12_long1_21_1","OKV-12_long1_22_1","OKV-12_long1_23_1","OKV-12_long1_24_1","OKV-12_long2_19_1","OKV-12_long2_20_1","OKV-12_long2_21_1","OKV-12_long2_22_1","OKV-12_long2_23_1","OKV-12_long2_24_1","OKV-12_long3_19_1","OKV-12_long3_20_1","OKV-12_long3_21_1","OKV-12_long3_22_1","OKV-12_long3_23_1","OKV-12_long3_24_1","OKV-12_long4_18_1","OKV-12_long4_19_1","OKV-12_long4_20_1","OKV-12_long4_22_1","OKV-12_long4_23_1","OKV-12_long4_24_1","OKV-12_long5_19_1","OKV-12_long5_20_1","OKV-12_long5_21_1","OKV-12_long5_22_1","OKV-12_long5_23_1","OKV-12_long5_24_1","OKV-12_long6_20_1","OKV-12_long6_21_1","OKV-12_long6_22_1","OKV-12_long6_23_1","OKV-12_long6_24_1","OKV-12_long7_19_1","OKV-12_long7_20_1","OKV-12_long7_21_1","OKV-12_long7_22_1","OKV-12_long7_23_1","OKV-12_long7_24_1","OKV-12_long8_19_1","OKV-12_long8_20_1","OKV-12_long8_21_1","OKV-12_long8_22_1","OKV-12_long8_23_1","OKV-12_long8_24_1","OKV-12_long9_19_1","OKV-12_long9_20_1","OKV-12_long9_21_1","OKV-12_long9_22_1","OKV-12_long9_23_1","OKV-12_long9_24_1","OKV-12_long10_19_1","OKV-12_long10_20_1","OKV-12_long10_21_1","OKV-12_long10_22_1","OKV-12_long10_23_1","OKV-12_long10_24_1","OKV-12_long11_19_1","OKV-12_long11_20_1","OKV-12_long11_21_1","OKV-12_long11_22_1","OKV-12_long11_23_1","OKV-12_long11_24_1","OKV-12_long12_19_1","OKV-12_long12_20_1","OKV-12_long12_21_1","OKV-12_long12_22_1","OKV-12_long12_23_1","OKV-12_long12_24_1","OKV-12_long13_19_1","OKV-12_long13_20_1","OKV-12_long13_21_1","OKV-12_long13_22_1","OKV-12_long13_23_1","OKV-12_long13_24_1","OKV-12_long14_19_1","OKV-12_long14_20_1","OKV-12_long14_21_1","OKV-12_long14_22_1","OKV-12_long14_23_1","OKV-12_long14_24_1","OKV-12_long15_19_1","OKV-12_long15_20_1","OKV-12_long15_21_1","OKV-12_long15_22_1","OKV-12_long15_23_1","OKV-12_long15_24_1","OKV-12_long16_19_1","OKV-12_long16_20_1","OKV-12_long16_21_1","OKV-12_long16_22_1","OKV-12_long16_23_1","OKV-12_long16_24_1","OKV-12_long17_19_1","OKV-12_long17_20_1","OKV-12_long17_21_1","OKV-12_long17_22_1","OKV-12_long17_23_1","OKV-12_long17_24_1","OKV-12_long18_20_1","OKV-12_long18_21_1","OKV-12_long18_22_1","OKV-12_long18_23_1","OKV-12_long18_24_1","OKV-12_more_1_1","OKV-12_1_5_1","OKV-12_phrases_2_1","OKV-12_1_1_1","OKV-12_long1_1_1","OKV-12_long1_2_1","OKV-12_long1_3_1","OKV-12_long1_4_1","OKV-12_long1_5_1","OKV-12_long1_6_1","OKV-12_long2_1_1","OKV-12_long2_2_1","OKV-12_long2_3_1","OKV-12_long2_4_1","OKV-12_long2_5_1","OKV-12_long2_6_1","OKV-12_long3_1_1","OKV-12_long3_2_1","OKV-12_long3_3_1","OKV-12_long3_4_1","OKV-12_long3_5_1","OKV-12_long3_6_1","OKV-12_long4_1_1","OKV-12_long4_2_1","OKV-12_long4_3_1","OKV-12_long4_4_1","OKV-12_long4_5_1","OKV-12_long4_6_1","OKV-12_long5_1_1","OKV-12_long5_2_1","OKV-12_long5_3_1","OKV-12_long5_4_1","OKV-12_long5_5_1","OKV-12_long5_6_1","OKV-12_long6_1_1","OKV-12_long6_2_1","OKV-12_long6_3_1","OKV-12_long6_4_1","OKV-12_long6_5_1","OKV-12_long7_1_1","OKV-12_long7_2_1","OKV-12_long7_3_1","OKV-12_long7_4_1","OKV-12_long7_5_1","OKV-12_long7_6_1","OKV-12_long8_1_1","OKV-12_long8_2_1","OKV-12_long8_3_1","OKV-12_long8_4_1","OKV-12_long8_5_1","OKV-12_long8_6_1","OKV-12_long9_1_1","OKV-12_long9_2_1","OKV-12_long9_3_1","OKV-12_long9_4_1","OKV-12_long9_5_1","OKV-12_long9_6_1","OKV-12_long10_1_1","OKV-12_long10_2_1","OKV-12_long10_3_1","OKV-12_long10_4_1","OKV-12_long10_5_1","OKV-12_long10_6_1","OKV-12_long11_2_1","OKV-12_long11_3_1","OKV-12_long11_4_1","OKV-12_long11_5_1","OKV-12_long11_6_1","OKV-12_long11_7_1","OKV-12_long12_1_1","OKV-12_long12_2_1","OKV-12_long12_3_1","OKV-12_long12_4_1","OKV-12_long12_5_1","OKV-12_long12_7_1","OKV-12_long13_1_1","OKV-12_long13_2_1","OKV-12_long13_4_1","OKV-12_long13_5_1","OKV-12_long13_6_1","OKV-12_long13_7_1","OKV-12_long14_1_1","OKV-12_long14_3_1","OKV-12_long14_4_1","OKV-12_long14_5_1","OKV-12_long14_6_1","OKV-12_long14_7_1","OKV-12_long15_2_1","OKV-12_long15_3_1","OKV-12_long15_4_1","OKV-12_long15_5_1","OKV-12_long15_6_1","OKV-12_long15_7_1","OKV-12_long16_1_1","OKV-12_long16_2_1","OKV-12_long16_3_1","OKV-12_long16_4_1","OKV-12_long16_5_1","OKV-12_long16_6_1","OKV-12_long17_1_1","OKV-12_long17_2_1","OKV-12_long17_3_1","OKV-12_long17_4_1","OKV-12_long17_5_1","OKV-12_long17_6_1","OKV-12_long18_1_1","OKV-12_long18_3_1","OKV-12_long18_4_1","OKV-12_long18_5_1","OKV-12_long18_6_1","OKV-12_long1_7_1","OKV-12_long1_8_1","OKV-12_long1_9_1","OKV-12_long1_10_1","OKV-12_long1_13_1","OKV-12_long2_7_1","OKV-12_long2_8_1","OKV-12_long2_9_1","OKV-12_long2_10_1","OKV-12_long2_11_1","OKV-12_long2_12_1","OKV-12_long3_7_1","OKV-12_long3_8_1","OKV-12_long3_9_1","OKV-12_long3_10_1","OKV-12_long3_11_1","OKV-12_long3_12_1","OKV-12_long4_7_1","OKV-12_long4_8_1","OKV-12_long4_9_1","OKV-12_long4_10_1","OKV-12_long4_11_1","OKV-12_long4_12_1","OKV-12_long5_7_1","OKV-12_long5_9_1","OKV-12_long5_10_1","OKV-12_long5_11_1","OKV-12_long5_12_1","OKV-12_long5_13_1","OKV-12_long6_7_1","OKV-12_long6_8_1","OKV-12_long6_9_1","OKV-12_long6_10_1","OKV-12_long6_12_1","OKV-12_1_3_1","OKV-12_1_4_1","OKV-12_phrases_1_1","OKV-12_1_2_1","OKV-12_long7_7_1","OKV-12_long7_8_1","OKV-12_long7_9_1","OKV-12_long7_10_1","OKV-12_long7_11_1","OKV-12_long7_12_1","OKV-12_long8_7_1","OKV-12_long8_8_1","OKV-12_long8_9_1","OKV-12_long8_10_1","OKV-12_long8_11_1","OKV-12_long8_12_1","OKV-12_long9_7_1","OKV-12_long9_8_1","OKV-12_long9_9_1","OKV-12_long9_10_1","OKV-12_long9_11_1","OKV-12_long9_12_1","OKV-12_long10_7_1","OKV-12_long10_8_1","OKV-12_long10_9_1","OKV-12_long10_10_1","OKV-12_long10_11_1","OKV-12_long10_12_1","OKV-12_long11_8_1","OKV-12_long11_9_1","OKV-12_long11_10_1","OKV-12_long11_11_1","OKV-12_long11_12_1","OKV-12_long12_8_1","OKV-12_long12_9_1","OKV-12_long12_10_1","OKV-12_long12_11_1","OKV-12_long12_12_1","OKV-12_long12_13_1","OKV-12_long13_8_1","OKV-12_long13_9_1","OKV-12_long13_10_1","OKV-12_long13_11_1","OKV-12_long13_12_1","OKV-12_long14_8_1","OKV-12_long14_9_1","OKV-12_long14_10_1","OKV-12_long14_11_1","OKV-12_long14_12_1","OKV-12_long14_13_1","OKV-12_long15_8_1","OKV-12_long15_9_1","OKV-12_long15_10_1","OKV-12_long15_11_1","OKV-12_long15_13_1","OKV-12_long16_7_1","OKV-12_long16_8_1","OKV-12_long16_9_1","OKV-12_long16_10_1","OKV-12_long16_11_1","OKV-12_long16_12_1","OKV-12_long17_7_1","OKV-12_long17_8_1","OKV-12_long17_9_1","OKV-12_long17_10_1","OKV-12_long17_11_1","OKV-12_long17_12_1","OKV-12_long18_8_1","OKV-12_long18_9_1","OKV-12_long18_10_1","OKV-12_long18_11_1","OKV-12_long18_13_1","OKV-12_long1_14_1","OKV-12_long1_15_1","OKV-12_long1_16_1","OKV-12_long1_17_1","OKV-12_long1_18_1","OKV-12_long2_13_1","OKV-12_long2_14_1","OKV-12_long2_15_1","OKV-12_long2_16_1","OKV-12_long2_17_1","OKV-12_long2_18_1","OKV-12_long3_13_1","OKV-12_long3_14_1","OKV-12_long3_15_1","OKV-12_long3_16_1","OKV-12_long3_17_1","OKV-12_long3_18_1","OKV-12_long4_13_1","OKV-12_long4_14_1","OKV-12_long4_15_1","OKV-12_long4_16_1","OKV-12_long4_17_1","OKV-12_long5_14_1","OKV-12_long5_15_1","OKV-12_long5_16_1","OKV-12_long5_17_1","OKV-12_long5_18_1","OKV-12_long6_13_1","OKV-12_long6_15_1","OKV-12_long6_16_1","OKV-12_long6_17_1","OKV-12_long6_18_1","OKV-12_long6_19_1","OKV-12_long7_14_1","OKV-12_long7_15_1","OKV-12_long7_16_1","OKV-12_long7_17_1","OKV-12_long7_18_1","OKV-12_long8_13_1","OKV-12_long8_14_1","OKV-12_long8_15_1","OKV-12_long8_16_1","OKV-12_long8_17_1","OKV-12_long8_18_1","OKV-12_long9_13_1","OKV-12_long9_14_1","OKV-12_long9_15_1","OKV-12_long9_16_1","OKV-12_long9_17_1","OKV-12_long9_18_1","OKV-12_long10_13_1","OKV-12_long10_14_1","OKV-12_long10_15_1","OKV-12_long10_16_1","OKV-12_long10_17_1","OKV-12_long10_18_1","OKV-12_long11_14_1","OKV-12_long11_15_1","OKV-12_long11_16_1","OKV-12_long11_17_1","OKV-12_long11_18_1","OKV-12_long12_14_1","OKV-12_long12_15_1","OKV-12_long12_16_1","OKV-12_long12_17_1","OKV-12_long12_18_1"]],"OKV-13":[["OKV-13_2_5_2","OKV-13_plus_1_2","OKV-13_more_2_2","OKV-13_2_3_2","OKV-13_long1_1_2","OKV-13_long1_2_2","OKV-13_long1_3_2","OKV-13_long1_4_2","OKV-13_long1_5_2","OKV-13_long1_6_2","OKV-13_long2_7_2","OKV-13_long2_9_2","OKV-13_long2_12_2","OKV-13_long2_13_2","OKV-13_long2_15_2","OKV-13_long2_18_2","OKV-13_long2_20_2","OKV-13_long2_21_2","OKV-13_long5_1_2","OKV-13_long5_2_2","OKV-13_long5_3_2","OKV-13_long5_4_2","OKV-13_long5_5_2","OKV-13_long5_6_2","OKV-13_long6_1_2","OKV-13_long6_3_2","OKV-13_long6_4_2","OKV-13_long6_5_2","OKV-13_long6_6_2","OKV-13_long6_7_2","OKV-13_long8_1_2","OKV-13_long8_3_2","OKV-13_long8_4_2","OKV-13_long8_5_2","OKV-13_long8_6_2","OKV-13_long8_7_2","OKV-13_long9_1_2","OKV-13_long9_2_2","OKV-13_long9_4_2","OKV-13_long9_5_2","OKV-13_long9_6_2","OKV-13_long9_7_2","OKV-13_long10_1_2","OKV-13_long10_2_2","OKV-13_long10_3_2","OKV-13_long10_4_2","OKV-13_long10_5_2","OKV-13_long10_6_2","OKV-13_long11_1_2","OKV-13_long11_2_2","OKV-13_long11_3_2","OKV-13_long11_4_2","OKV-13_long11_5_2","OKV-13_long11_6_2","OKV-13_long12_1_2","OKV-13_long12_2_2","OKV-13_long12_3_2","OKV-13_long12_4_2","OKV-13_long12_5_2","OKV-13_long12_6_2","OKV-13_long13_1_2","OKV-13_long13_2_2","OKV-13_long13_3_2","OKV-13_long13_4_2","OKV-13_long13_5_2","OKV-13_long13_6_2","OKV-13_long14_1_2","OKV-13_long14_2_2","OKV-13_long14_3_2","OKV-13_long14_4_2","OKV-13_long14_5_2","OKV-13_long14_6_2","OKV-13_long15_1_2","OKV-13_long15_2_2","OKV-13_long15_3_2","OKV-13_long15_4_2","OKV-13_long15_5_2","OKV-13_long15_6_2","OKV-13_long16_1_2","OKV-13_long16_2_2","OKV-13_long16_3_2","OKV-13_long16_4_2","OKV-13_long16_5_2","OKV-13_long16_6_2","OKV-13_long17_1_2","OKV-13_long17_3_2","OKV-13_long17_4_2","OKV-13_long17_5_2","OKV-13_long17_6_2","OKV-13_long17_7_2","OKV-13_long18_1_2","OKV-13_long18_3_2","OKV-13_long18_4_2","OKV-13_long18_5_2","OKV-13_long18_6_2","OKV-13_long18_7_2","OKV-13_long1_7_2","OKV-13_long1_8_2","OKV-13_long1_9_2","OKV-13_long1_10_2","OKV-13_long1_11_2","OKV-13_long1_12_2","OKV-13_long5_7_2","OKV-13_long5_8_2","OKV-13_long5_9_2","OKV-13_long5_10_2","OKV-13_long5_11_2","OKV-13_long6_8_2","OKV-13_long6_9_2","OKV-13_long6_10_2","OKV-13_long6_11_2","OKV-13_long6_12_2","OKV-13_long8_9_2","OKV-13_long8_10_2","OKV-13_long8_11_2","OKV-13_long8_12_2","OKV-13_long8_13_2","OKV-13_long9_8_2","OKV-13_long9_9_2","OKV-13_long9_10_2","OKV-13_long9_11_2","OKV-13_long9_12_2","OKV-13_long9_13_2","OKV-13_long10_7_2","OKV-13_long10_9_2","OKV-13_long10_10_2","OKV-13_long10_11_2","OKV-13_long10_12_2","OKV-13_long10_13_2","OKV-13_long11_7_2","OKV-13_long11_8_2","OKV-13_long11_9_2","OKV-13_long11_10_2","OKV-13_long11_11_2","OKV-13_long11_12_2","OKV-13_long12_7_2","OKV-13_long12_8_2","OKV-13_long12_9_2","OKV-13_long12_10_2","OKV-13_long12_11_2","OKV-13_long12_12_2","OKV-13_long13_7_2","OKV-13_long13_8_2","OKV-13_long13_9_2","OKV-13_long13_10_2","OKV-13_long13_11_2","OKV-13_long13_12_2","OKV-13_long14_7_2","OKV-13_long14_8_2","OKV-13_long14_9_2","OKV-13_long14_10_2","OKV-13_long14_11_2","OKV-13_long14_12_2","OKV-13_long15_7_2","OKV-13_long15_8_2","OKV-13_long15_9_2","OKV-13_long15_10_2","OKV-13_long15_11_2","OKV-13_long15_12_2","OKV-13_long16_7_2","OKV-13_long16_8_2","OKV-13_long16_9_2","OKV-13_long16_10_2","OKV-13_long16_12_2","OKV-13_long16_13_2","OKV-13_long17_8_2","OKV-13_long17_9_2","OKV-13_long17_10_2","OKV-13_long17_11_2","OKV-13_long17_12_2","OKV-13_2_4_2","OKV-13_long18_8_2","OKV-13_long18_9_2","OKV-13_long18_10_2","OKV-13_long18_11_2","OKV-13_long18_12_2","OKV-13_long18_13_2","OKV-13_long1_13_2","OKV-13_long1_14_2","OKV-13_long1_15_2","OKV-13_long1_16_2","OKV-13_long1_17_2","OKV-13_long5_12_2","OKV-13_long5_13_2","OKV-13_long5_15_2","OKV-13_long5_16_2","OKV-13_long5_17_2","OKV-13_long6_13_2","OKV-13_long6_14_2","OKV-13_long6_15_2","OKV-13_long6_16_2","OKV-13_long6_17_2","OKV-13_long8_14_2","OKV-13_long8_15_2","OKV-13_long8_16_2","OKV-13_long8_17_2","OKV-13_long8_18_2","OKV-13_long9_14_2","OKV-13_long9_15_2","OKV-13_long9_16_2","OKV-13_long9_17_2","OKV-13_long9_18_2","OKV-13_long10_14_2","OKV-13_long10_15_2","OKV-13_long10_16_2","OKV-13_long10_17_2","OKV-13_long10_18_2","OKV-13_long11_13_2","OKV-13_long11_14_2","OKV-13_long11_15_2","OKV-13_long11_16_2","OKV-13_long11_17_2","OKV-13_long11_18_2","OKV-13_long12_13_2","OKV-13_long12_14_2","OKV-13_long12_15_2","OKV-13_long12_16_2","OKV-13_long12_17_2","OKV-13_long12_18_2","OKV-13_long13_13_2","OKV-13_long13_14_2","OKV-13_long13_15_2","OKV-13_long13_16_2","OKV-13_long13_17_2","OKV-13_long13_18_2","OKV-13_long14_13_2","OKV-13_long14_14_2","OKV-13_long14_15_2","OKV-13_long14_16_2","OKV-13_long14_17_2","OKV-13_long14_18_2","OKV-13_long15_13_2","OKV-13_long15_14_2","OKV-13_long15_15_2","OKV-13_long15_16_2","OKV-13_long15_17_2","OKV-13_long15_18_2","OKV-13_long16_14_2","OKV-13_long16_15_2","OKV-13_long16_16_2","OKV-13_long16_17_2","OKV-13_long16_18_2","OKV-13_long17_13_2","OKV-13_long17_14_2","OKV-13_long17_15_2","OKV-13_long17_16_2","OKV-13_long17_17_2","OKV-13_long18_14_2","OKV-13_long18_15_2","OKV-13_long18_16_2","OKV-13_long18_17_2","OKV-13_long18_18_2","OKV-13_long1_18_2","OKV-13_long1_19_2","OKV-13_long1_20_2","OKV-13_long1_21_2","OKV-13_long1_22_2","OKV-13_long1_23_2","OKV-13_long5_18_2","OKV-13_long5_19_2","OKV-13_long5_20_2","OKV-13_long5_21_2","OKV-13_long5_22_2","OKV-13_long5_23_2","OKV-13_long6_18_2","OKV-13_long6_19_2","OKV-13_long6_21_2","OKV-13_long6_22_2","OKV-13_long6_23_2","OKV-13_long6_24_2","OKV-13_long8_19_2","OKV-13_long8_20_2","OKV-13_long8_21_2","OKV-13_long8_22_2","OKV-13_long8_23_2","OKV-13_long8_24_2","OKV-13_long9_19_2","OKV-13_long9_20_2","OKV-13_long9_21_2","OKV-13_long9_22_2","OKV-13_long9_23_2","OKV-13_long9_24_2","OKV-13_long10_19_2","OKV-13_long10_20_2","OKV-13_long10_21_2","OKV-13_long10_22_2","OKV-13_long10_23_2","OKV-13_long10_24_2","OKV-13_long11_19_2","OKV-13_long11_20_2","OKV-13_long11_21_2","OKV-13_long11_22_2","OKV-13_long11_23_2","OKV-13_long11_24_2","OKV-13_long12_19_2","OKV-13_long12_20_2","OKV-13_long12_21_2","OKV-13_long12_22_2","OKV-13_long12_23_2","OKV-13_long12_24_2","OKV-13_long13_19_2","OKV-13_long13_20_2","OKV-13_long13_21_2","OKV-13_long13_22_2","OKV-13_long13_23_2","OKV-13_long13_24_2","OKV-13_long14_19_2","OKV-13_long14_20_2","OKV-13_long14_21_2","OKV-13_long14_22_2","OKV-13_long14_23_2","OKV-13_long14_24_2","OKV-13_long15_19_2","OKV-13_long15_20_2","OKV-13_long15_21_2","OKV-13_long15_22_2","OKV-13_long15_23_2","OKV-13_long15_24_2","OKV-13_long16_19_2","OKV-13_long16_20_2","OKV-13_long16_21_2","OKV-13_long16_22_2","OKV-13_long16_23_2","OKV-13_long16_24_2","OKV-13_long17_18_2","OKV-13_long17_19_2","OKV-13_long17_20_2","OKV-13_long17_22_2","OKV-13_long17_23_2","OKV-13_long17_24_2","OKV-13_long18_19_2","OKV-13_long18_20_2","OKV-13_long18_21_2","OKV-13_long18_22_2","OKV-13_long18_23_2","OKV-13_long18_24_2"],["OKV-13_long8_9_2","OKV-13_long8_10_2","OKV-13_long8_11_2","OKV-13_long8_12_2","OKV-13_long8_13_2","OKV-13_long9_8_2","OKV-13_long9_9_2","OKV-13_long9_10_2","OKV-13_long9_11_2","OKV-13_long9_12_2","OKV-13_long9_13_2","OKV-13_long10_7_2","OKV-13_long10_9_2","OKV-13_long10_10_2","OKV-13_long10_11_2","OKV-13_long10_12_2","OKV-13_long10_13_2","OKV-13_long11_7_2","OKV-13_long11_8_2","OKV-13_long11_9_2","OKV-13_long11_10_2","OKV-13_long11_11_2","OKV-13_long11_12_2","OKV-13_long12_7_2","OKV-13_long12_8_2","OKV-13_long12_9_2","OKV-13_long12_10_2","OKV-13_long12_11_2","OKV-13_long12_12_2","OKV-13_long13_7_2","OKV-13_long13_8_2","OKV-13_long13_9_2","OKV-13_long13_10_2","OKV-13_long13_11_2","OKV-13_long13_12_2","OKV-13_long14_7_2","OKV-13_long14_8_2","OKV-13_long14_9_2","OKV-13_long14_10_2","OKV-13_long14_11_2","OKV-13_long14_12_2","OKV-13_long15_7_2","OKV-13_long15_8_2","OKV-13_long15_9_2","OKV-13_long15_10_2","OKV-13_long15_11_2","OKV-13_long15_12_2","OKV-13_long16_7_2","OKV-13_long16_8_2","OKV-13_long16_9_2","OKV-13_long16_10_2","OKV-13_long16_12_2","OKV-13_long16_13_2","OKV-13_long17_8_2","OKV-13_long17_9_2","OKV-13_long17_10_2","OKV-13_long17_11_2","OKV-13_long17_12_2","OKV-13_2_4_2","OKV-13_long18_8_2","OKV-13_long18_9_2","OKV-13_long18_10_2","OKV-13_long18_11_2","OKV-13_long18_12_2","OKV-13_long18_13_2","OKV-13_long1_13_2","OKV-13_long1_14_2","OKV-13_long1_15_2","OKV-13_long1_16_2","OKV-13_long1_17_2","OKV-13_long5_12_2","OKV-13_long5_13_2","OKV-13_long5_15_2","OKV-13_long5_16_2","OKV-13_long5_17_2","OKV-13_long6_13_2","OKV-13_long6_14_2","OKV-13_long6_15_2","OKV-13_long6_16_2","OKV-13_long6_17_2","OKV-13_long8_14_2","OKV-13_long8_15_2","OKV-13_long8_16_2","OKV-13_long8_17_2","OKV-13_long8_18_2","OKV-13_long9_14_2","OKV-13_long9_15_2","OKV-13_long9_16_2","OKV-13_long9_17_2","OKV-13_long9_18_2","OKV-13_long10_14_2","OKV-13_long10_15_2","OKV-13_long10_16_2","OKV-13_long10_17_2","OKV-13_long10_18_2","OKV-13_long11_13_2","OKV-13_long11_14_2","OKV-13_long11_15_2","OKV-13_long11_16_2","OKV-13_long11_17_2","OKV-13_long11_18_2","OKV-13_long12_13_2","OKV-13_long12_14_2","OKV-13_long12_15_2","OKV-13_long12_16_2","OKV-13_long12_17_2","OKV-13_long12_18_2","OKV-13_long13_13_2","OKV-13_long13_14_2","OKV-13_long13_15_2","OKV-13_long13_16_2","OKV-13_long13_17_2","OKV-13_long13_18_2","OKV-13_long14_13_2","OKV-13_long14_14_2","OKV-13_long14_15_2","OKV-13_long14_16_2","OKV-13_long14_17_2","OKV-13_long14_18_2","OKV-13_long15_13_2","OKV-13_long15_14_2","OKV-13_long15_15_2","OKV-13_long15_16_2","OKV-13_long15_17_2","OKV-13_long15_18_2","OKV-13_long16_14_2","OKV-13_long16_15_2","OKV-13_long16_16_2","OKV-13_long16_17_2","OKV-13_long16_18_2","OKV-13_long17_13_2","OKV-13_long17_14_2","OKV-13_long17_15_2","OKV-13_long17_16_2","OKV-13_long17_17_2","OKV-13_long18_14_2","OKV-13_long18_15_2","OKV-13_long18_16_2","OKV-13_long18_17_2","OKV-13_long18_18_2","OKV-13_long1_18_2","OKV-13_long1_19_2","OKV-13_long1_20_2","OKV-13_long1_21_2","OKV-13_long1_22_2","OKV-13_long1_23_2","OKV-13_long5_18_2","OKV-13_long5_19_2","OKV-13_long5_20_2","OKV-13_long5_21_2","OKV-13_long5_22_2","OKV-13_long5_23_2","OKV-13_long6_18_2","OKV-13_long6_19_2","OKV-13_long6_21_2","OKV-13_long6_22_2","OKV-13_long6_23_2","OKV-13_long6_24_2","OKV-13_long8_19_2","OKV-13_long8_20_2","OKV-13_long8_21_2","OKV-13_long8_22_2","OKV-13_long8_23_2","OKV-13_long8_24_2","OKV-13_long9_19_2","OKV-13_long9_20_2","OKV-13_long9_21_2","OKV-13_long9_22_2","OKV-13_long9_23_2","OKV-13_long9_24_2","OKV-13_long10_19_2","OKV-13_long10_20_2","OKV-13_long10_21_2","OKV-13_long10_22_2","OKV-13_long10_23_2","OKV-13_long10_24_2","OKV-13_long11_19_2","OKV-13_long11_20_2","OKV-13_long11_21_2","OKV-13_long11_22_2","OKV-13_long11_23_2","OKV-13_long11_24_2","OKV-13_long12_19_2","OKV-13_long12_20_2","OKV-13_long12_21_2","OKV-13_long12_22_2","OKV-13_long12_23_2","OKV-13_long12_24_2","OKV-13_long13_19_2","OKV-13_long13_20_2","OKV-13_long13_21_2","OKV-13_long13_22_2","OKV-13_long13_23_2","OKV-13_long13_24_2","OKV-13_long14_19_2","OKV-13_long14_20_2","OKV-13_long14_21_2","OKV-13_long14_22_2","OKV-13_long14_23_2","OKV-13_long14_24_2","OKV-13_long15_19_2","OKV-13_long15_20_2","OKV-13_long15_21_2","OKV-13_long15_22_2","OKV-13_long15_23_2","OKV-13_long15_24_2","OKV-13_long16_19_2","OKV-13_long16_20_2","OKV-13_long16_21_2","OKV-13_long16_22_2","OKV-13_long16_23_2","OKV-13_long16_24_2","OKV-13_long17_18_2","OKV-13_long17_19_2","OKV-13_long17_20_2","OKV-13_long17_22_2","OKV-13_long17_23_2","OKV-13_long17_24_2","OKV-13_long18_19_2","OKV-13_long18_20_2","OKV-13_long18_21_2","OKV-13_long18_22_2","OKV-13_long18_23_2","OKV-13_long18_24_2","OKV-13_2_5_2","OKV-13_plus_1_2","OKV-13_more_2_2","OKV-13_2_3_2","OKV-13_long1_1_2","OKV-13_long1_2_2","OKV-13_long1_3_2","OKV-13_long1_4_2","OKV-13_long1_5_2","OKV-13_long1_6_2","OKV-13_long2_7_2","OKV-13_long2_9_2","OKV-13_long2_12_2","OKV-13_long2_13_2","OKV-13_long2_15_2","OKV-13_long2_18_2","OKV-13_long2_20_2","OKV-13_long2_21_2","OKV-13_long5_1_2","OKV-13_long5_2_2","OKV-13_long5_3_2","OKV-13_long5_4_2","OKV-13_long5_5_2","OKV-13_long5_6_2","OKV-13_long6_1_2","OKV-13_long6_3_2","OKV-13_long6_4_2","OKV-13_long6_5_2","OKV-13_long6_6_2","OKV-13_long6_7_2","OKV-13_long8_1_2","OKV-13_long8_3_2","OKV-13_long8_4_2","OKV-13_long8_5_2","OKV-13_long8_6_2","OKV-13_long8_7_2","OKV-13_long9_1_2","OKV-13_long9_2_2","OKV-13_long9_4_2","OKV-13_long9_5_2","OKV-13_long9_6_2","OKV-13_long9_7_2","OKV-13_long10_1_2","OKV-13_long10_2_2","OKV-13_long10_3_2","OKV-13_long10_4_2","OKV-13_long10_5_2","OKV-13_long10_6_2","OKV-13_long11_1_2","OKV-13_long11_2_2","OKV-13_long11_3_2","OKV-13_long11_4_2","OKV-13_long11_5_2","OKV-13_long11_6_2","OKV-13_long12_1_2","OKV-13_long12_2_2","OKV-13_long12_3_2","OKV-13_long12_4_2","OKV-13_long12_5_2","OKV-13_long12_6_2","OKV-13_long13_1_2","OKV-13_long13_2_2","OKV-13_long13_3_2","OKV-13_long13_4_2","OKV-13_long13_5_2","OKV-13_long13_6_2","OKV-13_long14_1_2","OKV-13_long14_2_2","OKV-13_long14_3_2","OKV-13_long14_4_2","OKV-13_long14_5_2","OKV-13_long14_6_2","OKV-13_long15_1_2","OKV-13_long15_2_2","OKV-13_long15_3_2","OKV-13_long15_4_2","OKV-13_long15_5_2","OKV-13_long15_6_2","OKV-13_long16_1_2","OKV-13_long16_2_2","OKV-13_long16_3_2","OKV-13_long16_4_2","OKV-13_long16_5_2","OKV-13_long16_6_2","OKV-13_long17_1_2","OKV-13_long17_3_2","OKV-13_long17_4_2","OKV-13_long17_5_2","OKV-13_long17_6_2","OKV-13_long17_7_2","OKV-13_long18_1_2","OKV-13_long18_3_2","OKV-13_long18_4_2","OKV-13_long18_5_2","OKV-13_long18_6_2","OKV-13_long18_7_2","OKV-13_long1_7_2","OKV-13_long1_8_2","OKV-13_long1_9_2","OKV-13_long1_10_2","OKV-13_long1_11_2","OKV-13_long1_12_2","OKV-13_long5_7_2","OKV-13_long5_8_2","OKV-13_long5_9_2","OKV-13_long5_10_2","OKV-13_long5_11_2","OKV-13_long6_8_2","OKV-13_long6_9_2","OKV-13_long6_10_2","OKV-13_long6_11_2","OKV-13_long6_12_2"],["OKV-13_long13_13_2","OKV-13_long13_14_2","OKV-13_long13_15_2","OKV-13_long13_16_2","OKV-13_long13_17_2","OKV-13_long13_18_2","OKV-13_long14_13_2","OKV-13_long14_14_2","OKV-13_long14_15_2","OKV-13_long14_16_2","OKV-13_long14_17_2","OKV-13_long14_18_2","OKV-13_long15_13_2","OKV-13_long15_14_2","OKV-13_long15_15_2","OKV-13_long15_16_2","OKV-13_long15_17_2","OKV-13_long15_18_2","OKV-13_long16_14_2","OKV-13_long16_15_2","OKV-13_long16_16_2","OKV-13_long16_17_2","OKV-13_long16_18_2","OKV-13_long17_13_2","OKV-13_long17_14_2","OKV-13_long17_15_2","OKV-13_long17_16_2","OKV-13_long17_17_2","OKV-13_long18_14_2","OKV-13_long18_15_2","OKV-13_long18_16_2","OKV-13_long18_17_2","OKV-13_long18_18_2","OKV-13_long1_18_2","OKV-13_long1_19_2","OKV-13_long1_20_2","OKV-13_long1_21_2","OKV-13_long1_22_2","OKV-13_long1_23_2","OKV-13_long5_18_2","OKV-13_long5_19_2","OKV-13_long5_20_2","OKV-13_long5_21_2","OKV-13_long5_22_2","OKV-13_long5_23_2","OKV-13_long6_18_2","OKV-13_long6_19_2","OKV-13_long6_21_2","OKV-13_long6_22_2","OKV-13_long6_23_2","OKV-13_long6_24_2","OKV-13_long8_19_2","OKV-13_long8_20_2","OKV-13_long8_21_2","OKV-13_long8_22_2","OKV-13_long8_23_2","OKV-13_long8_24_2","OKV-13_long9_19_2","OKV-13_long9_20_2","OKV-13_long9_21_2","OKV-13_long9_22_2","OKV-13_long9_23_2","OKV-13_long9_24_2","OKV-13_long10_19_2","OKV-13_long10_20_2","OKV-13_long10_21_2","OKV-13_long10_22_2","OKV-13_long10_23_2","OKV-13_long10_24_2","OKV-13_long11_19_2","OKV-13_long11_20_2","OKV-13_long11_21_2","OKV-13_long11_22_2","OKV-13_long11_23_2","OKV-13_long11_24_2","OKV-13_long12_19_2","OKV-13_long12_20_2","OKV-13_long12_21_2","OKV-13_long12_22_2","OKV-13_long12_23_2","OKV-13_long12_24_2","OKV-13_long13_19_2","OKV-13_long13_20_2","OKV-13_long13_21_2","OKV-13_long13_22_2","OKV-13_long13_23_2","OKV-13_long13_24_2","OKV-13_long14_19_2","OKV-13_long14_20_2","OKV-13_long14_21_2","OKV-13_long14_22_2","OKV-13_long14_23_2","OKV-13_long14_24_2","OKV-13_long15_19_2","OKV-13_long15_20_2","OKV-13_long15_21_2","OKV-13_long15_22_2","OKV-13_long15_23_2","OKV-13_long15_24_2","OKV-13_long16_19_2","OKV-13_long16_20_2","OKV-13_long16_21_2","OKV-13_long16_22_2","OKV-13_long16_23_2","OKV-13_long16_24_2","OKV-13_long17_18_2","OKV-13_long17_19_2","OKV-13_long17_20_2","OKV-13_long17_22_2","OKV-13_long17_23_2","OKV-13_long17_24_2","OKV-13_long18_19_2","OKV-13_long18_20_2","OKV-13_long18_21_2","OKV-13_long18_22_2","OKV-13_long18_23_2","OKV-13_long18_24_2","OKV-13_2_5_2","OKV-13_plus_1_2","OKV-13_more_2_2","OKV-13_2_3_2","OKV-13_long1_1_2","OKV-13_long1_2_2","OKV-13_long1_3_2","OKV-13_long1_4_2","OKV-13_long1_5_2","OKV-13_long1_6_2","OKV-13_long2_7_2","OKV-13_long2_9_2","OKV-13_long2_12_2","OKV-13_long2_13_2","OKV-13_long2_15_2","OKV-13_long2_18_2","OKV-13_long2_20_2","OKV-13_long2_21_2","OKV-13_long5_1_2","OKV-13_long5_2_2","OKV-13_long5_3_2","OKV-13_long5_4_2","OKV-13_long5_5_2","OKV-13_long5_6_2","OKV-13_long6_1_2","OKV-13_long6_3_2","OKV-13_long6_4_2","OKV-13_long6_5_2","OKV-13_long6_6_2","OKV-13_long6_7_2","OKV-13_long8_1_2","OKV-13_long8_3_2","OKV-13_long8_4_2","OKV-13_long8_5_2","OKV-13_long8_6_2","OKV-13_long8_7_2","OKV-13_long9_1_2","OKV-13_long9_2_2","OKV-13_long9_4_2","OKV-13_long9_5_2","OKV-13_long9_6_2","OKV-13_long9_7_2","OKV-13_long10_1_2","OKV-13_long10_2_2","OKV-13_long10_3_2","OKV-13_long10_4_2","OKV-13_long10_5_2","OKV-13_long10_6_2","OKV-13_long11_1_2","OKV-13_long11_2_2","OKV-13_long11_3_2","OKV-13_long11_4_2","OKV-13_long11_5_2","OKV-13_long11_6_2","OKV-13_long12_1_2","OKV-13_long12_2_2","OKV-13_long12_3_2","OKV-13_long12_4_2","OKV-13_long12_5_2","OKV-13_long12_6_2","OKV-13_long13_1_2","OKV-13_long13_2_2","OKV-13_long13_3_2","OKV-13_long13_4_2","OKV-13_long13_5_2","OKV-13_long13_6_2","OKV-13_long14_1_2","OKV-13_long14_2_2","OKV-13_long14_3_2","OKV-13_long14_4_2","OKV-13_long14_5_2","OKV-13_long14_6_2","OKV-13_long15_1_2","OKV-13_long15_2_2","OKV-13_long15_3_2","OKV-13_long15_4_2","OKV-13_long15_5_2","OKV-13_long15_6_2","OKV-13_long16_1_2","OKV-13_long16_2_2","OKV-13_long16_3_2","OKV-13_long16_4_2","OKV-13_long16_5_2","OKV-13_long16_6_2","OKV-13_long17_1_2","OKV-13_long17_3_2","OKV-13_long17_4_2","OKV-13_long17_5_2","OKV-13_long17_6_2","OKV-13_long17_7_2","OKV-13_long18_1_2","OKV-13_long18_3_2","OKV-13_long18_4_2","OKV-13_long18_5_2","OKV-13_long18_6_2","OKV-13_long18_7_2","OKV-13_long1_7_2","OKV-13_long1_8_2","OKV-13_long1_9_2","OKV-13_long1_10_2","OKV-13_long1_11_2","OKV-13_long1_12_2","OKV-13_long5_7_2","OKV-13_long5_8_2","OKV-13_long5_9_2","OKV-13_long5_10_2","OKV-13_long5_11_2","OKV-13_long6_8_2","OKV-13_long6_9_2","OKV-13_long6_10_2","OKV-13_long6_11_2","OKV-13_long6_12_2","OKV-13_long8_9_2","OKV-13_long8_10_2","OKV-13_long8_11_2","OKV-13_long8_12_2","OKV-13_long8_13_2","OKV-13_long9_8_2","OKV-13_long9_9_2","OKV-13_long9_10_2","OKV-13_long9_11_2","OKV-13_long9_12_2","OKV-13_long9_13_2","OKV-13_long10_7_2","OKV-13_long10_9_2","OKV-13_long10_10_2","OKV-13_long10_11_2","OKV-13_long10_12_2","OKV-13_long10_13_2","OKV-13_long11_7_2","OKV-13_long11_8_2","OKV-13_long11_9_2","OKV-13_long11_10_2","OKV-13_long11_11_2","OKV-13_long11_12_2","OKV-13_long12_7_2","OKV-13_long12_8_2","OKV-13_long12_9_2","OKV-13_long12_10_2","OKV-13_long12_11_2","OKV-13_long12_12_2","OKV-13_long13_7_2","OKV-13_long13_8_2","OKV-13_long13_9_2","OKV-13_long13_10_2","OKV-13_long13_11_2","OKV-13_long13_12_2","OKV-13_long14_7_2","OKV-13_long14_8_2","OKV-13_long14_9_2","OKV-13_long14_10_2","OKV-13_long14_11_2","OKV-13_long14_12_2","OKV-13_long15_7_2","OKV-13_long15_8_2","OKV-13_long15_9_2","OKV-13_long15_10_2","OKV-13_long15_11_2","OKV-13_long15_12_2","OKV-13_long16_7_2","OKV-13_long16_8_2","OKV-13_long16_9_2","OKV-13_long16_10_2","OKV-13_long16_12_2","OKV-13_long16_13_2","OKV-13_long17_8_2","OKV-13_long17_9_2","OKV-13_long17_10_2","OKV-13_long17_11_2","OKV-13_long17_12_2","OKV-13_2_4_2","OKV-13_long18_8_2","OKV-13_long18_9_2","OKV-13_long18_10_2","OKV-13_long18_11_2","OKV-13_long18_12_2","OKV-13_long18_13_2","OKV-13_long1_13_2","OKV-13_long1_14_2","OKV-13_long1_15_2","OKV-13_long1_16_2","OKV-13_long1_17_2","OKV-13_long5_12_2","OKV-13_long5_13_2","OKV-13_long5_15_2","OKV-13_long5_16_2","OKV-13_long5_17_2","OKV-13_long6_13_2","OKV-13_long6_14_2","OKV-13_long6_15_2","OKV-13_long6_16_2","OKV-13_long6_17_2","OKV-13_long8_14_2","OKV-13_long8_15_2","OKV-13_long8_16_2","OKV-13_long8_17_2","OKV-13_long8_18_2","OKV-13_long9_14_2","OKV-13_long9_15_2","OKV-13_long9_16_2","OKV-13_long9_17_2","OKV-13_long9_18_2","OKV-13_long10_14_2","OKV-13_long10_15_2","OKV-13_long10_16_2","OKV-13_long10_17_2","OKV-13_long10_18_2","OKV-13_long11_13_2","OKV-13_long11_14_2","OKV-13_long11_15_2","OKV-13_long11_16_2","OKV-13_long11_17_2","OKV-13_long11_18_2","OKV-13_long12_13_2","OKV-13_long12_14_2","OKV-13_long12_15_2","OKV-13_long12_16_2","OKV-13_long12_17_2","OKV-13_long12_18_2"]],"OKV-14":[["OKV-14_more_1_2","OKV-14_2_19_2","OKV-14_2_18_2","OKV-14_2_4_2","OKV-14_long1_1_2","OKV-14_long1_2_2","OKV-14_long1_3_2","OKV-14_long1_4_2","OKV-14_long1_5_2","OKV-14_long1_6_2","OKV-14_long2_1_2","OKV-14_long2_2_2","OKV-14_long2_3_2","OKV-14_long2_4_2","OKV-14_long2_5_2","OKV-14_long2_6_2","OKV-14_long4_1_2","OKV-14_long4_2_2","OKV-14_long4_3_2","OKV-14_long4_4_2","OKV-14_long4_5_2","OKV-14_long4_6_2","OKV-14_long5_1_2","OKV-14_long5_2_2","OKV-14_long5_4_2","OKV-14_long5_5_2","OKV-14_long5_6_2","OKV-14_long6_1_2","OKV-14_long6_2_2","OKV-14_long6_3_2","OKV-14_long6_4_2","OKV-14_long6_5_2","OKV-14_long6_6_2","OKV-14_2_5_2","OKV-14_2_39_2","OKV-14_2_29_2","OKV-14_2_31_2","OKV-14_long7_6_2","OKV-14_long7_7_2","OKV-14_long7_8_2","OKV-14_long7_9_2","OKV-14_long7_10_2","OKV-14_long7_12_2","OKV-14_long8_1_2","OKV-14_long8_2_2","OKV-14_long8_3_2","OKV-14_long8_4_2","OKV-14_long8_5_2","OKV-14_long8_6_2","OKV-14_long9_1_2","OKV-14_long9_2_2","OKV-14_long9_3_2","OKV-14_long9_4_2","OKV-14_long9_5_2","OKV-14_long9_6_2","OKV-14_long10_1_2","OKV-14_long10_2_2","OKV-14_long10_3_2","OKV-14_long10_4_2","OKV-14_long10_5_2","OKV-14_long10_6_2","OKV-14_long11_1_2","OKV-14_long11_2_2","OKV-14_long11_3_2","OKV-14_long11_4_2","OKV-14_long11_5_2","OKV-14_long11_6_2","OKV-14_2_27_2","OKV-14_2_58_2","OKV-14_2_12_2","OKV-14_2_53_2","OKV-14_long12_7_2","OKV-14_long12_8_2","OKV-14_long12_9_2","OKV-14_long12_10_2","OKV-14_long12_11_2","OKV-14_long12_12_2","OKV-14_long13_1_2","OKV-14_long13_2_2","OKV-14_long13_3_2","OKV-14_long13_4_2","OKV-14_long13_5_2","OKV-14_long13_6_2","OKV-14_long14_1_2","OKV-14_long14_2_2","OKV-14_long14_3_2","OKV-14_long14_4_2","OKV-14_long14_5_2","OKV-14_long14_6_2","OKV-14_long15_1_2","OKV-14_long15_2_2","OKV-14_long15_3_2","OKV-14_long15_4_2","OKV-14_long15_5_2","OKV-14_long15_6_2","OKV-14_2_16_2","OKV-14_2_56_2","OKV-14_2_68_2","OKV-14_2_37_2","OKV-14_long16_1_2","OKV-14_long16_2_2","OKV-14_long16_3_2","OKV-14_long16_4_2","OKV-14_long16_5_2","OKV-14_long16_6_2","OKV-14_long1_7_2","OKV-14_long1_8_2","OKV-14_long1_9_2","OKV-14_long1_10_2","OKV-14_long1_11_2","OKV-14_long1_12_2","OKV-14_long2_7_2","OKV-14_long2_8_2","OKV-14_long2_9_2","OKV-14_long2_10_2","OKV-14_long2_11_2","OKV-14_long2_12_2","OKV-14_long4_7_2","OKV-14_long4_8_2","OKV-14_long4_9_2","OKV-14_long4_10_2","OKV-14_long4_11_2","OKV-14_long4_12_2","OKV-14_long5_7_2","OKV-14_long5_8_2","OKV-14_long5_9_2","OKV-14_long5_10_2","OKV-14_long5_11_2","OKV-14_2_38_2","OKV-14_2_33_2","OKV-14_2_11_2","OKV-14_2_48_2","OKV-14_long6_7_2","OKV-14_long6_8_2","OKV-14_long6_9_2","OKV-14_long6_10_2","OKV-14_long6_11_2","OKV-14_long6_12_2","OKV-14_long7_13_2","OKV-14_long7_14_2","OKV-14_long7_15_2","OKV-14_long7_16_2","OKV-14_long7_17_2","OKV-14_long7_18_2","OKV-14_long7_19_2","OKV-14_long8_7_2","OKV-14_long8_8_2","OKV-14_long8_9_2","OKV-14_long8_10_2","OKV-14_long8_11_2","OKV-14_long8_12_2","OKV-14_long9_7_2","OKV-14_long9_8_2","OKV-14_long9_9_2","OKV-14_long9_10_2","OKV-14_long9_11_2","OKV-14_long9_12_2","OKV-14_2_49_2","OKV-14_2_28_2","OKV-14_2_32_2","OKV-14_2_67_2","OKV-14_long10_7_2","OKV-14_long10_8_2","OKV-14_long10_9_2","OKV-14_long10_10_2","OKV-14_long10_11_2","OKV-14_long10_12_2","OKV-14_long11_7_2","OKV-14_long11_8_2","OKV-14_long11_9_2","OKV-14_long11_10_2","OKV-14_long11_11_2","OKV-14_long11_12_2","OKV-14_long12_13_2","OKV-14_long12_14_2","OKV-14_long12_15_2","OKV-14_long12_16_2","OKV-14_long12_17_2","OKV-14_long13_7_2","OKV-14_long13_8_2","OKV-14_long13_9_2","OKV-14_long13_10_2","OKV-14_long13_11_2","OKV-14_long13_12_2","OKV-14_2_41_2","OKV-14_2_42_2","OKV-14_2_52_2","OKV-14_2_51_2","OKV-14_long14_8_2","OKV-14_long14_9_2","OKV-14_long14_10_2","OKV-14_long14_11_2","OKV-14_long14_12_2","OKV-14_long14_13_2","OKV-14_long15_7_2","OKV-14_long15_8_2","OKV-14_long15_9_2","OKV-14_long15_10_2","OKV-14_long15_11_2","OKV-14_long15_12_2","OKV-14_long16_7_2","OKV-14_long16_8_2","OKV-14_long16_9_2","OKV-14_long16_10_2","OKV-14_long16_11_2","OKV-14_long16_12_2","OKV-14_long1_13_2","OKV-14_long1_14_2","OKV-14_long1_15_2","OKV-14_long1_16_2","OKV-14_long1_17_2","OKV-14_long1_18_2","OKV-14_long2_13_2","OKV-14_long2_14_2","OKV-14_long2_15_2","OKV-14_long2_16_2","OKV-14_long2_17_2","OKV-14_long2_18_2","OKV-14_2_14_2","OKV-14_2_6_2","OKV-14_2_43_2","OKV-14_2_25_2","OKV-14_long4_13_2","OKV-14_long4_14_2","OKV-14_long4_15_2","OKV-14_long4_16_2","OKV-14_long4_17_2","OKV-14_long4_18_2","OKV-14_long5_12_2","OKV-14_long5_13_2","OKV-14_long5_14_2","OKV-14_long5_16_2","OKV-14_long5_17_2","OKV-14_long5_18_2","OKV-14_long6_13_2","OKV-14_long6_14_2","OKV-14_long6_15_2","OKV-14_long6_16_2","OKV-14_long6_17_2","OKV-14_long6_18_2","OKV-14_2_26_2","OKV-14_2_21_2","OKV-14_2_65_2","OKV-14_phrases_1_2","OKV-14_long8_13_2","OKV-14_long8_14_2","OKV-14_long8_16_2","OKV-14_long8_17_2","OKV-14_long8_18_2","OKV-14_long9_13_2","OKV-14_long9_14_2","OKV-14_long9_15_2","OKV-14_long9_16_2","OKV-14_long9_17_2","OKV-14_long9_18_2","OKV-14_long10_13_2","OKV-14_long10_14_2","OKV-14_long10_15_2","OKV-14_long10_16_2","OKV-14_long10_17_2","OKV-14_long10_18_2","OKV-14_long11_13_2","OKV-14_long11_14_2","OKV-14_long11_15_2","OKV-14_long11_16_2","OKV-14_long11_17_2","OKV-14_long11_18_2","OKV-14_2_34_2","OKV-14_2_64_2","OKV-14_2_20_2","OKV-14_2_17_2","OKV-14_long12_18_2","OKV-14_long12_19_2","OKV-14_long12_20_2","OKV-14_long12_22_2","OKV-14_long12_23_2","OKV-14_long12_24_2","OKV-14_long13_13_2","OKV-14_long13_14_2","OKV-14_long13_15_2","OKV-14_long13_16_2","OKV-14_long13_17_2","OKV-14_long13_18_2","OKV-14_long14_14_2","OKV-14_long14_15_2","OKV-14_long14_16_2","OKV-14_long14_17_2","OKV-14_long14_18_2","OKV-14_long15_14_2","OKV-14_long15_15_2","OKV-14_long15_16_2","OKV-14_long15_17_2","OKV-14_long15_18_2","OKV-14_2_50_2","OKV-14_2_22_2","OKV-14_more_3_2","OKV-14_phrases_2_2","OKV-14_long16_13_2","OKV-14_long16_14_2","OKV-14_long16_15_2","OKV-14_long16_16_2","OKV-14_long16_17_2","OKV-14_long16_18_2","OKV-14_long1_19_2","OKV-14_long1_20_2","OKV-14_long1_21_2","OKV-14_long1_22_2","OKV-14_long1_23_2","OKV-14_long1_24_2","OKV-14_long2_19_2","OKV-14_long2_20_2","OKV-14_long2_21_2","OKV-14_long2_22_2","OKV-14_long2_23_2","OKV-14_long2_24_2","OKV-14_2_9_2","OKV-14_2_46_2","OKV-14_2_47_2","OKV-14_2_55_2","OKV-14_long4_19_2","OKV-14_long4_20_2","OKV-14_long4_21_2","OKV-14_long4_22_2","OKV-14_long4_23_2","OKV-14_long4_24_2","OKV-14_long5_19_2","OKV-14_long5_20_2","OKV-14_long5_21_2","OKV-14_long5_22_2","OKV-14_long5_23_2","OKV-14_long6_19_2","OKV-14_long6_20_2","OKV-14_long6_21_2","OKV-14_long6_22_2","OKV-14_long6_23_2","OKV-14_long6_24_2","OKV-14_long8_19_2","OKV-14_long8_20_2","OKV-14_long8_21_2","OKV-14_long8_22_2","OKV-14_long8_23_2","OKV-14_long8_24_2","OKV-14_more_4_2","OKV-14_2_61_2","OKV-14_2_59_2","OKV-14_2_35_2","OKV-14_long9_19_2","OKV-14_long9_20_2","OKV-14_long9_21_2","OKV-14_long9_22_2","OKV-14_long9_23_2","OKV-14_long9_24_2","OKV-14_long10_19_2","OKV-14_long10_20_2","OKV-14_long10_21_2","OKV-14_long10_22_2","OKV-14_long10_23_2","OKV-14_long10_24_2","OKV-14_long11_19_2","OKV-14_long11_20_2","OKV-14_long11_21_2","OKV-14_long11_22_2","OKV-14_long11_23_2","OKV-14_long11_24_2","OKV-14_2_36_2","OKV-14_long13_19_2","OKV-14_long13_20_2","OKV-14_long13_21_2","OKV-14_long13_22_2","OKV-14_long13_23_2","OKV-14_long13_24_2","OKV-14_long14_19_2","OKV-14_long14_20_2","OKV-14_long14_21_2","OKV-14_long14_22_2","OKV-14_long14_23_2","OKV-14_long14_24_2","OKV-14_long15_19_2","OKV-14_long15_20_2","OKV-14_long15_21_2","OKV-14_long15_22_2","OKV-14_long15_23_2","OKV-14_long15_24_2","OKV-14_long16_19_2","OKV-14_long16_20_2","OKV-14_long16_21_2","OKV-14_long16_22_2","OKV-14_long16_23_2","OKV-14_long16_24_2"],["OKV-14_2_38_2","OKV-14_2_33_2","OKV-14_2_11_2","OKV-14_2_48_2","OKV-14_long6_7_2","OKV-14_long6_8_2","OKV-14_long6_9_2","OKV-14_long6_10_2","OKV-14_long6_11_2","OKV-14_long6_12_2","OKV-14_long7_13_2","OKV-14_long7_14_2","OKV-14_long7_15_2","OKV-14_long7_16_2","OKV-14_long7_17_2","OKV-14_long7_18_2","OKV-14_long7_19_2","OKV-14_long8_7_2","OKV-14_long8_8_2","OKV-14_long8_9_2","OKV-14_long8_10_2","OKV-14_long8_11_2","OKV-14_long8_12_2","OKV-14_long9_7_2","OKV-14_long9_8_2","OKV-14_long9_9_2","OKV-14_long9_10_2","OKV-14_long9_11_2","OKV-14_long9_12_2","OKV-14_2_49_2","OKV-14_2_28_2","OKV-14_2_32_2","OKV-14_2_67_2","OKV-14_long10_7_2","OKV-14_long10_8_2","OKV-14_long10_9_2","OKV-14_long10_10_2","OKV-14_long10_11_2","OKV-14_long10_12_2","OKV-14_long11_7_2","OKV-14_long11_8_2","OKV-14_long11_9_2","OKV-14_long11_10_2","OKV-14_long11_11_2","OKV-14_long11_12_2","OKV-14_long12_13_2","OKV-14_long12_14_2","OKV-14_long12_15_2","OKV-14_long12_16_2","OKV-14_long12_17_2","OKV-14_long13_7_2","OKV-14_long13_8_2","OKV-14_long13_9_2","OKV-14_long13_10_2","OKV-14_long13_11_2","OKV-14_long13_12_2","OKV-14_2_41_2","OKV-14_2_42_2","OKV-14_2_52_2","OKV-14_2_51_2","OKV-14_long14_8_2","OKV-14_long14_9_2","OKV-14_long14_10_2","OKV-14_long14_11_2","OKV-14_long14_12_2","OKV-14_long14_13_2","OKV-14_long15_7_2","OKV-14_long15_8_2","OKV-14_long15_9_2","OKV-14_long15_10_2","OKV-14_long15_11_2","OKV-14_long15_12_2","OKV-14_long16_7_2","OKV-14_long16_8_2","OKV-14_long16_9_2","OKV-14_long16_10_2","OKV-14_long16_11_2","OKV-14_long16_12_2","OKV-14_long1_13_2","OKV-14_long1_14_2","OKV-14_long1_15_2","OKV-14_long1_16_2","OKV-14_long1_17_2","OKV-14_long1_18_2","OKV-14_long2_13_2","OKV-14_long2_14_2","OKV-14_long2_15_2","OKV-14_long2_16_2","OKV-14_long2_17_2","OKV-14_long2_18_2","OKV-14_2_14_2","OKV-14_2_6_2","OKV-14_2_43_2","OKV-14_2_25_2","OKV-14_long4_13_2","OKV-14_long4_14_2","OKV-14_long4_15_2","OKV-14_long4_16_2","OKV-14_long4_17_2","OKV-14_long4_18_2","OKV-14_long5_12_2","OKV-14_long5_13_2","OKV-14_long5_14_2","OKV-14_long5_16_2","OKV-14_long5_17_2","OKV-14_long5_18_2","OKV-14_long6_13_2","OKV-14_long6_14_2","OKV-14_long6_15_2","OKV-14_long6_16_2","OKV-14_long6_17_2","OKV-14_long6_18_2","OKV-14_2_26_2","OKV-14_2_21_2","OKV-14_2_65_2","OKV-14_phrases_1_2","OKV-14_long8_13_2","OKV-14_long8_14_2","OKV-14_long8_16_2","OKV-14_long8_17_2","OKV-14_long8_18_2","OKV-14_long9_13_2","OKV-14_long9_14_2","OKV-14_long9_15_2","OKV-14_long9_16_2","OKV-14_long9_17_2","OKV-14_long9_18_2","OKV-14_long10_13_2","OKV-14_long10_14_2","OKV-14_long10_15_2","OKV-14_long10_16_2","OKV-14_long10_17_2","OKV-14_long10_18_2","OKV-14_long11_13_2","OKV-14_long11_14_2","OKV-14_long11_15_2","OKV-14_long11_16_2","OKV-14_long11_17_2","OKV-14_long11_18_2","OKV-14_2_34_2","OKV-14_2_64_2","OKV-14_2_20_2","OKV-14_2_17_2","OKV-14_long12_18_2","OKV-14_long12_19_2","OKV-14_long12_20_2","OKV-14_long12_22_2","OKV-14_long12_23_2","OKV-14_long12_24_2","OKV-14_long13_13_2","OKV-14_long13_14_2","OKV-14_long13_15_2","OKV-14_long13_16_2","OKV-14_long13_17_2","OKV-14_long13_18_2","OKV-14_long14_14_2","OKV-14_long14_15_2","OKV-14_long14_16_2","OKV-14_long14_17_2","OKV-14_long14_18_2","OKV-14_long15_14_2","OKV-14_long15_15_2","OKV-14_long15_16_2","OKV-14_long15_17_2","OKV-14_long15_18_2","OKV-14_2_50_2","OKV-14_2_22_2","OKV-14_more_3_2","OKV-14_phrases_2_2","OKV-14_long16_13_2","OKV-14_long16_14_2","OKV-14_long16_15_2","OKV-14_long16_16_2","OKV-14_long16_17_2","OKV-14_long16_18_2","OKV-14_long1_19_2","OKV-14_long1_20_2","OKV-14_long1_21_2","OKV-14_long1_22_2","OKV-14_long1_23_2","OKV-14_long1_24_2","OKV-14_long2_19_2","OKV-14_long2_20_2","OKV-14_long2_21_2","OKV-14_long2_22_2","OKV-14_long2_23_2","OKV-14_long2_24_2","OKV-14_2_9_2","OKV-14_2_46_2","OKV-14_2_47_2","OKV-14_2_55_2","OKV-14_long4_19_2","OKV-14_long4_20_2","OKV-14_long4_21_2","OKV-14_long4_22_2","OKV-14_long4_23_2","OKV-14_long4_24_2","OKV-14_long5_19_2","OKV-14_long5_20_2","OKV-14_long5_21_2","OKV-14_long5_22_2","OKV-14_long5_23_2","OKV-14_long6_19_2","OKV-14_long6_20_2","OKV-14_long6_21_2","OKV-14_long6_22_2","OKV-14_long6_23_2","OKV-14_long6_24_2","OKV-14_long8_19_2","OKV-14_long8_20_2","OKV-14_long8_21_2","OKV-14_long8_22_2","OKV-14_long8_23_2","OKV-14_long8_24_2","OKV-14_more_4_2","OKV-14_2_61_2","OKV-14_2_59_2","OKV-14_2_35_2","OKV-14_long9_19_2","OKV-14_long9_20_2","OKV-14_long9_21_2","OKV-14_long9_22_2","OKV-14_long9_23_2","OKV-14_long9_24_2","OKV-14_long10_19_2","OKV-14_long10_20_2","OKV-14_long10_21_2","OKV-14_long10_22_2","OKV-14_long10_23_2","OKV-14_long10_24_2","OKV-14_long11_19_2","OKV-14_long11_20_2","OKV-14_long11_21_2","OKV-14_long11_22_2","OKV-14_long11_23_2","OKV-14_long11_24_2","OKV-14_2_36_2","OKV-14_long13_19_2","OKV-14_long13_20_2","OKV-14_long13_21_2","OKV-14_long13_22_2","OKV-14_long13_23_2","OKV-14_long13_24_2","OKV-14_long14_19_2","OKV-14_long14_20_2","OKV-14_long14_21_2","OKV-14_long14_22_2","OKV-14_long14_23_2","OKV-14_long14_24_2","OKV-14_long15_19_2","OKV-14_long15_20_2","OKV-14_long15_21_2","OKV-14_long15_22_2","OKV-14_long15_23_2","OKV-14_long15_24_2","OKV-14_long16_19_2","OKV-14_long16_20_2","OKV-14_long16_21_2","OKV-14_long16_22_2","OKV-14_long16_23_2","OKV-14_long16_24_2","OKV-14_more_1_2","OKV-14_2_19_2","OKV-14_2_18_2","OKV-14_2_4_2","OKV-14_long1_1_2","OKV-14_long1_2_2","OKV-14_long1_3_2","OKV-14_long1_4_2","OKV-14_long1_5_2","OKV-14_long1_6_2","OKV-14_long2_1_2","OKV-14_long2_2_2","OKV-14_long2_3_2","OKV-14_long2_4_2","OKV-14_long2_5_2","OKV-14_long2_6_2","OKV-14_long4_1_2","OKV-14_long4_2_2","OKV-14_long4_3_2","OKV-14_long4_4_2","OKV-14_long4_5_2","OKV-14_long4_6_2","OKV-14_long5_1_2","OKV-14_long5_2_2","OKV-14_long5_4_2","OKV-14_long5_5_2","OKV-14_long5_6_2","OKV-14_long6_1_2","OKV-14_long6_2_2","OKV-14_long6_3_2","OKV-14_long6_4_2","OKV-14_long6_5_2","OKV-14_long6_6_2","OKV-14_2_5_2","OKV-14_2_39_2","OKV-14_2_29_2","OKV-14_2_31_2","OKV-14_long7_6_2","OKV-14_long7_7_2","OKV-14_long7_8_2","OKV-14_long7_9_2","OKV-14_long7_10_2","OKV-14_long7_12_2","OKV-14_long8_1_2","OKV-14_long8_2_2","OKV-14_long8_3_2","OKV-14_long8_4_2","OKV-14_long8_5_2","OKV-14_long8_6_2","OKV-14_long9_1_2","OKV-14_long9_2_2","OKV-14_long9_3_2","OKV-14_long9_4_2","OKV-14_long9_5_2","OKV-14_long9_6_2","OKV-14_long10_1_2","OKV-14_long10_2_2","OKV-14_long10_3_2","OKV-14_long10_4_2","OKV-14_long10_5_2","OKV-14_long10_6_2","OKV-14_long11_1_2","OKV-14_long11_2_2","OKV-14_long11_3_2","OKV-14_long11_4_2","OKV-14_long11_5_2","OKV-14_long11_6_2","OKV-14_2_27_2","OKV-14_2_58_2","OKV-14_2_12_2","OKV-14_2_53_2","OKV-14_long12_7_2","OKV-14_long12_8_2","OKV-14_long12_9_2","OKV-14_long12_10_2","OKV-14_long12_11_2","OKV-14_long12_12_2","OKV-14_long13_1_2","OKV-14_long13_2_2","OKV-14_long13_3_2","OKV-14_long13_4_2","OKV-14_long13_5_2","OKV-14_long13_6_2","OKV-14_long14_1_2","OKV-14_long14_2_2","OKV-14_long14_3_2","OKV-14_long14_4_2","OKV-14_long14_5_2","OKV-14_long14_6_2","OKV-14_long15_1_2","OKV-14_long15_2_2","OKV-14_long15_3_2","OKV-14_long15_4_2","OKV-14_long15_5_2","OKV-14_long15_6_2","OKV-14_2_16_2","OKV-14_2_56_2","OKV-14_2_68_2","OKV-14_2_37_2","OKV-14_long16_1_2","OKV-14_long16_2_2","OKV-14_long16_3_2","OKV-14_long16_4_2","OKV-14_long16_5_2","OKV-14_long16_6_2","OKV-14_long1_7_2","OKV-14_long1_8_2","OKV-14_long1_9_2","OKV-14_long1_10_2","OKV-14_long1_11_2","OKV-14_long1_12_2","OKV-14_long2_7_2","OKV-14_long2_8_2","OKV-14_long2_9_2","OKV-14_long2_10_2","OKV-14_long2_11_2","OKV-14_long2_12_2","OKV-14_long4_7_2","OKV-14_long4_8_2","OKV-14_long4_9_2","OKV-14_long4_10_2","OKV-14_long4_11_2","OKV-14_long4_12_2","OKV-14_long5_7_2","OKV-14_long5_8_2","OKV-14_long5_9_2","OKV-14_long5_10_2","OKV-14_long5_11_2"],["OKV-14_long11_13_2","OKV-14_long11_14_2","OKV-14_long11_15_2","OKV-14_long11_16_2","OKV-14_long11_17_2","OKV-14_long11_18_2","OKV-14_2_34_2","OKV-14_2_64_2","OKV-14_2_20_2","OKV-14_2_17_2","OKV-14_long12_18_2","OKV-14_long12_19_2","OKV-14_long12_20_2","OKV-14_long12_22_2","OKV-14_long12_23_2","OKV-14_long12_24_2","OKV-14_long13_13_2","OKV-14_long13_14_2","OKV-14_long13_15_2","OKV-14_long13_16_2","OKV-14_long13_17_2","OKV-14_long13_18_2","OKV-14_long14_14_2","OKV-14_long14_15_2","OKV-14_long14_16_2","OKV-14_long14_17_2","OKV-14_long14_18_2","OKV-14_long15_14_2","OKV-14_long15_15_2","OKV-14_long15_16_2","OKV-14_long15_17_2","OKV-14_long15_18_2","OKV-14_2_50_2","OKV-14_2_22_2","OKV-14_more_3_2","OKV-14_phrases_2_2","OKV-14_long16_13_2","OKV-14_long16_14_2","OKV-14_long16_15_2","OKV-14_long16_16_2","OKV-14_long16_17_2","OKV-14_long16_18_2","OKV-14_long1_19_2","OKV-14_long1_20_2","OKV-14_long1_21_2","OKV-14_long1_22_2","OKV-14_long1_23_2","OKV-14_long1_24_2","OKV-14_long2_19_2","OKV-14_long2_20_2","OKV-14_long2_21_2","OKV-14_long2_22_2","OKV-14_long2_23_2","OKV-14_long2_24_2","OKV-14_2_9_2","OKV-14_2_46_2","OKV-14_2_47_2","OKV-14_2_55_2","OKV-14_long4_19_2","OKV-14_long4_20_2","OKV-14_long4_21_2","OKV-14_long4_22_2","OKV-14_long4_23_2","OKV-14_long4_24_2","OKV-14_long5_19_2","OKV-14_long5_20_2","OKV-14_long5_21_2","OKV-14_long5_22_2","OKV-14_long5_23_2","OKV-14_long6_19_2","OKV-14_long6_20_2","OKV-14_long6_21_2","OKV-14_long6_22_2","OKV-14_long6_23_2","OKV-14_long6_24_2","OKV-14_long8_19_2","OKV-14_long8_20_2","OKV-14_long8_21_2","OKV-14_long8_22_2","OKV-14_long8_23_2","OKV-14_long8_24_2","OKV-14_more_4_2","OKV-14_2_61_2","OKV-14_2_59_2","OKV-14_2_35_2","OKV-14_long9_19_2","OKV-14_long9_20_2","OKV-14_long9_21_2","OKV-14_long9_22_2","OKV-14_long9_23_2","OKV-14_long9_24_2","OKV-14_long10_19_2","OKV-14_long10_20_2","OKV-14_long10_21_2","OKV-14_long10_22_2","OKV-14_long10_23_2","OKV-14_long10_24_2","OKV-14_long11_19_2","OKV-14_long11_20_2","OKV-14_long11_21_2","OKV-14_long11_22_2","OKV-14_long11_23_2","OKV-14_long11_24_2","OKV-14_2_36_2","OKV-14_long13_19_2","OKV-14_long13_20_2","OKV-14_long13_21_2","OKV-14_long13_22_2","OKV-14_long13_23_2","OKV-14_long13_24_2","OKV-14_long14_19_2","OKV-14_long14_20_2","OKV-14_long14_21_2","OKV-14_long14_22_2","OKV-14_long14_23_2","OKV-14_long14_24_2","OKV-14_long15_19_2","OKV-14_long15_20_2","OKV-14_long15_21_2","OKV-14_long15_22_2","OKV-14_long15_23_2","OKV-14_long15_24_2","OKV-14_long16_19_2","OKV-14_long16_20_2","OKV-14_long16_21_2","OKV-14_long16_22_2","OKV-14_long16_23_2","OKV-14_long16_24_2","OKV-14_more_1_2","OKV-14_2_19_2","OKV-14_2_18_2","OKV-14_2_4_2","OKV-14_long1_1_2","OKV-14_long1_2_2","OKV-14_long1_3_2","OKV-14_long1_4_2","OKV-14_long1_5_2","OKV-14_long1_6_2","OKV-14_long2_1_2","OKV-14_long2_2_2","OKV-14_long2_3_2","OKV-14_long2_4_2","OKV-14_long2_5_2","OKV-14_long2_6_2","OKV-14_long4_1_2","OKV-14_long4_2_2","OKV-14_long4_3_2","OKV-14_long4_4_2","OKV-14_long4_5_2","OKV-14_long4_6_2","OKV-14_long5_1_2","OKV-14_long5_2_2","OKV-14_long5_4_2","OKV-14_long5_5_2","OKV-14_long5_6_2","OKV-14_long6_1_2","OKV-14_long6_2_2","OKV-14_long6_3_2","OKV-14_long6_4_2","OKV-14_long6_5_2","OKV-14_long6_6_2","OKV-14_2_5_2","OKV-14_2_39_2","OKV-14_2_29_2","OKV-14_2_31_2","OKV-14_long7_6_2","OKV-14_long7_7_2","OKV-14_long7_8_2","OKV-14_long7_9_2","OKV-14_long7_10_2","OKV-14_long7_12_2","OKV-14_long8_1_2","OKV-14_long8_2_2","OKV-14_long8_3_2","OKV-14_long8_4_2","OKV-14_long8_5_2","OKV-14_long8_6_2","OKV-14_long9_1_2","OKV-14_long9_2_2","OKV-14_long9_3_2","OKV-14_long9_4_2","OKV-14_long9_5_2","OKV-14_long9_6_2","OKV-14_long10_1_2","OKV-14_long10_2_2","OKV-14_long10_3_2","OKV-14_long10_4_2","OKV-14_long10_5_2","OKV-14_long10_6_2","OKV-14_long11_1_2","OKV-14_long11_2_2","OKV-14_long11_3_2","OKV-14_long11_4_2","OKV-14_long11_5_2","OKV-14_long11_6_2","OKV-14_2_27_2","OKV-14_2_58_2","OKV-14_2_12_2","OKV-14_2_53_2","OKV-14_long12_7_2","OKV-14_long12_8_2","OKV-14_long12_9_2","OKV-14_long12_10_2","OKV-14_long12_11_2","OKV-14_long12_12_2","OKV-14_long13_1_2","OKV-14_long13_2_2","OKV-14_long13_3_2","OKV-14_long13_4_2","OKV-14_long13_5_2","OKV-14_long13_6_2","OKV-14_long14_1_2","OKV-14_long14_2_2","OKV-14_long14_3_2","OKV-14_long14_4_2","OKV-14_long14_5_2","OKV-14_long14_6_2","OKV-14_long15_1_2","OKV-14_long15_2_2","OKV-14_long15_3_2","OKV-14_long15_4_2","OKV-14_long15_5_2","OKV-14_long15_6_2","OKV-14_2_16_2","OKV-14_2_56_2","OKV-14_2_68_2","OKV-14_2_37_2","OKV-14_long16_1_2","OKV-14_long16_2_2","OKV-14_long16_3_2","OKV-14_long16_4_2","OKV-14_long16_5_2","OKV-14_long16_6_2","OKV-14_long1_7_2","OKV-14_long1_8_2","OKV-14_long1_9_2","OKV-14_long1_10_2","OKV-14_long1_11_2","OKV-14_long1_12_2","OKV-14_long2_7_2","OKV-14_long2_8_2","OKV-14_long2_9_2","OKV-14_long2_10_2","OKV-14_long2_11_2","OKV-14_long2_12_2","OKV-14_long4_7_2","OKV-14_long4_8_2","OKV-14_long4_9_2","OKV-14_long4_10_2","OKV-14_long4_11_2","OKV-14_long4_12_2","OKV-14_long5_7_2","OKV-14_long5_8_2","OKV-14_long5_9_2","OKV-14_long5_10_2","OKV-14_long5_11_2","OKV-14_2_38_2","OKV-14_2_33_2","OKV-14_2_11_2","OKV-14_2_48_2","OKV-14_long6_7_2","OKV-14_long6_8_2","OKV-14_long6_9_2","OKV-14_long6_10_2","OKV-14_long6_11_2","OKV-14_long6_12_2","OKV-14_long7_13_2","OKV-14_long7_14_2","OKV-14_long7_15_2","OKV-14_long7_16_2","OKV-14_long7_17_2","OKV-14_long7_18_2","OKV-14_long7_19_2","OKV-14_long8_7_2","OKV-14_long8_8_2","OKV-14_long8_9_2","OKV-14_long8_10_2","OKV-14_long8_11_2","OKV-14_long8_12_2","OKV-14_long9_7_2","OKV-14_long9_8_2","OKV-14_long9_9_2","OKV-14_long9_10_2","OKV-14_long9_11_2","OKV-14_long9_12_2","OKV-14_2_49_2","OKV-14_2_28_2","OKV-14_2_32_2","OKV-14_2_67_2","OKV-14_long10_7_2","OKV-14_long10_8_2","OKV-14_long10_9_2","OKV-14_long10_10_2","OKV-14_long10_11_2","OKV-14_long10_12_2","OKV-14_long11_7_2","OKV-14_long11_8_2","OKV-14_long11_9_2","OKV-14_long11_10_2","OKV-14_long11_11_2","OKV-14_long11_12_2","OKV-14_long12_13_2","OKV-14_long12_14_2","OKV-14_long12_15_2","OKV-14_long12_16_2","OKV-14_long12_17_2","OKV-14_long13_7_2","OKV-14_long13_8_2","OKV-14_long13_9_2","OKV-14_long13_10_2","OKV-14_long13_11_2","OKV-14_long13_12_2","OKV-14_2_41_2","OKV-14_2_42_2","OKV-14_2_52_2","OKV-14_2_51_2","OKV-14_long14_8_2","OKV-14_long14_9_2","OKV-14_long14_10_2","OKV-14_long14_11_2","OKV-14_long14_12_2","OKV-14_long14_13_2","OKV-14_long15_7_2","OKV-14_long15_8_2","OKV-14_long15_9_2","OKV-14_long15_10_2","OKV-14_long15_11_2","OKV-14_long15_12_2","OKV-14_long16_7_2","OKV-14_long16_8_2","OKV-14_long16_9_2","OKV-14_long16_10_2","OKV-14_long16_11_2","OKV-14_long16_12_2","OKV-14_long1_13_2","OKV-14_long1_14_2","OKV-14_long1_15_2","OKV-14_long1_16_2","OKV-14_long1_17_2","OKV-14_long1_18_2","OKV-14_long2_13_2","OKV-14_long2_14_2","OKV-14_long2_15_2","OKV-14_long2_16_2","OKV-14_long2_17_2","OKV-14_long2_18_2","OKV-14_2_14_2","OKV-14_2_6_2","OKV-14_2_43_2","OKV-14_2_25_2","OKV-14_long4_13_2","OKV-14_long4_14_2","OKV-14_long4_15_2","OKV-14_long4_16_2","OKV-14_long4_17_2","OKV-14_long4_18_2","OKV-14_long5_12_2","OKV-14_long5_13_2","OKV-14_long5_14_2","OKV-14_long5_16_2","OKV-14_long5_17_2","OKV-14_long5_18_2","OKV-14_long6_13_2","OKV-14_long6_14_2","OKV-14_long6_15_2","OKV-14_long6_16_2","OKV-14_long6_17_2","OKV-14_long6_18_2","OKV-14_2_26_2","OKV-14_2_21_2","OKV-14_2_65_2","OKV-14_phrases_1_2","OKV-14_long8_13_2","OKV-14_long8_14_2","OKV-14_long8_16_2","OKV-14_long8_17_2","OKV-14_long8_18_2","OKV-14_long9_13_2","OKV-14_long9_14_2","OKV-14_long9_15_2","OKV-14_long9_16_2","OKV-14_long9_17_2","OKV-14_long9_18_2","OKV-14_long10_13_2","OKV-14_long10_14_2","OKV-14_long10_15_2","OKV-14_long10_16_2","OKV-14_long10_17_2","OKV-14_long10_18_2"]],"OKV-15":[["OKV-15_more_1_2","OKV-15_long22_22_2","OKV-15_long22_10_2","OKV-15_long22_8_2","OKV-15_long22_23_2","OKV-15_2_5_2","OKV-15_long22_24_2","OKV-15_long29_5_2","OKV-15_long29_4_2","OKV-15_2_4_2","OKV-15_long22_9_2","OKV-15_long22_12_2","OKV-15_long22_11_2","OKV-15_long22_15_2","OKV-15_2_1_2","OKV-15_long32_23_2","OKV-15_long29_6_2","OKV-15_long22_13_2","OKV-15_long29_7_2","OKV-15_2_2_2","OKV-15_long32_24_2","OKV-15_long22_16_2","OKV-15_long29_8_2","OKV-15_long32_25_2","OKV-15_long32_27_2","OKV-15_phrases_2_2","OKV-15_long22_17_2","OKV-15_long32_26_2","OKV-15_long22_18_2","OKV-15_phrases_1_2","OKV-15_long22_2_2","OKV-15_long22_19_2","OKV-15_long22_4_2","OKV-15_long22_5_2","OKV-15_2_3_2","OKV-15_long29_3_2","OKV-15_long22_3_2","OKV-15_long22_20_2","OKV-15_long22_6_2","OKV-15_more_2_2","OKV-15_long22_21_2","OKV-15_long29_9_2","OKV-15_long22_7_2","OKV-15_long29_2_2"],["OKV-15_2_5_2","OKV-15_long22_24_2","OKV-15_long29_5_2","OKV-15_long29_4_2","OKV-15_2_4_2","OKV-15_long22_9_2","OKV-15_long22_12_2","OKV-15_long22_11_2","OKV-15_long22_15_2","OKV-15_2_1_2","OKV-15_long32_23_2","OKV-15_long29_6_2","OKV-15_long22_13_2","OKV-15_long29_7_2","OKV-15_2_2_2","OKV-15_long32_24_2","OKV-15_long22_16_2","OKV-15_long29_8_2","OKV-15_long32_25_2","OKV-15_long32_27_2","OKV-15_phrases_2_2","OKV-15_long22_17_2","OKV-15_long32_26_2","OKV-15_long22_18_2","OKV-15_phrases_1_2","OKV-15_long22_2_2","OKV-15_long22_19_2","OKV-15_long22_4_2","OKV-15_long22_5_2","OKV-15_2_3_2","OKV-15_long29_3_2","OKV-15_long22_3_2","OKV-15_long22_20_2","OKV-15_long22_6_2","OKV-15_more_2_2","OKV-15_long22_21_2","OKV-15_long29_9_2","OKV-15_long22_7_2","OKV-15_long29_2_2","OKV-15_more_1_2","OKV-15_long22_22_2","OKV-15_long22_10_2","OKV-15_long22_8_2","OKV-15_long22_23_2"],["OKV-15_2_4_2","OKV-15_long22_9_2","OKV-15_long22_12_2","OKV-15_long22_11_2","OKV-15_long22_15_2","OKV-15_2_1_2","OKV-15_long32_23_2","OKV-15_long29_6_2","OKV-15_long22_13_2","OKV-15_long29_7_2","OKV-15_2_2_2","OKV-15_long32_24_2","OKV-15_long22_16_2","OKV-15_long29_8_2","OKV-15_long32_25_2","OKV-15_long32_27_2","OKV-15_phrases_2_2","OKV-15_long22_17_2","OKV-15_long32_26_2","OKV-15_long22_18_2","OKV-15_phrases_1_2","OKV-15_long22_2_2","OKV-15_long22_19_2","OKV-15_long22_4_2","OKV-15_long22_5_2","OKV-15_2_3_2","OKV-15_long29_3_2","OKV-15_long22_3_2","OKV-15_long22_20_2","OKV-15_long22_6_2","OKV-15_more_2_2","OKV-15_long22_21_2","OKV-15_long29_9_2","OKV-15_long22_7_2","OKV-15_long29_2_2","OKV-15_more_1_2","OKV-15_long22_22_2","OKV-15_long22_10_2","OKV-15_long22_8_2","OKV-15_long22_23_2","OKV-15_2_5_2","OKV-15_long22_24_2","OKV-15_long29_5_2","OKV-15_long29_4_2"]],"OKV-16":[["OKV-16_more_1_2","OKV-16_long32_24_2","OKV-16_long29_12_2","OKV-16_long22_19_2","OKV-16_long32_27_2","OKV-16_more_2_2","OKV-16_long22_20_2","OKV-16_long32_25_2","OKV-16_long22_3_2","OKV-16_2_5_2","OKV-16_long22_22_2","OKV-16_long22_2_2","OKV-16_long22_21_2","OKV-16_long29_14_2","OKV-16_2_2_2","OKV-16_long32_26_2","OKV-16_long22_4_2","OKV-16_long29_15_2","OKV-16_long22_5_2","OKV-16_2_3_2","OKV-16_long22_23_2","OKV-16_long22_24_2","OKV-16_long29_13_2","OKV-16_long22_7_2","OKV-16_long22_6_2","OKV-16_2_1_2","OKV-16_long22_8_2","OKV-16_long22_10_2","OKV-16_long22_15_2","OKV-16_phrases_1_2","OKV-16_long29_17_2","OKV-16_long22_9_2","OKV-16_long29_16_2","OKV-16_long22_11_2","OKV-16_2_4_2","OKV-16_long22_12_2","OKV-16_long29_11_2","OKV-16_long22_17_2","OKV-16_long32_23_2","OKV-16_phrases_2_2","OKV-16_long22_16_2","OKV-16_long22_13_2","OKV-16_long22_18_2","OKV-16_long29_18_2"],["OKV-16_more_2_2","OKV-16_long22_20_2","OKV-16_long32_25_2","OKV-16_long22_3_2","OKV-16_2_5_2","OKV-16_long22_22_2","OKV-16_long22_2_2","OKV-16_long22_21_2","OKV-16_long29_14_2","OKV-16_2_2_2","OKV-16_long32_26_2","OKV-16_long22_4_2","OKV-16_long29_15_2","OKV-16_long22_5_2","OKV-16_2_3_2","OKV-16_long22_23_2","OKV-16_long22_24_2","OKV-16_long29_13_2","OKV-16_long22_7_2","OKV-16_long22_6_2","OKV-16_2_1_2","OKV-16_long22_8_2","OKV-16_long22_10_2","OKV-16_long22_15_2","OKV-16_phrases_1_2","OKV-16_long29_17_2","OKV-16_long22_9_2","OKV-16_long29_16_2","OKV-16_long22_11_2","OKV-16_2_4_2","OKV-16_long22_12_2","OKV-16_long29_11_2","OKV-16_long22_17_2","OKV-16_long32_23_2","OKV-16_phrases_2_2","OKV-16_long22_16_2","OKV-16_long22_13_2","OKV-16_long22_18_2","OKV-16_long29_18_2","OKV-16_more_1_2","OKV-16_long32_24_2","OKV-16_long29_12_2","OKV-16_long22_19_2","OKV-16_long32_27_2"],["OKV-16_2_5_2","OKV-16_long22_22_2","OKV-16_long22_2_2","OKV-16_long22_21_2","OKV-16_long29_14_2","OKV-16_2_2_2","OKV-16_long32_26_2","OKV-16_long22_4_2","OKV-16_long29_15_2","OKV-16_long22_5_2","OKV-16_2_3_2","OKV-16_long22_23_2","OKV-16_long22_24_2","OKV-16_long29_13_2","OKV-16_long22_7_2","OKV-16_long22_6_2","OKV-16_2_1_2","OKV-16_long22_8_2","OKV-16_long22_10_2","OKV-16_long22_15_2","OKV-16_phrases_1_2","OKV-16_long29_17_2","OKV-16_long22_9_2","OKV-16_long29_16_2","OKV-16_long22_11_2","OKV-16_2_4_2","OKV-16_long22_12_2","OKV-16_long29_11_2","OKV-16_long22_17_2","OKV-16_long32_23_2","OKV-16_phrases_2_2","OKV-16_long22_16_2","OKV-16_long22_13_2","OKV-16_long22_18_2","OKV-16_long29_18_2","OKV-16_more_1_2","OKV-16_long32_24_2","OKV-16_long29_12_2","OKV-16_long22_19_2","OKV-16_long32_27_2","OKV-16_more_2_2","OKV-16_long22_20_2","OKV-16_long32_25_2","OKV-16_long22_3_2"]],"OKV-17":[["OKV-17_more_1_2","OKV-17_long22_27_2","OKV-17_long22_5_2","OKV-17_long29_20_2","OKV-17_long22_6_2","OKV-17_plus_1_2","OKV-17_long22_9_2","OKV-17_long22_7_2","OKV-17_long22_26_2","OKV-17_phrases_2_2","OKV-17_long22_8_2","OKV-17_long22_28_2","OKV-17_long29_23_2","OKV-17_long22_10_2","OKV-17_long22_29_2","OKV-17_2_1_2","OKV-17_long22_11_2","OKV-17_long22_30_2","OKV-17_long22_12_2","OKV-17_long22_31_2","OKV-17_2_3_2","OKV-17_long32_23_2","OKV-17_long29_24_2","OKV-17_long32_24_2","OKV-17_long29_21_2","OKV-17_2_2_2","OKV-17_long32_25_2","OKV-17_long22_32_2","OKV-17_long22_13_2","OKV-17_phrases_1_2","OKV-17_long32_29_2","OKV-17_long22_33_2","OKV-17_long29_26_2","OKV-17_long32_26_2","OKV-17_long29_25_2","OKV-17_more_2_2","OKV-17_long32_27_2","OKV-17_long29_22_2","OKV-17_long22_2_2","OKV-17_long32_30_2","OKV-17_2_4_2","OKV-17_long32_31_2","OKV-17_long22_3_2","OKV-17_long29_27_2","OKV-17_long22_4_2"],["OKV-17_plus_1_2","OKV-17_long22_9_2","OKV-17_long22_7_2","OKV-17_long22_26_2","OKV-17_phrases_2_2","OKV-17_long22_8_2","OKV-17_long22_28_2","OKV-17_long29_23_2","OKV-17_long22_10_2","OKV-17_long22_29_2","OKV-17_2_1_2","OKV-17_long22_11_2","OKV-17_long22_30_2","OKV-17_long22_12_2","OKV-17_long22_31_2","OKV-17_2_3_2","OKV-17_long32_23_2","OKV-17_long29_24_2","OKV-17_long32_24_2","OKV-17_long29_21_2","OKV-17_2_2_2","OKV-17_long32_25_2","OKV-17_long22_32_2","OKV-17_long22_13_2","OKV-17_phrases_1_2","OKV-17_long32_29_2","OKV-17_long22_33_2","OKV-17_long29_26_2","OKV-17_long32_26_2","OKV-17_long29_25_2","OKV-17_more_2_2","OKV-17_long32_27_2","OKV-17_long29_22_2","OKV-17_long22_2_2","OKV-17_long32_30_2","OKV-17_2_4_2","OKV-17_long32_31_2","OKV-17_long22_3_2","OKV-17_long29_27_2","OKV-17_long22_4_2","OKV-17_more_1_2","OKV-17_long22_27_2","OKV-17_long22_5_2","OKV-17_long29_20_2","OKV-17_long22_6_2"],["OKV-17_phrases_2_2","OKV-17_long22_8_2","OKV-17_long22_28_2","OKV-17_long29_23_2","OKV-17_long22_10_2","OKV-17_long22_29_2","OKV-17_2_1_2","OKV-17_long22_11_2","OKV-17_long22_30_2","OKV-17_long22_12_2","OKV-17_long22_31_2","OKV-17_2_3_2","OKV-17_long32_23_2","OKV-17_long29_24_2","OKV-17_long32_24_2","OKV-17_long29_21_2","OKV-17_2_2_2","OKV-17_long32_25_2","OKV-17_long22_32_2","OKV-17_long22_13_2","OKV-17_phrases_1_2","OKV-17_long32_29_2","OKV-17_long22_33_2","OKV-17_long29_26_2","OKV-17_long32_26_2","OKV-17_long29_25_2","OKV-17_more_2_2","OKV-17_long32_27_2","OKV-17_long29_22_2","OKV-17_long22_2_2","OKV-17_long32_30_2","OKV-17_2_4_2","OKV-17_long32_31_2","OKV-17_long22_3_2","OKV-17_long29_27_2","OKV-17_long22_4_2","OKV-17_more_1_2","OKV-17_long22_27_2","OKV-17_long22_5_2","OKV-17_long29_20_2","OKV-17_long22_6_2","OKV-17_plus_1_2","OKV-17_long22_9_2","OKV-17_long22_7_2","OKV-17_long22_26_2"]],"OKV-18":[["OKV-18_more_1_2","OKV-18_long22_36_2","OKV-18_long22_12_2","OKV-18_long29_30_2","OKV-18_long22_13_2","OKV-18_2_2_2","OKV-18_long32_23_2","OKV-18_long22_37_2","OKV-18_long32_24_2","OKV-18_2_5_2","OKV-18_long22_26_2","OKV-18_long32_26_2","OKV-18_long29_31_2","OKV-18_long32_25_2","OKV-18_2_1_2","OKV-18_long32_27_2","OKV-18_long22_27_2","OKV-18_long29_32_2","OKV-18_long22_2_2","OKV-18_more_2_2","OKV-18_long22_4_2","OKV-18_long22_5_2","OKV-18_long22_3_2","OKV-18_long22_28_2","OKV-18_phrases_2_2","OKV-18_long22_39_2","OKV-18_long22_30_2","OKV-18_long29_34_2","OKV-18_long22_6_2","OKV-18_phrases_1_2","OKV-18_long22_7_2","OKV-18_long22_31_2","OKV-18_long22_38_2","OKV-18_long22_8_2","OKV-18_2_4_2","OKV-18_long22_10_2","OKV-18_long22_9_2","OKV-18_long22_32_2","OKV-18_long22_29_2","OKV-18_2_3_2","OKV-18_long22_11_2","OKV-18_long29_33_2","OKV-18_long22_33_2","OKV-18_long29_29_2"],["OKV-18_2_2_2","OKV-18_long32_23_2","OKV-18_long22_37_2","OKV-18_long32_24_2","OKV-18_2_5_2","OKV-18_long22_26_2","OKV-18_long32_26_2","OKV-18_long29_31_2","OKV-18_long32_25_2","OKV-18_2_1_2","OKV-18_long32_27_2","OKV-18_long22_27_2","OKV-18_long29_32_2","OKV-18_long22_2_2","OKV-18_more_2_2","OKV-18_long22_4_2","OKV-18_long22_5_2","OKV-18_long22_3_2","OKV-18_long22_28_2","OKV-18_phrases_2_2","OKV-18_long22_39_2","OKV-18_long22_30_2","OKV-18_long29_34_2","OKV-18_long22_6_2","OKV-18_phrases_1_2","OKV-18_long22_7_2","OKV-18_long22_31_2","OKV-18_long22_38_2","OKV-18_long22_8_2","OKV-18_2_4_2","OKV-18_long22_10_2","OKV-18_long22_9_2","OKV-18_long22_32_2","OKV-18_long22_29_2","OKV-18_2_3_2","OKV-18_long22_11_2","OKV-18_long29_33_2","OKV-18_long22_33_2","OKV-18_long29_29_2","OKV-18_more_1_2","OKV-18_long22_36_2","OKV-18_long22_12_2","OKV-18_long29_30_2","OKV-18_long22_13_2"],["OKV-18_2_5_2","OKV-18_long22_26_2","OKV-18_long32_26_2","OKV-18_long29_31_2","OKV-18_long32_25_2","OKV-18_2_1_2","OKV-18_long32_27_2","OKV-18_long22_27_2","OKV-18_long29_32_2","OKV-18_long22_2_2","OKV-18_more_2_2","OKV-18_long22_4_2","OKV-18_long22_5_2","OKV-18_long22_3_2","OKV-18_long22_28_2","OKV-18_phrases_2_2","OKV-18_long22_39_2","OKV-18_long22_30_2","OKV-18_long29_34_2","OKV-18_long22_6_2","OKV-18_phrases_1_2","OKV-18_long22_7_2","OKV-18_long22_31_2","OKV-18_long22_38_2","OKV-18_long22_8_2","OKV-18_2_4_2","OKV-18_long22_10_2","OKV-18_long22_9_2","OKV-18_long22_32_2","OKV-18_long22_29_2","OKV-18_2_3_2","OKV-18_long22_11_2","OKV-18_long29_33_2","OKV-18_long22_33_2","OKV-18_long29_29_2","OKV-18_more_1_2","OKV-18_long22_36_2","OKV-18_long22_12_2","OKV-18_long29_30_2","OKV-18_long22_13_2","OKV-18_2_2_2","OKV-18_long32_23_2","OKV-18_long22_37_2","OKV-18_long32_24_2"]],"OKV-19":[["OKV-19_more_1_2","OKV-19_long22_29_2","OKV-19_long22_4_2","OKV-19_long22_30_2","OKV-19_long22_2_2","OKV-19_2_5_2","OKV-19_long22_31_2","OKV-19_long22_3_2","OKV-19_long29_38_2","OKV-19_2_3_2","OKV-19_long22_5_2","OKV-19_long22_32_2","OKV-19_long29_39_2","OKV-19_long22_7_2","OKV-19_2_1_2","OKV-19_long22_6_2","OKV-19_long22_8_2","OKV-19_long29_40_2","OKV-19_long22_33_2","OKV-19_2_2_2","OKV-19_long22_10_2","OKV-19_long22_37_2","OKV-19_long22_36_2","OKV-19_long22_11_2","OKV-19_more_2_2","OKV-19_long29_41_2","OKV-19_long22_9_2","OKV-19_long22_12_2","OKV-19_long22_26_2","OKV-19_phrases_1_2","OKV-19_long22_13_2","OKV-19_long32_25_2","OKV-19_long29_36_2","OKV-19_long22_27_2","OKV-19_2_4_2","OKV-19_long32_26_2","OKV-19_long32_24_2","OKV-19_long29_37_2","OKV-19_long32_23_2","OKV-19_phrases_2_2","OKV-19_long32_27_2","OKV-19_long22_28_2","OKV-19_long22_39_2","OKV-19_long22_38_2"],["OKV-19_2_5_2","OKV-19_long22_31_2","OKV-19_long22_3_2","OKV-19_long29_38_2","OKV-19_2_3_2","OKV-19_long22_5_2","OKV-19_long22_32_2","OKV-19_long29_39_2","OKV-19_long22_7_2","OKV-19_2_1_2","OKV-19_long22_6_2","OKV-19_long22_8_2","OKV-19_long29_40_2","OKV-19_long22_33_2","OKV-19_2_2_2","OKV-19_long22_10_2","OKV-19_long22_37_2","OKV-19_long22_36_2","OKV-19_long22_11_2","OKV-19_more_2_2","OKV-19_long29_41_2","OKV-19_long22_9_2","OKV-19_long22_12_2","OKV-19_long22_26_2","OKV-19_phrases_1_2","OKV-19_long22_13_2","OKV-19_long32_25_2","OKV-19_long29_36_2","OKV-19_long22_27_2","OKV-19_2_4_2","OKV-19_long32_26_2","OKV-19_long32_24_2","OKV-19_long29_37_2","OKV-19_long32_23_2","OKV-19_phrases_2_2","OKV-19_long32_27_2","OKV-19_long22_28_2","OKV-19_long22_39_2","OKV-19_long22_38_2","OKV-19_more_1_2","OKV-19_long22_29_2","OKV-19_long22_4_2","OKV-19_long22_30_2","OKV-19_long22_2_2"],["OKV-19_2_3_2","OKV-19_long22_5_2","OKV-19_long22_32_2","OKV-19_long29_39_2","OKV-19_long22_7_2","OKV-19_2_1_2","OKV-19_long22_6_2","OKV-19_long22_8_2","OKV-19_long29_40_2","OKV-19_long22_33_2","OKV-19_2_2_2","OKV-19_long22_10_2","OKV-19_long22_37_2","OKV-19_long22_36_2","OKV-19_long22_11_2","OKV-19_more_2_2","OKV-19_long29_41_2","OKV-19_long22_9_2","OKV-19_long22_12_2","OKV-19_long22_26_2","OKV-19_phrases_1_2","OKV-19_long22_13_2","OKV-19_long32_25_2","OKV-19_long29_36_2","OKV-19_long22_27_2","OKV-19_2_4_2","OKV-19_long32_26_2","OKV-19_long32_24_2","OKV-19_long29_37_2","OKV-19_long32_23_2","OKV-19_phrases_2_2","OKV-19_long32_27_2","OKV-19_long22_28_2","OKV-19_long22_39_2","OKV-19_long22_38_2","OKV-19_more_1_2","OKV-19_long22_29_2","OKV-19_long22_4_2","OKV-19_long22_30_2","OKV-19_long22_2_2","OKV-19_2_5_2","OKV-19_long22_31_2","OKV-19_long22_3_2","OKV-19_long29_38_2"]],"OKV-20":[["OKV-20_more_1_2","OKV-20_long22_38_2","OKV-20_long22_9_2","OKV-20_long22_11_2","OKV-20_long22_10_2","OKV-20_2_4_2","OKV-20_long22_39_2","OKV-20_long22_12_2","OKV-20_long22_26_2","OKV-20_2_5_2","OKV-20_long22_27_2","OKV-20_long32_23_2","OKV-20_long29_47_2","OKV-20_long22_13_2","OKV-20_plus_1_2","OKV-20_long32_24_2","OKV-20_long22_30_2","OKV-20_long32_26_2","OKV-20_long32_25_2","OKV-20_more_2_2","OKV-20_long22_28_2","OKV-20_long32_27_2","OKV-20_long29_48_2","OKV-20_long22_31_2","OKV-20_phrases_2_2","OKV-20_long22_3_2","OKV-20_long22_29_2","OKV-20_long22_32_2","OKV-20_long29_43_2","OKV-20_phrases_1_2","OKV-20_long22_2_2","OKV-20_long22_4_2","OKV-20_long29_44_2","OKV-20_long22_5_2","OKV-20_2_2_2","OKV-20_long22_33_2","OKV-20_long29_45_2","OKV-20_long22_36_2","OKV-20_long22_6_2","OKV-20_2_1_2","OKV-20_long22_7_2","OKV-20_long22_37_2","OKV-20_long22_8_2","OKV-20_long29_46_2"],["OKV-20_2_4_2","OKV-20_long22_39_2","OKV-20_long22_12_2","OKV-20_long22_26_2","OKV-20_2_5_2","OKV-20_long22_27_2","OKV-20_long32_23_2","OKV-20_long29_47_2","OKV-20_long22_13_2","OKV-20_plus_1_2","OKV-20_long32_24_2","OKV-20_long22_30_2","OKV-20_long32_26_2","OKV-20_long32_25_2","OKV-20_more_2_2","OKV-20_long22_28_2","OKV-20_long32_27_2","OKV-20_long29_48_2","OKV-20_long22_31_2","OKV-20_phrases_2_2","OKV-20_long22_3_2","OKV-20_long22_29_2","OKV-20_long22_32_2","OKV-20_long29_43_2","OKV-20_phrases_1_2","OKV-20_long22_2_2","OKV-20_long22_4_2","OKV-20_long29_44_2","OKV-20_long22_5_2","OKV-20_2_2_2","OKV-20_long22_33_2","OKV-20_long29_45_2","OKV-20_long22_36_2","OKV-20_long22_6_2","OKV-20_2_1_2","OKV-20_long22_7_2","OKV-20_long22_37_2","OKV-20_long22_8_2","OKV-20_long29_46_2","OKV-20_more_1_2","OKV-20_long22_38_2","OKV-20_long22_9_2","OKV-20_long22_11_2","OKV-20_long22_10_2"],["OKV-20_2_5_2","OKV-20_long22_27_2","OKV-20_long32_23_2","OKV-20_long29_47_2","OKV-20_long22_13_2","OKV-20_plus_1_2","OKV-20_long32_24_2","OKV-20_long22_30_2","OKV-20_long32_26_2","OKV-20_long32_25_2","OKV-20_more_2_2","OKV-20_long22_28_2","OKV-20_long32_27_2","OKV-20_long29_48_2","OKV-20_long22_31_2","OKV-20_phrases_2_2","OKV-20_long22_3_2","OKV-20_long22_29_2","OKV-20_long22_32_2","OKV-20_long29_43_2","OKV-20_phrases_1_2","OKV-20_long22_2_2","OKV-20_long22_4_2","OKV-20_long29_44_2","OKV-20_long22_5_2","OKV-20_2_2_2","OKV-20_long22_33_2","OKV-20_long29_45_2","OKV-20_long22_36_2","OKV-20_long22_6_2","OKV-20_2_1_2","OKV-20_long22_7_2","OKV-20_long22_37_2","OKV-20_long22_8_2","OKV-20_long29_46_2","OKV-20_more_1_2","OKV-20_long22_38_2","OKV-20_long22_9_2","OKV-20_long22_11_2","OKV-20_long22_10_2","OKV-20_2_4_2","OKV-20_long22_39_2","OKV-20_long22_12_2","OKV-20_long22_26_2"]],"OKV-22":[["OKV-22_more_1_2","OKV-22_long22_6_2","OKV-22_long29_63_2","OKV-22_long22_8_2","OKV-22_long22_7_2","OKV-22_2_4_2","OKV-22_long22_9_2","OKV-22_long29_51_2","OKV-22_long22_10_2","OKV-22_2_5_2","OKV-22_long32_29_2","OKV-22_long22_12_2","OKV-22_long22_13_2","OKV-22_phrases_1_2","OKV-22_long29_52_2","OKV-22_long22_11_2","OKV-22_long29_53_2","OKV-22_long29_55_2","OKV-22_more_2_2","OKV-22_long32_30_2","OKV-22_long29_50_2","OKV-22_long29_56_2","OKV-22_long32_23_2","OKV-22_2_3_2","OKV-22_long32_24_2","OKV-22_long32_27_2","OKV-22_long32_25_2","OKV-22_long32_26_2","OKV-22_2_1_2","OKV-22_long29_59_2","OKV-22_long22_2_2","OKV-22_long29_61_2","OKV-22_2_2_2","OKV-22_long29_60_2","OKV-22_long29_58_2","OKV-22_long22_3_2","OKV-22_long22_5_2","OKV-22_long22_4_2","OKV-22_phrases_2_2","OKV-22_long32_31_2","OKV-22_long29_62_2","OKV-22_long29_57_2"],["OKV-22_2_4_2","OKV-22_long22_9_2","OKV-22_long29_51_2","OKV-22_long22_10_2","OKV-22_2_5_2","OKV-22_long32_29_2","OKV-22_long22_12_2","OKV-22_long22_13_2","OKV-22_phrases_1_2","OKV-22_long29_52_2","OKV-22_long22_11_2","OKV-22_long29_53_2","OKV-22_long29_55_2","OKV-22_more_2_2","OKV-22_long32_30_2","OKV-22_long29_50_2","OKV-22_long29_56_2","OKV-22_long32_23_2","OKV-22_2_3_2","OKV-22_long32_24_2","OKV-22_long32_27_2","OKV-22_long32_25_2","OKV-22_long32_26_2","OKV-22_2_1_2","OKV-22_long29_59_2","OKV-22_long22_2_2","OKV-22_long29_61_2","OKV-22_2_2_2","OKV-22_long29_60_2","OKV-22_long29_58_2","OKV-22_long22_3_2","OKV-22_long22_5_2","OKV-22_long22_4_2","OKV-22_phrases_2_2","OKV-22_long32_31_2","OKV-22_long29_62_2","OKV-22_long29_57_2","OKV-22_more_1_2","OKV-22_long22_6_2","OKV-22_long29_63_2","OKV-22_long22_8_2","OKV-22_long22_7_2"],["OKV-22_2_5_2","OKV-22_long32_29_2","OKV-22_long22_12_2","OKV-22_long22_13_2","OKV-22_phrases_1_2","OKV-22_long29_52_2","OKV-22_long22_11_2","OKV-22_long29_53_2","OKV-22_long29_55_2","OKV-22_more_2_2","OKV-22_long32_30_2","OKV-22_long29_50_2","OKV-22_long29_56_2","OKV-22_long32_23_2","OKV-22_2_3_2","OKV-22_long32_24_2","OKV-22_long32_27_2","OKV-22_long32_25_2","OKV-22_long32_26_2","OKV-22_2_1_2","OKV-22_long29_59_2","OKV-22_long22_2_2","OKV-22_long29_61_2","OKV-22_2_2_2","OKV-22_long29_60_2","OKV-22_long29_58_2","OKV-22_long22_3_2","OKV-22_long22_5_2","OKV-22_long22_4_2","OKV-22_phrases_2_2","OKV-22_long32_31_2","OKV-22_long29_62_2","OKV-22_long29_57_2","OKV-22_more_1_2","OKV-22_long22_6_2","OKV-22_long29_63_2","OKV-22_long22_8_2","OKV-22_long22_7_2","OKV-22_2_4_2","OKV-22_long22_9_2","OKV-22_long29_51_2","OKV-22_long22_10_2"]],"OKV-23":[["OKV-23_more_1_3","OKV-23_long23_18_3","OKV-23_long30_4_3","OKV-23_long23_22_3","OKV-23_long23_20_3","OKV-23_3_2_3","OKV-23_long23_31_3","OKV-23_long23_21_3","OKV-23_long23_23_3","OKV-23_long23_19_3","OKV-23_3_5_3","OKV-23_long30_5_3","OKV-23_long23_26_3","OKV-23_long23_2_3","OKV-23_long30_6_3","OKV-23_more_2_3","OKV-23_long23_27_3","OKV-23_long23_24_3","OKV-23_long23_32_3","OKV-23_long23_28_3","OKV-23_long23_3_3","OKV-23_3_3_3","OKV-23_long23_4_3","OKV-23_long23_6_3","OKV-23_long23_7_3","OKV-23_phrases_2_3","OKV-23_long23_10_3","OKV-23_long23_9_3","OKV-23_long23_11_3","OKV-23_long23_12_3","OKV-23_phrases_1_3","OKV-23_long23_25_3","OKV-23_long23_30_3","OKV-23_long30_2_3","OKV-23_long23_5_3","OKV-23_long30_3_3","OKV-23_long23_16_3","OKV-23_3_4_3","OKV-23_long23_13_3","OKV-23_long23_15_3","OKV-23_long23_17_3"],["OKV-23_3_2_3","OKV-23_long23_31_3","OKV-23_long23_21_3","OKV-23_long23_23_3","OKV-23_long23_19_3","OKV-23_3_5_3","OKV-23_long30_5_3","OKV-23_long23_26_3","OKV-23_long23_2_3","OKV-23_long30_6_3","OKV-23_more_2_3","OKV-23_long23_27_3","OKV-23_long23_24_3","OKV-23_long23_32_3","OKV-23_long23_28_3","OKV-23_long23_3_3","OKV-23_3_3_3","OKV-23_long23_4_3","OKV-23_long23_6_3","OKV-23_long23_7_3","OKV-23_phrases_2_3","OKV-23_long23_10_3","OKV-23_long23_9_3","OKV-23_long23_11_3","OKV-23_long23_12_3","OKV-23_phrases_1_3","OKV-23_long23_25_3","OKV-23_long23_30_3","OKV-23_long30_2_3","OKV-23_long23_5_3","OKV-23_long30_3_3","OKV-23_long23_16_3","OKV-23_3_4_3","OKV-23_long23_13_3","OKV-23_long23_15_3","OKV-23_long23_17_3","OKV-23_more_1_3","OKV-23_long23_18_3","OKV-23_long30_4_3","OKV-23_long23_22_3","OKV-23_long23_20_3"],["OKV-23_3_5_3","OKV-23_long30_5_3","OKV-23_long23_26_3","OKV-23_long23_2_3","OKV-23_long30_6_3","OKV-23_more_2_3","OKV-23_long23_27_3","OKV-23_long23_24_3","OKV-23_long23_32_3","OKV-23_long23_28_3","OKV-23_long23_3_3","OKV-23_3_3_3","OKV-23_long23_4_3","OKV-23_long23_6_3","OKV-23_long23_7_3","OKV-23_phrases_2_3","OKV-23_long23_10_3","OKV-23_long23_9_3","OKV-23_long23_11_3","OKV-23_long23_12_3","OKV-23_phrases_1_3","OKV-23_long23_25_3","OKV-23_long23_30_3","OKV-23_long30_2_3","OKV-23_long23_5_3","OKV-23_long30_3_3","OKV-23_long23_16_3","OKV-23_3_4_3","OKV-23_long23_13_3","OKV-23_long23_15_3","OKV-23_long23_17_3","OKV-23_more_1_3","OKV-23_long23_18_3","OKV-23_long30_4_3","OKV-23_long23_22_3","OKV-23_long23_20_3","OKV-23_3_2_3","OKV-23_long23_31_3","OKV-23_long23_21_3","OKV-23_long23_23_3","OKV-23_long23_19_3"]],"OKV-24":[["OKV-24_more_1_3","OKV-24_long23_32_3","OKV-24_long30_12_3","OKV-24_long23_26_3","OKV-24_more_2_3","OKV-24_long23_27_3","OKV-24_long23_2_3","OKV-24_long23_28_3","OKV-24_long23_5_3","OKV-24_3_4_3","OKV-24_long23_7_3","OKV-24_long23_6_3","OKV-24_long23_4_3","OKV-24_long23_3_3","OKV-24_3_1_3","OKV-24_long23_9_3","OKV-24_long23_10_3","OKV-24_long23_11_3","OKV-24_3_2_3","OKV-24_long23_13_3","OKV-24_long30_9_3","OKV-24_long23_12_3","OKV-24_long23_30_3","OKV-24_long23_25_3","OKV-24_phrases_2_3","OKV-24_long23_16_3","OKV-24_long23_17_3","OKV-24_phrases_1_3","OKV-24_long23_15_3","OKV-24_long23_31_3","OKV-24_long30_10_3","OKV-24_long23_20_3","OKV-24_3_3_3","OKV-24_long30_8_3","OKV-24_long23_19_3","OKV-24_long23_18_3","OKV-24_long30_11_3","OKV-24_long23_21_3","OKV-24_plus_1_3","OKV-24_long23_24_3","OKV-24_long23_23_3","OKV-24_long23_22_3"],["OKV-24_more_2_3","OKV-24_long23_27_3","OKV-24_long23_2_3","OKV-24_long23_28_3","OKV-24_long23_5_3","OKV-24_3_4_3","OKV-24_long23_7_3","OKV-24_long23_6_3","OKV-24_long23_4_3","OKV-24_long23_3_3","OKV-24_3_1_3","OKV-24_long23_9_3","OKV-24_long23_10_3","OKV-24_long23_11_3","OKV-24_3_2_3","OKV-24_long23_13_3","OKV-24_long30_9_3","OKV-24_long23_12_3","OKV-24_long23_30_3","OKV-24_long23_25_3","OKV-24_phrases_2_3","OKV-24_long23_16_3","OKV-24_long23_17_3","OKV-24_phrases_1_3","OKV-24_long23_15_3","OKV-24_long23_31_3","OKV-24_long30_10_3","OKV-24_long23_20_3","OKV-24_3_3_3","OKV-24_long30_8_3","OKV-24_long23_19_3","OKV-24_long23_18_3","OKV-24_long30_11_3","OKV-24_long23_21_3","OKV-24_plus_1_3","OKV-24_long23_24_3","OKV-24_long23_23_3","OKV-24_long23_22_3","OKV-24_more_1_3","OKV-24_long23_32_3","OKV-24_long30_12_3","OKV-24_long23_26_3"],["OKV-24_3_4_3","OKV-24_long23_7_3","OKV-24_long23_6_3","OKV-24_long23_4_3","OKV-24_long23_3_3","OKV-24_3_1_3","OKV-24_long23_9_3","OKV-24_long23_10_3","OKV-24_long23_11_3","OKV-24_3_2_3","OKV-24_long23_13_3","OKV-24_long30_9_3","OKV-24_long23_12_3","OKV-24_long23_30_3","OKV-24_long23_25_3","OKV-24_phrases_2_3","OKV-24_long23_16_3","OKV-24_long23_17_3","OKV-24_phrases_1_3","OKV-24_long23_15_3","OKV-24_long23_31_3","OKV-24_long30_10_3","OKV-24_long23_20_3","OKV-24_3_3_3","OKV-24_long30_8_3","OKV-24_long23_19_3","OKV-24_long23_18_3","OKV-24_long30_11_3","OKV-24_long23_21_3","OKV-24_plus_1_3","OKV-24_long23_24_3","OKV-24_long23_23_3","OKV-24_long23_22_3","OKV-24_more_1_3","OKV-24_long23_32_3","OKV-24_long30_12_3","OKV-24_long23_26_3","OKV-24_more_2_3","OKV-24_long23_27_3","OKV-24_long23_2_3","OKV-24_long23_28_3","OKV-24_long23_5_3"]],"OKV-25":[["OKV-25_more_1_3","OKV-25_long23_5_3","OKV-25_long30_15_3","OKV-25_long23_7_3","OKV-25_3_2_3","OKV-25_long23_6_3","OKV-25_long23_11_3","OKV-25_long23_9_3","OKV-25_long23_10_3","OKV-25_3_5_3","OKV-25_long23_17_3","OKV-25_long23_16_3","OKV-25_long30_17_3","OKV-25_long23_13_3","OKV-25_3_3_3","OKV-25_long30_16_3","OKV-25_long23_30_3","OKV-25_long23_12_3","OKV-25_3_1_3","OKV-25_long23_20_3","OKV-25_long23_31_3","OKV-25_long23_19_3","OKV-25_long23_18_3","OKV-25_long23_21_3","OKV-25_phrases_2_3","OKV-25_long23_23_3","OKV-25_long23_24_3","OKV-25_phrases_1_3","OKV-25_long23_25_3","OKV-25_long23_26_3","OKV-25_long30_14_3","OKV-25_long23_32_3","OKV-25_more_2_3","OKV-25_long23_2_3","OKV-25_long30_18_3","OKV-25_long23_28_3","OKV-25_long23_22_3","OKV-25_long23_27_3","OKV-25_3_4_3","OKV-25_long23_4_3","OKV-25_long23_3_3","OKV-25_long23_15_3"],["OKV-25_3_2_3","OKV-25_long23_6_3","OKV-25_long23_11_3","OKV-25_long23_9_3","OKV-25_long23_10_3","OKV-25_3_5_3","OKV-25_long23_17_3","OKV-25_long23_16_3","OKV-25_long30_17_3","OKV-25_long23_13_3","OKV-25_3_3_3","OKV-25_long30_16_3","OKV-25_long23_30_3","OKV-25_long23_12_3","OKV-25_3_1_3","OKV-25_long23_20_3","OKV-25_long23_31_3","OKV-25_long23_19_3","OKV-25_long23_18_3","OKV-25_long23_21_3","OKV-25_phrases_2_3","OKV-25_long23_23_3","OKV-25_long23_24_3","OKV-25_phrases_1_3","OKV-25_long23_25_3","OKV-25_long23_26_3","OKV-25_long30_14_3","OKV-25_long23_32_3","OKV-25_more_2_3","OKV-25_long23_2_3","OKV-25_long30_18_3","OKV-25_long23_28_3","OKV-25_long23_22_3","OKV-25_long23_27_3","OKV-25_3_4_3","OKV-25_long23_4_3","OKV-25_long23_3_3","OKV-25_long23_15_3","OKV-25_more_1_3","OKV-25_long23_5_3","OKV-25_long30_15_3","OKV-25_long23_7_3"],["OKV-25_3_5_3","OKV-25_long23_17_3","OKV-25_long23_16_3","OKV-25_long30_17_3","OKV-25_long23_13_3","OKV-25_3_3_3","OKV-25_long30_16_3","OKV-25_long23_30_3","OKV-25_long23_12_3","OKV-25_3_1_3","OKV-25_long23_20_3","OKV-25_long23_31_3","OKV-25_long23_19_3","OKV-25_long23_18_3","OKV-25_long23_21_3","OKV-25_phrases_2_3","OKV-25_long23_23_3","OKV-25_long23_24_3","OKV-25_phrases_1_3","OKV-25_long23_25_3","OKV-25_long23_26_3","OKV-25_long30_14_3","OKV-25_long23_32_3","OKV-25_more_2_3","OKV-25_long23_2_3","OKV-25_long30_18_3","OKV-25_long23_28_3","OKV-25_long23_22_3","OKV-25_long23_27_3","OKV-25_3_4_3","OKV-25_long23_4_3","OKV-25_long23_3_3","OKV-25_long23_15_3","OKV-25_more_1_3","OKV-25_long23_5_3","OKV-25_long30_15_3","OKV-25_long23_7_3","OKV-25_3_2_3","OKV-25_long23_6_3","OKV-25_long23_11_3","OKV-25_long23_9_3","OKV-25_long23_10_3"]],"OKV-26":[["OKV-26_more_1_3","OKV-26_long23_13_3","OKV-26_long32_37_3","OKV-26_long23_12_3","OKV-26_3_2_3","OKV-26_long23_2_3","OKV-26_long32_39_3","OKV-26_long32_40_3","OKV-26_3_3_3","OKV-26_long23_34_3","OKV-26_long23_3_3","OKV-26_long23_36_3","OKV-26_3_4_3","OKV-26_long23_4_3","OKV-26_long23_38_3","OKV-26_long32_36_3","OKV-26_long23_39_3","OKV-26_t3_feat1","OKV-26_long23_5_3","OKV-26_long23_37_3","OKV-26_long23_6_3","OKV-26_3_5_3","OKV-26_long23_40_3","OKV-26_long23_7_3","OKV-26_long32_38_3","OKV-26_t7_life","OKV-26_long23_42_3","OKV-26_long23_41_3","OKV-26_long23_43_3","OKV-26_phrases_1_3","OKV-26_long23_44_3","OKV-26_long23_10_3","OKV-26_long23_9_3","OKV-26_more_2_3","OKV-26_long23_11_3","OKV-26_long23_45_3","OKV-26_long23_46_3","OKV-26_long32_34_3","OKV-26_phrases_2_3","OKV-26_long23_35_3","OKV-26_long32_33_3","OKV-26_long32_35_3"],["OKV-26_3_2_3","OKV-26_long23_2_3","OKV-26_long32_39_3","OKV-26_long32_40_3","OKV-26_3_3_3","OKV-26_long23_34_3","OKV-26_long23_3_3","OKV-26_long23_36_3","OKV-26_3_4_3","OKV-26_long23_4_3","OKV-26_long23_38_3","OKV-26_long32_36_3","OKV-26_long23_39_3","OKV-26_t3_feat1","OKV-26_long23_5_3","OKV-26_long23_37_3","OKV-26_long23_6_3","OKV-26_3_5_3","OKV-26_long23_40_3","OKV-26_long23_7_3","OKV-26_long32_38_3","OKV-26_t7_life","OKV-26_long23_42_3","OKV-26_long23_41_3","OKV-26_long23_43_3","OKV-26_phrases_1_3","OKV-26_long23_44_3","OKV-26_long23_10_3","OKV-26_long23_9_3","OKV-26_more_2_3","OKV-26_long23_11_3","OKV-26_long23_45_3","OKV-26_long23_46_3","OKV-26_long32_34_3","OKV-26_phrases_2_3","OKV-26_long23_35_3","OKV-26_long32_33_3","OKV-26_long32_35_3","OKV-26_more_1_3","OKV-26_long23_13_3","OKV-26_long32_37_3","OKV-26_long23_12_3"],["OKV-26_3_3_3","OKV-26_long23_34_3","OKV-26_long23_3_3","OKV-26_long23_36_3","OKV-26_3_4_3","OKV-26_long23_4_3","OKV-26_long23_38_3","OKV-26_long32_36_3","OKV-26_long23_39_3","OKV-26_t3_feat1","OKV-26_long23_5_3","OKV-26_long23_37_3","OKV-26_long23_6_3","OKV-26_3_5_3","OKV-26_long23_40_3","OKV-26_long23_7_3","OKV-26_long32_38_3","OKV-26_t7_life","OKV-26_long23_42_3","OKV-26_long23_41_3","OKV-26_long23_43_3","OKV-26_phrases_1_3","OKV-26_long23_44_3","OKV-26_long23_10_3","OKV-26_long23_9_3","OKV-26_more_2_3","OKV-26_long23_11_3","OKV-26_long23_45_3","OKV-26_long23_46_3","OKV-26_long32_34_3","OKV-26_phrases_2_3","OKV-26_long23_35_3","OKV-26_long32_33_3","OKV-26_long32_35_3","OKV-26_more_1_3","OKV-26_long23_13_3","OKV-26_long32_37_3","OKV-26_long23_12_3","OKV-26_3_2_3","OKV-26_long23_2_3","OKV-26_long32_39_3","OKV-26_long32_40_3"]],"OKV-27":[["OKV-27_more_1_3","OKV-27_long23_21_3","OKV-27_long23_22_3","OKV-27_long30_22_3","OKV-27_more_2_3","OKV-27_long23_24_3","OKV-27_long30_21_3","OKV-27_long23_23_3","OKV-27_long23_28_3","OKV-27_3_3_3","OKV-27_long23_25_3","OKV-27_long23_2_3","OKV-27_long23_26_3","OKV-27_3_1_3","OKV-27_long23_27_3","OKV-27_long23_4_3","OKV-27_long30_24_3","OKV-27_long23_6_3","OKV-27_3_5_3","OKV-27_long23_7_3","OKV-27_long23_5_3","OKV-27_long30_25_3","OKV-27_long23_9_3","OKV-27_phrases_2_3","OKV-27_long23_12_3","OKV-27_long30_23_3","OKV-27_long23_10_3","OKV-27_phrases_1_3","OKV-27_long23_11_3","OKV-27_long23_13_3","OKV-27_long23_3_3","OKV-27_long30_20_3","OKV-27_3_2_3","OKV-27_long23_16_3","OKV-27_long23_17_3","OKV-27_long23_15_3","OKV-27_3_4_3","OKV-27_long23_19_3","OKV-27_long23_18_3","OKV-27_long30_26_3","OKV-27_long23_20_3"],["OKV-27_more_2_3","OKV-27_long23_24_3","OKV-27_long30_21_3","OKV-27_long23_23_3","OKV-27_long23_28_3","OKV-27_3_3_3","OKV-27_long23_25_3","OKV-27_long23_2_3","OKV-27_long23_26_3","OKV-27_3_1_3","OKV-27_long23_27_3","OKV-27_long23_4_3","OKV-27_long30_24_3","OKV-27_long23_6_3","OKV-27_3_5_3","OKV-27_long23_7_3","OKV-27_long23_5_3","OKV-27_long30_25_3","OKV-27_long23_9_3","OKV-27_phrases_2_3","OKV-27_long23_12_3","OKV-27_long30_23_3","OKV-27_long23_10_3","OKV-27_phrases_1_3","OKV-27_long23_11_3","OKV-27_long23_13_3","OKV-27_long23_3_3","OKV-27_long30_20_3","OKV-27_3_2_3","OKV-27_long23_16_3","OKV-27_long23_17_3","OKV-27_long23_15_3","OKV-27_3_4_3","OKV-27_long23_19_3","OKV-27_long23_18_3","OKV-27_long30_26_3","OKV-27_long23_20_3","OKV-27_more_1_3","OKV-27_long23_21_3","OKV-27_long23_22_3","OKV-27_long30_22_3"],["OKV-27_3_3_3","OKV-27_long23_25_3","OKV-27_long23_2_3","OKV-27_long23_26_3","OKV-27_3_1_3","OKV-27_long23_27_3","OKV-27_long23_4_3","OKV-27_long30_24_3","OKV-27_long23_6_3","OKV-27_3_5_3","OKV-27_long23_7_3","OKV-27_long23_5_3","OKV-27_long30_25_3","OKV-27_long23_9_3","OKV-27_phrases_2_3","OKV-27_long23_12_3","OKV-27_long30_23_3","OKV-27_long23_10_3","OKV-27_phrases_1_3","OKV-27_long23_11_3","OKV-27_long23_13_3","OKV-27_long23_3_3","OKV-27_long30_20_3","OKV-27_3_2_3","OKV-27_long23_16_3","OKV-27_long23_17_3","OKV-27_long23_15_3","OKV-27_3_4_3","OKV-27_long23_19_3","OKV-27_long23_18_3","OKV-27_long30_26_3","OKV-27_long23_20_3","OKV-27_more_1_3","OKV-27_long23_21_3","OKV-27_long23_22_3","OKV-27_long30_22_3","OKV-27_more_2_3","OKV-27_long23_24_3","OKV-27_long30_21_3","OKV-27_long23_23_3","OKV-27_long23_28_3"]],"OKV-28":[["OKV-28_more_1_3","OKV-28_long30_30_3","OKV-28_long23_2_3","OKV-28_long23_28_3","OKV-28_3_4_3","OKV-28_long23_30_3","OKV-28_long23_3_3","OKV-28_long23_4_3","OKV-28_long23_6_3","OKV-28_3_5_3","OKV-28_long23_7_3","OKV-28_long23_5_3","OKV-28_long23_12_3","OKV-28_long23_11_3","OKV-28_3_1_3","OKV-28_long23_10_3","OKV-28_long23_9_3","OKV-28_long23_31_3","OKV-28_more_2_3","OKV-28_long23_13_3","OKV-28_long23_15_3","OKV-28_long30_31_3","OKV-28_long23_16_3","OKV-28_long23_19_3","OKV-28_phrases_2_3","OKV-28_long30_28_3","OKV-28_long23_18_3","OKV-28_phrases_1_3","OKV-28_long23_17_3","OKV-28_long23_21_3","OKV-28_long30_32_3","OKV-28_long23_32_3","OKV-28_3_2_3","OKV-28_long23_23_3","OKV-28_long23_24_3","OKV-28_long30_29_3","OKV-28_long23_20_3","OKV-28_long23_27_3","OKV-28_3_3_3","OKV-28_long23_26_3","OKV-28_long23_25_3","OKV-28_long23_22_3"],["OKV-28_3_4_3","OKV-28_long23_30_3","OKV-28_long23_3_3","OKV-28_long23_4_3","OKV-28_long23_6_3","OKV-28_3_5_3","OKV-28_long23_7_3","OKV-28_long23_5_3","OKV-28_long23_12_3","OKV-28_long23_11_3","OKV-28_3_1_3","OKV-28_long23_10_3","OKV-28_long23_9_3","OKV-28_long23_31_3","OKV-28_more_2_3","OKV-28_long23_13_3","OKV-28_long23_15_3","OKV-28_long30_31_3","OKV-28_long23_16_3","OKV-28_long23_19_3","OKV-28_phrases_2_3","OKV-28_long30_28_3","OKV-28_long23_18_3","OKV-28_phrases_1_3","OKV-28_long23_17_3","OKV-28_long23_21_3","OKV-28_long30_32_3","OKV-28_long23_32_3","OKV-28_3_2_3","OKV-28_long23_23_3","OKV-28_long23_24_3","OKV-28_long30_29_3","OKV-28_long23_20_3","OKV-28_long23_27_3","OKV-28_3_3_3","OKV-28_long23_26_3","OKV-28_long23_25_3","OKV-28_long23_22_3","OKV-28_more_1_3","OKV-28_long30_30_3","OKV-28_long23_2_3","OKV-28_long23_28_3"],["OKV-28_3_5_3","OKV-28_long23_7_3","OKV-28_long23_5_3","OKV-28_long23_12_3","OKV-28_long23_11_3","OKV-28_3_1_3","OKV-28_long23_10_3","OKV-28_long23_9_3","OKV-28_long23_31_3","OKV-28_more_2_3","OKV-28_long23_13_3","OKV-28_long23_15_3","OKV-28_long30_31_3","OKV-28_long23_16_3","OKV-28_long23_19_3","OKV-28_phrases_2_3","OKV-28_long30_28_3","OKV-28_long23_18_3","OKV-28_phrases_1_3","OKV-28_long23_17_3","OKV-28_long23_21_3","OKV-28_long30_32_3","OKV-28_long23_32_3","OKV-28_3_2_3","OKV-28_long23_23_3","OKV-28_long23_24_3","OKV-28_long30_29_3","OKV-28_long23_20_3","OKV-28_long23_27_3","OKV-28_3_3_3","OKV-28_long23_26_3","OKV-28_long23_25_3","OKV-28_long23_22_3","OKV-28_more_1_3","OKV-28_long30_30_3","OKV-28_long23_2_3","OKV-28_long23_28_3","OKV-28_3_4_3","OKV-28_long23_30_3","OKV-28_long23_3_3","OKV-28_long23_4_3","OKV-28_long23_6_3"]],"OKV-30":[["OKV-30_more_1_3","OKV-30_3_58_3","OKV-30_3_37_3","OKV-30_3_11_3","OKV-30_long1_1_3","OKV-30_long1_2_3","OKV-30_long1_3_3","OKV-30_long1_4_3","OKV-30_long1_5_3","OKV-30_long1_6_3","OKV-30_long2_1_3","OKV-30_long2_2_3","OKV-30_long2_3_3","OKV-30_long2_4_3","OKV-30_long2_5_3","OKV-30_long2_6_3","OKV-30_3_19_3","OKV-30_3_22_3","OKV-30_3_24_3","OKV-30_3_20_3","OKV-30_long3_1_3","OKV-30_long3_2_3","OKV-30_long3_3_3","OKV-30_long3_4_3","OKV-30_long3_5_3","OKV-30_long3_6_3","OKV-30_long4_1_3","OKV-30_long4_2_3","OKV-30_long4_3_3","OKV-30_long4_4_3","OKV-30_long4_5_3","OKV-30_long4_6_3","OKV-30_3_21_3","OKV-30_3_33_3","OKV-30_3_32_3","OKV-30_3_30_3","OKV-30_long5_1_3","OKV-30_long5_3_3","OKV-30_long5_4_3","OKV-30_long5_5_3","OKV-30_long5_6_3","OKV-30_long5_7_3","OKV-30_long1_7_3","OKV-30_long1_8_3","OKV-30_long1_9_3","OKV-30_long1_10_3","OKV-30_long1_11_3","OKV-30_long1_12_3","OKV-30_3_49_3","OKV-30_3_4_3","OKV-30_3_53_3","OKV-30_3_52_3","OKV-30_long2_7_3","OKV-30_long2_8_3","OKV-30_long2_9_3","OKV-30_long2_10_3","OKV-30_long2_11_3","OKV-30_long2_12_3","OKV-30_long3_7_3","OKV-30_long3_8_3","OKV-30_long3_9_3","OKV-30_long3_10_3","OKV-30_long3_11_3","OKV-30_long3_12_3","OKV-30_3_62_3","OKV-30_3_16_3","OKV-30_3_29_3","OKV-30_more_2_3","OKV-30_long4_7_3","OKV-30_long4_8_3","OKV-30_long4_9_3","OKV-30_long4_10_3","OKV-30_long4_11_3","OKV-30_long4_12_3","OKV-30_long5_8_3","OKV-30_long5_9_3","OKV-30_long5_10_3","OKV-30_long5_11_3","OKV-30_long5_12_3","OKV-30_long5_13_3","OKV-30_3_12_3","OKV-30_3_14_3","OKV-30_3_15_3","OKV-30_3_47_3","OKV-30_long1_13_3","OKV-30_long1_14_3","OKV-30_long1_15_3","OKV-30_long1_16_3","OKV-30_long1_17_3","OKV-30_long1_18_3","OKV-30_long2_13_3","OKV-30_long2_14_3","OKV-30_long2_15_3","OKV-30_long2_16_3","OKV-30_long2_17_3","OKV-30_3_46_3","OKV-30_3_18_3","OKV-30_3_42_3","OKV-30_3_44_3","OKV-30_long3_13_3","OKV-30_long3_14_3","OKV-30_long3_15_3","OKV-30_long3_16_3","OKV-30_long3_17_3","OKV-30_long3_18_3","OKV-30_3_7_3","OKV-30_3_8_3","OKV-30_3_9_3","OKV-30_more_3_3","OKV-30_long4_13_3","OKV-30_long4_14_3","OKV-30_long4_15_3","OKV-30_long4_16_3","OKV-30_long4_17_3","OKV-30_long4_18_3","OKV-30_3_35_3","OKV-30_3_60_3","OKV-30_3_63_3","OKV-30_3_64_3","OKV-30_long5_14_3","OKV-30_long5_15_3","OKV-30_long5_16_3","OKV-30_long5_17_3","OKV-30_long5_18_3","OKV-30_3_26_3","OKV-30_phrases_1_3","OKV-30_3_57_3","OKV-30_3_59_3","OKV-30_long1_19_3","OKV-30_long1_20_3","OKV-30_long1_21_3","OKV-30_long1_22_3","OKV-30_long1_23_3","OKV-30_long1_24_3","OKV-30_3_38_3","OKV-30_3_51_3","OKV-30_3_48_3","OKV-30_more_4_3","OKV-30_long2_18_3","OKV-30_long2_19_3","OKV-30_long2_20_3","OKV-30_long2_21_3","OKV-30_long2_22_3","OKV-30_long2_23_3","OKV-30_3_13_3","OKV-30_3_23_3","OKV-30_3_54_3","OKV-30_3_55_3","OKV-30_long3_19_3","OKV-30_long3_20_3","OKV-30_long3_21_3","OKV-30_long3_22_3","OKV-30_long3_23_3","OKV-30_long3_24_3","OKV-30_3_56_3","OKV-30_3_10_3","OKV-30_3_36_3","OKV-30_3_5_3","OKV-30_long4_19_3","OKV-30_long4_20_3","OKV-30_long4_21_3","OKV-30_long4_22_3","OKV-30_long4_23_3","OKV-30_long4_24_3","OKV-30_3_31_3","OKV-30_3_68_3","OKV-30_3_25_3","OKV-30_long5_19_3","OKV-30_long5_20_3","OKV-30_long5_21_3","OKV-30_long5_22_3","OKV-30_long5_23_3","OKV-30_long5_24_3"],["OKV-30_long3_7_3","OKV-30_long3_8_3","OKV-30_long3_9_3","OKV-30_long3_10_3","OKV-30_long3_11_3","OKV-30_long3_12_3","OKV-30_3_62_3","OKV-30_3_16_3","OKV-30_3_29_3","OKV-30_more_2_3","OKV-30_long4_7_3","OKV-30_long4_8_3","OKV-30_long4_9_3","OKV-30_long4_10_3","OKV-30_long4_11_3","OKV-30_long4_12_3","OKV-30_long5_8_3","OKV-30_long5_9_3","OKV-30_long5_10_3","OKV-30_long5_11_3","OKV-30_long5_12_3","OKV-30_long5_13_3","OKV-30_3_12_3","OKV-30_3_14_3","OKV-30_3_15_3","OKV-30_3_47_3","OKV-30_long1_13_3","OKV-30_long1_14_3","OKV-30_long1_15_3","OKV-30_long1_16_3","OKV-30_long1_17_3","OKV-30_long1_18_3","OKV-30_long2_13_3","OKV-30_long2_14_3","OKV-30_long2_15_3","OKV-30_long2_16_3","OKV-30_long2_17_3","OKV-30_3_46_3","OKV-30_3_18_3","OKV-30_3_42_3","OKV-30_3_44_3","OKV-30_long3_13_3","OKV-30_long3_14_3","OKV-30_long3_15_3","OKV-30_long3_16_3","OKV-30_long3_17_3","OKV-30_long3_18_3","OKV-30_3_7_3","OKV-30_3_8_3","OKV-30_3_9_3","OKV-30_more_3_3","OKV-30_long4_13_3","OKV-30_long4_14_3","OKV-30_long4_15_3","OKV-30_long4_16_3","OKV-30_long4_17_3","OKV-30_long4_18_3","OKV-30_3_35_3","OKV-30_3_60_3","OKV-30_3_63_3","OKV-30_3_64_3","OKV-30_long5_14_3","OKV-30_long5_15_3","OKV-30_long5_16_3","OKV-30_long5_17_3","OKV-30_long5_18_3","OKV-30_3_26_3","OKV-30_phrases_1_3","OKV-30_3_57_3","OKV-30_3_59_3","OKV-30_long1_19_3","OKV-30_long1_20_3","OKV-30_long1_21_3","OKV-30_long1_22_3","OKV-30_long1_23_3","OKV-30_long1_24_3","OKV-30_3_38_3","OKV-30_3_51_3","OKV-30_3_48_3","OKV-30_more_4_3","OKV-30_long2_18_3","OKV-30_long2_19_3","OKV-30_long2_20_3","OKV-30_long2_21_3","OKV-30_long2_22_3","OKV-30_long2_23_3","OKV-30_3_13_3","OKV-30_3_23_3","OKV-30_3_54_3","OKV-30_3_55_3","OKV-30_long3_19_3","OKV-30_long3_20_3","OKV-30_long3_21_3","OKV-30_long3_22_3","OKV-30_long3_23_3","OKV-30_long3_24_3","OKV-30_3_56_3","OKV-30_3_10_3","OKV-30_3_36_3","OKV-30_3_5_3","OKV-30_long4_19_3","OKV-30_long4_20_3","OKV-30_long4_21_3","OKV-30_long4_22_3","OKV-30_long4_23_3","OKV-30_long4_24_3","OKV-30_3_31_3","OKV-30_3_68_3","OKV-30_3_25_3","OKV-30_long5_19_3","OKV-30_long5_20_3","OKV-30_long5_21_3","OKV-30_long5_22_3","OKV-30_long5_23_3","OKV-30_long5_24_3","OKV-30_more_1_3","OKV-30_3_58_3","OKV-30_3_37_3","OKV-30_3_11_3","OKV-30_long1_1_3","OKV-30_long1_2_3","OKV-30_long1_3_3","OKV-30_long1_4_3","OKV-30_long1_5_3","OKV-30_long1_6_3","OKV-30_long2_1_3","OKV-30_long2_2_3","OKV-30_long2_3_3","OKV-30_long2_4_3","OKV-30_long2_5_3","OKV-30_long2_6_3","OKV-30_3_19_3","OKV-30_3_22_3","OKV-30_3_24_3","OKV-30_3_20_3","OKV-30_long3_1_3","OKV-30_long3_2_3","OKV-30_long3_3_3","OKV-30_long3_4_3","OKV-30_long3_5_3","OKV-30_long3_6_3","OKV-30_long4_1_3","OKV-30_long4_2_3","OKV-30_long4_3_3","OKV-30_long4_4_3","OKV-30_long4_5_3","OKV-30_long4_6_3","OKV-30_3_21_3","OKV-30_3_33_3","OKV-30_3_32_3","OKV-30_3_30_3","OKV-30_long5_1_3","OKV-30_long5_3_3","OKV-30_long5_4_3","OKV-30_long5_5_3","OKV-30_long5_6_3","OKV-30_long5_7_3","OKV-30_long1_7_3","OKV-30_long1_8_3","OKV-30_long1_9_3","OKV-30_long1_10_3","OKV-30_long1_11_3","OKV-30_long1_12_3","OKV-30_3_49_3","OKV-30_3_4_3","OKV-30_3_53_3","OKV-30_3_52_3","OKV-30_long2_7_3","OKV-30_long2_8_3","OKV-30_long2_9_3","OKV-30_long2_10_3","OKV-30_long2_11_3","OKV-30_long2_12_3"],["OKV-30_3_35_3","OKV-30_3_60_3","OKV-30_3_63_3","OKV-30_3_64_3","OKV-30_long5_14_3","OKV-30_long5_15_3","OKV-30_long5_16_3","OKV-30_long5_17_3","OKV-30_long5_18_3","OKV-30_3_26_3","OKV-30_phrases_1_3","OKV-30_3_57_3","OKV-30_3_59_3","OKV-30_long1_19_3","OKV-30_long1_20_3","OKV-30_long1_21_3","OKV-30_long1_22_3","OKV-30_long1_23_3","OKV-30_long1_24_3","OKV-30_3_38_3","OKV-30_3_51_3","OKV-30_3_48_3","OKV-30_more_4_3","OKV-30_long2_18_3","OKV-30_long2_19_3","OKV-30_long2_20_3","OKV-30_long2_21_3","OKV-30_long2_22_3","OKV-30_long2_23_3","OKV-30_3_13_3","OKV-30_3_23_3","OKV-30_3_54_3","OKV-30_3_55_3","OKV-30_long3_19_3","OKV-30_long3_20_3","OKV-30_long3_21_3","OKV-30_long3_22_3","OKV-30_long3_23_3","OKV-30_long3_24_3","OKV-30_3_56_3","OKV-30_3_10_3","OKV-30_3_36_3","OKV-30_3_5_3","OKV-30_long4_19_3","OKV-30_long4_20_3","OKV-30_long4_21_3","OKV-30_long4_22_3","OKV-30_long4_23_3","OKV-30_long4_24_3","OKV-30_3_31_3","OKV-30_3_68_3","OKV-30_3_25_3","OKV-30_long5_19_3","OKV-30_long5_20_3","OKV-30_long5_21_3","OKV-30_long5_22_3","OKV-30_long5_23_3","OKV-30_long5_24_3","OKV-30_more_1_3","OKV-30_3_58_3","OKV-30_3_37_3","OKV-30_3_11_3","OKV-30_long1_1_3","OKV-30_long1_2_3","OKV-30_long1_3_3","OKV-30_long1_4_3","OKV-30_long1_5_3","OKV-30_long1_6_3","OKV-30_long2_1_3","OKV-30_long2_2_3","OKV-30_long2_3_3","OKV-30_long2_4_3","OKV-30_long2_5_3","OKV-30_long2_6_3","OKV-30_3_19_3","OKV-30_3_22_3","OKV-30_3_24_3","OKV-30_3_20_3","OKV-30_long3_1_3","OKV-30_long3_2_3","OKV-30_long3_3_3","OKV-30_long3_4_3","OKV-30_long3_5_3","OKV-30_long3_6_3","OKV-30_long4_1_3","OKV-30_long4_2_3","OKV-30_long4_3_3","OKV-30_long4_4_3","OKV-30_long4_5_3","OKV-30_long4_6_3","OKV-30_3_21_3","OKV-30_3_33_3","OKV-30_3_32_3","OKV-30_3_30_3","OKV-30_long5_1_3","OKV-30_long5_3_3","OKV-30_long5_4_3","OKV-30_long5_5_3","OKV-30_long5_6_3","OKV-30_long5_7_3","OKV-30_long1_7_3","OKV-30_long1_8_3","OKV-30_long1_9_3","OKV-30_long1_10_3","OKV-30_long1_11_3","OKV-30_long1_12_3","OKV-30_3_49_3","OKV-30_3_4_3","OKV-30_3_53_3","OKV-30_3_52_3","OKV-30_long2_7_3","OKV-30_long2_8_3","OKV-30_long2_9_3","OKV-30_long2_10_3","OKV-30_long2_11_3","OKV-30_long2_12_3","OKV-30_long3_7_3","OKV-30_long3_8_3","OKV-30_long3_9_3","OKV-30_long3_10_3","OKV-30_long3_11_3","OKV-30_long3_12_3","OKV-30_3_62_3","OKV-30_3_16_3","OKV-30_3_29_3","OKV-30_more_2_3","OKV-30_long4_7_3","OKV-30_long4_8_3","OKV-30_long4_9_3","OKV-30_long4_10_3","OKV-30_long4_11_3","OKV-30_long4_12_3","OKV-30_long5_8_3","OKV-30_long5_9_3","OKV-30_long5_10_3","OKV-30_long5_11_3","OKV-30_long5_12_3","OKV-30_long5_13_3","OKV-30_3_12_3","OKV-30_3_14_3","OKV-30_3_15_3","OKV-30_3_47_3","OKV-30_long1_13_3","OKV-30_long1_14_3","OKV-30_long1_15_3","OKV-30_long1_16_3","OKV-30_long1_17_3","OKV-30_long1_18_3","OKV-30_long2_13_3","OKV-30_long2_14_3","OKV-30_long2_15_3","OKV-30_long2_16_3","OKV-30_long2_17_3","OKV-30_3_46_3","OKV-30_3_18_3","OKV-30_3_42_3","OKV-30_3_44_3","OKV-30_long3_13_3","OKV-30_long3_14_3","OKV-30_long3_15_3","OKV-30_long3_16_3","OKV-30_long3_17_3","OKV-30_long3_18_3","OKV-30_3_7_3","OKV-30_3_8_3","OKV-30_3_9_3","OKV-30_more_3_3","OKV-30_long4_13_3","OKV-30_long4_14_3","OKV-30_long4_15_3","OKV-30_long4_16_3","OKV-30_long4_17_3","OKV-30_long4_18_3"]],"OKV-31":[["OKV-31_more_1_3","OKV-31_long23_24_3","OKV-31_long23_25_3","OKV-31_long30_35_3","OKV-31_more_2_3","OKV-31_long23_2_3","OKV-31_long23_28_3","OKV-31_long23_3_3","OKV-31_long23_4_3","OKV-31_3_2_3","OKV-31_long23_5_3","OKV-31_long23_7_3","OKV-31_long23_6_3","OKV-31_3_1_3","OKV-31_long23_26_3","OKV-31_long23_11_3","OKV-31_long23_9_3","OKV-31_long30_36_3","OKV-31_3_3_3","OKV-31_long23_10_3","OKV-31_long23_12_3","OKV-31_long30_37_3","OKV-31_long23_27_3","OKV-31_3_5_3","OKV-31_long23_13_3","OKV-31_long30_39_3","OKV-31_long23_15_3","OKV-31_phrases_1_3","OKV-31_long23_16_3","OKV-31_long23_17_3","OKV-31_long30_38_3","OKV-31_long23_18_3","OKV-31_3_4_3","OKV-31_long23_21_3","OKV-31_long30_34_3","OKV-31_long23_20_3","OKV-31_phrases_2_3","OKV-31_long23_19_3","OKV-31_long23_23_3","OKV-31_long23_22_3","OKV-31_long30_40_3"],["OKV-31_more_2_3","OKV-31_long23_2_3","OKV-31_long23_28_3","OKV-31_long23_3_3","OKV-31_long23_4_3","OKV-31_3_2_3","OKV-31_long23_5_3","OKV-31_long23_7_3","OKV-31_long23_6_3","OKV-31_3_1_3","OKV-31_long23_26_3","OKV-31_long23_11_3","OKV-31_long23_9_3","OKV-31_long30_36_3","OKV-31_3_3_3","OKV-31_long23_10_3","OKV-31_long23_12_3","OKV-31_long30_37_3","OKV-31_long23_27_3","OKV-31_3_5_3","OKV-31_long23_13_3","OKV-31_long30_39_3","OKV-31_long23_15_3","OKV-31_phrases_1_3","OKV-31_long23_16_3","OKV-31_long23_17_3","OKV-31_long30_38_3","OKV-31_long23_18_3","OKV-31_3_4_3","OKV-31_long23_21_3","OKV-31_long30_34_3","OKV-31_long23_20_3","OKV-31_phrases_2_3","OKV-31_long23_19_3","OKV-31_long23_23_3","OKV-31_long23_22_3","OKV-31_long30_40_3","OKV-31_more_1_3","OKV-31_long23_24_3","OKV-31_long23_25_3","OKV-31_long30_35_3"],["OKV-31_3_2_3","OKV-31_long23_5_3","OKV-31_long23_7_3","OKV-31_long23_6_3","OKV-31_3_1_3","OKV-31_long23_26_3","OKV-31_long23_11_3","OKV-31_long23_9_3","OKV-31_long30_36_3","OKV-31_3_3_3","OKV-31_long23_10_3","OKV-31_long23_12_3","OKV-31_long30_37_3","OKV-31_long23_27_3","OKV-31_3_5_3","OKV-31_long23_13_3","OKV-31_long30_39_3","OKV-31_long23_15_3","OKV-31_phrases_1_3","OKV-31_long23_16_3","OKV-31_long23_17_3","OKV-31_long30_38_3","OKV-31_long23_18_3","OKV-31_3_4_3","OKV-31_long23_21_3","OKV-31_long30_34_3","OKV-31_long23_20_3","OKV-31_phrases_2_3","OKV-31_long23_19_3","OKV-31_long23_23_3","OKV-31_long23_22_3","OKV-31_long30_40_3","OKV-31_more_1_3","OKV-31_long23_24_3","OKV-31_long23_25_3","OKV-31_long30_35_3","OKV-31_more_2_3","OKV-31_long23_2_3","OKV-31_long23_28_3","OKV-31_long23_3_3","OKV-31_long23_4_3"]],"OKV-33":[["OKV-33_more_1_3","OKV-33_long23_13_3","OKV-33_long23_12_3","OKV-33_long30_43_3","OKV-33_3_3_3","OKV-33_long23_20_3","OKV-33_long23_16_3","OKV-33_long23_17_3","OKV-33_long23_21_3","OKV-33_phrases_2_3","OKV-33_long23_18_3","OKV-33_long23_19_3","OKV-33_long23_23_3","OKV-33_more_2_3","OKV-33_long23_24_3","OKV-33_long23_25_3","OKV-33_long30_46_3","OKV-33_long23_26_3","OKV-33_3_4_3","OKV-33_long30_44_3","OKV-33_long23_27_3","OKV-33_long30_47_3","OKV-33_long23_2_3","OKV-33_3_2_3","OKV-33_long23_28_3","OKV-33_long30_45_3","OKV-33_long23_22_3","OKV-33_phrases_1_3","OKV-33_long23_7_3","OKV-33_long30_48_3","OKV-33_long23_6_3","OKV-33_long23_3_3","OKV-33_3_1_3","OKV-33_long23_5_3","OKV-33_long23_4_3","OKV-33_long23_10_3","OKV-33_3_5_3","OKV-33_long23_9_3","OKV-33_long23_11_3","OKV-33_long23_15_3","OKV-33_long30_42_3"],["OKV-33_3_3_3","OKV-33_long23_20_3","OKV-33_long23_16_3","OKV-33_long23_17_3","OKV-33_long23_21_3","OKV-33_phrases_2_3","OKV-33_long23_18_3","OKV-33_long23_19_3","OKV-33_long23_23_3","OKV-33_more_2_3","OKV-33_long23_24_3","OKV-33_long23_25_3","OKV-33_long30_46_3","OKV-33_long23_26_3","OKV-33_3_4_3","OKV-33_long30_44_3","OKV-33_long23_27_3","OKV-33_long30_47_3","OKV-33_long23_2_3","OKV-33_3_2_3","OKV-33_long23_28_3","OKV-33_long30_45_3","OKV-33_long23_22_3","OKV-33_phrases_1_3","OKV-33_long23_7_3","OKV-33_long30_48_3","OKV-33_long23_6_3","OKV-33_long23_3_3","OKV-33_3_1_3","OKV-33_long23_5_3","OKV-33_long23_4_3","OKV-33_long23_10_3","OKV-33_3_5_3","OKV-33_long23_9_3","OKV-33_long23_11_3","OKV-33_long23_15_3","OKV-33_long30_42_3","OKV-33_more_1_3","OKV-33_long23_13_3","OKV-33_long23_12_3","OKV-33_long30_43_3"],["OKV-33_phrases_2_3","OKV-33_long23_18_3","OKV-33_long23_19_3","OKV-33_long23_23_3","OKV-33_more_2_3","OKV-33_long23_24_3","OKV-33_long23_25_3","OKV-33_long30_46_3","OKV-33_long23_26_3","OKV-33_3_4_3","OKV-33_long30_44_3","OKV-33_long23_27_3","OKV-33_long30_47_3","OKV-33_long23_2_3","OKV-33_3_2_3","OKV-33_long23_28_3","OKV-33_long30_45_3","OKV-33_long23_22_3","OKV-33_phrases_1_3","OKV-33_long23_7_3","OKV-33_long30_48_3","OKV-33_long23_6_3","OKV-33_long23_3_3","OKV-33_3_1_3","OKV-33_long23_5_3","OKV-33_long23_4_3","OKV-33_long23_10_3","OKV-33_3_5_3","OKV-33_long23_9_3","OKV-33_long23_11_3","OKV-33_long23_15_3","OKV-33_long30_42_3","OKV-33_more_1_3","OKV-33_long23_13_3","OKV-33_long23_12_3","OKV-33_long30_43_3","OKV-33_3_3_3","OKV-33_long23_20_3","OKV-33_long23_16_3","OKV-33_long23_17_3","OKV-33_long23_21_3"]],"OKV-34":[["OKV-34_more_1_4","OKV-34_long24_3_4","OKV-34_long24_4_4","OKV-34_long31_2_4","OKV-34_long24_7_4","OKV-34_4_1_4","OKV-34_long24_5_4","OKV-34_long24_6_4","OKV-34_long31_3_4","OKV-34_long24_10_4","OKV-34_4_4_4","OKV-34_long24_28_4","OKV-34_long31_11_4","OKV-34_long24_9_4","OKV-34_long24_8_4","OKV-34_more_2_4","OKV-34_long24_22_4","OKV-34_long24_13_4","OKV-34_long31_8_4","OKV-34_long24_17_4","OKV-34_4_3_4","OKV-34_long24_15_4","OKV-34_long24_23_4","OKV-34_long31_9_4","OKV-34_long33_2_4","OKV-34_plus_1_4","OKV-34_long24_24_4","OKV-34_long24_18_4","OKV-34_long24_25_4","OKV-34_long24_14_4","OKV-34_long24_20_4","OKV-34_phrases_1_4","OKV-34_long33_3_4","OKV-34_long24_19_4","OKV-34_long33_4_4","OKV-34_4_2_4","OKV-34_long33_5_4","OKV-34_long33_9_4","OKV-34_long24_26_4","OKV-34_long33_7_4","OKV-34_long33_6_4","OKV-34_phrases_2_4","OKV-34_long33_8_4","OKV-34_long24_27_4","OKV-34_long31_10_4","OKV-34_long24_2_4"],["OKV-34_4_1_4","OKV-34_long24_5_4","OKV-34_long24_6_4","OKV-34_long31_3_4","OKV-34_long24_10_4","OKV-34_4_4_4","OKV-34_long24_28_4","OKV-34_long31_11_4","OKV-34_long24_9_4","OKV-34_long24_8_4","OKV-34_more_2_4","OKV-34_long24_22_4","OKV-34_long24_13_4","OKV-34_long31_8_4","OKV-34_long24_17_4","OKV-34_4_3_4","OKV-34_long24_15_4","OKV-34_long24_23_4","OKV-34_long31_9_4","OKV-34_long33_2_4","OKV-34_plus_1_4","OKV-34_long24_24_4","OKV-34_long24_18_4","OKV-34_long24_25_4","OKV-34_long24_14_4","OKV-34_long24_20_4","OKV-34_phrases_1_4","OKV-34_long33_3_4","OKV-34_long24_19_4","OKV-34_long33_4_4","OKV-34_4_2_4","OKV-34_long33_5_4","OKV-34_long33_9_4","OKV-34_long24_26_4","OKV-34_long33_7_4","OKV-34_long33_6_4","OKV-34_phrases_2_4","OKV-34_long33_8_4","OKV-34_long24_27_4","OKV-34_long31_10_4","OKV-34_long24_2_4","OKV-34_more_1_4","OKV-34_long24_3_4","OKV-34_long24_4_4","OKV-34_long31_2_4","OKV-34_long24_7_4"],["OKV-34_4_4_4","OKV-34_long24_28_4","OKV-34_long31_11_4","OKV-34_long24_9_4","OKV-34_long24_8_4","OKV-34_more_2_4","OKV-34_long24_22_4","OKV-34_long24_13_4","OKV-34_long31_8_4","OKV-34_long24_17_4","OKV-34_4_3_4","OKV-34_long24_15_4","OKV-34_long24_23_4","OKV-34_long31_9_4","OKV-34_long33_2_4","OKV-34_plus_1_4","OKV-34_long24_24_4","OKV-34_long24_18_4","OKV-34_long24_25_4","OKV-34_long24_14_4","OKV-34_long24_20_4","OKV-34_phrases_1_4","OKV-34_long33_3_4","OKV-34_long24_19_4","OKV-34_long33_4_4","OKV-34_4_2_4","OKV-34_long33_5_4","OKV-34_long33_9_4","OKV-34_long24_26_4","OKV-34_long33_7_4","OKV-34_long33_6_4","OKV-34_phrases_2_4","OKV-34_long33_8_4","OKV-34_long24_27_4","OKV-34_long31_10_4","OKV-34_long24_2_4","OKV-34_more_1_4","OKV-34_long24_3_4","OKV-34_long24_4_4","OKV-34_long31_2_4","OKV-34_long24_7_4","OKV-34_4_1_4","OKV-34_long24_5_4","OKV-34_long24_6_4","OKV-34_long31_3_4","OKV-34_long24_10_4"]],"OKV-35":[["OKV-35_more_1_4","OKV-35_long24_10_4","OKV-35_long24_26_4","OKV-35_long31_15_4","OKV-35_long24_13_4","OKV-35_4_5_4","OKV-35_long24_15_4","OKV-35_long24_17_4","OKV-35_long24_28_4","OKV-35_long24_27_4","OKV-35_4_2_4","OKV-35_long31_16_4","OKV-35_long24_19_4","OKV-35_long33_3_4","OKV-35_long33_2_4","OKV-35_4_1_4","OKV-35_long24_18_4","OKV-35_long31_2_4","OKV-35_long24_14_4","OKV-35_long24_20_4","OKV-35_4_3_4","OKV-35_long33_4_4","OKV-35_long33_6_4","OKV-35_long31_13_4","OKV-35_long33_5_4","OKV-35_phrases_2_4","OKV-35_long33_9_4","OKV-35_long31_3_4","OKV-35_long33_7_4","OKV-35_long24_3_4","OKV-35_long24_2_4","OKV-35_phrases_1_4","OKV-35_long24_23_4","OKV-35_long24_4_4","OKV-35_long24_24_4","OKV-35_more_2_4","OKV-35_long24_5_4","OKV-35_long31_14_4","OKV-35_long33_8_4","OKV-35_long24_8_4","OKV-35_long24_7_4","OKV-35_4_4_4","OKV-35_long24_6_4","OKV-35_long24_9_4","OKV-35_long24_22_4","OKV-35_long24_25_4"],["OKV-35_4_5_4","OKV-35_long24_15_4","OKV-35_long24_17_4","OKV-35_long24_28_4","OKV-35_long24_27_4","OKV-35_4_2_4","OKV-35_long31_16_4","OKV-35_long24_19_4","OKV-35_long33_3_4","OKV-35_long33_2_4","OKV-35_4_1_4","OKV-35_long24_18_4","OKV-35_long31_2_4","OKV-35_long24_14_4","OKV-35_long24_20_4","OKV-35_4_3_4","OKV-35_long33_4_4","OKV-35_long33_6_4","OKV-35_long31_13_4","OKV-35_long33_5_4","OKV-35_phrases_2_4","OKV-35_long33_9_4","OKV-35_long31_3_4","OKV-35_long33_7_4","OKV-35_long24_3_4","OKV-35_long24_2_4","OKV-35_phrases_1_4","OKV-35_long24_23_4","OKV-35_long24_4_4","OKV-35_long24_24_4","OKV-35_more_2_4","OKV-35_long24_5_4","OKV-35_long31_14_4","OKV-35_long33_8_4","OKV-35_long24_8_4","OKV-35_long24_7_4","OKV-35_4_4_4","OKV-35_long24_6_4","OKV-35_long24_9_4","OKV-35_long24_22_4","OKV-35_long24_25_4","OKV-35_more_1_4","OKV-35_long24_10_4","OKV-35_long24_26_4","OKV-35_long31_15_4","OKV-35_long24_13_4"],["OKV-35_4_2_4","OKV-35_long31_16_4","OKV-35_long24_19_4","OKV-35_long33_3_4","OKV-35_long33_2_4","OKV-35_4_1_4","OKV-35_long24_18_4","OKV-35_long31_2_4","OKV-35_long24_14_4","OKV-35_long24_20_4","OKV-35_4_3_4","OKV-35_long33_4_4","OKV-35_long33_6_4","OKV-35_long31_13_4","OKV-35_long33_5_4","OKV-35_phrases_2_4","OKV-35_long33_9_4","OKV-35_long31_3_4","OKV-35_long33_7_4","OKV-35_long24_3_4","OKV-35_long24_2_4","OKV-35_phrases_1_4","OKV-35_long24_23_4","OKV-35_long24_4_4","OKV-35_long24_24_4","OKV-35_more_2_4","OKV-35_long24_5_4","OKV-35_long31_14_4","OKV-35_long33_8_4","OKV-35_long24_8_4","OKV-35_long24_7_4","OKV-35_4_4_4","OKV-35_long24_6_4","OKV-35_long24_9_4","OKV-35_long24_22_4","OKV-35_long24_25_4","OKV-35_more_1_4","OKV-35_long24_10_4","OKV-35_long24_26_4","OKV-35_long31_15_4","OKV-35_long24_13_4","OKV-35_4_5_4","OKV-35_long24_15_4","OKV-35_long24_17_4","OKV-35_long24_28_4","OKV-35_long24_27_4"]],"OKV-36":[["OKV-36_more_1_4","OKV-36_long24_20_4","OKV-36_long24_24_4","OKV-36_long33_2_4","OKV-36_long33_3_4","OKV-36_4_4_4","OKV-36_long31_20_4","OKV-36_long33_5_4","OKV-36_long31_19_4","OKV-36_long33_4_4","OKV-36_long33_8_4","OKV-36_4_5_4","OKV-36_long33_6_4","OKV-36_long33_7_4","OKV-36_long24_26_4","OKV-36_plus_1_4","OKV-36_long33_9_4","OKV-36_long31_21_4","OKV-36_long31_22_4","OKV-36_long24_3_4","OKV-36_4_3_4","OKV-36_long24_2_4","OKV-36_long24_4_4","OKV-36_long31_24_4","OKV-36_long24_7_4","OKV-36_long24_27_4","OKV-36_phrases_2_4","OKV-36_long24_28_4","OKV-36_long24_10_4","OKV-36_long24_6_4","OKV-36_long24_8_4","OKV-36_long24_5_4","OKV-36_phrases_1_4","OKV-36_long24_9_4","OKV-36_long24_15_4","OKV-36_long31_25_4","OKV-36_4_2_4","OKV-36_long24_17_4","OKV-36_long24_13_4","OKV-36_long24_14_4","OKV-36_long24_25_4","OKV-36_more_2_4","OKV-36_long24_18_4","OKV-36_long31_18_4","OKV-36_long24_23_4","OKV-36_long24_19_4","OKV-36_long24_22_4"],["OKV-36_4_4_4","OKV-36_long31_20_4","OKV-36_long33_5_4","OKV-36_long31_19_4","OKV-36_long33_4_4","OKV-36_long33_8_4","OKV-36_4_5_4","OKV-36_long33_6_4","OKV-36_long33_7_4","OKV-36_long24_26_4","OKV-36_plus_1_4","OKV-36_long33_9_4","OKV-36_long31_21_4","OKV-36_long31_22_4","OKV-36_long24_3_4","OKV-36_4_3_4","OKV-36_long24_2_4","OKV-36_long24_4_4","OKV-36_long31_24_4","OKV-36_long24_7_4","OKV-36_long24_27_4","OKV-36_phrases_2_4","OKV-36_long24_28_4","OKV-36_long24_10_4","OKV-36_long24_6_4","OKV-36_long24_8_4","OKV-36_long24_5_4","OKV-36_phrases_1_4","OKV-36_long24_9_4","OKV-36_long24_15_4","OKV-36_long31_25_4","OKV-36_4_2_4","OKV-36_long24_17_4","OKV-36_long24_13_4","OKV-36_long24_14_4","OKV-36_long24_25_4","OKV-36_more_2_4","OKV-36_long24_18_4","OKV-36_long31_18_4","OKV-36_long24_23_4","OKV-36_long24_19_4","OKV-36_long24_22_4","OKV-36_more_1_4","OKV-36_long24_20_4","OKV-36_long24_24_4","OKV-36_long33_2_4","OKV-36_long33_3_4"],["OKV-36_4_5_4","OKV-36_long33_6_4","OKV-36_long33_7_4","OKV-36_long24_26_4","OKV-36_plus_1_4","OKV-36_long33_9_4","OKV-36_long31_21_4","OKV-36_long31_22_4","OKV-36_long24_3_4","OKV-36_4_3_4","OKV-36_long24_2_4","OKV-36_long24_4_4","OKV-36_long31_24_4","OKV-36_long24_7_4","OKV-36_long24_27_4","OKV-36_phrases_2_4","OKV-36_long24_28_4","OKV-36_long24_10_4","OKV-36_long24_6_4","OKV-36_long24_8_4","OKV-36_long24_5_4","OKV-36_phrases_1_4","OKV-36_long24_9_4","OKV-36_long24_15_4","OKV-36_long31_25_4","OKV-36_4_2_4","OKV-36_long24_17_4","OKV-36_long24_13_4","OKV-36_long24_14_4","OKV-36_long24_25_4","OKV-36_more_2_4","OKV-36_long24_18_4","OKV-36_long31_18_4","OKV-36_long24_23_4","OKV-36_long24_19_4","OKV-36_long24_22_4","OKV-36_more_1_4","OKV-36_long24_20_4","OKV-36_long24_24_4","OKV-36_long33_2_4","OKV-36_long33_3_4","OKV-36_4_4_4","OKV-36_long31_20_4","OKV-36_long33_5_4","OKV-36_long31_19_4","OKV-36_long33_4_4","OKV-36_long33_8_4"]],"OKV-37":[["OKV-37_t1_intro","OKV-37_long31_36_4","OKV-37_long24_2_4","OKV-37_long24_4_4","OKV-37_long31_37_4","OKV-37_long24_3_4","OKV-37_more_2_4","OKV-37_long33_11_4","OKV-37_long33_9_4","OKV-37_long33_8_4","OKV-37_long24_7_4","OKV-37_long24_8_4","OKV-37_phrases_2_4","OKV-37_long24_6_4","OKV-37_long24_10_4","OKV-37_long31_28_4","OKV-37_long24_5_4","OKV-37_4_1_4","OKV-37_long31_27_4","OKV-37_long24_9_4","OKV-37_long24_15_4","OKV-37_long33_16_4","OKV-37_long33_12_4","OKV-37_long24_13_4","OKV-37_4_2_4","OKV-37_long24_14_4","OKV-37_long33_17_4","OKV-37_long24_17_4","OKV-37_long24_20_4","OKV-37_4_5_4","OKV-37_long31_30_4","OKV-37_long31_31_4","OKV-37_long33_13_4","OKV-37_long33_3_4","OKV-37_phrases_1_4","OKV-37_long33_2_4","OKV-37_long24_18_4","OKV-37_long31_34_4","OKV-37_long31_33_4","OKV-37_long24_19_4","OKV-37_long33_6_4","OKV-37_4_3_4","OKV-37_long33_7_4","OKV-37_long31_35_4","OKV-37_long33_4_4","OKV-37_long33_5_4"],["OKV-37_more_2_4","OKV-37_long33_11_4","OKV-37_long33_9_4","OKV-37_long33_8_4","OKV-37_long24_7_4","OKV-37_long24_8_4","OKV-37_phrases_2_4","OKV-37_long24_6_4","OKV-37_long24_10_4","OKV-37_long31_28_4","OKV-37_long24_5_4","OKV-37_4_1_4","OKV-37_long31_27_4","OKV-37_long24_9_4","OKV-37_long24_15_4","OKV-37_long33_16_4","OKV-37_long33_12_4","OKV-37_long24_13_4","OKV-37_4_2_4","OKV-37_long24_14_4","OKV-37_long33_17_4","OKV-37_long24_17_4","OKV-37_long24_20_4","OKV-37_4_5_4","OKV-37_long31_30_4","OKV-37_long31_31_4","OKV-37_long33_13_4","OKV-37_long33_3_4","OKV-37_phrases_1_4","OKV-37_long33_2_4","OKV-37_long24_18_4","OKV-37_long31_34_4","OKV-37_long31_33_4","OKV-37_long24_19_4","OKV-37_long33_6_4","OKV-37_4_3_4","OKV-37_long33_7_4","OKV-37_long31_35_4","OKV-37_long33_4_4","OKV-37_long33_5_4","OKV-37_t1_intro","OKV-37_long31_36_4","OKV-37_long24_2_4","OKV-37_long24_4_4","OKV-37_long31_37_4","OKV-37_long24_3_4"],["OKV-37_phrases_2_4","OKV-37_long24_6_4","OKV-37_long24_10_4","OKV-37_long31_28_4","OKV-37_long24_5_4","OKV-37_4_1_4","OKV-37_long31_27_4","OKV-37_long24_9_4","OKV-37_long24_15_4","OKV-37_long33_16_4","OKV-37_long33_12_4","OKV-37_long24_13_4","OKV-37_4_2_4","OKV-37_long24_14_4","OKV-37_long33_17_4","OKV-37_long24_17_4","OKV-37_long24_20_4","OKV-37_4_5_4","OKV-37_long31_30_4","OKV-37_long31_31_4","OKV-37_long33_13_4","OKV-37_long33_3_4","OKV-37_phrases_1_4","OKV-37_long33_2_4","OKV-37_long24_18_4","OKV-37_long31_34_4","OKV-37_long31_33_4","OKV-37_long24_19_4","OKV-37_long33_6_4","OKV-37_4_3_4","OKV-37_long33_7_4","OKV-37_long31_35_4","OKV-37_long33_4_4","OKV-37_long33_5_4","OKV-37_t1_intro","OKV-37_long31_36_4","OKV-37_long24_2_4","OKV-37_long24_4_4","OKV-37_long31_37_4","OKV-37_long24_3_4","OKV-37_more_2_4","OKV-37_long33_11_4","OKV-37_long33_9_4","OKV-37_long33_8_4","OKV-37_long24_7_4","OKV-37_long24_8_4"]],"OKV-38":[["OKV-38_more_1_4","OKV-38_long24_7_4","OKV-38_long24_8_4","OKV-38_long31_48_4","OKV-38_long24_9_4","OKV-38_phrases_2_4","OKV-38_long33_12_4","OKV-38_long24_13_4","OKV-38_long33_20_4","OKV-38_long24_14_4","OKV-38_long24_10_4","OKV-38_long24_17_4","OKV-38_4_3_4","OKV-38_long24_18_4","OKV-38_long31_39_4","OKV-38_long24_15_4","OKV-38_long33_2_4","OKV-38_4_4_4","OKV-38_long24_20_4","OKV-38_long31_40_4","OKV-38_long33_3_4","OKV-38_long33_13_4","OKV-38_long24_19_4","OKV-38_4_2_4","OKV-38_long33_4_4","OKV-38_long31_41_4","OKV-38_long33_5_4","OKV-38_long31_49_4","OKV-38_phrases_1_4","OKV-38_long33_6_4","OKV-38_long33_7_4","OKV-38_long31_44_4","OKV-38_long33_8_4","OKV-38_long33_9_4","OKV-38_more_2_4","OKV-38_long24_4_4","OKV-38_long33_11_4","OKV-38_long24_3_4","OKV-38_long31_45_4","OKV-38_long24_5_4","OKV-38_4_5_4","OKV-38_long31_42_4","OKV-38_long24_2_4","OKV-38_long31_46_4","OKV-38_long24_6_4"],["OKV-38_phrases_2_4","OKV-38_long33_12_4","OKV-38_long24_13_4","OKV-38_long33_20_4","OKV-38_long24_14_4","OKV-38_long24_10_4","OKV-38_long24_17_4","OKV-38_4_3_4","OKV-38_long24_18_4","OKV-38_long31_39_4","OKV-38_long24_15_4","OKV-38_long33_2_4","OKV-38_4_4_4","OKV-38_long24_20_4","OKV-38_long31_40_4","OKV-38_long33_3_4","OKV-38_long33_13_4","OKV-38_long24_19_4","OKV-38_4_2_4","OKV-38_long33_4_4","OKV-38_long31_41_4","OKV-38_long33_5_4","OKV-38_long31_49_4","OKV-38_phrases_1_4","OKV-38_long33_6_4","OKV-38_long33_7_4","OKV-38_long31_44_4","OKV-38_long33_8_4","OKV-38_long33_9_4","OKV-38_more_2_4","OKV-38_long24_4_4","OKV-38_long33_11_4","OKV-38_long24_3_4","OKV-38_long31_45_4","OKV-38_long24_5_4","OKV-38_4_5_4","OKV-38_long31_42_4","OKV-38_long24_2_4","OKV-38_long31_46_4","OKV-38_long24_6_4","OKV-38_more_1_4","OKV-38_long24_7_4","OKV-38_long24_8_4","OKV-38_long31_48_4","OKV-38_long24_9_4"],["OKV-38_4_3_4","OKV-38_long24_18_4","OKV-38_long31_39_4","OKV-38_long24_15_4","OKV-38_long33_2_4","OKV-38_4_4_4","OKV-38_long24_20_4","OKV-38_long31_40_4","OKV-38_long33_3_4","OKV-38_long33_13_4","OKV-38_long24_19_4","OKV-38_4_2_4","OKV-38_long33_4_4","OKV-38_long31_41_4","OKV-38_long33_5_4","OKV-38_long31_49_4","OKV-38_phrases_1_4","OKV-38_long33_6_4","OKV-38_long33_7_4","OKV-38_long31_44_4","OKV-38_long33_8_4","OKV-38_long33_9_4","OKV-38_more_2_4","OKV-38_long24_4_4","OKV-38_long33_11_4","OKV-38_long24_3_4","OKV-38_long31_45_4","OKV-38_long24_5_4","OKV-38_4_5_4","OKV-38_long31_42_4","OKV-38_long24_2_4","OKV-38_long31_46_4","OKV-38_long24_6_4","OKV-38_more_1_4","OKV-38_long24_7_4","OKV-38_long24_8_4","OKV-38_long31_48_4","OKV-38_long24_9_4","OKV-38_phrases_2_4","OKV-38_long33_12_4","OKV-38_long24_13_4","OKV-38_long33_20_4","OKV-38_long24_14_4","OKV-38_long24_10_4","OKV-38_long24_17_4"]],"OKV-39":[["OKV-39_more_1_4","OKV-39_4_64_4","OKV-39_4_8_4","OKV-39_long34_3_4","OKV-39_4_4_4","OKV-39_4_53_4","OKV-39_4_54_4","OKV-39_4_3_4","OKV-39_4_57_4","OKV-39_4_20_4","OKV-39_4_22_4","OKV-39_long34_4_4","OKV-39_4_19_4","OKV-39_4_13_4","OKV-39_4_63_4","OKV-39_4_67_4","OKV-39_4_29_4","OKV-39_4_31_4","OKV-39_4_21_4","OKV-39_4_5_4","OKV-39_long34_5_4","OKV-39_more_2_4","OKV-39_4_15_4","OKV-39_4_16_4","OKV-39_4_18_4","OKV-39_4_58_4","OKV-39_4_59_4","OKV-39_4_60_4","OKV-39_long34_6_4","OKV-39_4_52_4","OKV-39_4_10_4","OKV-39_4_9_4","OKV-39_4_41_4","OKV-39_4_46_4","OKV-39_4_62_4","OKV-39_4_37_4","OKV-39_4_6_4","OKV-39_long34_8_4","OKV-39_4_7_4","OKV-39_4_35_4","OKV-39_phrases_2_4","OKV-39_4_26_4","OKV-39_4_28_4","OKV-39_4_65_4","OKV-39_more_4_4","OKV-39_long34_9_4","OKV-39_4_45_4","OKV-39_4_48_4","OKV-39_4_49_4","OKV-39_4_50_4","OKV-39_4_51_4","OKV-39_4_11_4","OKV-39_4_12_4","OKV-39_4_39_4","OKV-39_long34_2_4","OKV-39_4_43_4","OKV-39_4_44_4","OKV-39_4_33_4","OKV-39_more_3_4"],["OKV-39_4_64_4","OKV-39_4_8_4","OKV-39_long34_3_4","OKV-39_4_4_4","OKV-39_4_53_4","OKV-39_4_54_4","OKV-39_4_3_4","OKV-39_4_57_4","OKV-39_4_20_4","OKV-39_4_22_4","OKV-39_long34_4_4","OKV-39_4_19_4","OKV-39_4_13_4","OKV-39_4_63_4","OKV-39_4_67_4","OKV-39_4_29_4","OKV-39_4_31_4","OKV-39_4_21_4","OKV-39_4_5_4","OKV-39_long34_5_4","OKV-39_more_2_4","OKV-39_4_15_4","OKV-39_4_16_4","OKV-39_4_18_4","OKV-39_4_58_4","OKV-39_4_59_4","OKV-39_4_60_4","OKV-39_long34_6_4","OKV-39_4_52_4","OKV-39_4_10_4","OKV-39_4_9_4","OKV-39_4_41_4","OKV-39_4_46_4","OKV-39_4_62_4","OKV-39_4_37_4","OKV-39_4_6_4","OKV-39_long34_8_4","OKV-39_4_7_4","OKV-39_4_35_4","OKV-39_phrases_2_4","OKV-39_4_26_4","OKV-39_4_28_4","OKV-39_4_65_4","OKV-39_more_4_4","OKV-39_long34_9_4","OKV-39_4_45_4","OKV-39_4_48_4","OKV-39_4_49_4","OKV-39_4_50_4","OKV-39_4_51_4","OKV-39_4_11_4","OKV-39_4_12_4","OKV-39_4_39_4","OKV-39_long34_2_4","OKV-39_4_43_4","OKV-39_4_44_4","OKV-39_4_33_4","OKV-39_more_3_4","OKV-39_more_1_4"],["OKV-39_4_8_4","OKV-39_long34_3_4","OKV-39_4_4_4","OKV-39_4_53_4","OKV-39_4_54_4","OKV-39_4_3_4","OKV-39_4_57_4","OKV-39_4_20_4","OKV-39_4_22_4","OKV-39_long34_4_4","OKV-39_4_19_4","OKV-39_4_13_4","OKV-39_4_63_4","OKV-39_4_67_4","OKV-39_4_29_4","OKV-39_4_31_4","OKV-39_4_21_4","OKV-39_4_5_4","OKV-39_long34_5_4","OKV-39_more_2_4","OKV-39_4_15_4","OKV-39_4_16_4","OKV-39_4_18_4","OKV-39_4_58_4","OKV-39_4_59_4","OKV-39_4_60_4","OKV-39_long34_6_4","OKV-39_4_52_4","OKV-39_4_10_4","OKV-39_4_9_4","OKV-39_4_41_4","OKV-39_4_46_4","OKV-39_4_62_4","OKV-39_4_37_4","OKV-39_4_6_4","OKV-39_long34_8_4","OKV-39_4_7_4","OKV-39_4_35_4","OKV-39_phrases_2_4","OKV-39_4_26_4","OKV-39_4_28_4","OKV-39_4_65_4","OKV-39_more_4_4","OKV-39_long34_9_4","OKV-39_4_45_4","OKV-39_4_48_4","OKV-39_4_49_4","OKV-39_4_50_4","OKV-39_4_51_4","OKV-39_4_11_4","OKV-39_4_12_4","OKV-39_4_39_4","OKV-39_long34_2_4","OKV-39_4_43_4","OKV-39_4_44_4","OKV-39_4_33_4","OKV-39_more_3_4","OKV-39_more_1_4","OKV-39_4_64_4"]],"OKV-40":[["OKV-40_more_1_4","OKV-40_long24_32_4","OKV-40_long33_4_4","OKV-40_long31_60_4","OKV-40_long24_33_4","OKV-40_long33_6_4","OKV-40_4_2_4","OKV-40_long33_7_4","OKV-40_long31_62_4","OKV-40_long33_9_4","OKV-40_4_5_4","OKV-40_long33_8_4","OKV-40_long24_34_4","OKV-40_long31_64_4","OKV-40_4_1_4","OKV-40_long33_5_4","OKV-40_long31_63_4","OKV-40_long24_35_4","OKV-40_long24_2_4","OKV-40_long24_3_4","OKV-40_4_3_4","OKV-40_long24_4_4","OKV-40_long31_52_4","OKV-40_long31_59_4","OKV-40_long24_5_4","OKV-40_phrases_2_4","OKV-40_long24_6_4","OKV-40_long31_53_4","OKV-40_long24_37_4","OKV-40_long24_7_4","OKV-40_long24_8_4","OKV-40_phrases_1_4","OKV-40_long24_9_4","OKV-40_long24_10_4","OKV-40_long24_30_4","OKV-40_more_2_4","OKV-40_long24_31_4","OKV-40_long33_2_4","OKV-40_long33_3_4","OKV-40_long31_56_4","OKV-40_long31_57_4","OKV-40_4_4_4","OKV-40_long31_54_4","OKV-40_long31_58_4","OKV-40_long31_55_4","OKV-40_long31_51_4"],["OKV-40_4_2_4","OKV-40_long33_7_4","OKV-40_long31_62_4","OKV-40_long33_9_4","OKV-40_4_5_4","OKV-40_long33_8_4","OKV-40_long24_34_4","OKV-40_long31_64_4","OKV-40_4_1_4","OKV-40_long33_5_4","OKV-40_long31_63_4","OKV-40_long24_35_4","OKV-40_long24_2_4","OKV-40_long24_3_4","OKV-40_4_3_4","OKV-40_long24_4_4","OKV-40_long31_52_4","OKV-40_long31_59_4","OKV-40_long24_5_4","OKV-40_phrases_2_4","OKV-40_long24_6_4","OKV-40_long31_53_4","OKV-40_long24_37_4","OKV-40_long24_7_4","OKV-40_long24_8_4","OKV-40_phrases_1_4","OKV-40_long24_9_4","OKV-40_long24_10_4","OKV-40_long24_30_4","OKV-40_more_2_4","OKV-40_long24_31_4","OKV-40_long33_2_4","OKV-40_long33_3_4","OKV-40_long31_56_4","OKV-40_long31_57_4","OKV-40_4_4_4","OKV-40_long31_54_4","OKV-40_long31_58_4","OKV-40_long31_55_4","OKV-40_long31_51_4","OKV-40_more_1_4","OKV-40_long24_32_4","OKV-40_long33_4_4","OKV-40_long31_60_4","OKV-40_long24_33_4","OKV-40_long33_6_4"],["OKV-40_4_5_4","OKV-40_long33_8_4","OKV-40_long24_34_4","OKV-40_long31_64_4","OKV-40_4_1_4","OKV-40_long33_5_4","OKV-40_long31_63_4","OKV-40_long24_35_4","OKV-40_long24_2_4","OKV-40_long24_3_4","OKV-40_4_3_4","OKV-40_long24_4_4","OKV-40_long31_52_4","OKV-40_long31_59_4","OKV-40_long24_5_4","OKV-40_phrases_2_4","OKV-40_long24_6_4","OKV-40_long31_53_4","OKV-40_long24_37_4","OKV-40_long24_7_4","OKV-40_long24_8_4","OKV-40_phrases_1_4","OKV-40_long24_9_4","OKV-40_long24_10_4","OKV-40_long24_30_4","OKV-40_more_2_4","OKV-40_long24_31_4","OKV-40_long33_2_4","OKV-40_long33_3_4","OKV-40_long31_56_4","OKV-40_long31_57_4","OKV-40_4_4_4","OKV-40_long31_54_4","OKV-40_long31_58_4","OKV-40_long31_55_4","OKV-40_long31_51_4","OKV-40_more_1_4","OKV-40_long24_32_4","OKV-40_long33_4_4","OKV-40_long31_60_4","OKV-40_long24_33_4","OKV-40_long33_6_4","OKV-40_4_2_4","OKV-40_long33_7_4","OKV-40_long31_62_4","OKV-40_long33_9_4"]],"OKV-42":[["OKV-42_phrases_2_4","OKV-42_long24_41_4","OKV-42_long24_10_4","OKV-42_long33_2_4","OKV-42_long33_3_4","OKV-42_4_4_4","OKV-42_long24_42_4","OKV-42_long24_43_4","OKV-42_long33_4_4","OKV-42_long31_67_4","OKV-42_4_5_4","OKV-42_long33_5_4","OKV-42_long33_23_4","OKV-42_long31_73_4","OKV-42_long24_31_4","OKV-42_4_2_4","OKV-42_long33_6_4","OKV-42_long33_7_4","OKV-42_long31_66_4","OKV-42_long33_9_4","OKV-42_4_1_4","OKV-42_long33_8_4","OKV-42_long24_30_4","OKV-42_long24_32_4","OKV-42_long31_69_4","OKV-42_long24_2_4","OKV-42_more_2_4","OKV-42_long24_3_4","OKV-42_long24_33_4","OKV-42_long31_70_4","OKV-42_phrases_1_4","OKV-42_long24_35_4","OKV-42_long24_4_4","OKV-42_long24_34_4","OKV-42_long24_7_4","OKV-42_4_3_4","OKV-42_long24_8_4","OKV-42_long31_71_4","OKV-42_long24_37_4","OKV-42_long24_40_4","OKV-42_long24_9_4","OKV-42_plus_1_4","OKV-42_long31_72_4","OKV-42_long24_5_4","OKV-42_long24_6_4","OKV-42_long31_68_4"],["OKV-42_4_4_4","OKV-42_long24_42_4","OKV-42_long24_43_4","OKV-42_long33_4_4","OKV-42_long31_67_4","OKV-42_4_5_4","OKV-42_long33_5_4","OKV-42_long33_23_4","OKV-42_long31_73_4","OKV-42_long24_31_4","OKV-42_4_2_4","OKV-42_long33_6_4","OKV-42_long33_7_4","OKV-42_long31_66_4","OKV-42_long33_9_4","OKV-42_4_1_4","OKV-42_long33_8_4","OKV-42_long24_30_4","OKV-42_long24_32_4","OKV-42_long31_69_4","OKV-42_long24_2_4","OKV-42_more_2_4","OKV-42_long24_3_4","OKV-42_long24_33_4","OKV-42_long31_70_4","OKV-42_phrases_1_4","OKV-42_long24_35_4","OKV-42_long24_4_4","OKV-42_long24_34_4","OKV-42_long24_7_4","OKV-42_4_3_4","OKV-42_long24_8_4","OKV-42_long31_71_4","OKV-42_long24_37_4","OKV-42_long24_40_4","OKV-42_long24_9_4","OKV-42_plus_1_4","OKV-42_long31_72_4","OKV-42_long24_5_4","OKV-42_long24_6_4","OKV-42_long31_68_4","OKV-42_phrases_2_4","OKV-42_long24_41_4","OKV-42_long24_10_4","OKV-42_long33_2_4","OKV-42_long33_3_4"],["OKV-42_4_5_4","OKV-42_long33_5_4","OKV-42_long33_23_4","OKV-42_long31_73_4","OKV-42_long24_31_4","OKV-42_4_2_4","OKV-42_long33_6_4","OKV-42_long33_7_4","OKV-42_long31_66_4","OKV-42_long33_9_4","OKV-42_4_1_4","OKV-42_long33_8_4","OKV-42_long24_30_4","OKV-42_long24_32_4","OKV-42_long31_69_4","OKV-42_long24_2_4","OKV-42_more_2_4","OKV-42_long24_3_4","OKV-42_long24_33_4","OKV-42_long31_70_4","OKV-42_phrases_1_4","OKV-42_long24_35_4","OKV-42_long24_4_4","OKV-42_long24_34_4","OKV-42_long24_7_4","OKV-42_4_3_4","OKV-42_long24_8_4","OKV-42_long31_71_4","OKV-42_long24_37_4","OKV-42_long24_40_4","OKV-42_long24_9_4","OKV-42_plus_1_4","OKV-42_long31_72_4","OKV-42_long24_5_4","OKV-42_long24_6_4","OKV-42_long31_68_4","OKV-42_phrases_2_4","OKV-42_long24_41_4","OKV-42_long24_10_4","OKV-42_long33_2_4","OKV-42_long33_3_4","OKV-42_4_4_4","OKV-42_long24_42_4","OKV-42_long24_43_4","OKV-42_long33_4_4","OKV-42_long31_67_4"]],"OKV-44":[["OKV-44_more_1_4","OKV-44_long24_7_4","OKV-44_long24_8_4","OKV-44_long31_80_4","OKV-44_long24_10_4","OKV-44_4_2_4","OKV-44_long24_30_4","OKV-44_long33_23_4","OKV-44_long24_9_4","OKV-44_long33_3_4","OKV-44_4_4_4","OKV-44_long33_2_4","OKV-44_long31_82_4","OKV-44_long24_32_4","OKV-44_long33_4_4","OKV-44_4_1_4","OKV-44_long24_31_4","OKV-44_long33_6_4","OKV-44_long31_75_4","OKV-44_long24_33_4","OKV-44_4_5_4","OKV-44_long33_5_4","OKV-44_long24_34_4","OKV-44_long31_76_4","OKV-44_long33_7_4","OKV-44_long33_9_4","OKV-44_phrases_2_4","OKV-44_long24_37_4","OKV-44_long24_35_4","OKV-44_long31_77_4","OKV-44_more_2_4","OKV-44_long33_8_4","OKV-44_long24_3_4","OKV-44_long24_40_4","OKV-44_long24_2_4","OKV-44_4_3_4","OKV-44_long24_4_4","OKV-44_long31_81_4","OKV-44_long24_42_4","OKV-44_long31_79_4","OKV-44_long24_43_4","OKV-44_plus_1_4","OKV-44_long24_5_4","OKV-44_long24_6_4","OKV-44_long31_78_4","OKV-44_long24_41_4"],["OKV-44_4_2_4","OKV-44_long24_30_4","OKV-44_long33_23_4","OKV-44_long24_9_4","OKV-44_long33_3_4","OKV-44_4_4_4","OKV-44_long33_2_4","OKV-44_long31_82_4","OKV-44_long24_32_4","OKV-44_long33_4_4","OKV-44_4_1_4","OKV-44_long24_31_4","OKV-44_long33_6_4","OKV-44_long31_75_4","OKV-44_long24_33_4","OKV-44_4_5_4","OKV-44_long33_5_4","OKV-44_long24_34_4","OKV-44_long31_76_4","OKV-44_long33_7_4","OKV-44_long33_9_4","OKV-44_phrases_2_4","OKV-44_long24_37_4","OKV-44_long24_35_4","OKV-44_long31_77_4","OKV-44_more_2_4","OKV-44_long33_8_4","OKV-44_long24_3_4","OKV-44_long24_40_4","OKV-44_long24_2_4","OKV-44_4_3_4","OKV-44_long24_4_4","OKV-44_long31_81_4","OKV-44_long24_42_4","OKV-44_long31_79_4","OKV-44_long24_43_4","OKV-44_plus_1_4","OKV-44_long24_5_4","OKV-44_long24_6_4","OKV-44_long31_78_4","OKV-44_long24_41_4","OKV-44_more_1_4","OKV-44_long24_7_4","OKV-44_long24_8_4","OKV-44_long31_80_4","OKV-44_long24_10_4"],["OKV-44_4_4_4","OKV-44_long33_2_4","OKV-44_long31_82_4","OKV-44_long24_32_4","OKV-44_long33_4_4","OKV-44_4_1_4","OKV-44_long24_31_4","OKV-44_long33_6_4","OKV-44_long31_75_4","OKV-44_long24_33_4","OKV-44_4_5_4","OKV-44_long33_5_4","OKV-44_long24_34_4","OKV-44_long31_76_4","OKV-44_long33_7_4","OKV-44_long33_9_4","OKV-44_phrases_2_4","OKV-44_long24_37_4","OKV-44_long24_35_4","OKV-44_long31_77_4","OKV-44_more_2_4","OKV-44_long33_8_4","OKV-44_long24_3_4","OKV-44_long24_40_4","OKV-44_long24_2_4","OKV-44_4_3_4","OKV-44_long24_4_4","OKV-44_long31_81_4","OKV-44_long24_42_4","OKV-44_long31_79_4","OKV-44_long24_43_4","OKV-44_plus_1_4","OKV-44_long24_5_4","OKV-44_long24_6_4","OKV-44_long31_78_4","OKV-44_long24_41_4","OKV-44_more_1_4","OKV-44_long24_7_4","OKV-44_long24_8_4","OKV-44_long31_80_4","OKV-44_long24_10_4","OKV-44_4_2_4","OKV-44_long24_30_4","OKV-44_long33_23_4","OKV-44_long24_9_4","OKV-44_long33_3_4"]],"OKV-47":[["OKV-47_more_1_5","OKV-47_long33_26_5","OKV-47_long33_27_5","OKV-47_long34_26_5","OKV-47_long25_23_5","OKV-47_5_3_5","OKV-47_long25_24_5","OKV-47_long25_3_5","OKV-47_long25_25_5","OKV-47_long33_28_5","OKV-47_5_5_5","OKV-47_long25_7_5","OKV-47_long25_4_5","OKV-47_long25_26_5","OKV-47_long25_2_5","OKV-47_5_1_5","OKV-47_long25_6_5","OKV-47_long34_25_5","OKV-47_long25_9_5","OKV-47_long25_27_5","OKV-47_5_2_5","OKV-47_long25_8_5","OKV-47_long25_11_5","OKV-47_long25_14_5","OKV-47_long25_12_5","OKV-47_long25_13_5","OKV-47_more_2_5","OKV-47_long25_10_5","OKV-47_long25_18_5","OKV-47_long25_28_5","OKV-47_phrases_1_5","OKV-47_long25_39_5","OKV-47_long25_42_5","OKV-47_long25_15_5","OKV-47_long25_40_5","OKV-47_phrases_2_5","OKV-47_long25_21_5","OKV-47_long25_44_5","OKV-47_long25_16_5","OKV-47_long25_43_5","OKV-47_plus_1_5","OKV-47_long25_22_5","OKV-47_long33_25_5","OKV-47_long25_5_5","OKV-47_long25_19_5"],["OKV-47_5_3_5","OKV-47_long25_24_5","OKV-47_long25_3_5","OKV-47_long25_25_5","OKV-47_long33_28_5","OKV-47_5_5_5","OKV-47_long25_7_5","OKV-47_long25_4_5","OKV-47_long25_26_5","OKV-47_long25_2_5","OKV-47_5_1_5","OKV-47_long25_6_5","OKV-47_long34_25_5","OKV-47_long25_9_5","OKV-47_long25_27_5","OKV-47_5_2_5","OKV-47_long25_8_5","OKV-47_long25_11_5","OKV-47_long25_14_5","OKV-47_long25_12_5","OKV-47_long25_13_5","OKV-47_more_2_5","OKV-47_long25_10_5","OKV-47_long25_18_5","OKV-47_long25_28_5","OKV-47_phrases_1_5","OKV-47_long25_39_5","OKV-47_long25_42_5","OKV-47_long25_15_5","OKV-47_long25_40_5","OKV-47_phrases_2_5","OKV-47_long25_21_5","OKV-47_long25_44_5","OKV-47_long25_16_5","OKV-47_long25_43_5","OKV-47_plus_1_5","OKV-47_long25_22_5","OKV-47_long33_25_5","OKV-47_long25_5_5","OKV-47_long25_19_5","OKV-47_more_1_5","OKV-47_long33_26_5","OKV-47_long33_27_5","OKV-47_long34_26_5","OKV-47_long25_23_5"],["OKV-47_5_5_5","OKV-47_long25_7_5","OKV-47_long25_4_5","OKV-47_long25_26_5","OKV-47_long25_2_5","OKV-47_5_1_5","OKV-47_long25_6_5","OKV-47_long34_25_5","OKV-47_long25_9_5","OKV-47_long25_27_5","OKV-47_5_2_5","OKV-47_long25_8_5","OKV-47_long25_11_5","OKV-47_long25_14_5","OKV-47_long25_12_5","OKV-47_long25_13_5","OKV-47_more_2_5","OKV-47_long25_10_5","OKV-47_long25_18_5","OKV-47_long25_28_5","OKV-47_phrases_1_5","OKV-47_long25_39_5","OKV-47_long25_42_5","OKV-47_long25_15_5","OKV-47_long25_40_5","OKV-47_phrases_2_5","OKV-47_long25_21_5","OKV-47_long25_44_5","OKV-47_long25_16_5","OKV-47_long25_43_5","OKV-47_plus_1_5","OKV-47_long25_22_5","OKV-47_long33_25_5","OKV-47_long25_5_5","OKV-47_long25_19_5","OKV-47_more_1_5","OKV-47_long33_26_5","OKV-47_long33_27_5","OKV-47_long34_26_5","OKV-47_long25_23_5","OKV-47_5_3_5","OKV-47_long25_24_5","OKV-47_long25_3_5","OKV-47_long25_25_5","OKV-47_long33_28_5"]],"OKV-48":[["OKV-48_more_1_5","OKV-48_long25_7_5","OKV-48_long25_5_5","OKV-48_long25_32_5","OKV-48_long25_6_5","OKV-48_long25_9_5","OKV-48_5_5_5","OKV-48_long25_33_5","OKV-48_long25_13_5","OKV-48_long25_10_5","OKV-48_long25_14_5","OKV-48_long25_11_5","OKV-48_5_2_5","OKV-48_long25_8_5","OKV-48_long25_12_5","OKV-48_long25_31_5","OKV-48_long25_34_5","OKV-48_long25_39_5","OKV-48_long25_18_5","OKV-48_phrases_2_5","OKV-48_long25_40_5","OKV-48_long25_4_5","OKV-48_long25_43_5","OKV-48_long25_35_5","OKV-48_long25_42_5","OKV-48_phrases_1_5","OKV-48_long25_16_5","OKV-48_long25_44_5","OKV-48_long33_25_5","OKV-48_long25_36_5","OKV-48_long33_26_5","OKV-48_more_2_5","OKV-48_long25_19_5","OKV-48_long33_27_5","OKV-48_long34_26_5","OKV-48_long34_25_5","OKV-48_long25_2_5","OKV-48_5_1_5","OKV-48_long25_15_5","OKV-48_long25_3_5","OKV-48_long33_28_5","OKV-48_long25_30_5","OKV-48_long25_37_5"],["OKV-48_5_5_5","OKV-48_long25_33_5","OKV-48_long25_13_5","OKV-48_long25_10_5","OKV-48_long25_14_5","OKV-48_long25_11_5","OKV-48_5_2_5","OKV-48_long25_8_5","OKV-48_long25_12_5","OKV-48_long25_31_5","OKV-48_long25_34_5","OKV-48_long25_39_5","OKV-48_long25_18_5","OKV-48_phrases_2_5","OKV-48_long25_40_5","OKV-48_long25_4_5","OKV-48_long25_43_5","OKV-48_long25_35_5","OKV-48_long25_42_5","OKV-48_phrases_1_5","OKV-48_long25_16_5","OKV-48_long25_44_5","OKV-48_long33_25_5","OKV-48_long25_36_5","OKV-48_long33_26_5","OKV-48_more_2_5","OKV-48_long25_19_5","OKV-48_long33_27_5","OKV-48_long34_26_5","OKV-48_long34_25_5","OKV-48_long25_2_5","OKV-48_5_1_5","OKV-48_long25_15_5","OKV-48_long25_3_5","OKV-48_long33_28_5","OKV-48_long25_30_5","OKV-48_long25_37_5","OKV-48_more_1_5","OKV-48_long25_7_5","OKV-48_long25_5_5","OKV-48_long25_32_5","OKV-48_long25_6_5","OKV-48_long25_9_5"],["OKV-48_5_2_5","OKV-48_long25_8_5","OKV-48_long25_12_5","OKV-48_long25_31_5","OKV-48_long25_34_5","OKV-48_long25_39_5","OKV-48_long25_18_5","OKV-48_phrases_2_5","OKV-48_long25_40_5","OKV-48_long25_4_5","OKV-48_long25_43_5","OKV-48_long25_35_5","OKV-48_long25_42_5","OKV-48_phrases_1_5","OKV-48_long25_16_5","OKV-48_long25_44_5","OKV-48_long33_25_5","OKV-48_long25_36_5","OKV-48_long33_26_5","OKV-48_more_2_5","OKV-48_long25_19_5","OKV-48_long33_27_5","OKV-48_long34_26_5","OKV-48_long34_25_5","OKV-48_long25_2_5","OKV-48_5_1_5","OKV-48_long25_15_5","OKV-48_long25_3_5","OKV-48_long33_28_5","OKV-48_long25_30_5","OKV-48_long25_37_5","OKV-48_more_1_5","OKV-48_long25_7_5","OKV-48_long25_5_5","OKV-48_long25_32_5","OKV-48_long25_6_5","OKV-48_long25_9_5","OKV-48_5_5_5","OKV-48_long25_33_5","OKV-48_long25_13_5","OKV-48_long25_10_5","OKV-48_long25_14_5","OKV-48_long25_11_5"]],"OKV-49":[["OKV-49_phrases_2_5","OKV-49_long25_39_5","OKV-49_long26_8_5","OKV-49_long26_5_5","OKV-49_long26_13_5","OKV-49_long26_14_5","OKV-49_5_3_5","OKV-49_long26_15_5","OKV-49_long26_10_5","OKV-49_long25_40_5","OKV-49_long26_9_5","OKV-49_5_5_5","OKV-49_long26_16_5","OKV-49_long26_21_5","OKV-49_long26_20_5","OKV-49_long25_42_5","OKV-49_long26_19_5","OKV-49_more_1_5","OKV-49_long26_18_5","OKV-49_long26_23_5","OKV-49_long33_30_5","OKV-49_long26_17_5","OKV-49_long26_25_5","OKV-49_5_2_5","OKV-49_long26_24_5","OKV-49_long25_43_5","OKV-49_long33_32_5","OKV-49_long33_33_5","OKV-49_phrases_1_5","OKV-49_long33_34_5","OKV-49_long26_11_5","OKV-49_long33_36_5","OKV-49_long33_37_5","OKV-49_5_1_5","OKV-49_long33_35_5","OKV-49_long34_29_5","OKV-49_long25_44_5","OKV-49_long34_28_5","OKV-49_more_2_5","OKV-49_long33_31_5","OKV-49_long26_2_5","OKV-49_long26_3_5","OKV-49_long26_7_5","OKV-49_long26_4_5"],["OKV-49_5_3_5","OKV-49_long26_15_5","OKV-49_long26_10_5","OKV-49_long25_40_5","OKV-49_long26_9_5","OKV-49_5_5_5","OKV-49_long26_16_5","OKV-49_long26_21_5","OKV-49_long26_20_5","OKV-49_long25_42_5","OKV-49_long26_19_5","OKV-49_more_1_5","OKV-49_long26_18_5","OKV-49_long26_23_5","OKV-49_long33_30_5","OKV-49_long26_17_5","OKV-49_long26_25_5","OKV-49_5_2_5","OKV-49_long26_24_5","OKV-49_long25_43_5","OKV-49_long33_32_5","OKV-49_long33_33_5","OKV-49_phrases_1_5","OKV-49_long33_34_5","OKV-49_long26_11_5","OKV-49_long33_36_5","OKV-49_long33_37_5","OKV-49_5_1_5","OKV-49_long33_35_5","OKV-49_long34_29_5","OKV-49_long25_44_5","OKV-49_long34_28_5","OKV-49_more_2_5","OKV-49_long33_31_5","OKV-49_long26_2_5","OKV-49_long26_3_5","OKV-49_long26_7_5","OKV-49_long26_4_5","OKV-49_phrases_2_5","OKV-49_long25_39_5","OKV-49_long26_8_5","OKV-49_long26_5_5","OKV-49_long26_13_5","OKV-49_long26_14_5"],["OKV-49_5_5_5","OKV-49_long26_16_5","OKV-49_long26_21_5","OKV-49_long26_20_5","OKV-49_long25_42_5","OKV-49_long26_19_5","OKV-49_more_1_5","OKV-49_long26_18_5","OKV-49_long26_23_5","OKV-49_long33_30_5","OKV-49_long26_17_5","OKV-49_long26_25_5","OKV-49_5_2_5","OKV-49_long26_24_5","OKV-49_long25_43_5","OKV-49_long33_32_5","OKV-49_long33_33_5","OKV-49_phrases_1_5","OKV-49_long33_34_5","OKV-49_long26_11_5","OKV-49_long33_36_5","OKV-49_long33_37_5","OKV-49_5_1_5","OKV-49_long33_35_5","OKV-49_long34_29_5","OKV-49_long25_44_5","OKV-49_long34_28_5","OKV-49_more_2_5","OKV-49_long33_31_5","OKV-49_long26_2_5","OKV-49_long26_3_5","OKV-49_long26_7_5","OKV-49_long26_4_5","OKV-49_phrases_2_5","OKV-49_long25_39_5","OKV-49_long26_8_5","OKV-49_long26_5_5","OKV-49_long26_13_5","OKV-49_long26_14_5","OKV-49_5_3_5","OKV-49_long26_15_5","OKV-49_long26_10_5","OKV-49_long25_40_5","OKV-49_long26_9_5"]],"OKV-52":[["OKV-52_more_1_5","OKV-52_5_2_5","OKV-52_5_53_5","OKV-52_5_52_5","OKV-52_5_8_5","OKV-52_long34_12_5","OKV-52_5_61_5","OKV-52_5_17_5","OKV-52_5_18_5","OKV-52_5_20_5","OKV-52_5_65_5","OKV-52_more_4_5","OKV-52_5_35_5","OKV-52_5_36_5","OKV-52_5_37_5","OKV-52_5_19_5","OKV-52_5_55_5","OKV-52_5_24_5","OKV-52_5_21_5","OKV-52_5_22_5","OKV-52_long34_13_5","OKV-52_5_23_5","OKV-52_5_15_5","OKV-52_5_54_5","OKV-52_5_34_5","OKV-52_more_2_5","OKV-52_phrases_2_5","OKV-52_5_40_5","OKV-52_5_42_5","OKV-52_5_7_5","OKV-52_5_5_5","OKV-52_5_4_5","OKV-52_5_38_5","OKV-52_5_25_5","OKV-52_long34_14_5","OKV-52_5_26_5","OKV-52_5_28_5","OKV-52_5_29_5","OKV-52_5_51_5","OKV-52_5_68_5","OKV-52_5_27_5","OKV-52_5_49_5","OKV-52_5_50_5","OKV-52_5_48_5","OKV-52_5_62_5","OKV-52_5_63_5","OKV-52_5_64_5","OKV-52_more_3_5","OKV-52_phrases_1_5","OKV-52_long34_15_5","OKV-52_5_13_5","OKV-52_5_14_5","OKV-52_5_16_5","OKV-52_5_9_5","OKV-52_5_10_5","OKV-52_5_11_5","OKV-52_5_12_5","OKV-52_5_39_5","OKV-52_5_43_5","OKV-52_5_44_5","OKV-52_5_46_5","OKV-52_5_45_5","OKV-52_5_47_5","OKV-52_5_30_5","OKV-52_long34_16_5","OKV-52_5_31_5","OKV-52_5_32_5","OKV-52_5_33_5","OKV-52_5_57_5","OKV-52_5_60_5","OKV-52_5_58_5","OKV-52_5_41_5","OKV-52_5_66_5"],["OKV-52_5_2_5","OKV-52_5_53_5","OKV-52_5_52_5","OKV-52_5_8_5","OKV-52_long34_12_5","OKV-52_5_61_5","OKV-52_5_17_5","OKV-52_5_18_5","OKV-52_5_20_5","OKV-52_5_65_5","OKV-52_more_4_5","OKV-52_5_35_5","OKV-52_5_36_5","OKV-52_5_37_5","OKV-52_5_19_5","OKV-52_5_55_5","OKV-52_5_24_5","OKV-52_5_21_5","OKV-52_5_22_5","OKV-52_long34_13_5","OKV-52_5_23_5","OKV-52_5_15_5","OKV-52_5_54_5","OKV-52_5_34_5","OKV-52_more_2_5","OKV-52_phrases_2_5","OKV-52_5_40_5","OKV-52_5_42_5","OKV-52_5_7_5","OKV-52_5_5_5","OKV-52_5_4_5","OKV-52_5_38_5","OKV-52_5_25_5","OKV-52_long34_14_5","OKV-52_5_26_5","OKV-52_5_28_5","OKV-52_5_29_5","OKV-52_5_51_5","OKV-52_5_68_5","OKV-52_5_27_5","OKV-52_5_49_5","OKV-52_5_50_5","OKV-52_5_48_5","OKV-52_5_62_5","OKV-52_5_63_5","OKV-52_5_64_5","OKV-52_more_3_5","OKV-52_phrases_1_5","OKV-52_long34_15_5","OKV-52_5_13_5","OKV-52_5_14_5","OKV-52_5_16_5","OKV-52_5_9_5","OKV-52_5_10_5","OKV-52_5_11_5","OKV-52_5_12_5","OKV-52_5_39_5","OKV-52_5_43_5","OKV-52_5_44_5","OKV-52_5_46_5","OKV-52_5_45_5","OKV-52_5_47_5","OKV-52_5_30_5","OKV-52_long34_16_5","OKV-52_5_31_5","OKV-52_5_32_5","OKV-52_5_33_5","OKV-52_5_57_5","OKV-52_5_60_5","OKV-52_5_58_5","OKV-52_5_41_5","OKV-52_5_66_5","OKV-52_more_1_5"],["OKV-52_5_53_5","OKV-52_5_52_5","OKV-52_5_8_5","OKV-52_long34_12_5","OKV-52_5_61_5","OKV-52_5_17_5","OKV-52_5_18_5","OKV-52_5_20_5","OKV-52_5_65_5","OKV-52_more_4_5","OKV-52_5_35_5","OKV-52_5_36_5","OKV-52_5_37_5","OKV-52_5_19_5","OKV-52_5_55_5","OKV-52_5_24_5","OKV-52_5_21_5","OKV-52_5_22_5","OKV-52_long34_13_5","OKV-52_5_23_5","OKV-52_5_15_5","OKV-52_5_54_5","OKV-52_5_34_5","OKV-52_more_2_5","OKV-52_phrases_2_5","OKV-52_5_40_5","OKV-52_5_42_5","OKV-52_5_7_5","OKV-52_5_5_5","OKV-52_5_4_5","OKV-52_5_38_5","OKV-52_5_25_5","OKV-52_long34_14_5","OKV-52_5_26_5","OKV-52_5_28_5","OKV-52_5_29_5","OKV-52_5_51_5","OKV-52_5_68_5","OKV-52_5_27_5","OKV-52_5_49_5","OKV-52_5_50_5","OKV-52_5_48_5","OKV-52_5_62_5","OKV-52_5_63_5","OKV-52_5_64_5","OKV-52_more_3_5","OKV-52_phrases_1_5","OKV-52_long34_15_5","OKV-52_5_13_5","OKV-52_5_14_5","OKV-52_5_16_5","OKV-52_5_9_5","OKV-52_5_10_5","OKV-52_5_11_5","OKV-52_5_12_5","OKV-52_5_39_5","OKV-52_5_43_5","OKV-52_5_44_5","OKV-52_5_46_5","OKV-52_5_45_5","OKV-52_5_47_5","OKV-52_5_30_5","OKV-52_long34_16_5","OKV-52_5_31_5","OKV-52_5_32_5","OKV-52_5_33_5","OKV-52_5_57_5","OKV-52_5_60_5","OKV-52_5_58_5","OKV-52_5_41_5","OKV-52_5_66_5","OKV-52_more_1_5","OKV-52_5_2_5"]],"OKV-53":[["OKV-53_more_1_6","OKV-53_6_19_6","OKV-53_6_16_6","OKV-53_6_18_6","OKV-53_long34_20_6","OKV-53_6_35_6","OKV-53_6_15_6","OKV-53_more_2_6","OKV-53_6_37_6","OKV-53_6_24_6","OKV-53_6_23_6","OKV-53_6_22_6","OKV-53_6_30_6","OKV-53_6_2_6","OKV-53_6_36_6","OKV-53_6_42_6","OKV-53_long34_21_6","OKV-53_6_47_6","OKV-53_6_13_6","OKV-53_6_49_6","OKV-53_6_3_6","OKV-53_6_33_6","OKV-53_6_6_6","OKV-53_6_11_6","OKV-53_6_12_6","OKV-53_6_38_6","OKV-53_6_63_6","OKV-53_6_56_6","OKV-53_long34_22_6","OKV-53_6_57_6","OKV-53_6_21_6","OKV-53_6_26_6","OKV-53_6_64_6","OKV-53_6_54_6","OKV-53_6_10_6","OKV-53_more_3_6","OKV-53_6_34_6","OKV-53_6_44_6","OKV-53_6_45_6","OKV-53_more_4_6","OKV-53_long34_18_6","OKV-53_phrases_1_6","OKV-53_6_53_6","OKV-53_6_52_6","OKV-53_6_39_6","OKV-53_6_40_6","OKV-53_6_4_6","OKV-53_6_41_6","OKV-53_6_61_6","OKV-53_6_55_6","OKV-53_6_17_6","OKV-53_6_50_6","OKV-53_long34_19_6","OKV-53_6_67_6","OKV-53_6_9_6","OKV-53_6_8_6","OKV-53_6_65_6","OKV-53_6_46_6","OKV-53_6_27_6","OKV-53_6_66_6"],["OKV-53_6_19_6","OKV-53_6_16_6","OKV-53_6_18_6","OKV-53_long34_20_6","OKV-53_6_35_6","OKV-53_6_15_6","OKV-53_more_2_6","OKV-53_6_37_6","OKV-53_6_24_6","OKV-53_6_23_6","OKV-53_6_22_6","OKV-53_6_30_6","OKV-53_6_2_6","OKV-53_6_36_6","OKV-53_6_42_6","OKV-53_long34_21_6","OKV-53_6_47_6","OKV-53_6_13_6","OKV-53_6_49_6","OKV-53_6_3_6","OKV-53_6_33_6","OKV-53_6_6_6","OKV-53_6_11_6","OKV-53_6_12_6","OKV-53_6_38_6","OKV-53_6_63_6","OKV-53_6_56_6","OKV-53_long34_22_6","OKV-53_6_57_6","OKV-53_6_21_6","OKV-53_6_26_6","OKV-53_6_64_6","OKV-53_6_54_6","OKV-53_6_10_6","OKV-53_more_3_6","OKV-53_6_34_6","OKV-53_6_44_6","OKV-53_6_45_6","OKV-53_more_4_6","OKV-53_long34_18_6","OKV-53_phrases_1_6","OKV-53_6_53_6","OKV-53_6_52_6","OKV-53_6_39_6","OKV-53_6_40_6","OKV-53_6_4_6","OKV-53_6_41_6","OKV-53_6_61_6","OKV-53_6_55_6","OKV-53_6_17_6","OKV-53_6_50_6","OKV-53_long34_19_6","OKV-53_6_67_6","OKV-53_6_9_6","OKV-53_6_8_6","OKV-53_6_65_6","OKV-53_6_46_6","OKV-53_6_27_6","OKV-53_6_66_6","OKV-53_more_1_6"],["OKV-53_6_16_6","OKV-53_6_18_6","OKV-53_long34_20_6","OKV-53_6_35_6","OKV-53_6_15_6","OKV-53_more_2_6","OKV-53_6_37_6","OKV-53_6_24_6","OKV-53_6_23_6","OKV-53_6_22_6","OKV-53_6_30_6","OKV-53_6_2_6","OKV-53_6_36_6","OKV-53_6_42_6","OKV-53_long34_21_6","OKV-53_6_47_6","OKV-53_6_13_6","OKV-53_6_49_6","OKV-53_6_3_6","OKV-53_6_33_6","OKV-53_6_6_6","OKV-53_6_11_6","OKV-53_6_12_6","OKV-53_6_38_6","OKV-53_6_63_6","OKV-53_6_56_6","OKV-53_long34_22_6","OKV-53_6_57_6","OKV-53_6_21_6","OKV-53_6_26_6","OKV-53_6_64_6","OKV-53_6_54_6","OKV-53_6_10_6","OKV-53_more_3_6","OKV-53_6_34_6","OKV-53_6_44_6","OKV-53_6_45_6","OKV-53_more_4_6","OKV-53_long34_18_6","OKV-53_phrases_1_6","OKV-53_6_53_6","OKV-53_6_52_6","OKV-53_6_39_6","OKV-53_6_40_6","OKV-53_6_4_6","OKV-53_6_41_6","OKV-53_6_61_6","OKV-53_6_55_6","OKV-53_6_17_6","OKV-53_6_50_6","OKV-53_long34_19_6","OKV-53_6_67_6","OKV-53_6_9_6","OKV-53_6_8_6","OKV-53_6_65_6","OKV-53_6_46_6","OKV-53_6_27_6","OKV-53_6_66_6","OKV-53_more_1_6","OKV-53_6_19_6"]],"OKV-54":[["OKV-54_more_1_6","OKV-54_long26_36_6","OKV-54_long26_33_6","OKV-54_long26_32_6","OKV-54_long26_37_6","OKV-54_6_1_6","OKV-54_long26_38_6","OKV-54_long26_42_6","OKV-54_long26_39_6","OKV-54_long26_45_6","OKV-54_6_3_6","OKV-54_long26_44_6","OKV-54_long26_43_6","OKV-54_long26_46_6","OKV-54_phrases_1_6","OKV-54_long26_48_6","OKV-54_long26_49_6","OKV-54_long26_50_6","OKV-54_long26_51_6","OKV-54_more_2_6","OKV-54_long26_41_6","OKV-54_long26_53_6","OKV-54_long26_35_6","OKV-54_long26_54_6","OKV-54_6_5_6","OKV-54_long26_55_6","OKV-54_long26_56_6","OKV-54_long26_52_6","OKV-54_long33_40_6","OKV-54_6_2_6","OKV-54_long33_39_6","OKV-54_long33_41_6","OKV-54_long26_27_6","OKV-54_long26_57_6","OKV-54_phrases_2_6","OKV-54_long26_47_6","OKV-54_long26_31_6","OKV-54_long26_29_6","OKV-54_6_4_6","OKV-54_long26_30_6","OKV-54_long26_28_6","OKV-54_long33_42_6","OKV-54_long26_40_6"],["OKV-54_6_1_6","OKV-54_long26_38_6","OKV-54_long26_42_6","OKV-54_long26_39_6","OKV-54_long26_45_6","OKV-54_6_3_6","OKV-54_long26_44_6","OKV-54_long26_43_6","OKV-54_long26_46_6","OKV-54_phrases_1_6","OKV-54_long26_48_6","OKV-54_long26_49_6","OKV-54_long26_50_6","OKV-54_long26_51_6","OKV-54_more_2_6","OKV-54_long26_41_6","OKV-54_long26_53_6","OKV-54_long26_35_6","OKV-54_long26_54_6","OKV-54_6_5_6","OKV-54_long26_55_6","OKV-54_long26_56_6","OKV-54_long26_52_6","OKV-54_long33_40_6","OKV-54_6_2_6","OKV-54_long33_39_6","OKV-54_long33_41_6","OKV-54_long26_27_6","OKV-54_long26_57_6","OKV-54_phrases_2_6","OKV-54_long26_47_6","OKV-54_long26_31_6","OKV-54_long26_29_6","OKV-54_6_4_6","OKV-54_long26_30_6","OKV-54_long26_28_6","OKV-54_long33_42_6","OKV-54_long26_40_6","OKV-54_more_1_6","OKV-54_long26_36_6","OKV-54_long26_33_6","OKV-54_long26_32_6","OKV-54_long26_37_6"],["OKV-54_6_3_6","OKV-54_long26_44_6","OKV-54_long26_43_6","OKV-54_long26_46_6","OKV-54_phrases_1_6","OKV-54_long26_48_6","OKV-54_long26_49_6","OKV-54_long26_50_6","OKV-54_long26_51_6","OKV-54_more_2_6","OKV-54_long26_41_6","OKV-54_long26_53_6","OKV-54_long26_35_6","OKV-54_long26_54_6","OKV-54_6_5_6","OKV-54_long26_55_6","OKV-54_long26_56_6","OKV-54_long26_52_6","OKV-54_long33_40_6","OKV-54_6_2_6","OKV-54_long33_39_6","OKV-54_long33_41_6","OKV-54_long26_27_6","OKV-54_long26_57_6","OKV-54_phrases_2_6","OKV-54_long26_47_6","OKV-54_long26_31_6","OKV-54_long26_29_6","OKV-54_6_4_6","OKV-54_long26_30_6","OKV-54_long26_28_6","OKV-54_long33_42_6","OKV-54_long26_40_6","OKV-54_more_1_6","OKV-54_long26_36_6","OKV-54_long26_33_6","OKV-54_long26_32_6","OKV-54_long26_37_6","OKV-54_6_1_6","OKV-54_long26_38_6","OKV-54_long26_42_6","OKV-54_long26_39_6","OKV-54_long26_45_6"]]},units={"OKV-01":2088,"OKV-02":5207,"OKV-03":5014,"OKV-05":491,"OKV-06":528,"OKV-07":549,"OKV-08":499,"OKV-09":531,"OKV-10":519,"OKV-11":553,"OKV-12":5233,"OKV-13":5020,"OKV-14":5201,"OKV-15":557,"OKV-16":554,"OKV-17":547,"OKV-18":541,"OKV-19":535,"OKV-20":528,"OKV-22":522,"OKV-23":498,"OKV-24":512,"OKV-25":516,"OKV-26":504,"OKV-27":500,"OKV-28":518,"OKV-30":1935,"OKV-31":502,"OKV-33":498,"OKV-34":515,"OKV-35":521,"OKV-36":526,"OKV-37":528,"OKV-38":508,"OKV-39":512,"OKV-40":517,"OKV-42":512,"OKV-44":521,"OKV-47":549,"OKV-48":528,"OKV-49":531,"OKV-52":665,"OKV-53":550,"OKV-54":516},timing={"OKV-01_more_4_1":[5335,1300],"OKV-01_1_3_1":[5678,1300],"OKV-01_1_46_1":[5795,1300],"OKV-01_1_5_1":[5625,2050],"OKV-01_1_6_1":[6136,1300],"OKV-01_1_29_1":[5656,1300],"OKV-01_1_30_1":[7435,1300],"OKV-01_1_32_1":[7465,2150],"OKV-01_1_31_1":[5955,1650],"OKV-01_1_40_1":[6355,1650],"OKV-01_1_38_1":[5242,920],"OKV-01_1_39_1":[6635,2050],"OKV-01_1_68_1":[7815,2150],"OKV-01_1_12_1":[7075,1650],"OKV-01_1_35_1":[6185,1650],"OKV-01_1_24_1":[7365,2050],"OKV-01_1_8_1":[5815,1300],"OKV-01_1_9_1":[5327,1300],"OKV-01_1_55_1":[5795,2150],"OKV-01_1_33_1":[5535,2050],"OKV-01_1_28_1":[5925,1650],"OKV-01_1_14_1":[6131,1300],"OKV-01_1_15_1":[5847,1300],"OKV-01_1_16_1":[6045,2050],"OKV-01_1_7_1":[5235,1300],"OKV-01_1_37_1":[6126,1300],"OKV-01_1_25_1":[6005,920],"OKV-01_1_26_1":[6155,2050],"OKV-01_1_36_1":[6625,2150],"OKV-01_1_53_1":[5800,920],"OKV-01_1_54_1":[6425,1650],"OKV-01_1_22_1":[5552,2050],"OKV-01_1_23_1":[6125,1300],"OKV-01_1_47_1":[6475,2150],"OKV-01_1_49_1":[6255,1650],"OKV-01_1_10_1":[6395,2150],"OKV-01_1_11_1":[5552,1300],"OKV-01_more_1_1":[5275,1300],"OKV-01_phrases_1_1":[5465,1300],"OKV-01_1_62_1":[6305,2050],"OKV-01_1_63_1":[5805,1300],"OKV-01_1_56_1":[5551,920],"OKV-01_1_57_1":[5548,1300],"OKV-01_1_17_1":[5836,2150],"OKV-01_1_18_1":[6035,1300],"OKV-01_1_19_1":[7135,1650],"OKV-01_1_34_1":[6555,2150],"OKV-01_more_3_1":[4874,2050],"OKV-01_1_42_1":[5547,920],"OKV-01_1_43_1":[7095,1300],"OKV-01_1_20_1":[5553,1300],"OKV-01_1_21_1":[6775,2050],"OKV-01_phrases_2_1":[6265,2150],"OKV-01_1_66_1":[6365,1650],"OKV-01_1_67_1":[5957,1650],"OKV-01_1_58_1":[6885,2050],"OKV-01_1_59_1":[5885,1650],"OKV-01_1_50_1":[6015,2050],"OKV-02_more_1_1":[4845,1300],"OKV-02_more_2_1":[5383,1300],"OKV-02_phrases_2_1":[4305,2150],"OKV-02_1_1_1":[5553,2050],"OKV-02_1_4_1":[5515,1300],"OKV-02_1_5_1":[5925,2150],"OKV-02_phrases_1_1":[4241,1300],"OKV-02_1_2_1":[5645,2050],"OKV-02_1_3_1":[6815,2050],"OKV-03_plus_1_1":[6045,1300],"OKV-03_more_2_1":[6115,1300],"OKV-03_1_5_1":[5964,2150],"OKV-03_more_1_1":[5835,2050],"OKV-03_1_1_1":[6655,1300],"OKV-03_1_4_1":[6755,1300],"OKV-03_phrases_1_1":[5505,1300],"OKV-03_1_3_1":[5507,2050],"OKV-03_phrases_2_1":[5855,1300],"OKV-03_1_2_1":[5842,2050],"OKV-05_phrases_2_1":[4045,1300],"OKV-05_more_2_1":[5045,1300],"OKV-05_1_5_1":[6126,2150],"OKV-05_more_1_1":[6195,1300],"OKV-05_1_2_1":[5551,1300],"OKV-05_1_1_1":[6385,1300],"OKV-05_phrases_1_1":[5305,2050],"OKV-05_1_3_1":[5837,1300],"OKV-05_1_4_1":[6125,1300],"OKV-06_1_3_1":[8035,1300],"OKV-06_plus_1_1":[5895,1300],"OKV-06_phrases_2_1":[5765,2150],"OKV-06_more_1_1":[5805,1300],"OKV-06_1_1_1":[7265,1650],"OKV-06_1_2_1":[5549,1300],"OKV-06_1_5_1":[5935,2150],"OKV-06_phrases_1_1":[5005,1300],"OKV-06_more_2_1":[6115,1300],"OKV-06_1_4_1":[6115,1300],"OKV-07_t4_feat2":[6132,2150],"OKV-07_more_2_1":[5505,1300],"OKV-07_1_5_1":[6115,2150],"OKV-07_1_1_1":[6395,2050],"OKV-07_phrases_2_1":[6295,2050],"OKV-07_1_2_1":[5725,1300],"OKV-07_phrases_1_1":[5415,1300],"OKV-07_1_3_1":[7645,2050],"OKV-07_1_4_1":[6245,2050],"OKV-07_more_1_1":[6255,1300],"OKV-08_more_1_1":[4965,1300],"OKV-08_1_3_1":[6475,1300],"OKV-08_1_5_1":[6835,2150],"OKV-08_1_1_1":[7335,1300],"OKV-08_1_2_1":[6025,2050],"OKV-08_1_4_1":[5656,1300],"OKV-08_phrases_1_1":[7255,1300],"OKV-08_more_2_1":[7425,2050],"OKV-08_phrases_2_1":[5935,2150],"OKV-09_more_1_1":[4771,1300],"OKV-09_1_3_1":[7295,1650],"OKV-09_1_5_1":[5842,2150],"OKV-09_1_1_1":[7045,1650],"OKV-09_more_2_1":[5535,1300],"OKV-09_phrases_2_1":[5445,2150],"OKV-09_phrases_1_1":[6495,1300],"OKV-09_1_2_1":[5551,1300],"OKV-09_1_4_1":[5366,1300],"OKV-09_t4_feat2":[6388,2150],"OKV-10_more_1_1":[4935,1300],"OKV-10_1_3_1":[6385,1300],"OKV-10_1_5_1":[6585,2150],"OKV-10_1_2_1":[6585,1300],"OKV-10_1_4_1":[5839,1300],"OKV-10_phrases_2_1":[5135,1300],"OKV-10_phrases_1_1":[5235,2050],"OKV-10_more_2_1":[4955,1300],"OKV-10_1_1_1":[6895,1650],"OKV-11_more_1_1":[5215,1300],"OKV-11_1_2_1":[6255,1650],"OKV-11_1_3_1":[6845,1650],"OKV-11_phrases_1_1":[5925,2050],"OKV-11_phrases_2_1":[6975,2050],"OKV-11_1_4_1":[6275,1650],"OKV-11_plus_1_1":[5494,2150],"OKV-11_1_5_1":[6445,2050],"OKV-11_1_1_1":[6405,2050],"OKV-11_more_2_1":[6895,1650],"OKV-12_more_1_1":[5965,1300],"OKV-12_1_5_1":[6145,2150],"OKV-12_phrases_2_1":[4785,2150],"OKV-12_1_1_1":[5168,2050],"OKV-12_1_3_1":[5575,1300],"OKV-12_1_4_1":[7135,1650],"OKV-12_phrases_1_1":[6825,1300],"OKV-12_1_2_1":[5547,2050],"OKV-12_more_2_1":[4975,2050],"OKV-13_2_1_2":[7805,1650],"OKV-13_2_5_2":[6125,2150],"OKV-13_plus_1_2":[6395,1650],"OKV-13_more_1_2":[5481,1300],"OKV-13_more_2_2":[7110,1300],"OKV-13_2_2_2":[7595,1300],"OKV-13_phrases_1_2":[8726,1650],"OKV-13_2_3_2":[7335,2050],"OKV-13_2_4_2":[7720,2050],"OKV-14_more_1_2":[6325,1300],"OKV-14_2_19_2":[6835,1650],"OKV-14_2_18_2":[6128,1650],"OKV-14_2_4_2":[7646,2150],"OKV-14_2_5_2":[7828,1650],"OKV-14_2_39_2":[10008,1650],"OKV-14_2_29_2":[5621,2150],"OKV-14_2_31_2":[6735,2050],"OKV-14_2_27_2":[6125,1300],"OKV-14_2_58_2":[7185,1650],"OKV-14_2_12_2":[8839,1650],"OKV-14_2_53_2":[6665,2050],"OKV-14_2_16_2":[6417,2150],"OKV-14_2_56_2":[7415,1650],"OKV-14_2_68_2":[7348,1300],"OKV-14_2_37_2":[7485,2050],"OKV-14_2_38_2":[6419,1300],"OKV-14_2_33_2":[8897,1650],"OKV-14_2_11_2":[5825,1300],"OKV-14_2_48_2":[6425,2050],"OKV-14_2_49_2":[7775,1650],"OKV-14_2_28_2":[6635,1650],"OKV-14_2_32_2":[6285,1650],"OKV-14_2_67_2":[6423,2150],"OKV-14_2_41_2":[8088,1650],"OKV-14_2_42_2":[8341,1300],"OKV-14_2_52_2":[8185,2150],"OKV-14_2_51_2":[8474,2050],"OKV-14_2_14_2":[7776,1300],"OKV-14_2_6_2":[7937,1650],"OKV-14_2_43_2":[7027,1300],"OKV-14_2_25_2":[6865,2050],"OKV-14_2_26_2":[6175,1300],"OKV-14_2_21_2":[6415,1300],"OKV-14_2_65_2":[6275,1650],"OKV-14_phrases_1_2":[5500,2050],"OKV-14_2_34_2":[6935,1650],"OKV-14_2_64_2":[8132,1650],"OKV-14_2_20_2":[7195,2150],"OKV-14_2_17_2":[7495,2050],"OKV-14_2_50_2":[7975,2150],"OKV-14_2_22_2":[6055,1300],"OKV-14_more_3_2":[7115,1650],"OKV-14_phrases_2_2":[7255,2050],"OKV-14_2_9_2":[6435,1650],"OKV-14_2_46_2":[7295,1300],"OKV-14_2_47_2":[6855,1650],"OKV-14_2_55_2":[6303,2150],"OKV-14_more_4_2":[5735,1300],"OKV-14_2_61_2":[8496,1650],"OKV-14_2_59_2":[5795,1650],"OKV-14_2_35_2":[8645,2050],"OKV-14_2_36_2":[8189,2050],"OKV-15_more_1_2":[7099,1300],"OKV-15_2_5_2":[7545,2150],"OKV-15_2_4_2":[7235,1650],"OKV-15_2_1_2":[6455,1300],"OKV-15_2_2_2":[9485,2050],"OKV-15_phrases_2_2":[7426,1650],"OKV-15_phrases_1_2":[5475,1300],"OKV-15_2_3_2":[7930,1300],"OKV-15_more_2_2":[7782,2050],"OKV-16_more_1_2":[6875,1300],"OKV-16_more_2_2":[6905,1300],"OKV-16_2_5_2":[6665,2150],"OKV-16_2_2_2":[5090,1300],"OKV-16_2_3_2":[9702,2050],"OKV-16_2_1_2":[6715,1300],"OKV-16_phrases_1_2":[7274,1300],"OKV-16_2_4_2":[7595,1650],"OKV-16_phrases_2_2":[6985,2050],"OKV-17_more_1_2":[7600,1650],"OKV-17_plus_1_2":[6735,1650],"OKV-17_phrases_2_2":[5685,1300],"OKV-17_2_1_2":[7555,2050],"OKV-17_2_3_2":[7766,1650],"OKV-17_2_2_2":[6945,1650],"OKV-17_phrases_1_2":[6418,1300],"OKV-17_more_2_2":[4915,2050],"OKV-17_2_4_2":[8032,1650],"OKV-18_more_1_2":[6745,1300],"OKV-18_2_2_2":[8329,1650],"OKV-18_2_5_2":[7415,2150],"OKV-18_2_1_2":[8155,1650],"OKV-18_more_2_2":[7331,2050],"OKV-18_phrases_2_2":[6075,2150],"OKV-18_phrases_1_2":[5740,1300],"OKV-18_2_4_2":[7894,1650],"OKV-18_2_3_2":[8190,2050],"OKV-19_more_1_2":[6579,1300],"OKV-19_2_5_2":[6755,2150],"OKV-19_2_3_2":[7895,1650],"OKV-19_2_1_2":[8869,1650],"OKV-19_2_2_2":[7695,2050],"OKV-19_more_2_2":[7838,1300],"OKV-19_phrases_1_2":[5735,1300],"OKV-19_2_4_2":[5625,1300],"OKV-19_phrases_2_2":[8296,2150],"OKV-20_more_1_2":[4671,1300],"OKV-20_2_4_2":[7325,1650],"OKV-20_2_5_2":[6565,2150],"OKV-20_plus_1_2":[6137,1650],"OKV-20_more_2_2":[9623,2050],"OKV-20_phrases_2_2":[6005,2150],"OKV-20_phrases_1_2":[5315,1300],"OKV-20_2_2_2":[6485,1300],"OKV-20_2_1_2":[6415,2050],"OKV-22_more_1_2":[4985,1300],"OKV-22_2_4_2":[5895,1650],"OKV-22_2_5_2":[6795,2150],"OKV-22_phrases_1_2":[6644,1300],"OKV-22_more_2_2":[7368,1300],"OKV-22_2_3_2":[8353,2050],"OKV-22_2_1_2":[6365,1650],"OKV-22_2_2_2":[5985,1300],"OKV-22_phrases_2_2":[8140,1300],"OKV-23_more_1_3":[5995,1650],"OKV-23_3_2_3":[7725,1650],"OKV-23_3_5_3":[5895,2150],"OKV-23_more_2_3":[5935,2050],"OKV-23_3_3_3":[6835,1300],"OKV-23_phrases_2_3":[6105,2150],"OKV-23_phrases_1_3":[5775,1300],"OKV-23_3_4_3":[5995,1650],"OKV-24_more_1_3":[5525,1300],"OKV-24_more_2_3":[5545,1300],"OKV-24_3_4_3":[6595,2150],"OKV-24_3_1_3":[8075,1650],"OKV-24_3_2_3":[6705,1300],"OKV-24_phrases_2_3":[5775,1300],"OKV-24_phrases_1_3":[6325,2050],"OKV-24_3_3_3":[7475,1650],"OKV-24_plus_1_3":[6935,1300],"OKV-25_more_1_3":[5085,1300],"OKV-25_3_2_3":[8065,1650],"OKV-25_3_5_3":[8005,2150],"OKV-25_3_3_3":[7665,1650],"OKV-25_3_1_3":[8945,1650],"OKV-25_phrases_2_3":[5315,2150],"OKV-25_phrases_1_3":[8055,2050],"OKV-25_more_2_3":[6705,1300],"OKV-25_3_4_3":[6475,1650],"OKV-26_more_1_3":[4885,1300],"OKV-26_3_2_3":[7665,2150],"OKV-26_3_3_3":[7675,2150],"OKV-26_3_4_3":[8955,1650],"OKV-26_t3_feat1":[6965,1650],"OKV-26_3_5_3":[8355,1650],"OKV-26_t7_life":[7385,2150],"OKV-26_phrases_1_3":[6285,1300],"OKV-26_more_2_3":[6785,1650],"OKV-26_phrases_2_3":[5915,1300],"OKV-27_more_1_3":[5775,1300],"OKV-27_more_2_3":[5345,1300],"OKV-27_3_3_3":[6645,2150],"OKV-27_3_1_3":[11235,1650],"OKV-27_3_5_3":[6985,2150],"OKV-27_phrases_2_3":[5815,2050],"OKV-27_phrases_1_3":[5235,2050],"OKV-27_3_2_3":[6535,1650],"OKV-27_3_4_3":[8215,1650],"OKV-28_more_1_3":[6135,1300],"OKV-28_3_4_3":[6365,1300],"OKV-28_3_5_3":[6027,2150],"OKV-28_3_1_3":[9085,1650],"OKV-28_more_2_3":[6535,1650],"OKV-28_phrases_2_3":[6325,2150],"OKV-28_phrases_1_3":[7175,2050],"OKV-28_3_2_3":[7175,1650],"OKV-28_3_3_3":[9965,1650],"OKV-30_more_1_3":[4385,1300],"OKV-30_3_58_3":[7955,1650],"OKV-30_3_37_3":[6255,2150],"OKV-30_3_11_3":[6045,2050],"OKV-30_3_19_3":[5835,1300],"OKV-30_3_22_3":[7215,1650],"OKV-30_3_24_3":[5655,2150],"OKV-30_3_20_3":[4757,2050],"OKV-30_3_21_3":[6945,1650],"OKV-30_3_33_3":[6315,1650],"OKV-30_3_32_3":[6055,1650],"OKV-30_3_30_3":[6925,2050],"OKV-30_3_49_3":[7345,1650],"OKV-30_3_4_3":[8305,1300],"OKV-30_3_53_3":[7335,1650],"OKV-30_3_52_3":[9975,2150],"OKV-30_3_62_3":[6135,1650],"OKV-30_3_16_3":[5445,2150],"OKV-30_3_29_3":[8035,1650],"OKV-30_more_2_3":[5605,2050],"OKV-30_3_12_3":[7275,1650],"OKV-30_3_14_3":[6105,1650],"OKV-30_3_15_3":[6498,2150],"OKV-30_3_47_3":[6485,2050],"OKV-30_3_46_3":[9845,1650],"OKV-30_3_18_3":[8335,1650],"OKV-30_3_42_3":[6424,1650],"OKV-30_3_44_3":[7695,2150],"OKV-30_3_7_3":[6675,1300],"OKV-30_3_8_3":[7555,1650],"OKV-30_3_9_3":[7125,2150],"OKV-30_more_3_3":[6455,2050],"OKV-30_3_35_3":[6325,1300],"OKV-30_3_60_3":[7035,1650],"OKV-30_3_63_3":[5841,2150],"OKV-30_3_64_3":[5808,2050],"OKV-30_3_26_3":[9055,1650],"OKV-30_phrases_1_3":[6055,1300],"OKV-30_3_57_3":[6705,1650],"OKV-30_3_59_3":[7000,2150],"OKV-30_3_38_3":[7345,1650],"OKV-30_3_51_3":[5855,1300],"OKV-30_3_48_3":[7125,1650],"OKV-30_more_4_3":[7575,2050],"OKV-30_3_13_3":[8105,1650],"OKV-30_3_23_3":[7025,1650],"OKV-30_3_54_3":[6785,2150],"OKV-30_3_55_3":[6505,2050],"OKV-30_3_56_3":[6605,2150],"OKV-30_3_10_3":[6955,1300],"OKV-30_3_36_3":[6565,1300],"OKV-30_3_5_3":[6515,2150],"OKV-30_3_31_3":[7035,1650],"OKV-30_3_68_3":[6055,1650],"OKV-30_3_25_3":[6265,2050],"OKV-31_more_1_3":[6315,1300],"OKV-31_more_2_3":[6335,1300],"OKV-31_3_2_3":[7175,2150],"OKV-31_3_1_3":[7325,1300],"OKV-31_3_3_3":[6275,1650],"OKV-31_3_5_3":[6745,2050],"OKV-31_phrases_1_3":[4505,2050],"OKV-31_3_4_3":[8305,1650],"OKV-31_phrases_2_3":[5955,2150],"OKV-33_more_1_3":[6775,1300],"OKV-33_3_3_3":[6126,1650],"OKV-33_phrases_2_3":[7045,2150],"OKV-33_more_2_3":[7505,1300],"OKV-33_3_4_3":[6545,1650],"OKV-33_3_2_3":[7235,2150],"OKV-33_phrases_1_3":[5415,2050],"OKV-33_3_1_3":[6875,1650],"OKV-33_3_5_3":[7935,1650],"OKV-34_more_1_4":[5175,1300],"OKV-34_4_1_4":[6035,2150],"OKV-34_4_4_4":[6595,1650],"OKV-34_more_2_4":[5275,2050],"OKV-34_4_3_4":[6805,1650],"OKV-34_plus_1_4":[6755,1650],"OKV-34_phrases_1_4":[5922,2050],"OKV-34_4_2_4":[5535,2050],"OKV-34_phrases_2_4":[5063,2150],"OKV-35_more_1_4":[5095,1300],"OKV-35_4_5_4":[5698,2150],"OKV-35_4_2_4":[5686,2150],"OKV-35_4_1_4":[6711,2050],"OKV-35_4_3_4":[6315,1300],"OKV-35_phrases_2_4":[5325,1300],"OKV-35_phrases_1_4":[6295,2050],"OKV-35_more_2_4":[5995,2050],"OKV-35_4_4_4":[6705,1650],"OKV-36_more_1_4":[5215,1300],"OKV-36_4_4_4":[5836,2150],"OKV-36_4_5_4":[6875,1300],"OKV-36_plus_1_4":[6085,2050],"OKV-36_4_3_4":[6305,1650],"OKV-36_phrases_2_4":[6455,1300],"OKV-36_phrases_1_4":[4755,1300],"OKV-36_4_2_4":[6712,1650],"OKV-36_more_2_4":[5705,1300],"OKV-37_t1_intro":[6865,1650],"OKV-37_more_2_4":[5345,1300],"OKV-37_phrases_2_4":[7165,1650],"OKV-37_4_1_4":[6235,1650],"OKV-37_4_2_4":[7065,1650],"OKV-37_4_5_4":[6365,1650],"OKV-37_phrases_1_4":[5995,1300],"OKV-37_4_3_4":[6365,1650],"OKV-38_more_1_4":[5355,1300],"OKV-38_phrases_2_4":[5645,1300],"OKV-38_4_3_4":[6133,1650],"OKV-38_4_4_4":[6175,1300],"OKV-38_4_2_4":[6032,2150],"OKV-38_phrases_1_4":[6295,1300],"OKV-38_more_2_4":[5615,1300],"OKV-38_4_5_4":[5752,1650],"OKV-39_more_1_4":[6028,2050],"OKV-39_4_64_4":[8213,2050],"OKV-39_4_8_4":[4995,1300],"OKV-39_4_4_4":[5838,2150],"OKV-39_4_53_4":[6707,1650],"OKV-39_4_54_4":[7835,1650],"OKV-39_4_3_4":[6132,2050],"OKV-39_4_57_4":[7525,1650],"OKV-39_4_20_4":[6301,2150],"OKV-39_4_22_4":[6195,1650],"OKV-39_4_19_4":[6285,1650],"OKV-39_4_13_4":[6131,1650],"OKV-39_4_63_4":[5825,1650],"OKV-39_4_67_4":[6735,2050],"OKV-39_4_29_4":[5331,2150],"OKV-39_4_31_4":[6465,1650],"OKV-39_4_21_4":[5545,1650],"OKV-39_4_5_4":[7065,2050],"OKV-39_more_2_4":[5264,1300],"OKV-39_4_15_4":[6025,1650],"OKV-39_4_16_4":[5981,2050],"OKV-39_4_18_4":[6085,1650],"OKV-39_4_58_4":[6875,2150],"OKV-39_4_59_4":[6165,1300],"OKV-39_4_60_4":[7645,2050],"OKV-39_4_52_4":[6255,1650],"OKV-39_4_10_4":[7365,1650],"OKV-39_4_9_4":[5846,2050],"OKV-39_4_41_4":[6165,1300],"OKV-39_4_46_4":[6365,1650],"OKV-39_4_62_4":[6707,2150],"OKV-39_4_37_4":[6745,2050],"OKV-39_4_6_4":[6005,1300],"OKV-39_4_7_4":[6127,2150],"OKV-39_4_35_4":[5995,2050],"OKV-39_phrases_2_4":[5995,2150],"OKV-39_4_26_4":[7145,1650],"OKV-39_4_28_4":[6130,1650],"OKV-39_4_65_4":[5795,2050],"OKV-39_more_4_4":[5985,1650],"OKV-39_4_45_4":[7105,1650],"OKV-39_4_48_4":[6745,2050],"OKV-39_4_49_4":[6127,1650],"OKV-39_4_50_4":[6175,2150],"OKV-39_4_51_4":[6735,1650],"OKV-39_4_11_4":[6425,2050],"OKV-39_4_12_4":[6418,1650],"OKV-39_4_39_4":[6205,1300],"OKV-39_4_43_4":[6615,2050],"OKV-39_4_44_4":[6424,1650],"OKV-39_4_33_4":[7585,1650],"OKV-39_more_3_4":[5345,2050],"OKV-40_more_1_4":[5145,1300],"OKV-40_4_2_4":[5544,1300],"OKV-40_4_5_4":[6955,2150],"OKV-40_4_1_4":[6165,1650],"OKV-40_4_3_4":[6555,1650],"OKV-40_phrases_2_4":[5705,2150],"OKV-40_phrases_1_4":[6115,2050],"OKV-40_more_2_4":[5535,2050],"OKV-40_4_4_4":[7475,1650],"OKV-42_phrases_2_4":[5365,1300],"OKV-42_4_4_4":[6275,1650],"OKV-42_4_5_4":[6127,2150],"OKV-42_4_2_4":[6175,2050],"OKV-42_4_1_4":[6395,1650],"OKV-42_more_2_4":[4995,1300],"OKV-42_phrases_1_4":[4995,1300],"OKV-42_4_3_4":[7075,2050],"OKV-42_plus_1_4":[6215,2150],"OKV-44_more_1_4":[6065,1300],"OKV-44_4_2_4":[6126,1650],"OKV-44_4_4_4":[6619,2150],"OKV-44_4_1_4":[5844,2050],"OKV-44_4_5_4":[5775,1300],"OKV-44_phrases_2_4":[5685,2150],"OKV-44_more_2_4":[7155,1300],"OKV-44_4_3_4":[7895,2050],"OKV-44_plus_1_4":[5837,1300],"OKV-47_more_1_5":[7120,1300],"OKV-47_5_3_5":[6922,1300],"OKV-47_5_5_5":[5838,2150],"OKV-47_5_1_5":[7286,2050],"OKV-47_5_2_5":[6335,1300],"OKV-47_more_2_5":[5945,1300],"OKV-47_phrases_1_5":[6482,1300],"OKV-47_phrases_2_5":[6575,2050],"OKV-47_plus_1_5":[7825,1650],"OKV-48_more_1_5":[5965,1300],"OKV-48_5_5_5":[6420,2150],"OKV-48_5_2_5":[5595,1300],"OKV-48_phrases_2_5":[5285,2050],"OKV-48_phrases_1_5":[6876,1300],"OKV-48_more_2_5":[6212,2050],"OKV-48_5_1_5":[6135,1300],"OKV-49_phrases_2_5":[6779,1300],"OKV-49_5_3_5":[7075,1650],"OKV-49_5_5_5":[6335,2150],"OKV-49_more_1_5":[5535,1300],"OKV-49_5_2_5":[6765,2050],"OKV-49_phrases_1_5":[5655,1300],"OKV-49_5_1_5":[6205,1300],"OKV-49_more_2_5":[7234,1300],"OKV-52_more_1_5":[4835,2050],"OKV-52_5_2_5":[6585,2050],"OKV-52_5_53_5":[8895,1650],"OKV-52_5_52_5":[6418,2050],"OKV-52_5_8_5":[6002,1650],"OKV-52_5_61_5":[6967,1650],"OKV-52_5_17_5":[5262,2050],"OKV-52_5_18_5":[7565,2150],"OKV-52_5_20_5":[6735,1300],"OKV-52_5_65_5":[7035,1650],"OKV-52_more_4_5":[6175,2050],"OKV-52_5_35_5":[7065,1650],"OKV-52_5_36_5":[6835,1650],"OKV-52_5_37_5":[7981,1650],"OKV-52_5_19_5":[7325,2050],"OKV-52_5_55_5":[8645,1650],"OKV-52_5_24_5":[5555,2150],"OKV-52_5_21_5":[6785,1650],"OKV-52_5_22_5":[5848,2050],"OKV-52_5_23_5":[6637,1650],"OKV-52_5_15_5":[6745,1650],"OKV-52_5_54_5":[7869,2050],"OKV-52_5_34_5":[8298,1650],"OKV-52_more_2_5":[6165,1300],"OKV-52_phrases_2_5":[6365,1650],"OKV-52_5_40_5":[6235,2050],"OKV-52_5_42_5":[7755,1650],"OKV-52_5_7_5":[7575,1650],"OKV-52_5_5_5":[8465,2150],"OKV-52_5_4_5":[6419,2050],"OKV-52_5_38_5":[8075,1650],"OKV-52_5_25_5":[8275,1650],"OKV-52_5_26_5":[7995,2050],"OKV-52_5_28_5":[6705,1650],"OKV-52_5_29_5":[7155,1650],"OKV-52_5_51_5":[6205,1650],"OKV-52_5_68_5":[7095,2150],"OKV-52_5_27_5":[6945,1650],"OKV-52_5_49_5":[7168,1650],"OKV-52_5_50_5":[8555,2150],"OKV-52_5_48_5":[6915,2050],"OKV-52_5_62_5":[6135,1650],"OKV-52_5_63_5":[5825,1650],"OKV-52_5_64_5":[7605,1650],"OKV-52_more_3_5":[5915,2050],"OKV-52_phrases_1_5":[6570,1300],"OKV-52_5_13_5":[7435,1650],"OKV-52_5_14_5":[6155,2050],"OKV-52_5_16_5":[6710,2150],"OKV-52_5_9_5":[6495,1650],"OKV-52_5_10_5":[7115,1650],"OKV-52_5_11_5":[6905,2050],"OKV-52_5_12_5":[6555,1650],"OKV-52_5_39_5":[9292,1650],"OKV-52_5_43_5":[6655,1300],"OKV-52_5_44_5":[7496,2050],"OKV-52_5_46_5":[6655,1650],"OKV-52_5_45_5":[7735,1650],"OKV-52_5_47_5":[7015,1650],"OKV-52_5_30_5":[7921,2050],"OKV-52_5_31_5":[6955,1650],"OKV-52_5_32_5":[6485,2150],"OKV-52_5_33_5":[6424,2050],"OKV-52_5_57_5":[7015,1650],"OKV-52_5_60_5":[6845,2150],"OKV-52_5_58_5":[6175,1650],"OKV-52_5_41_5":[6735,2050],"OKV-52_5_66_5":[7265,2050],"OKV-53_more_1_6":[6355,2050],"OKV-53_6_19_6":[7265,2050],"OKV-53_6_16_6":[6424,1300],"OKV-53_6_18_6":[8287,2050],"OKV-53_6_35_6":[8075,1650],"OKV-53_6_15_6":[6815,2150],"OKV-53_more_2_6":[4835,2050],"OKV-53_6_37_6":[6416,1650],"OKV-53_6_24_6":[6715,1650],"OKV-53_6_23_6":[6715,2150],"OKV-53_6_22_6":[8085,2050],"OKV-53_6_30_6":[8829,1650],"OKV-53_6_2_6":[6515,1300],"OKV-53_6_36_6":[6715,1300],"OKV-53_6_42_6":[7515,2050],"OKV-53_6_47_6":[6945,2150],"OKV-53_6_13_6":[6785,1300],"OKV-53_6_49_6":[7169,2050],"OKV-53_6_3_6":[6272,2150],"OKV-53_6_33_6":[6132,1650],"OKV-53_6_6_6":[5263,1300],"OKV-53_6_11_6":[6435,2050],"OKV-53_6_12_6":[6105,1650],"OKV-53_6_38_6":[5836,1300],"OKV-53_6_63_6":[6555,1650],"OKV-53_6_56_6":[9245,2050],"OKV-53_6_57_6":[6675,1650],"OKV-53_6_21_6":[6795,1650],"OKV-53_6_26_6":[7045,2050],"OKV-53_6_64_6":[6595,1650],"OKV-53_6_54_6":[7050,1650],"OKV-53_6_10_6":[6422,1650],"OKV-53_more_3_6":[7165,2050],"OKV-53_6_34_6":[5837,2150],"OKV-53_6_44_6":[6485,1650],"OKV-53_6_45_6":[7525,1650],"OKV-53_more_4_6":[6194,2050],"OKV-53_phrases_1_6":[6795,1300],"OKV-53_6_53_6":[6685,1650],"OKV-53_6_52_6":[7965,2050],"OKV-53_6_39_6":[8182,1300],"OKV-53_6_40_6":[8406,2150],"OKV-53_6_4_6":[8045,1650],"OKV-53_6_41_6":[6248,2050],"OKV-53_6_61_6":[7745,1650],"OKV-53_6_55_6":[6131,1650],"OKV-53_6_17_6":[9040,1650],"OKV-53_6_50_6":[9479,2050],"OKV-53_6_67_6":[5836,1650],"OKV-53_6_9_6":[6129,1650],"OKV-53_6_8_6":[6335,2050],"OKV-53_6_65_6":[7965,2150],"OKV-53_6_46_6":[5945,1300],"OKV-53_6_27_6":[7395,2150],"OKV-53_6_66_6":[5845,2050],"OKV-54_more_1_6":[6848,1300],"OKV-54_6_1_6":[6535,1650],"OKV-54_6_3_6":[5515,1300],"OKV-54_phrases_1_6":[6875,1300],"OKV-54_more_2_6":[6655,2050],"OKV-54_6_5_6":[8321,1650],"OKV-54_6_2_6":[8571,1650],"OKV-54_phrases_2_6":[5705,1300],"OKV-54_6_4_6":[6565,1300],"OKV-01_long1_1_1":[8927,1470],"OKV-01_long1_2_1":[8605,1470],"OKV-01_long1_3_1":[8753,1470],"OKV-01_long1_4_1":[9267,1470],"OKV-01_long1_6_1":[10985,2020],"OKV-01_long1_7_1":[8101,2050],"OKV-01_long1_8_1":[10785,1630],"OKV-01_long1_9_1":[9274,1470],"OKV-01_long1_10_1":[10825,2020],"OKV-01_long1_11_1":[9789,1470],"OKV-01_long1_12_1":[9268,1470],"OKV-01_long1_13_1":[9975,2050],"OKV-01_long1_14_1":[8665,1470],"OKV-01_long1_15_1":[10915,1630],"OKV-01_long1_16_1":[11525,1630],"OKV-01_long1_17_1":[9269,1470],"OKV-01_long1_18_1":[9270,2050],"OKV-01_long1_19_1":[10201,1630],"OKV-01_long1_20_1":[10145,1630],"OKV-01_long1_21_1":[11775,1630],"OKV-01_long1_22_1":[8752,1470],"OKV-01_long1_23_1":[10397,2020],"OKV-01_long1_24_1":[11355,2050],"OKV-02_long1_3_1":[9706,1470],"OKV-02_long1_4_1":[10235,1630],"OKV-02_long1_6_1":[9886,1470],"OKV-02_long1_7_1":[9765,1470],"OKV-02_long1_8_1":[10005,2050],"OKV-02_long1_9_1":[9806,1470],"OKV-02_long1_10_1":[11395,1630],"OKV-02_long1_11_1":[10650,2020],"OKV-02_long1_12_1":[9712,1470],"OKV-02_long1_13_1":[9767,2050],"OKV-02_long1_14_1":[11345,1630],"OKV-02_long1_15_1":[13355,1630],"OKV-02_long1_16_1":[10196,1630],"OKV-02_long1_17_1":[8755,1470],"OKV-02_long1_18_1":[10805,1630],"OKV-02_long1_19_1":[10895,2050],"OKV-02_long1_20_1":[10735,1630],"OKV-02_long1_21_1":[9920,1470],"OKV-02_long1_22_1":[10196,1630],"OKV-02_long1_23_1":[10565,1630],"OKV-02_long1_24_1":[11765,2050],"OKV-03_long1_1_1":[12055,1630],"OKV-03_long1_2_1":[12035,1630],"OKV-03_long1_3_1":[11145,1630],"OKV-03_long1_4_1":[10808,1630],"OKV-03_long1_5_1":[11915,1630],"OKV-03_long1_6_1":[9313,2050],"OKV-03_long1_7_1":[11105,1630],"OKV-03_long1_8_1":[11385,2020],"OKV-03_long1_10_1":[10104,1630],"OKV-03_long1_11_1":[9784,1470],"OKV-03_long1_12_1":[10669,2050],"OKV-03_long1_13_1":[10325,1630],"OKV-03_long1_15_1":[10674,1630],"OKV-03_long1_16_1":[10125,1630],"OKV-03_long1_17_1":[14005,1630],"OKV-03_long1_18_1":[12505,2050],"OKV-03_long1_19_1":[11775,2020],"OKV-03_long1_20_1":[10395,1630],"OKV-03_long1_21_1":[11118,1630],"OKV-03_long1_22_1":[11256,1630],"OKV-03_long1_23_1":[10515,2020],"OKV-03_long1_24_1":[12235,2050],"OKV-12_long1_1_1":[11506,2020],"OKV-12_long1_2_1":[12575,1630],"OKV-12_long1_3_1":[10905,1630],"OKV-12_long1_4_1":[9069,1470],"OKV-12_long1_5_1":[9677,1470],"OKV-12_long1_6_1":[10149,2050],"OKV-12_long1_7_1":[9825,1470],"OKV-12_long1_8_1":[8208,1470],"OKV-12_long1_9_1":[9224,1470],"OKV-12_long1_10_1":[10509,1630],"OKV-12_long1_13_1":[10498,2050],"OKV-12_long1_14_1":[10375,1630],"OKV-12_long1_15_1":[10197,1630],"OKV-12_long1_16_1":[10495,1630],"OKV-12_long1_17_1":[9565,1470],"OKV-12_long1_18_1":[9174,2050],"OKV-12_long1_19_1":[9581,1470],"OKV-12_long1_20_1":[11235,1630],"OKV-12_long1_21_1":[10910,2020],"OKV-12_long1_22_1":[9945,1470],"OKV-12_long1_23_1":[8750,1470],"OKV-12_long1_24_1":[9601,2050],"OKV-13_long1_1_2":[11375,1630],"OKV-13_long1_2_2":[11442,1630],"OKV-13_long1_3_2":[13173,1630],"OKV-13_long1_4_2":[12792,2020],"OKV-13_long1_5_2":[11585,1630],"OKV-13_long1_6_2":[11495,2050],"OKV-13_long1_7_2":[13370,1630],"OKV-13_long1_8_2":[10507,1630],"OKV-13_long1_9_2":[12686,1630],"OKV-13_long1_10_2":[11125,1630],"OKV-13_long1_11_2":[12005,1630],"OKV-13_long1_12_2":[12075,2050],"OKV-13_long1_13_2":[13651,1630],"OKV-13_long1_14_2":[11875,1630],"OKV-13_long1_15_2":[11305,1630],"OKV-13_long1_16_2":[12143,1630],"OKV-13_long1_17_2":[10055,2050],"OKV-13_long1_18_2":[12880,1630],"OKV-13_long1_19_2":[11525,1630],"OKV-13_long1_20_2":[13135,2020],"OKV-13_long1_21_2":[10955,1630],"OKV-13_long1_22_2":[15567,1630],"OKV-13_long1_23_2":[11960,2050],"OKV-14_long1_1_2":[12099,1630],"OKV-14_long1_2_2":[9280,1470],"OKV-14_long1_3_2":[12636,1630],"OKV-14_long1_4_2":[11695,2020],"OKV-14_long1_5_2":[12215,1630],"OKV-14_long1_6_2":[10515,2050],"OKV-14_long1_7_2":[9575,1470],"OKV-14_long1_8_2":[12581,1630],"OKV-14_long1_9_2":[12457,1630],"OKV-14_long1_10_2":[12317,1630],"OKV-14_long1_11_2":[10005,2020],"OKV-14_long1_12_2":[11341,2050],"OKV-14_long1_13_2":[12101,1630],"OKV-14_long1_14_2":[9775,1470],"OKV-14_long1_15_2":[11315,2020],"OKV-14_long1_16_2":[11075,1630],"OKV-14_long1_17_2":[9865,1470],"OKV-14_long1_18_2":[10375,2050],"OKV-14_long1_19_2":[12123,1630],"OKV-14_long1_20_2":[9915,1470],"OKV-14_long1_21_2":[10275,1630],"OKV-14_long1_22_2":[14033,2020],"OKV-14_long1_23_2":[13279,1630],"OKV-14_long1_24_2":[12630,2050],"OKV-30_long1_1_3":[9838,2020],"OKV-30_long1_2_3":[11535,2020],"OKV-30_long1_3_3":[12425,1630],"OKV-30_long1_4_3":[10355,1630],"OKV-30_long1_5_3":[10495,1630],"OKV-30_long1_6_3":[9675,2050],"OKV-30_long1_7_3":[10755,2020],"OKV-30_long1_8_3":[8970,2020],"OKV-30_long1_9_3":[12985,1630],"OKV-30_long1_10_3":[8642,1470],"OKV-30_long1_11_3":[9985,2020],"OKV-30_long1_12_3":[8285,2050],"OKV-30_long1_13_3":[10585,1630],"OKV-30_long1_14_3":[10501,1630],"OKV-30_long1_15_3":[11295,2020],"OKV-30_long1_16_3":[9175,1470],"OKV-30_long1_17_3":[10197,2020],"OKV-30_long1_18_3":[10545,2050],"OKV-30_long1_19_3":[9495,2020],"OKV-30_long1_20_3":[9036,1470],"OKV-30_long1_21_3":[10695,1630],"OKV-30_long1_22_3":[8960,1470],"OKV-30_long1_23_3":[11375,2020],"OKV-30_long1_24_3":[10605,2050],"OKV-01_long2_3_1":[9695,1470],"OKV-01_long2_4_1":[9522,1470],"OKV-01_long2_5_1":[9581,1470],"OKV-01_long2_6_1":[10507,1630],"OKV-01_long2_7_1":[10025,2050],"OKV-01_long2_8_1":[10455,1630],"OKV-01_long2_9_1":[9581,1470],"OKV-01_long2_10_1":[9021,1470],"OKV-01_long2_11_1":[10215,1630],"OKV-01_long2_12_1":[9703,2050],"OKV-01_long2_13_1":[10645,1630],"OKV-01_long2_14_1":[10195,1630],"OKV-01_long2_15_1":[10810,1630],"OKV-01_long2_16_1":[8672,1470],"OKV-01_long2_17_1":[9885,1470],"OKV-01_long2_18_1":[10525,2050],"OKV-01_long2_19_1":[11145,1630],"OKV-01_long2_20_1":[10225,1630],"OKV-01_long2_21_1":[9780,1470],"OKV-01_long2_23_1":[10501,1630],"OKV-01_long2_24_1":[9905,2050],"OKV-02_long2_2_1":[10814,1630],"OKV-02_long2_3_1":[12215,1630],"OKV-02_long2_5_1":[11121,1630],"OKV-02_long2_6_1":[11118,1630],"OKV-02_long2_7_1":[11335,1630],"OKV-02_long2_8_1":[11705,2050],"OKV-02_long2_9_1":[13735,1630],"OKV-02_long2_10_1":[11091,1630],"OKV-02_long2_11_1":[11122,2020],"OKV-02_long2_12_1":[9674,1470],"OKV-02_long2_13_1":[10735,1630],"OKV-02_long2_14_1":[14865,1630],"OKV-02_long2_15_1":[9206,2050],"OKV-02_long2_16_1":[10507,1630],"OKV-02_long2_18_1":[12545,1630],"OKV-02_long2_19_1":[12065,1630],"OKV-02_long2_20_1":[11835,1630],"OKV-02_long2_21_1":[10584,1630],"OKV-02_long2_23_1":[9746,2050],"OKV-03_long2_1_1":[11745,1630],"OKV-03_long2_3_1":[11775,2020],"OKV-03_long2_4_1":[11125,1630],"OKV-03_long2_5_1":[12348,1630],"OKV-03_long2_6_1":[11293,2050],"OKV-03_long2_7_1":[10157,2020],"OKV-03_long2_8_1":[12347,2020],"OKV-03_long2_9_1":[11765,1630],"OKV-03_long2_10_1":[15205,2020],"OKV-03_long2_11_1":[12037,2050],"OKV-03_long2_12_1":[11739,1630],"OKV-03_long2_13_1":[12095,1630],"OKV-03_long2_15_1":[10903,2020],"OKV-03_long2_16_1":[11515,1630],"OKV-03_long2_18_1":[11733,2020],"OKV-03_long2_19_1":[15035,2050],"OKV-03_long2_20_1":[11295,1630],"OKV-03_long2_21_1":[12065,2020],"OKV-03_long2_22_1":[11530,1630],"OKV-03_long2_23_1":[13205,2020],"OKV-03_long2_24_1":[11155,2050],"OKV-12_long2_1_1":[10193,1630],"OKV-12_long2_2_1":[9583,1470],"OKV-12_long2_3_1":[10197,1630],"OKV-12_long2_4_1":[12705,1630],"OKV-12_long2_5_1":[10645,1630],"OKV-12_long2_6_1":[9759,2050],"OKV-12_long2_7_1":[12035,1630],"OKV-12_long2_8_1":[9579,1470],"OKV-12_long2_9_1":[10505,1630],"OKV-12_long2_10_1":[12055,2020],"OKV-12_long2_11_1":[14505,1630],"OKV-12_long2_12_1":[10195,2050],"OKV-12_long2_13_1":[10051,1630],"OKV-12_long2_14_1":[10119,1630],"OKV-12_long2_15_1":[10645,1630],"OKV-12_long2_16_1":[9904,1470],"OKV-12_long2_17_1":[10201,1630],"OKV-12_long2_18_1":[9888,2050],"OKV-12_long2_19_1":[10275,1630],"OKV-12_long2_20_1":[9432,1470],"OKV-12_long2_21_1":[10506,1630],"OKV-12_long2_22_1":[13375,1630],"OKV-12_long2_23_1":[10434,1630],"OKV-12_long2_24_1":[9891,2050],"OKV-13_long2_7_2":[12485,1630],"OKV-13_long2_9_2":[10816,1630],"OKV-13_long2_12_2":[11635,1630],"OKV-13_long2_13_2":[13075,1630],"OKV-13_long2_15_2":[13451,1630],"OKV-13_long2_18_2":[15585,2020],"OKV-13_long2_20_2":[13105,1630],"OKV-13_long2_21_2":[11515,2050],"OKV-14_long2_1_2":[12305,2020],"OKV-14_long2_2_2":[10915,1630],"OKV-14_long2_3_2":[11665,1630],"OKV-14_long2_4_2":[14001,1630],"OKV-14_long2_5_2":[10715,1630],"OKV-14_long2_6_2":[9274,2050],"OKV-14_long2_7_2":[9586,1470],"OKV-14_long2_8_2":[11555,1630],"OKV-14_long2_9_2":[11785,1630],"OKV-14_long2_10_2":[9585,1470],"OKV-14_long2_11_2":[10485,1630],"OKV-14_long2_12_2":[11696,2050],"OKV-14_long2_13_2":[10605,1630],"OKV-14_long2_14_2":[9835,1470],"OKV-14_long2_15_2":[11744,1630],"OKV-14_long2_16_2":[11155,1630],"OKV-14_long2_17_2":[11845,1630],"OKV-14_long2_18_2":[11765,2050],"OKV-14_long2_19_2":[9687,1470],"OKV-14_long2_20_2":[11395,2020],"OKV-14_long2_21_2":[10655,1630],"OKV-14_long2_22_2":[10585,1630],"OKV-14_long2_23_2":[10855,1630],"OKV-14_long2_24_2":[14565,2050],"OKV-30_long2_1_3":[9615,1470],"OKV-30_long2_2_3":[11495,1630],"OKV-30_long2_3_3":[9885,1470],"OKV-30_long2_4_3":[9835,1470],"OKV-30_long2_5_3":[9695,1470],"OKV-30_long2_6_3":[11485,2050],"OKV-30_long2_7_3":[10915,1630],"OKV-30_long2_8_3":[10355,1630],"OKV-30_long2_9_3":[10085,1630],"OKV-30_long2_10_3":[11795,1630],"OKV-30_long2_11_3":[9274,1470],"OKV-30_long2_12_3":[10405,2050],"OKV-30_long2_13_3":[8478,1470],"OKV-30_long2_14_3":[9165,1470],"OKV-30_long2_15_3":[10505,1630],"OKV-30_long2_16_3":[9695,1470],"OKV-30_long2_17_3":[9305,2050],"OKV-30_long2_18_3":[11235,1630],"OKV-30_long2_19_3":[9201,1470],"OKV-30_long2_20_3":[9583,1470],"OKV-30_long2_21_3":[8872,1470],"OKV-30_long2_22_3":[10535,1630],"OKV-30_long2_23_3":[10385,2050],"OKV-01_long3_1_1":[10355,1630],"OKV-01_long3_2_1":[10199,1630],"OKV-01_long3_3_1":[9617,1470],"OKV-01_long3_4_1":[9555,1470],"OKV-01_long3_5_1":[10814,1630],"OKV-01_long3_6_1":[11545,2050],"OKV-01_long3_7_1":[10014,1630],"OKV-01_long3_8_1":[9783,1470],"OKV-01_long3_9_1":[9114,1470],"OKV-01_long3_10_1":[10808,1630],"OKV-01_long3_11_1":[10705,1630],"OKV-01_long3_12_1":[10197,2050],"OKV-01_long3_13_1":[11114,1630],"OKV-01_long3_14_1":[11015,1630],"OKV-01_long3_15_1":[10885,1630],"OKV-01_long3_16_1":[10505,1630],"OKV-01_long3_17_1":[9776,1470],"OKV-01_long3_18_1":[10723,2050],"OKV-01_long3_19_1":[10193,1630],"OKV-01_long3_20_1":[11755,1630],"OKV-01_long3_21_1":[11945,1630],"OKV-01_long3_22_1":[10692,1630],"OKV-01_long3_23_1":[10199,1630],"OKV-01_long3_24_1":[11433,2050],"OKV-02_long3_1_1":[10601,2020],"OKV-02_long3_2_1":[9715,1470],"OKV-02_long3_4_1":[11885,1630],"OKV-02_long3_5_1":[9989,1470],"OKV-02_long3_6_1":[9708,1470],"OKV-02_long3_7_1":[10506,2050],"OKV-02_long3_8_1":[10555,1630],"OKV-02_long3_9_1":[10021,2020],"OKV-02_long3_10_1":[10795,1630],"OKV-02_long3_11_1":[9675,1470],"OKV-02_long3_12_1":[11925,1630],"OKV-02_long3_13_1":[9802,2050],"OKV-02_long3_14_1":[10465,1630],"OKV-02_long3_15_1":[9738,2020],"OKV-02_long3_16_1":[9892,1470],"OKV-02_long3_17_1":[11195,1630],"OKV-02_long3_18_1":[10815,2050],"OKV-02_long3_19_1":[14625,1630],"OKV-02_long3_20_1":[9348,2020],"OKV-02_long3_21_1":[10258,2020],"OKV-02_long3_22_1":[13175,1630],"OKV-02_long3_23_1":[10103,2020],"OKV-02_long3_24_1":[10697,2050],"OKV-03_long3_1_1":[11067,1630],"OKV-03_long3_2_1":[9885,1470],"OKV-03_long3_3_1":[11734,1630],"OKV-03_long3_4_1":[11435,1630],"OKV-03_long3_5_1":[10283,1630],"OKV-03_long3_6_1":[10036,2050],"OKV-03_long3_7_1":[11022,1630],"OKV-03_long3_8_1":[11045,1630],"OKV-03_long3_9_1":[11500,1630],"OKV-03_long3_10_1":[10345,1630],"OKV-03_long3_11_1":[10412,1630],"OKV-03_long3_12_1":[10806,2050],"OKV-03_long3_13_1":[12485,1630],"OKV-03_long3_14_1":[9865,1470],"OKV-03_long3_15_1":[11255,1630],"OKV-03_long3_16_1":[12125,1630],"OKV-03_long3_17_1":[10045,1630],"OKV-03_long3_18_1":[11605,2050],"OKV-03_long3_19_1":[10268,1630],"OKV-03_long3_20_1":[10580,1630],"OKV-03_long3_21_1":[9662,1470],"OKV-03_long3_22_1":[10215,1630],"OKV-03_long3_23_1":[10146,1630],"OKV-03_long3_24_1":[11602,2050],"OKV-12_long3_1_1":[10785,1630],"OKV-12_long3_2_1":[10535,1630],"OKV-12_long3_3_1":[10507,1630],"OKV-12_long3_4_1":[9580,1470],"OKV-12_long3_5_1":[10057,1630],"OKV-12_long3_6_1":[11335,2050],"OKV-12_long3_7_1":[10218,1630],"OKV-12_long3_8_1":[9995,1470],"OKV-12_long3_9_1":[10445,1630],"OKV-12_long3_10_1":[8956,1470],"OKV-12_long3_11_1":[9985,1470],"OKV-12_long3_12_1":[10815,2050],"OKV-12_long3_13_1":[8919,1470],"OKV-12_long3_14_1":[10895,1630],"OKV-12_long3_15_1":[9511,1470],"OKV-12_long3_16_1":[10565,1630],"OKV-12_long3_17_1":[10715,1630],"OKV-12_long3_18_1":[9890,2050],"OKV-12_long3_19_1":[9802,1470],"OKV-12_long3_20_1":[11005,1630],"OKV-12_long3_21_1":[9584,1470],"OKV-12_long3_22_1":[9884,1470],"OKV-12_long3_23_1":[10197,1630],"OKV-12_long3_24_1":[9195,2050],"OKV-30_long3_1_3":[11595,2020],"OKV-30_long3_2_3":[11155,1630],"OKV-30_long3_3_3":[9887,1470],"OKV-30_long3_4_3":[10545,1630],"OKV-30_long3_5_3":[10635,2020],"OKV-30_long3_6_3":[10075,2050],"OKV-30_long3_7_3":[10200,1630],"OKV-30_long3_8_3":[11655,1630],"OKV-30_long3_9_3":[9577,2020],"OKV-30_long3_10_3":[10085,1630],"OKV-30_long3_11_3":[13325,1630],"OKV-30_long3_12_3":[10445,2050],"OKV-30_long3_13_3":[13995,1630],"OKV-30_long3_14_3":[10865,1630],"OKV-30_long3_15_3":[10415,1630],"OKV-30_long3_16_3":[9933,1470],"OKV-30_long3_17_3":[10816,2020],"OKV-30_long3_18_3":[10905,2050],"OKV-30_long3_19_3":[10506,2020],"OKV-30_long3_20_3":[9583,1470],"OKV-30_long3_21_3":[9495,1470],"OKV-30_long3_22_3":[9883,1470],"OKV-30_long3_23_3":[11215,1630],"OKV-30_long3_24_3":[12585,2050],"OKV-01_long4_1_1":[11585,1630],"OKV-01_long4_2_1":[9475,1470],"OKV-01_long4_3_1":[11755,1630],"OKV-01_long4_4_1":[10196,1630],"OKV-01_long4_5_1":[10194,1630],"OKV-01_long4_6_1":[10795,2050],"OKV-01_long4_7_1":[9683,1470],"OKV-01_long4_8_1":[11135,1630],"OKV-01_long4_9_1":[10202,1630],"OKV-01_long4_10_1":[10285,1630],"OKV-01_long4_11_1":[9883,1470],"OKV-01_long4_12_1":[10465,2050],"OKV-01_long4_13_1":[9579,1470],"OKV-01_long4_14_1":[9368,1470],"OKV-01_long4_15_1":[9422,2020],"OKV-01_long4_17_1":[10225,1630],"OKV-01_long4_18_1":[10289,2050],"OKV-01_long4_19_1":[9889,1470],"OKV-01_long4_20_1":[10540,1630],"OKV-01_long4_21_1":[12625,1630],"OKV-01_long4_22_1":[11005,1630],"OKV-01_long4_23_1":[10200,1630],"OKV-01_long4_24_1":[9134,2050],"OKV-02_long4_1_1":[10280,1630],"OKV-02_long4_2_1":[10504,1630],"OKV-02_long4_3_1":[10047,2020],"OKV-02_long4_4_1":[13225,1630],"OKV-02_long4_5_1":[9867,1470],"OKV-02_long4_6_1":[10025,2050],"OKV-02_long4_7_1":[10772,1630],"OKV-02_long4_8_1":[9708,1470],"OKV-02_long4_9_1":[10192,1630],"OKV-02_long4_11_1":[11425,1630],"OKV-02_long4_12_1":[10495,1630],"OKV-02_long4_13_1":[11122,2050],"OKV-02_long4_14_1":[10846,2020],"OKV-02_long4_15_1":[10294,1630],"OKV-02_long4_16_1":[9899,1470],"OKV-02_long4_17_1":[11424,2020],"OKV-02_long4_18_1":[10725,2050],"OKV-02_long4_19_1":[11432,1630],"OKV-02_long4_20_1":[10855,1630],"OKV-02_long4_21_1":[10726,2020],"OKV-02_long4_22_1":[10685,1630],"OKV-02_long4_23_1":[9261,1470],"OKV-02_long4_24_1":[11735,2050],"OKV-03_long4_1_1":[10731,2020],"OKV-03_long4_2_1":[11615,1630],"OKV-03_long4_3_1":[11292,1630],"OKV-03_long4_4_1":[11121,1630],"OKV-03_long4_5_1":[13255,1630],"OKV-03_long4_6_1":[11195,2050],"OKV-03_long4_7_1":[9779,1470],"OKV-03_long4_8_1":[11095,1630],"OKV-03_long4_9_1":[11731,1630],"OKV-03_long4_10_1":[11423,1630],"OKV-03_long4_11_1":[12555,1630],"OKV-03_long4_12_1":[11730,2050],"OKV-03_long4_13_1":[11084,1630],"OKV-03_long4_14_1":[11120,1630],"OKV-03_long4_15_1":[10813,1630],"OKV-03_long4_16_1":[12605,1630],"OKV-03_long4_17_1":[13745,2050],"OKV-03_long4_19_1":[11437,1630],"OKV-03_long4_20_1":[11121,1630],"OKV-03_long4_21_1":[10801,1630],"OKV-03_long4_22_1":[12185,1630],"OKV-03_long4_23_1":[11205,1630],"OKV-03_long4_24_1":[11131,2050],"OKV-12_long4_1_1":[11427,1630],"OKV-12_long4_2_1":[10501,1630],"OKV-12_long4_3_1":[10345,1630],"OKV-12_long4_4_1":[9578,1470],"OKV-12_long4_5_1":[10405,1630],"OKV-12_long4_6_1":[9674,2050],"OKV-12_long4_7_1":[10088,1630],"OKV-12_long4_8_1":[11425,1630],"OKV-12_long4_9_1":[10377,1630],"OKV-12_long4_10_1":[9884,1470],"OKV-12_long4_11_1":[9583,1470],"OKV-12_long4_12_1":[10065,2050],"OKV-12_long4_13_1":[10815,1630],"OKV-12_long4_14_1":[10055,1630],"OKV-12_long4_15_1":[11565,1630],"OKV-12_long4_16_1":[9965,1470],"OKV-12_long4_17_1":[10395,2050],"OKV-12_long4_18_1":[10585,1630],"OKV-12_long4_19_1":[10645,1630],"OKV-12_long4_20_1":[10115,1630],"OKV-12_long4_22_1":[9996,1470],"OKV-12_long4_23_1":[11305,1630],"OKV-12_long4_24_1":[10810,2050],"OKV-14_long4_1_2":[9647,2020],"OKV-14_long4_2_2":[14036,1630],"OKV-14_long4_3_2":[12057,1630],"OKV-14_long4_4_2":[12566,1630],"OKV-14_long4_5_2":[11825,1630],"OKV-14_long4_6_2":[10435,2050],"OKV-14_long4_7_2":[12709,1630],"OKV-14_long4_8_2":[11799,1630],"OKV-14_long4_9_2":[12351,1630],"OKV-14_long4_10_2":[12372,1630],"OKV-14_long4_11_2":[12345,1630],"OKV-14_long4_12_2":[12155,2050],"OKV-14_long4_13_2":[9755,1470],"OKV-14_long4_14_2":[11965,1630],"OKV-14_long4_15_2":[13169,1630],"OKV-14_long4_16_2":[11905,1630],"OKV-14_long4_17_2":[11075,1630],"OKV-14_long4_18_2":[12330,2050],"OKV-14_long4_19_2":[12377,2020],"OKV-14_long4_20_2":[10535,1630],"OKV-14_long4_21_2":[12365,1630],"OKV-14_long4_22_2":[13721,1630],"OKV-14_long4_23_2":[10575,1630],"OKV-14_long4_24_2":[12795,2050],"OKV-30_long4_1_3":[11645,1630],"OKV-30_long4_2_3":[10145,1630],"OKV-30_long4_3_3":[9887,1470],"OKV-30_long4_4_3":[10025,1630],"OKV-30_long4_5_3":[11235,1630],"OKV-30_long4_6_3":[13245,2050],"OKV-30_long4_7_3":[9884,2020],"OKV-30_long4_8_3":[10245,1630],"OKV-30_long4_9_3":[14385,1630],"OKV-30_long4_10_3":[11155,2020],"OKV-30_long4_11_3":[10995,1630],"OKV-30_long4_12_3":[10835,2050],"OKV-30_long4_13_3":[11645,1630],"OKV-30_long4_14_3":[9889,1470],"OKV-30_long4_15_3":[10545,1630],"OKV-30_long4_16_3":[10105,2020],"OKV-30_long4_17_3":[11695,1630],"OKV-30_long4_18_3":[11495,2050],"OKV-30_long4_19_3":[10819,1630],"OKV-30_long4_20_3":[10345,1630],"OKV-30_long4_21_3":[10075,1630],"OKV-30_long4_22_3":[10476,1630],"OKV-30_long4_23_3":[15255,2020],"OKV-30_long4_24_3":[9805,2050],"OKV-01_long5_1_1":[8945,2020],"OKV-01_long5_2_1":[11795,1630],"OKV-01_long5_3_1":[9156,2020],"OKV-01_long5_4_1":[11427,1630],"OKV-01_long5_5_1":[10813,1630],"OKV-01_long5_6_1":[10193,2050],"OKV-01_long5_7_1":[10179,1630],"OKV-01_long5_8_1":[11120,1630],"OKV-01_long5_9_1":[11165,1630],"OKV-01_long5_10_1":[10443,2020],"OKV-01_long5_11_1":[10131,1630],"OKV-01_long5_12_1":[9682,2050],"OKV-01_long5_13_1":[11405,1630],"OKV-01_long5_14_1":[15015,1630],"OKV-01_long5_15_1":[9669,1470],"OKV-01_long5_16_1":[10127,1630],"OKV-01_long5_17_1":[10517,2050],"OKV-01_long5_18_1":[10508,1630],"OKV-01_long5_20_1":[10813,1630],"OKV-01_long5_21_1":[11585,1630],"OKV-01_long5_22_1":[10104,1630],"OKV-01_long5_23_1":[9885,2020],"OKV-01_long5_24_1":[10135,2050],"OKV-02_long5_1_1":[14775,1630],"OKV-02_long5_2_1":[11121,1630],"OKV-02_long5_3_1":[10367,1630],"OKV-02_long5_4_1":[11855,1630],"OKV-02_long5_5_1":[9795,1470],"OKV-02_long5_6_1":[10005,2050],"OKV-02_long5_7_1":[10925,1630],"OKV-02_long5_8_1":[8834,1470],"OKV-02_long5_9_1":[11045,1630],"OKV-02_long5_10_1":[11115,1630],"OKV-02_long5_11_1":[12705,1630],"OKV-02_long5_12_1":[11115,2050],"OKV-02_long5_13_1":[10505,1630],"OKV-02_long5_14_1":[10005,1630],"OKV-02_long5_15_1":[9835,1470],"OKV-02_long5_16_1":[10810,1630],"OKV-02_long5_17_1":[10158,2050],"OKV-02_long5_18_1":[10505,1630],"OKV-02_long5_19_1":[10124,1630],"OKV-02_long5_20_1":[9889,1470],"OKV-02_long5_22_1":[11160,1630],"OKV-02_long5_23_1":[11655,1630],"OKV-02_long5_24_1":[11115,2050],"OKV-03_long5_1_1":[11058,1630],"OKV-03_long5_2_1":[11895,2020],"OKV-03_long5_3_1":[12195,1630],"OKV-03_long5_4_1":[10580,1630],"OKV-03_long5_5_1":[12365,1630],"OKV-03_long5_6_1":[12725,2050],"OKV-03_long5_7_1":[13885,2020],"OKV-03_long5_8_1":[12350,1630],"OKV-03_long5_9_1":[12040,1630],"OKV-03_long5_10_1":[11685,1630],"OKV-03_long5_11_1":[10189,1630],"OKV-03_long5_12_1":[11915,2050],"OKV-03_long5_13_1":[12835,1630],"OKV-03_long5_14_1":[12455,1630],"OKV-03_long5_15_1":[11115,1630],"OKV-03_long5_16_1":[11180,1630],"OKV-03_long5_17_1":[10676,1630],"OKV-03_long5_18_1":[11067,2050],"OKV-03_long5_19_1":[11159,1630],"OKV-03_long5_20_1":[12175,1630],"OKV-03_long5_21_1":[12046,1630],"OKV-03_long5_22_1":[13915,1630],"OKV-03_long5_23_1":[12945,2020],"OKV-03_long5_24_1":[11195,2050],"OKV-12_long5_1_1":[8986,1470],"OKV-12_long5_2_1":[10835,1630],"OKV-12_long5_3_1":[10255,1630],"OKV-12_long5_4_1":[11119,1630],"OKV-12_long5_5_1":[9988,1470],"OKV-12_long5_6_1":[10235,2050],"OKV-12_long5_7_1":[10810,1630],"OKV-12_long5_9_1":[11805,1630],"OKV-12_long5_10_1":[11875,1630],"OKV-12_long5_11_1":[11735,1630],"OKV-12_long5_12_1":[9889,1470],"OKV-12_long5_13_1":[10055,2050],"OKV-12_long5_14_1":[11192,2020],"OKV-12_long5_15_1":[10515,1630],"OKV-12_long5_16_1":[9453,1470],"OKV-12_long5_17_1":[9579,1470],"OKV-12_long5_18_1":[10405,2050],"OKV-12_long5_19_1":[9554,1470],"OKV-12_long5_20_1":[9885,1470],"OKV-12_long5_21_1":[9324,1470],"OKV-12_long5_22_1":[14005,1630],"OKV-12_long5_23_1":[10055,1630],"OKV-12_long5_24_1":[13935,2050],"OKV-13_long5_1_2":[12975,1630],"OKV-13_long5_2_2":[13505,1630],"OKV-13_long5_3_2":[15046,2020],"OKV-13_long5_4_2":[13585,1630],"OKV-13_long5_5_2":[12043,1630],"OKV-13_long5_6_2":[13830,2050],"OKV-13_long5_7_2":[15612,1630],"OKV-13_long5_8_2":[13915,1630],"OKV-13_long5_9_2":[12565,1630],"OKV-13_long5_10_2":[12485,1630],"OKV-13_long5_11_2":[11741,2050],"OKV-13_long5_12_2":[12055,1630],"OKV-13_long5_13_2":[12275,1630],"OKV-13_long5_15_2":[13099,1630],"OKV-13_long5_16_2":[11945,1630],"OKV-13_long5_17_2":[12195,2050],"OKV-13_long5_18_2":[13725,2020],"OKV-13_long5_19_2":[13425,1630],"OKV-13_long5_20_2":[12955,1630],"OKV-13_long5_21_2":[12795,2020],"OKV-13_long5_22_2":[11555,2020],"OKV-13_long5_23_2":[12628,2050],"OKV-14_long5_1_2":[12365,2020],"OKV-14_long5_2_2":[10635,2020],"OKV-14_long5_4_2":[12941,1630],"OKV-14_long5_5_2":[10535,1630],"OKV-14_long5_6_2":[10515,2050],"OKV-14_long5_7_2":[10495,1630],"OKV-14_long5_8_2":[14144,1630],"OKV-14_long5_9_2":[12998,1630],"OKV-14_long5_10_2":[9765,1470],"OKV-14_long5_11_2":[12900,2050],"OKV-14_long5_12_2":[11085,1630],"OKV-14_long5_13_2":[14207,1630],"OKV-14_long5_14_2":[11475,1630],"OKV-14_long5_16_2":[14423,1630],"OKV-14_long5_17_2":[12845,1630],"OKV-14_long5_18_2":[10201,2050],"OKV-14_long5_19_2":[10595,1630],"OKV-14_long5_20_2":[12205,1630],"OKV-14_long5_21_2":[12115,1630],"OKV-14_long5_22_2":[12354,1630],"OKV-14_long5_23_2":[13530,2050],"OKV-30_long5_1_3":[10002,1630],"OKV-30_long5_3_3":[12005,1630],"OKV-30_long5_4_3":[10705,2020],"OKV-30_long5_5_3":[10817,2020],"OKV-30_long5_6_3":[10277,1630],"OKV-30_long5_7_3":[10235,2050],"OKV-30_long5_8_3":[10685,2020],"OKV-30_long5_9_3":[10935,2020],"OKV-30_long5_10_3":[13585,1630],"OKV-30_long5_11_3":[8921,1470],"OKV-30_long5_12_3":[10193,1630],"OKV-30_long5_13_3":[9300,2050],"OKV-30_long5_14_3":[12355,1630],"OKV-30_long5_15_3":[12115,1630],"OKV-30_long5_16_3":[11745,2020],"OKV-30_long5_17_3":[10465,2020],"OKV-30_long5_18_3":[13755,2050],"OKV-30_long5_19_3":[13065,1630],"OKV-30_long5_20_3":[10585,2020],"OKV-30_long5_21_3":[9715,1470],"OKV-30_long5_22_3":[9509,1470],"OKV-30_long5_23_3":[10245,2020],"OKV-30_long5_24_3":[10725,2050],"OKV-01_long6_1_1":[10055,1630],"OKV-01_long6_2_1":[10795,1630],"OKV-01_long6_3_1":[10489,1630],"OKV-01_long6_4_1":[9735,1470],"OKV-01_long6_5_1":[10235,1630],"OKV-01_long6_6_1":[11690,2050],"OKV-01_long6_7_1":[9202,1470],"OKV-01_long6_8_1":[10685,1630],"OKV-01_long6_9_1":[9889,1470],"OKV-01_long6_10_1":[9498,2020],"OKV-01_long6_11_1":[9632,1470],"OKV-01_long6_12_1":[9177,2050],"OKV-01_long6_13_1":[10505,1630],"OKV-01_long6_14_1":[10198,1630],"OKV-01_long6_15_1":[10195,1630],"OKV-01_long6_16_1":[11365,1630],"OKV-01_long6_17_1":[9582,2050],"OKV-01_long6_18_1":[9652,1470],"OKV-01_long6_19_1":[9835,1470],"OKV-01_long6_20_1":[9583,1470],"OKV-01_long6_22_1":[10295,1630],"OKV-01_long6_23_1":[11060,1630],"OKV-01_long6_24_1":[12585,2050],"OKV-02_long6_1_1":[10965,1630],"OKV-02_long6_2_1":[10814,1630],"OKV-02_long6_3_1":[10195,1630],"OKV-02_long6_4_1":[9925,1470],"OKV-02_long6_5_1":[11105,1630],"OKV-02_long6_6_1":[12275,2050],"OKV-02_long6_7_1":[10694,1630],"OKV-02_long6_8_1":[10125,1630],"OKV-02_long6_9_1":[9063,1470],"OKV-02_long6_12_1":[10325,1630],"OKV-02_long6_13_1":[12635,2050],"OKV-02_long6_14_1":[10145,1630],"OKV-02_long6_15_1":[10194,1630],"OKV-02_long6_16_1":[10507,1630],"OKV-02_long6_17_1":[12385,1630],"OKV-02_long6_18_1":[11705,2050],"OKV-02_long6_19_1":[10905,1630],"OKV-02_long6_20_1":[12425,1630],"OKV-02_long6_21_1":[10486,1630],"OKV-02_long6_22_1":[10415,2020],"OKV-02_long6_23_1":[9731,1470],"OKV-02_long6_24_1":[11835,2050],"OKV-03_long6_1_1":[12505,1630],"OKV-03_long6_2_1":[11295,1630],"OKV-03_long6_3_1":[11815,2020],"OKV-03_long6_4_1":[10656,1630],"OKV-03_long6_5_1":[11736,1630],"OKV-03_long6_6_1":[11077,2050],"OKV-03_long6_7_1":[12654,2020],"OKV-03_long6_8_1":[10769,2020],"OKV-03_long6_9_1":[10962,2020],"OKV-03_long6_10_1":[10338,1630],"OKV-03_long6_11_1":[11735,1630],"OKV-03_long6_12_1":[10615,2050],"OKV-03_long6_13_1":[11775,1630],"OKV-03_long6_14_1":[12042,2020],"OKV-03_long6_15_1":[11423,2020],"OKV-03_long6_16_1":[13685,1630],"OKV-03_long6_17_1":[12475,2020],"OKV-03_long6_18_1":[11400,2050],"OKV-03_long6_19_1":[11965,2020],"OKV-03_long6_20_1":[11121,1630],"OKV-03_long6_21_1":[10583,1630],"OKV-03_long6_22_1":[11423,1630],"OKV-03_long6_23_1":[12042,1630],"OKV-03_long6_24_1":[12705,2050],"OKV-12_long6_1_1":[10156,1630],"OKV-12_long6_2_1":[11215,1630],"OKV-12_long6_3_1":[10775,1630],"OKV-12_long6_4_1":[11735,1630],"OKV-12_long6_5_1":[10185,2050],"OKV-12_long6_7_1":[9925,1470],"OKV-12_long6_8_1":[11995,1630],"OKV-12_long6_9_1":[10925,1630],"OKV-12_long6_10_1":[10204,1630],"OKV-12_long6_12_1":[11375,2050],"OKV-12_long6_13_1":[10816,1630],"OKV-12_long6_15_1":[9180,1470],"OKV-12_long6_16_1":[10835,1630],"OKV-12_long6_17_1":[9887,1470],"OKV-12_long6_18_1":[9775,1470],"OKV-12_long6_19_1":[11235,2050],"OKV-12_long6_20_1":[13125,1630],"OKV-12_long6_21_1":[10815,1630],"OKV-12_long6_22_1":[10504,1630],"OKV-12_long6_23_1":[10194,1630],"OKV-12_long6_24_1":[9605,2050],"OKV-13_long6_1_2":[13295,2020],"OKV-13_long6_3_2":[13964,1630],"OKV-13_long6_4_2":[14373,2020],"OKV-13_long6_5_2":[12675,1630],"OKV-13_long6_6_2":[13711,1630],"OKV-13_long6_7_2":[15479,2050],"OKV-13_long6_8_2":[12265,1630],"OKV-13_long6_9_2":[14593,1630],"OKV-13_long6_10_2":[13355,2020],"OKV-13_long6_11_2":[11885,1630],"OKV-13_long6_12_2":[12295,2050],"OKV-13_long6_13_2":[11117,1630],"OKV-13_long6_14_2":[12855,1630],"OKV-13_long6_15_2":[13558,1630],"OKV-13_long6_16_2":[12665,2020],"OKV-13_long6_17_2":[14095,2050],"OKV-13_long6_18_2":[13485,1630],"OKV-13_long6_19_2":[13725,1630],"OKV-13_long6_21_2":[14748,1630],"OKV-13_long6_22_2":[13305,1630],"OKV-13_long6_23_2":[12955,1630],"OKV-13_long6_24_2":[13319,2050],"OKV-14_long6_1_2":[10505,1630],"OKV-14_long6_2_2":[11673,1630],"OKV-14_long6_3_2":[13817,1630],"OKV-14_long6_4_2":[13552,1630],"OKV-14_long6_5_2":[12327,1630],"OKV-14_long6_6_2":[12915,2050],"OKV-14_long6_7_2":[11935,1630],"OKV-14_long6_8_2":[10405,1630],"OKV-14_long6_9_2":[14664,1630],"OKV-14_long6_10_2":[11525,1630],"OKV-14_long6_11_2":[10163,1630],"OKV-14_long6_12_2":[13125,2050],"OKV-14_long6_13_2":[11295,1630],"OKV-14_long6_14_2":[12605,1630],"OKV-14_long6_15_2":[9775,1470],"OKV-14_long6_16_2":[11980,1630],"OKV-14_long6_17_2":[14492,1630],"OKV-14_long6_18_2":[12925,2050],"OKV-14_long6_19_2":[13135,1630],"OKV-14_long6_20_2":[13535,1630],"OKV-14_long6_21_2":[10982,1630],"OKV-14_long6_22_2":[13451,1630],"OKV-14_long6_23_2":[15698,1630],"OKV-14_long6_24_2":[12735,2050],"OKV-02_long7_1_1":[10445,1630],"OKV-02_long7_2_1":[11555,1630],"OKV-02_long7_3_1":[11585,1630],"OKV-02_long7_4_1":[10420,1630],"OKV-02_long7_5_1":[10366,1630],"OKV-02_long7_6_1":[10507,2050],"OKV-02_long7_7_1":[10018,1630],"OKV-02_long7_8_1":[11175,1630],"OKV-02_long7_9_1":[13145,1630],"OKV-02_long7_10_1":[11191,1630],"OKV-02_long7_11_1":[11865,1630],"OKV-02_long7_12_1":[13965,2050],"OKV-02_long7_13_1":[10815,1630],"OKV-02_long7_14_1":[10811,1630],"OKV-02_long7_15_1":[10268,1630],"OKV-02_long7_16_1":[11385,1630],"OKV-02_long7_17_1":[11120,1630],"OKV-02_long7_18_1":[9566,2050],"OKV-02_long7_19_1":[9834,1470],"OKV-02_long7_20_1":[10812,1630],"OKV-02_long7_21_1":[11155,1630],"OKV-02_long7_22_1":[11975,1630],"OKV-02_long7_23_1":[10504,1630],"OKV-02_long7_24_1":[14295,2050],"OKV-03_long7_1_1":[11405,1630],"OKV-03_long7_2_1":[10105,1630],"OKV-03_long7_3_1":[11795,1630],"OKV-03_long7_4_1":[13165,1630],"OKV-03_long7_5_1":[12875,1630],"OKV-03_long7_6_1":[11117,2050],"OKV-03_long7_7_1":[10343,1630],"OKV-03_long7_9_1":[10500,1630],"OKV-03_long7_10_1":[10284,1630],"OKV-03_long7_11_1":[11428,1630],"OKV-03_long7_13_1":[11426,2050],"OKV-03_long7_14_1":[11735,1630],"OKV-03_long7_15_1":[10945,1630],"OKV-03_long7_16_1":[11995,1630],"OKV-03_long7_17_1":[9219,1470],"OKV-03_long7_18_1":[9892,2050],"OKV-03_long7_19_1":[10795,1630],"OKV-03_long7_20_1":[11785,1630],"OKV-03_long7_21_1":[12115,1630],"OKV-03_long7_22_1":[10845,1630],"OKV-03_long7_23_1":[11120,1630],"OKV-03_long7_24_1":[10880,2050],"OKV-12_long7_1_1":[9585,1470],"OKV-12_long7_2_1":[11745,1630],"OKV-12_long7_3_1":[14955,1630],"OKV-12_long7_4_1":[10195,1630],"OKV-12_long7_5_1":[10125,1630],"OKV-12_long7_6_1":[9884,2050],"OKV-12_long7_7_1":[13115,1630],"OKV-12_long7_8_1":[10941,1630],"OKV-12_long7_9_1":[9576,1470],"OKV-12_long7_10_1":[10797,2020],"OKV-12_long7_11_1":[10115,1630],"OKV-12_long7_12_1":[11055,2050],"OKV-12_long7_14_1":[11113,1630],"OKV-12_long7_15_1":[9183,1470],"OKV-12_long7_16_1":[9889,1470],"OKV-12_long7_17_1":[11445,1630],"OKV-12_long7_18_1":[9885,2050],"OKV-12_long7_19_1":[9783,1470],"OKV-12_long7_20_1":[10185,1630],"OKV-12_long7_21_1":[10805,1630],"OKV-12_long7_22_1":[9886,1470],"OKV-12_long7_23_1":[9665,1470],"OKV-12_long7_24_1":[11210,2050],"OKV-14_long7_6_2":[9587,1470],"OKV-14_long7_7_2":[11835,1630],"OKV-14_long7_8_2":[10265,2020],"OKV-14_long7_9_2":[13882,1630],"OKV-14_long7_10_2":[12935,1630],"OKV-14_long7_12_2":[11215,2050],"OKV-14_long7_13_2":[12565,1630],"OKV-14_long7_14_2":[11635,1630],"OKV-14_long7_15_2":[11105,1630],"OKV-14_long7_16_2":[12345,1630],"OKV-14_long7_17_2":[15711,1630],"OKV-14_long7_18_2":[13545,1630],"OKV-14_long7_19_2":[10995,2050],"OKV-02_long8_1_1":[10470,1630],"OKV-02_long8_2_1":[9812,1470],"OKV-02_long8_3_1":[10500,1630],"OKV-02_long8_4_1":[11915,1630],"OKV-02_long8_5_1":[9945,1470],"OKV-02_long8_6_1":[10965,2050],"OKV-02_long8_7_1":[10401,2020],"OKV-02_long8_8_1":[10993,1630],"OKV-02_long8_9_1":[11575,1630],"OKV-02_long8_10_1":[10630,1630],"OKV-02_long8_11_1":[11423,1630],"OKV-02_long8_12_1":[9200,2050],"OKV-02_long8_13_1":[10495,1630],"OKV-02_long8_14_1":[10566,1630],"OKV-02_long8_15_1":[11430,1630],"OKV-02_long8_16_1":[10509,1630],"OKV-02_long8_17_1":[11028,2050],"OKV-02_long8_18_1":[10475,1630],"OKV-02_long8_19_1":[10258,1630],"OKV-02_long8_20_1":[10135,1630],"OKV-02_long8_21_1":[10555,1630],"OKV-02_long8_22_1":[12005,1630],"OKV-02_long8_24_1":[12085,2050],"OKV-03_long8_1_1":[10988,1630],"OKV-03_long8_2_1":[10799,1630],"OKV-03_long8_3_1":[11998,1630],"OKV-03_long8_4_1":[12785,1630],"OKV-03_long8_5_1":[10928,1630],"OKV-03_long8_6_1":[11065,2050],"OKV-03_long8_7_1":[11275,1630],"OKV-03_long8_8_1":[11736,1630],"OKV-03_long8_9_1":[12350,1630],"OKV-03_long8_10_1":[14765,1630],"OKV-03_long8_11_1":[11665,1630],"OKV-03_long8_12_1":[12415,2050],"OKV-03_long8_13_1":[11119,1630],"OKV-03_long8_15_1":[11065,1630],"OKV-03_long8_16_1":[11005,1630],"OKV-03_long8_17_1":[11737,1630],"OKV-03_long8_18_1":[11742,2050],"OKV-03_long8_19_1":[15845,1630],"OKV-03_long8_20_1":[10756,1630],"OKV-03_long8_21_1":[11425,1630],"OKV-03_long8_22_1":[13315,1630],"OKV-03_long8_23_1":[10870,1630],"OKV-03_long8_24_1":[11733,2050],"OKV-12_long8_1_1":[12025,1630],"OKV-12_long8_2_1":[13215,1630],"OKV-12_long8_3_1":[10175,1630],"OKV-12_long8_4_1":[11295,1630],"OKV-12_long8_5_1":[9888,1470],"OKV-12_long8_6_1":[10795,2050],"OKV-12_long8_7_1":[9891,1470],"OKV-12_long8_8_1":[10695,1630],"OKV-12_long8_9_1":[8897,1470],"OKV-12_long8_10_1":[9582,1470],"OKV-12_long8_11_1":[10507,1630],"OKV-12_long8_12_1":[10498,2050],"OKV-12_long8_13_1":[10199,1630],"OKV-12_long8_14_1":[9322,1470],"OKV-12_long8_15_1":[10725,1630],"OKV-12_long8_16_1":[9506,1470],"OKV-12_long8_17_1":[9891,1470],"OKV-12_long8_18_1":[10502,2050],"OKV-12_long8_19_1":[9879,1470],"OKV-12_long8_20_1":[9583,1470],"OKV-12_long8_21_1":[11645,1630],"OKV-12_long8_22_1":[10235,1630],"OKV-12_long8_23_1":[13035,1630],"OKV-12_long8_24_1":[9815,2050],"OKV-13_long8_1_2":[13575,2020],"OKV-13_long8_3_2":[13235,1630],"OKV-13_long8_4_2":[12825,1630],"OKV-13_long8_5_2":[14628,1630],"OKV-13_long8_6_2":[13125,1630],"OKV-13_long8_7_2":[14782,2050],"OKV-13_long8_9_2":[13929,1630],"OKV-13_long8_10_2":[14662,1630],"OKV-13_long8_11_2":[13405,2020],"OKV-13_long8_12_2":[12765,1630],"OKV-13_long8_13_2":[14579,2050],"OKV-13_long8_14_2":[15257,1630],"OKV-13_long8_15_2":[14925,1630],"OKV-13_long8_16_2":[12605,1630],"OKV-13_long8_17_2":[11370,2020],"OKV-13_long8_18_2":[10810,2050],"OKV-13_long8_19_2":[14719,1630],"OKV-13_long8_20_2":[11895,1630],"OKV-13_long8_21_2":[13825,1630],"OKV-13_long8_22_2":[14325,1630],"OKV-13_long8_23_2":[14055,2020],"OKV-13_long8_24_2":[11735,2050],"OKV-14_long8_1_2":[13045,1630],"OKV-14_long8_2_2":[11615,2020],"OKV-14_long8_3_2":[13003,1630],"OKV-14_long8_4_2":[11335,1630],"OKV-14_long8_5_2":[13720,1630],"OKV-14_long8_6_2":[9824,2050],"OKV-14_long8_7_2":[9975,2020],"OKV-14_long8_8_2":[12582,1630],"OKV-14_long8_9_2":[15309,1630],"OKV-14_long8_10_2":[11405,1630],"OKV-14_long8_11_2":[13913,1630],"OKV-14_long8_12_2":[16244,2050],"OKV-14_long8_13_2":[12275,1630],"OKV-14_long8_14_2":[12455,1630],"OKV-14_long8_16_2":[13394,1630],"OKV-14_long8_17_2":[10885,1630],"OKV-14_long8_18_2":[11885,2050],"OKV-14_long8_19_2":[14091,1630],"OKV-14_long8_20_2":[12135,1630],"OKV-14_long8_21_2":[12033,1630],"OKV-14_long8_22_2":[13005,1630],"OKV-14_long8_23_2":[11315,1630],"OKV-14_long8_24_2":[12681,2050],"OKV-02_long9_1_1":[9785,2020],"OKV-02_long9_2_1":[10204,2020],"OKV-02_long9_3_1":[11275,2020],"OKV-02_long9_4_1":[10806,1630],"OKV-02_long9_5_1":[11385,2020],"OKV-02_long9_6_1":[9945,2050],"OKV-02_long9_7_1":[9773,1470],"OKV-02_long9_8_1":[10199,1630],"OKV-02_long9_9_1":[13195,1630],"OKV-02_long9_10_1":[12265,1630],"OKV-02_long9_11_1":[10502,1630],"OKV-02_long9_12_1":[10301,2050],"OKV-02_long9_13_1":[10775,2020],"OKV-02_long9_14_1":[9279,1470],"OKV-02_long9_15_1":[13835,1630],"OKV-02_long9_16_1":[13025,1630],"OKV-02_long9_17_1":[10312,2050],"OKV-02_long9_18_1":[11095,2020],"OKV-02_long9_19_1":[10502,1630],"OKV-02_long9_21_1":[9261,1470],"OKV-02_long9_22_1":[10736,1630],"OKV-02_long9_23_1":[11075,1630],"OKV-02_long9_24_1":[13605,2050],"OKV-03_long9_2_1":[11422,1630],"OKV-03_long9_3_1":[11415,1630],"OKV-03_long9_4_1":[11445,1630],"OKV-03_long9_5_1":[11124,1630],"OKV-03_long9_6_1":[12355,1630],"OKV-03_long9_7_1":[11732,2050],"OKV-03_long9_8_1":[12655,1630],"OKV-03_long9_9_1":[11427,1630],"OKV-03_long9_10_1":[11820,1630],"OKV-03_long9_11_1":[12185,2020],"OKV-03_long9_12_1":[11114,1630],"OKV-03_long9_13_1":[11424,2050],"OKV-03_long9_14_1":[12215,1630],"OKV-03_long9_15_1":[12044,1630],"OKV-03_long9_16_1":[10619,1630],"OKV-03_long9_17_1":[11425,1630],"OKV-03_long9_18_1":[11354,2050],"OKV-03_long9_19_1":[11645,1630],"OKV-03_long9_20_1":[10424,1630],"OKV-03_long9_21_1":[11423,1630],"OKV-03_long9_22_1":[11431,1630],"OKV-03_long9_23_1":[11485,2020],"OKV-03_long9_24_1":[11855,2050],"OKV-12_long9_1_1":[10937,1630],"OKV-12_long9_2_1":[10485,1630],"OKV-12_long9_3_1":[9825,1470],"OKV-12_long9_4_1":[10249,1630],"OKV-12_long9_5_1":[10341,1630],"OKV-12_long9_6_1":[10645,2050],"OKV-12_long9_7_1":[10365,1630],"OKV-12_long9_8_1":[10194,1630],"OKV-12_long9_9_1":[11429,1630],"OKV-12_long9_10_1":[11205,1630],"OKV-12_long9_11_1":[10175,1630],"OKV-12_long9_12_1":[11825,2050],"OKV-12_long9_13_1":[12135,1630],"OKV-12_long9_14_1":[9886,2020],"OKV-12_long9_15_1":[9094,1470],"OKV-12_long9_16_1":[10115,1630],"OKV-12_long9_17_1":[10495,1630],"OKV-12_long9_18_1":[10809,2050],"OKV-12_long9_19_1":[11685,1630],"OKV-12_long9_20_1":[9503,1470],"OKV-12_long9_21_1":[10806,1630],"OKV-12_long9_22_1":[12035,1630],"OKV-12_long9_23_1":[11422,1630],"OKV-12_long9_24_1":[11355,2050],"OKV-13_long9_1_2":[13265,1630],"OKV-13_long9_2_2":[13015,2020],"OKV-13_long9_4_2":[13755,1630],"OKV-13_long9_5_2":[16745,2020],"OKV-13_long9_6_2":[12495,1630],"OKV-13_long9_7_2":[12352,2050],"OKV-13_long9_8_2":[13465,1630],"OKV-13_long9_9_2":[14859,1630],"OKV-13_long9_10_2":[13305,1630],"OKV-13_long9_11_2":[12515,1630],"OKV-13_long9_12_2":[15347,1630],"OKV-13_long9_13_2":[13685,2050],"OKV-13_long9_14_2":[15325,2020],"OKV-13_long9_15_2":[14165,1630],"OKV-13_long9_16_2":[10990,1630],"OKV-13_long9_17_2":[12675,1630],"OKV-13_long9_18_2":[14603,2050],"OKV-13_long9_19_2":[14159,1630],"OKV-13_long9_20_2":[13915,1630],"OKV-13_long9_21_2":[14075,1630],"OKV-13_long9_22_2":[12265,1630],"OKV-13_long9_23_2":[13942,1630],"OKV-13_long9_24_2":[13915,2050],"OKV-14_long9_1_2":[12155,1630],"OKV-14_long9_2_2":[11755,1630],"OKV-14_long9_3_2":[12492,1630],"OKV-14_long9_4_2":[12805,1630],"OKV-14_long9_5_2":[14393,1630],"OKV-14_long9_6_2":[10375,2050],"OKV-14_long9_7_2":[12175,1630],"OKV-14_long9_8_2":[11295,1630],"OKV-14_long9_9_2":[12285,1630],"OKV-14_long9_10_2":[11635,1630],"OKV-14_long9_11_2":[10135,1630],"OKV-14_long9_12_2":[15489,2050],"OKV-14_long9_13_2":[11295,2020],"OKV-14_long9_14_2":[13466,1630],"OKV-14_long9_15_2":[12075,2020],"OKV-14_long9_16_2":[11305,1630],"OKV-14_long9_17_2":[12303,1630],"OKV-14_long9_18_2":[12915,2050],"OKV-14_long9_19_2":[10765,1630],"OKV-14_long9_20_2":[10655,1630],"OKV-14_long9_21_2":[13285,1630],"OKV-14_long9_22_2":[11665,1630],"OKV-14_long9_23_2":[13616,1630],"OKV-14_long9_24_2":[12265,2050],"OKV-02_long10_1_1":[10465,1630],"OKV-02_long10_2_1":[11565,2020],"OKV-02_long10_3_1":[11115,1630],"OKV-02_long10_4_1":[14265,1630],"OKV-02_long10_5_1":[11736,1630],"OKV-02_long10_6_1":[10502,2050],"OKV-02_long10_7_1":[12595,1630],"OKV-02_long10_8_1":[11371,2020],"OKV-02_long10_9_1":[10084,1630],"OKV-02_long10_10_1":[11119,1630],"OKV-02_long10_11_1":[13005,1630],"OKV-02_long10_13_1":[10470,2050],"OKV-02_long10_14_1":[10777,1630],"OKV-02_long10_15_1":[11985,1630],"OKV-02_long10_16_1":[11418,1630],"OKV-02_long10_17_1":[10668,1630],"OKV-02_long10_18_1":[10182,2050],"OKV-02_long10_19_1":[12925,1630],"OKV-02_long10_20_1":[12047,1630],"OKV-02_long10_21_1":[11737,1630],"OKV-02_long10_22_1":[11951,1630],"OKV-02_long10_23_1":[10773,2020],"OKV-02_long10_24_1":[10139,2050],"OKV-03_long10_1_1":[12040,1630],"OKV-03_long10_2_1":[11905,1630],"OKV-03_long10_3_1":[12349,1630],"OKV-03_long10_4_1":[10809,1630],"OKV-03_long10_5_1":[12046,1630],"OKV-03_long10_6_1":[11575,2050],"OKV-03_long10_7_1":[14885,1630],"OKV-03_long10_8_1":[11737,1630],"OKV-03_long10_9_1":[12925,1630],"OKV-03_long10_10_1":[11050,1630],"OKV-03_long10_11_1":[12075,1630],"OKV-03_long10_12_1":[13155,2050],"OKV-03_long10_13_1":[11295,1630],"OKV-03_long10_14_1":[12815,1630],"OKV-03_long10_15_1":[11895,1630],"OKV-03_long10_16_1":[11805,1630],"OKV-03_long10_17_1":[14925,1630],"OKV-03_long10_18_1":[11739,2050],"OKV-03_long10_19_1":[11595,1630],"OKV-03_long10_20_1":[14795,1630],"OKV-03_long10_21_1":[12075,1630],"OKV-03_long10_22_1":[12356,1630],"OKV-03_long10_23_1":[10499,1630],"OKV-03_long10_24_1":[13895,2050],"OKV-12_long10_1_1":[10019,1630],"OKV-12_long10_2_1":[10512,1630],"OKV-12_long10_3_1":[10295,1630],"OKV-12_long10_4_1":[10506,1630],"OKV-12_long10_5_1":[10196,1630],"OKV-12_long10_6_1":[10811,2050],"OKV-12_long10_7_1":[10809,1630],"OKV-12_long10_8_1":[9835,1470],"OKV-12_long10_9_1":[11395,1630],"OKV-12_long10_10_1":[10311,1630],"OKV-12_long10_11_1":[10502,2020],"OKV-12_long10_12_1":[11205,2050],"OKV-12_long10_13_1":[9703,1470],"OKV-12_long10_14_1":[10815,2020],"OKV-12_long10_15_1":[9625,1470],"OKV-12_long10_16_1":[10288,1630],"OKV-12_long10_17_1":[10505,1630],"OKV-12_long10_18_1":[10935,2050],"OKV-12_long10_19_1":[10467,1630],"OKV-12_long10_20_1":[9325,1470],"OKV-12_long10_21_1":[9906,1470],"OKV-12_long10_22_1":[11042,2020],"OKV-12_long10_23_1":[11424,1630],"OKV-12_long10_24_1":[11429,2050],"OKV-13_long10_1_2":[11424,2020],"OKV-13_long10_2_2":[15433,1630],"OKV-13_long10_3_2":[12495,1630],"OKV-13_long10_4_2":[14535,1630],"OKV-13_long10_5_2":[17377,1630],"OKV-13_long10_6_2":[16134,2050],"OKV-13_long10_7_2":[14575,1630],"OKV-13_long10_9_2":[11795,1630],"OKV-13_long10_10_2":[12645,1630],"OKV-13_long10_11_2":[15743,1630],"OKV-13_long10_12_2":[14010,1630],"OKV-13_long10_13_2":[13475,2050],"OKV-13_long10_14_2":[11745,1630],"OKV-13_long10_15_2":[14135,1630],"OKV-13_long10_16_2":[13005,1630],"OKV-13_long10_17_2":[14025,1630],"OKV-13_long10_18_2":[16594,2050],"OKV-13_long10_19_2":[11925,1630],"OKV-13_long10_20_2":[13055,1630],"OKV-13_long10_21_2":[12785,2020],"OKV-13_long10_22_2":[15204,1630],"OKV-13_long10_23_2":[13545,1630],"OKV-13_long10_24_2":[12495,2050],"OKV-14_long10_1_2":[14823,1630],"OKV-14_long10_2_2":[13940,1630],"OKV-14_long10_3_2":[10199,1630],"OKV-14_long10_4_2":[11045,1630],"OKV-14_long10_5_2":[12545,1630],"OKV-14_long10_6_2":[10391,2050],"OKV-14_long10_7_2":[12755,1630],"OKV-14_long10_8_2":[12035,1630],"OKV-14_long10_9_2":[12095,1630],"OKV-14_long10_10_2":[11415,2020],"OKV-14_long10_11_2":[13065,1630],"OKV-14_long10_12_2":[11165,2050],"OKV-14_long10_13_2":[12885,1630],"OKV-14_long10_14_2":[14066,1630],"OKV-14_long10_15_2":[12285,1630],"OKV-14_long10_16_2":[11105,1630],"OKV-14_long10_17_2":[13566,1630],"OKV-14_long10_18_2":[11895,2050],"OKV-14_long10_19_2":[11855,1630],"OKV-14_long10_20_2":[11145,1630],"OKV-14_long10_21_2":[11705,1630],"OKV-14_long10_22_2":[13065,1630],"OKV-14_long10_23_2":[13483,2020],"OKV-14_long10_24_2":[13329,2050],"OKV-02_long11_1_1":[10585,2020],"OKV-02_long11_2_1":[10875,1630],"OKV-02_long11_3_1":[11427,2020],"OKV-02_long11_4_1":[10555,1630],"OKV-02_long11_5_1":[10809,1630],"OKV-02_long11_6_1":[11117,2050],"OKV-02_long11_7_1":[11117,1630],"OKV-02_long11_8_1":[10930,1630],"OKV-02_long11_9_1":[13605,1630],"OKV-02_long11_10_1":[9605,1470],"OKV-02_long11_11_1":[9468,1470],"OKV-02_long11_12_1":[10334,2050],"OKV-02_long11_13_1":[10465,1630],"OKV-02_long11_14_1":[11295,1630],"OKV-02_long11_15_1":[13405,1630],"OKV-02_long11_16_1":[10805,1630],"OKV-02_long11_17_1":[10946,1630],"OKV-02_long11_18_1":[9754,2050],"OKV-02_long11_19_1":[10541,1630],"OKV-02_long11_20_1":[10255,1630],"OKV-02_long11_21_1":[11015,1630],"OKV-02_long11_22_1":[9468,1470],"OKV-02_long11_23_1":[13385,2020],"OKV-02_long11_24_1":[11805,2050],"OKV-03_long11_1_1":[11740,2020],"OKV-03_long11_2_1":[13885,1630],"OKV-03_long11_3_1":[12042,1630],"OKV-03_long11_4_1":[11570,1630],"OKV-03_long11_5_1":[12255,2020],"OKV-03_long11_6_1":[11733,2050],"OKV-03_long11_7_1":[12165,1630],"OKV-03_long11_8_1":[11431,1630],"OKV-03_long11_9_1":[11665,1630],"OKV-03_long11_10_1":[11424,1630],"OKV-03_long11_11_1":[14735,2050],"OKV-03_long11_12_1":[10704,1630],"OKV-03_long11_13_1":[15055,1630],"OKV-03_long11_14_1":[11424,1630],"OKV-03_long11_15_1":[12895,2020],"OKV-03_long11_16_1":[12025,2050],"OKV-03_long11_17_1":[10455,1630],"OKV-03_long11_18_1":[11118,1630],"OKV-03_long11_21_1":[13915,1630],"OKV-03_long11_22_1":[11935,1630],"OKV-03_long11_23_1":[11067,2020],"OKV-03_long11_24_1":[9990,2050],"OKV-12_long11_2_1":[9511,1470],"OKV-12_long11_3_1":[10965,1630],"OKV-12_long11_4_1":[10875,1630],"OKV-12_long11_5_1":[10695,1630],"OKV-12_long11_6_1":[10205,1630],"OKV-12_long11_7_1":[11835,2050],"OKV-12_long11_8_1":[9238,1470],"OKV-12_long11_9_1":[10905,1630],"OKV-12_long11_10_1":[12755,1630],"OKV-12_long11_11_1":[10809,1630],"OKV-12_long11_12_1":[10168,2050],"OKV-12_long11_14_1":[11117,1630],"OKV-12_long11_15_1":[11025,1630],"OKV-12_long11_16_1":[9883,1470],"OKV-12_long11_17_1":[13285,1630],"OKV-12_long11_18_1":[10355,2050],"OKV-12_long11_19_1":[10267,1630],"OKV-12_long11_20_1":[10264,1630],"OKV-12_long11_21_1":[10506,1630],"OKV-12_long11_22_1":[11070,1630],"OKV-12_long11_23_1":[10478,2020],"OKV-12_long11_24_1":[9702,2050],"OKV-13_long11_1_2":[12775,2020],"OKV-13_long11_2_2":[12395,1630],"OKV-13_long11_3_2":[12625,1630],"OKV-13_long11_4_2":[14125,1630],"OKV-13_long11_5_2":[13940,1630],"OKV-13_long11_6_2":[11455,2050],"OKV-13_long11_7_2":[13637,1630],"OKV-13_long11_8_2":[13845,1630],"OKV-13_long11_9_2":[13445,1630],"OKV-13_long11_10_2":[11135,1630],"OKV-13_long11_11_2":[14245,1630],"OKV-13_long11_12_2":[13805,2050],"OKV-13_long11_13_2":[13445,1630],"OKV-13_long11_14_2":[12635,1630],"OKV-13_long11_15_2":[12415,1630],"OKV-13_long11_16_2":[11975,1630],"OKV-13_long11_17_2":[14154,1630],"OKV-13_long11_18_2":[12165,2050],"OKV-13_long11_19_2":[11885,1630],"OKV-13_long11_20_2":[14036,1630],"OKV-13_long11_21_2":[12685,1630],"OKV-13_long11_22_2":[17472,1630],"OKV-13_long11_23_2":[12555,2020],"OKV-13_long11_24_2":[13203,2050],"OKV-14_long11_1_2":[10101,1630],"OKV-14_long11_2_2":[10135,1630],"OKV-14_long11_3_2":[12769,1630],"OKV-14_long11_4_2":[13395,1630],"OKV-14_long11_5_2":[11985,2020],"OKV-14_long11_6_2":[11295,2050],"OKV-14_long11_7_2":[12015,1630],"OKV-14_long11_8_2":[10502,2020],"OKV-14_long11_9_2":[11285,2020],"OKV-14_long11_10_2":[13220,1630],"OKV-14_long11_11_2":[15444,1630],"OKV-14_long11_12_2":[14234,2050],"OKV-14_long11_13_2":[13125,1630],"OKV-14_long11_14_2":[10875,1630],"OKV-14_long11_15_2":[12831,1630],"OKV-14_long11_16_2":[11835,1630],"OKV-14_long11_17_2":[10506,1630],"OKV-14_long11_18_2":[10675,2050],"OKV-14_long11_19_2":[12695,1630],"OKV-14_long11_20_2":[12265,1630],"OKV-14_long11_21_2":[10197,1630],"OKV-14_long11_22_2":[10425,1630],"OKV-14_long11_23_2":[11325,1630],"OKV-14_long11_24_2":[10545,2050],"OKV-02_long12_1_1":[10504,1630],"OKV-02_long12_2_1":[11129,1630],"OKV-02_long12_3_1":[10197,1630],"OKV-02_long12_4_1":[9889,1470],"OKV-02_long12_5_1":[10795,1630],"OKV-02_long12_6_1":[9725,2050],"OKV-02_long12_7_1":[10700,1630],"OKV-02_long12_8_1":[10499,1630],"OKV-02_long12_9_1":[9769,1470],"OKV-02_long12_10_1":[11845,1630],"OKV-02_long12_11_1":[9840,1470],"OKV-02_long12_12_1":[10758,2050],"OKV-02_long12_13_1":[9510,1470],"OKV-02_long12_14_1":[11734,1630],"OKV-02_long12_15_1":[10194,1630],"OKV-02_long12_16_1":[13305,1630],"OKV-02_long12_17_1":[10506,1630],"OKV-02_long12_18_1":[11155,2050],"OKV-02_long12_19_1":[10808,1630],"OKV-02_long12_20_1":[10995,1630],"OKV-02_long12_21_1":[14935,2020],"OKV-02_long12_22_1":[12135,1630],"OKV-02_long12_23_1":[11094,1630],"OKV-02_long12_24_1":[11545,2050],"OKV-03_long12_1_1":[14955,1630],"OKV-03_long12_2_1":[11705,1630],"OKV-03_long12_3_1":[10453,1630],"OKV-03_long12_4_1":[10445,1630],"OKV-03_long12_5_1":[11423,1630],"OKV-03_long12_6_1":[13305,2050],"OKV-03_long12_7_1":[10752,1630],"OKV-03_long12_8_1":[11473,1630],"OKV-03_long12_9_1":[11407,1630],"OKV-03_long12_10_1":[11736,1630],"OKV-03_long12_11_1":[12865,1630],"OKV-03_long12_12_1":[10722,2050],"OKV-03_long12_13_1":[14275,1630],"OKV-03_long12_15_1":[11918,1630],"OKV-03_long12_16_1":[11955,1630],"OKV-03_long12_17_1":[10711,1630],"OKV-03_long12_18_1":[11795,2050],"OKV-03_long12_19_1":[12045,1630],"OKV-03_long12_20_1":[11048,1630],"OKV-03_long12_21_1":[10907,1630],"OKV-03_long12_22_1":[11019,1630],"OKV-03_long12_23_1":[12043,1630],"OKV-03_long12_24_1":[11740,2050],"OKV-12_long12_1_1":[10375,2020],"OKV-12_long12_2_1":[10860,1630],"OKV-12_long12_3_1":[9578,1470],"OKV-12_long12_4_1":[10943,1630],"OKV-12_long12_5_1":[11235,1630],"OKV-12_long12_7_1":[10095,2050],"OKV-12_long12_8_1":[9965,1470],"OKV-12_long12_9_1":[10405,1630],"OKV-12_long12_10_1":[10201,1630],"OKV-12_long12_11_1":[11415,1630],"OKV-12_long12_12_1":[10045,1630],"OKV-12_long12_13_1":[9586,2050],"OKV-12_long12_14_1":[10708,1630],"OKV-12_long12_15_1":[10504,1630],"OKV-12_long12_16_1":[10365,1630],"OKV-12_long12_17_1":[10645,1630],"OKV-12_long12_18_1":[11355,2050],"OKV-12_long12_19_1":[9758,1470],"OKV-12_long12_20_1":[10194,1630],"OKV-12_long12_21_1":[10585,1630],"OKV-12_long12_22_1":[10745,1630],"OKV-12_long12_23_1":[11305,1630],"OKV-12_long12_24_1":[11515,2050],"OKV-13_long12_1_2":[14075,1630],"OKV-13_long12_2_2":[14945,1630],"OKV-13_long12_3_2":[12535,1630],"OKV-13_long12_4_2":[13655,1630],"OKV-13_long12_5_2":[14295,1630],"OKV-13_long12_6_2":[12375,2050],"OKV-13_long12_7_2":[11645,1630],"OKV-13_long12_8_2":[13085,1630],"OKV-13_long12_9_2":[14005,1630],"OKV-13_long12_10_2":[13575,1630],"OKV-13_long12_11_2":[13774,1630],"OKV-13_long12_12_2":[13415,2050],"OKV-13_long12_13_2":[12605,1630],"OKV-13_long12_14_2":[12455,1630],"OKV-13_long12_15_2":[13355,1630],"OKV-13_long12_16_2":[16020,1630],"OKV-13_long12_17_2":[15136,1630],"OKV-13_long12_18_2":[15687,2050],"OKV-13_long12_19_2":[15829,1630],"OKV-13_long12_20_2":[14889,1630],"OKV-13_long12_21_2":[18230,1630],"OKV-13_long12_22_2":[11429,1630],"OKV-13_long12_23_2":[15325,1630],"OKV-13_long12_24_2":[15508,2050],"OKV-14_long12_7_2":[11675,1630],"OKV-14_long12_8_2":[10115,1630],"OKV-14_long12_9_2":[14232,2020],"OKV-14_long12_10_2":[13093,1630],"OKV-14_long12_11_2":[14215,1630],"OKV-14_long12_12_2":[15225,2050],"OKV-14_long12_13_2":[12545,1630],"OKV-14_long12_14_2":[13986,1630],"OKV-14_long12_15_2":[12913,2020],"OKV-14_long12_16_2":[10735,1630],"OKV-14_long12_17_2":[11755,2050],"OKV-14_long12_18_2":[12675,2020],"OKV-14_long12_19_2":[10885,1630],"OKV-14_long12_20_2":[12725,2020],"OKV-14_long12_22_2":[11555,1630],"OKV-14_long12_23_2":[12465,1630],"OKV-14_long12_24_2":[12275,2050],"OKV-02_long13_1_1":[10411,1630],"OKV-02_long13_2_1":[12485,1630],"OKV-02_long13_3_1":[10498,1630],"OKV-02_long13_4_1":[10502,1630],"OKV-02_long13_5_1":[11105,2020],"OKV-02_long13_6_1":[10501,2050],"OKV-02_long13_7_1":[11635,1630],"OKV-02_long13_8_1":[10525,1630],"OKV-02_long13_9_1":[9535,1470],"OKV-02_long13_10_1":[11738,1630],"OKV-02_long13_12_1":[12695,1630],"OKV-02_long13_13_1":[10812,2050],"OKV-02_long13_14_1":[11985,1630],"OKV-02_long13_15_1":[10825,1630],"OKV-02_long13_16_1":[13115,1630],"OKV-02_long13_17_1":[12345,1630],"OKV-02_long13_18_1":[12615,2050],"OKV-02_long13_19_1":[9836,1470],"OKV-02_long13_20_1":[10499,1630],"OKV-02_long13_21_1":[10475,1630],"OKV-02_long13_22_1":[10199,1630],"OKV-02_long13_23_1":[12395,1630],"OKV-02_long13_24_1":[11425,2050],"OKV-03_long13_1_1":[11712,1630],"OKV-03_long13_2_1":[11735,1630],"OKV-03_long13_3_1":[13285,1630],"OKV-03_long13_4_1":[10822,1630],"OKV-03_long13_5_1":[13005,1630],"OKV-03_long13_6_1":[11995,2050],"OKV-03_long13_7_1":[11925,1630],"OKV-03_long13_9_1":[10000,1630],"OKV-03_long13_10_1":[10985,2020],"OKV-03_long13_11_1":[11734,1630],"OKV-03_long13_12_1":[11116,1630],"OKV-03_long13_13_1":[13865,2050],"OKV-03_long13_14_1":[12535,1630],"OKV-03_long13_15_1":[11295,1630],"OKV-03_long13_16_1":[14015,1630],"OKV-03_long13_17_1":[11855,1630],"OKV-03_long13_18_1":[10809,2050],"OKV-03_long13_19_1":[11885,1630],"OKV-03_long13_20_1":[11630,1630],"OKV-03_long13_21_1":[10293,1630],"OKV-03_long13_22_1":[12885,1630],"OKV-03_long13_23_1":[11422,1630],"OKV-03_long13_24_1":[12964,2050],"OKV-12_long13_1_1":[11404,1630],"OKV-12_long13_2_1":[11765,1630],"OKV-12_long13_4_1":[9888,1470],"OKV-12_long13_5_1":[10162,1630],"OKV-12_long13_6_1":[9891,1470],"OKV-12_long13_7_1":[10975,2050],"OKV-12_long13_8_1":[11375,2020],"OKV-12_long13_9_1":[10192,1630],"OKV-12_long13_10_1":[12445,1630],"OKV-12_long13_11_1":[10815,1630],"OKV-12_long13_12_1":[9985,2050],"OKV-12_long13_13_1":[9886,1470],"OKV-12_long13_14_1":[11335,1630],"OKV-12_long13_15_1":[9905,1470],"OKV-12_long13_16_1":[10315,1630],"OKV-12_long13_17_1":[10591,2050],"OKV-12_long13_19_1":[10575,1630],"OKV-12_long13_20_1":[10199,1630],"OKV-12_long13_21_1":[10792,1630],"OKV-12_long13_22_1":[9965,2020],"OKV-12_long13_23_1":[10817,1630],"OKV-12_long13_24_1":[10064,2050],"OKV-13_long13_1_2":[11815,2020],"OKV-13_long13_2_2":[11595,1630],"OKV-13_long13_3_2":[14410,1630],"OKV-13_long13_4_2":[16408,2020],"OKV-13_long13_5_2":[13645,1630],"OKV-13_long13_6_2":[18282,2050],"OKV-13_long13_7_2":[13612,1630],"OKV-13_long13_8_2":[13715,1630],"OKV-13_long13_9_2":[14769,1630],"OKV-13_long13_10_2":[12525,1630],"OKV-13_long13_11_2":[16785,2020],"OKV-13_long13_12_2":[14582,2050],"OKV-13_long13_13_2":[13765,1630],"OKV-13_long13_14_2":[13035,1630],"OKV-13_long13_15_2":[14241,2020],"OKV-13_long13_16_2":[16857,1630],"OKV-13_long13_17_2":[12355,1630],"OKV-13_long13_18_2":[13215,2050],"OKV-13_long13_19_2":[13115,1630],"OKV-13_long13_20_2":[12674,1630],"OKV-13_long13_21_2":[19328,1630],"OKV-13_long13_22_2":[12515,1630],"OKV-13_long13_23_2":[11680,1630],"OKV-13_long13_24_2":[13918,2050],"OKV-14_long13_1_2":[12225,1630],"OKV-14_long13_2_2":[13624,1630],"OKV-14_long13_3_2":[14641,1630],"OKV-14_long13_4_2":[12725,1630],"OKV-14_long13_5_2":[13205,1630],"OKV-14_long13_6_2":[13145,2050],"OKV-14_long13_7_2":[15989,1630],"OKV-14_long13_8_2":[15835,1630],"OKV-14_long13_9_2":[13235,1630],"OKV-14_long13_10_2":[14731,1630],"OKV-14_long13_11_2":[12325,1630],"OKV-14_long13_12_2":[13155,2050],"OKV-14_long13_13_2":[12125,1630],"OKV-14_long13_14_2":[14685,1630],"OKV-14_long13_15_2":[13945,2020],"OKV-14_long13_16_2":[14142,1630],"OKV-14_long13_17_2":[12385,1630],"OKV-14_long13_18_2":[14812,2050],"OKV-14_long13_19_2":[17254,1630],"OKV-14_long13_20_2":[14973,1630],"OKV-14_long13_21_2":[13555,1630],"OKV-14_long13_22_2":[15335,1630],"OKV-14_long13_23_2":[14533,1630],"OKV-14_long13_24_2":[14274,2050],"OKV-02_long14_9_1":[11068,1630],"OKV-02_long14_10_1":[11980,1630],"OKV-02_long14_11_1":[11045,1630],"OKV-02_long14_12_1":[12115,1630],"OKV-02_long14_13_1":[12115,2020],"OKV-02_long14_14_1":[10886,2050],"OKV-02_long14_15_1":[9891,1470],"OKV-02_long14_16_1":[11615,1630],"OKV-02_long14_17_1":[11120,2020],"OKV-02_long14_18_1":[10610,1630],"OKV-02_long14_19_1":[11435,1630],"OKV-02_long14_20_1":[11071,2050],"OKV-03_long14_1_1":[14615,1630],"OKV-03_long14_2_1":[12465,1630],"OKV-03_long14_3_1":[10906,1630],"OKV-03_long14_4_1":[11430,1630],"OKV-03_long14_5_1":[11645,1630],"OKV-03_long14_6_1":[11125,2050],"OKV-03_long14_7_1":[11428,1630],"OKV-03_long14_8_1":[11395,1630],"OKV-03_long14_9_1":[11535,1630],"OKV-03_long14_10_1":[11360,1630],"OKV-03_long14_11_1":[13825,1630],"OKV-03_long14_12_1":[11735,2050],"OKV-03_long14_13_1":[11756,1630],"OKV-03_long14_14_1":[14505,1630],"OKV-03_long14_15_1":[11915,1630],"OKV-03_long14_16_1":[12195,1630],"OKV-03_long14_17_1":[14335,2050],"OKV-03_long14_18_1":[13755,1630],"OKV-03_long14_19_1":[12215,1630],"OKV-03_long14_20_1":[11730,1630],"OKV-03_long14_21_1":[12639,1630],"OKV-03_long14_22_1":[11365,2020],"OKV-03_long14_24_1":[10877,2050],"OKV-12_long14_1_1":[10095,1630],"OKV-12_long14_3_1":[10484,1630],"OKV-12_long14_4_1":[9460,1470],"OKV-12_long14_5_1":[10815,1630],"OKV-12_long14_6_1":[12645,1630],"OKV-12_long14_7_1":[13105,2050],"OKV-12_long14_8_1":[10335,1630],"OKV-12_long14_9_1":[17445,2020],"OKV-12_long14_10_1":[11655,1630],"OKV-12_long14_11_1":[11875,1630],"OKV-12_long14_12_1":[10685,1630],"OKV-12_long14_13_1":[12275,2050],"OKV-12_long14_14_1":[11555,1630],"OKV-12_long14_15_1":[10565,1630],"OKV-12_long14_16_1":[9905,1470],"OKV-12_long14_17_1":[10197,1630],"OKV-12_long14_18_1":[11685,2050],"OKV-12_long14_19_1":[12215,1630],"OKV-12_long14_20_1":[11315,1630],"OKV-12_long14_21_1":[11285,1630],"OKV-12_long14_22_1":[11115,1630],"OKV-12_long14_23_1":[11116,1630],"OKV-12_long14_24_1":[10638,2050],"OKV-13_long14_1_2":[12685,2020],"OKV-13_long14_2_2":[12895,1630],"OKV-13_long14_3_2":[13855,1630],"OKV-13_long14_4_2":[11995,1630],"OKV-13_long14_5_2":[13685,1630],"OKV-13_long14_6_2":[16759,2050],"OKV-13_long14_7_2":[13055,1630],"OKV-13_long14_8_2":[16263,1630],"OKV-13_long14_9_2":[15623,1630],"OKV-13_long14_10_2":[14865,1630],"OKV-13_long14_11_2":[11905,1630],"OKV-13_long14_12_2":[13225,2050],"OKV-13_long14_13_2":[13457,1630],"OKV-13_long14_14_2":[13885,1630],"OKV-13_long14_15_2":[14924,1630],"OKV-13_long14_16_2":[12635,1630],"OKV-13_long14_17_2":[14955,1630],"OKV-13_long14_18_2":[16466,2050],"OKV-13_long14_19_2":[12045,1630],"OKV-13_long14_20_2":[14279,1630],"OKV-13_long14_21_2":[14673,1630],"OKV-13_long14_22_2":[14714,1630],"OKV-13_long14_23_2":[12035,1630],"OKV-13_long14_24_2":[15125,2050],"OKV-14_long14_1_2":[14542,1630],"OKV-14_long14_2_2":[12785,1630],"OKV-14_long14_3_2":[13385,1630],"OKV-14_long14_4_2":[14527,1630],"OKV-14_long14_5_2":[13426,1630],"OKV-14_long14_6_2":[12035,2050],"OKV-14_long14_8_2":[12345,1630],"OKV-14_long14_9_2":[11119,1630],"OKV-14_long14_10_2":[11175,1630],"OKV-14_long14_11_2":[12015,1630],"OKV-14_long14_12_2":[14080,1630],"OKV-14_long14_13_2":[13775,2050],"OKV-14_long14_14_2":[10575,1630],"OKV-14_long14_15_2":[10810,1630],"OKV-14_long14_16_2":[14373,1630],"OKV-14_long14_17_2":[12205,1630],"OKV-14_long14_18_2":[15616,2050],"OKV-14_long14_19_2":[13572,1630],"OKV-14_long14_20_2":[16101,1630],"OKV-14_long14_21_2":[15700,1630],"OKV-14_long14_22_2":[13855,1630],"OKV-14_long14_23_2":[14990,2020],"OKV-14_long14_24_2":[15490,2050],"OKV-02_long15_1_1":[10667,1630],"OKV-02_long15_2_1":[10508,1630],"OKV-02_long15_3_1":[9733,1470],"OKV-02_long15_4_1":[12455,1630],"OKV-02_long15_5_1":[10223,1630],"OKV-02_long15_6_1":[10769,2050],"OKV-02_long15_7_1":[11119,1630],"OKV-02_long15_8_1":[10500,1630],"OKV-02_long15_9_1":[11015,1630],"OKV-02_long15_10_1":[12245,1630],"OKV-02_long15_11_1":[10732,1630],"OKV-02_long15_12_1":[12495,2050],"OKV-02_long15_13_1":[11475,1630],"OKV-02_long15_14_1":[11120,1630],"OKV-02_long15_15_1":[11432,1630],"OKV-02_long15_16_1":[11625,1630],"OKV-02_long15_17_1":[10995,1630],"OKV-02_long15_18_1":[11421,2050],"OKV-02_long15_19_1":[10815,1630],"OKV-02_long15_20_1":[11555,1630],"OKV-02_long15_21_1":[11355,1630],"OKV-02_long15_22_1":[10127,1630],"OKV-02_long15_23_1":[11425,1630],"OKV-02_long15_24_1":[10437,2050],"OKV-03_long15_1_1":[11285,1630],"OKV-03_long15_3_1":[11815,1630],"OKV-03_long15_4_1":[11116,1630],"OKV-03_long15_5_1":[10773,1630],"OKV-03_long15_6_1":[11115,1630],"OKV-03_long15_7_1":[12705,2050],"OKV-03_long15_8_1":[10508,1630],"OKV-03_long15_9_1":[12045,1630],"OKV-03_long15_10_1":[13975,1630],"OKV-03_long15_11_1":[10897,1630],"OKV-03_long15_12_1":[12305,1630],"OKV-03_long15_13_1":[10441,2050],"OKV-03_long15_14_1":[11117,1630],"OKV-03_long15_15_1":[11545,1630],"OKV-03_long15_16_1":[11095,1630],"OKV-03_long15_17_1":[11117,1630],"OKV-03_long15_18_1":[14545,2050],"OKV-03_long15_19_1":[11192,1630],"OKV-03_long15_20_1":[13455,1630],"OKV-03_long15_21_1":[11275,1630],"OKV-03_long15_22_1":[11195,1630],"OKV-03_long15_23_1":[11745,1630],"OKV-03_long15_24_1":[10962,2050],"OKV-12_long15_2_1":[11315,1630],"OKV-12_long15_3_1":[10975,1630],"OKV-12_long15_4_1":[11739,1630],"OKV-12_long15_5_1":[9997,1470],"OKV-12_long15_6_1":[11078,2020],"OKV-12_long15_7_1":[10342,2050],"OKV-12_long15_8_1":[11036,1630],"OKV-12_long15_9_1":[11538,2020],"OKV-12_long15_10_1":[11424,1630],"OKV-12_long15_11_1":[13855,1630],"OKV-12_long15_13_1":[11009,2050],"OKV-12_long15_14_1":[10504,1630],"OKV-12_long15_15_1":[11455,1630],"OKV-12_long15_16_1":[11565,1630],"OKV-12_long15_17_1":[11190,1630],"OKV-12_long15_18_1":[12485,2050],"OKV-12_long15_19_1":[10788,1630],"OKV-12_long15_20_1":[11423,1630],"OKV-12_long15_21_1":[11405,1630],"OKV-12_long15_22_1":[12325,1630],"OKV-12_long15_23_1":[12365,1630],"OKV-12_long15_24_1":[12785,2050],"OKV-13_long15_1_2":[12995,1630],"OKV-13_long15_2_2":[13811,1630],"OKV-13_long15_3_2":[13175,1630],"OKV-13_long15_4_2":[14804,1630],"OKV-13_long15_5_2":[13745,1630],"OKV-13_long15_6_2":[14635,2050],"OKV-13_long15_7_2":[14698,1630],"OKV-13_long15_8_2":[15415,1630],"OKV-13_long15_9_2":[15404,1630],"OKV-13_long15_10_2":[16019,1630],"OKV-13_long15_11_2":[11865,1630],"OKV-13_long15_12_2":[15029,2050],"OKV-13_long15_13_2":[14567,1630],"OKV-13_long15_14_2":[18488,1630],"OKV-13_long15_15_2":[16432,1630],"OKV-13_long15_16_2":[11745,1630],"OKV-13_long15_17_2":[12145,1630],"OKV-13_long15_18_2":[14613,2050],"OKV-13_long15_19_2":[13795,1630],"OKV-13_long15_20_2":[15161,1630],"OKV-13_long15_21_2":[13735,1630],"OKV-13_long15_22_2":[14085,1630],"OKV-13_long15_23_2":[14694,1630],"OKV-13_long15_24_2":[12835,2050],"OKV-14_long15_1_2":[11825,1630],"OKV-14_long15_2_2":[12465,1630],"OKV-14_long15_3_2":[12165,1630],"OKV-14_long15_4_2":[11427,1630],"OKV-14_long15_5_2":[13785,1630],"OKV-14_long15_6_2":[10355,2050],"OKV-14_long15_7_2":[12505,1630],"OKV-14_long15_8_2":[15005,1630],"OKV-14_long15_9_2":[14705,1630],"OKV-14_long15_10_2":[10812,2020],"OKV-14_long15_11_2":[14002,1630],"OKV-14_long15_12_2":[13117,2050],"OKV-14_long15_14_2":[11635,1630],"OKV-14_long15_15_2":[11155,1630],"OKV-14_long15_16_2":[12085,1630],"OKV-14_long15_17_2":[10945,1630],"OKV-14_long15_18_2":[12235,2050],"OKV-14_long15_19_2":[11995,1630],"OKV-14_long15_20_2":[15759,1630],"OKV-14_long15_21_2":[14944,1630],"OKV-14_long15_22_2":[11215,1630],"OKV-14_long15_23_2":[11425,1630],"OKV-14_long15_24_2":[11305,2050],"OKV-02_long16_1_1":[12015,2020],"OKV-02_long16_2_1":[11086,1630],"OKV-02_long16_4_1":[11022,1630],"OKV-02_long16_5_1":[11488,1630],"OKV-02_long16_6_1":[11525,1630],"OKV-02_long16_7_1":[10965,2050],"OKV-02_long16_8_1":[10428,1630],"OKV-02_long16_9_1":[10463,1630],"OKV-02_long16_10_1":[10808,1630],"OKV-02_long16_11_1":[11425,1630],"OKV-02_long16_12_1":[11432,1630],"OKV-02_long16_13_1":[12285,2050],"OKV-02_long16_14_1":[11495,1630],"OKV-02_long16_15_1":[10615,1630],"OKV-02_long16_16_1":[12725,1630],"OKV-02_long16_17_1":[11430,1630],"OKV-02_long16_18_1":[11625,2050],"OKV-02_long16_19_1":[12615,1630],"OKV-02_long16_20_1":[11115,1630],"OKV-02_long16_21_1":[12365,1630],"OKV-02_long16_22_1":[13535,1630],"OKV-02_long16_23_1":[11733,1630],"OKV-02_long16_24_1":[10517,2050],"OKV-03_long16_1_1":[10928,1630],"OKV-03_long16_2_1":[11118,1630],"OKV-03_long16_3_1":[11545,1630],"OKV-03_long16_4_1":[10875,1630],"OKV-03_long16_5_1":[12225,1630],"OKV-03_long16_6_1":[11825,2050],"OKV-03_long16_7_1":[11035,1630],"OKV-03_long16_8_1":[10441,1630],"OKV-03_long16_9_1":[11119,1630],"OKV-03_long16_10_1":[11119,1630],"OKV-03_long16_11_1":[12375,1630],"OKV-03_long16_12_1":[11418,2050],"OKV-03_long16_13_1":[10912,1630],"OKV-03_long16_14_1":[11736,1630],"OKV-03_long16_15_1":[12625,1630],"OKV-03_long16_16_1":[10810,1630],"OKV-03_long16_17_1":[11730,1630],"OKV-03_long16_18_1":[10954,2050],"OKV-03_long16_19_1":[11775,1630],"OKV-03_long16_20_1":[10906,1630],"OKV-03_long16_21_1":[12715,1630],"OKV-03_long16_22_1":[11114,1630],"OKV-03_long16_23_1":[10015,1630],"OKV-03_long16_24_1":[12235,2050],"OKV-12_long16_1_1":[11691,1630],"OKV-12_long16_2_1":[10434,1630],"OKV-12_long16_3_1":[11115,1630],"OKV-12_long16_4_1":[11615,1630],"OKV-12_long16_5_1":[11735,1630],"OKV-12_long16_6_1":[11423,2050],"OKV-12_long16_7_1":[12835,1630],"OKV-12_long16_8_1":[11485,1630],"OKV-12_long16_9_1":[14125,1630],"OKV-12_long16_10_1":[10928,2020],"OKV-12_long16_11_1":[11676,1630],"OKV-12_long16_12_1":[11119,2050],"OKV-12_long16_13_1":[13135,1630],"OKV-12_long16_14_1":[11735,1630],"OKV-12_long16_15_1":[10094,1630],"OKV-12_long16_16_1":[11733,1630],"OKV-12_long16_17_1":[10775,1630],"OKV-12_long16_18_1":[10519,2050],"OKV-12_long16_19_1":[11905,1630],"OKV-12_long16_20_1":[11835,1630],"OKV-12_long16_21_1":[10412,1630],"OKV-12_long16_22_1":[11008,1630],"OKV-12_long16_23_1":[12095,2020],"OKV-12_long16_24_1":[11605,2050],"OKV-13_long16_1_2":[10811,2020],"OKV-13_long16_2_2":[10875,1630],"OKV-13_long16_3_2":[10925,1630],"OKV-13_long16_4_2":[12415,1630],"OKV-13_long16_5_2":[11425,1630],"OKV-13_long16_6_2":[10465,2050],"OKV-13_long16_7_2":[14242,2020],"OKV-13_long16_8_2":[14544,2020],"OKV-13_long16_9_2":[11105,1630],"OKV-13_long16_10_2":[14454,1630],"OKV-13_long16_12_2":[12585,1630],"OKV-13_long16_13_2":[12225,2050],"OKV-13_long16_14_2":[10505,1630],"OKV-13_long16_15_2":[13805,1630],"OKV-13_long16_16_2":[10775,1630],"OKV-13_long16_17_2":[11605,1630],"OKV-13_long16_18_2":[13411,2050],"OKV-13_long16_19_2":[13494,1630],"OKV-13_long16_20_2":[13834,1630],"OKV-13_long16_21_2":[11195,1630],"OKV-13_long16_22_2":[13428,1630],"OKV-13_long16_23_2":[11835,2020],"OKV-13_long16_24_2":[13475,2050],"OKV-14_long16_1_2":[12965,1630],"OKV-14_long16_2_2":[11955,1630],"OKV-14_long16_3_2":[12735,1630],"OKV-14_long16_4_2":[14025,1630],"OKV-14_long16_5_2":[14387,1630],"OKV-14_long16_6_2":[11945,2050],"OKV-14_long16_7_2":[11805,1630],"OKV-14_long16_8_2":[12995,1630],"OKV-14_long16_9_2":[10815,1630],"OKV-14_long16_10_2":[13743,1630],"OKV-14_long16_11_2":[12325,2020],"OKV-14_long16_12_2":[13395,2050],"OKV-14_long16_13_2":[10241,1630],"OKV-14_long16_14_2":[12525,1630],"OKV-14_long16_15_2":[12005,1630],"OKV-14_long16_16_2":[14307,1630],"OKV-14_long16_17_2":[13831,1630],"OKV-14_long16_18_2":[13935,2050],"OKV-14_long16_19_2":[15559,1630],"OKV-14_long16_20_2":[11738,1630],"OKV-14_long16_21_2":[13055,1630],"OKV-14_long16_22_2":[12044,2020],"OKV-14_long16_23_2":[11685,1630],"OKV-14_long16_24_2":[13665,2050],"OKV-02_long17_2_1":[11425,1630],"OKV-02_long17_3_1":[13145,1630],"OKV-02_long17_4_1":[11315,1630],"OKV-02_long17_5_1":[9885,1470],"OKV-02_long17_6_1":[11729,1630],"OKV-02_long17_7_1":[15255,2050],"OKV-02_long17_8_1":[12345,1630],"OKV-02_long17_9_1":[11422,1630],"OKV-02_long17_10_1":[11431,1630],"OKV-02_long17_11_1":[11775,1630],"OKV-02_long17_12_1":[11423,1630],"OKV-02_long17_13_1":[11425,2050],"OKV-02_long17_14_1":[10782,1630],"OKV-02_long17_15_1":[11678,1630],"OKV-02_long17_16_1":[11535,1630],"OKV-02_long17_17_1":[11120,1630],"OKV-02_long17_18_1":[12705,2050],"OKV-02_long17_19_1":[10485,1630],"OKV-02_long17_20_1":[11424,1630],"OKV-02_long17_21_1":[11945,1630],"OKV-02_long17_22_1":[11739,1630],"OKV-02_long17_23_1":[11715,1630],"OKV-02_long17_24_1":[14185,2050],"OKV-12_long17_1_1":[11734,1630],"OKV-12_long17_2_1":[13465,1630],"OKV-12_long17_3_1":[14325,1630],"OKV-12_long17_4_1":[13835,1630],"OKV-12_long17_5_1":[11117,1630],"OKV-12_long17_6_1":[11605,2050],"OKV-12_long17_7_1":[12765,1630],"OKV-12_long17_8_1":[10962,1630],"OKV-12_long17_9_1":[15075,1630],"OKV-12_long17_10_1":[11575,1630],"OKV-12_long17_11_1":[10805,1630],"OKV-12_long17_12_1":[10967,2050],"OKV-12_long17_13_1":[11669,1630],"OKV-12_long17_14_1":[11905,1630],"OKV-12_long17_15_1":[12915,1630],"OKV-12_long17_16_1":[11055,1630],"OKV-12_long17_17_1":[11428,1630],"OKV-12_long17_18_1":[10755,2050],"OKV-12_long17_19_1":[15265,1630],"OKV-12_long17_20_1":[11735,1630],"OKV-12_long17_21_1":[12043,1630],"OKV-12_long17_22_1":[11535,1630],"OKV-12_long17_23_1":[11495,1630],"OKV-12_long17_24_1":[10360,2050],"OKV-13_long17_1_2":[11815,2020],"OKV-13_long17_3_2":[13583,1630],"OKV-13_long17_4_2":[10511,1630],"OKV-13_long17_5_2":[10814,1630],"OKV-13_long17_6_2":[11645,2020],"OKV-13_long17_7_2":[12515,2050],"OKV-13_long17_8_2":[11925,1630],"OKV-13_long17_9_2":[13285,1630],"OKV-13_long17_10_2":[11121,1630],"OKV-13_long17_11_2":[11445,2020],"OKV-13_long17_12_2":[9534,2050],"OKV-13_long17_13_2":[12355,2020],"OKV-13_long17_14_2":[14081,1630],"OKV-13_long17_15_2":[11985,1630],"OKV-13_long17_16_2":[14230,1630],"OKV-13_long17_17_2":[13085,2050],"OKV-13_long17_18_2":[12895,1630],"OKV-13_long17_19_2":[12535,1630],"OKV-13_long17_20_2":[13265,2020],"OKV-13_long17_22_2":[11875,1630],"OKV-13_long17_23_2":[10625,2020],"OKV-13_long17_24_2":[11175,2050],"OKV-02_long18_1_1":[12325,1630],"OKV-02_long18_2_1":[11739,1630],"OKV-02_long18_3_1":[10112,1630],"OKV-02_long18_4_1":[13255,1630],"OKV-02_long18_5_1":[11282,1630],"OKV-02_long18_6_1":[11732,2050],"OKV-02_long18_7_1":[11732,2020],"OKV-02_long18_8_1":[11731,1630],"OKV-02_long18_9_1":[13025,1630],"OKV-02_long18_10_1":[11733,1630],"OKV-02_long18_11_1":[10312,1630],"OKV-02_long18_12_1":[11785,2050],"OKV-02_long18_13_1":[11446,1630],"OKV-02_long18_14_1":[12095,1630],"OKV-02_long18_15_1":[11731,1630],"OKV-02_long18_16_1":[11735,1630],"OKV-02_long18_17_1":[10398,1630],"OKV-02_long18_18_1":[12135,2050],"OKV-02_long18_19_1":[11115,1630],"OKV-02_long18_20_1":[14985,1630],"OKV-02_long18_21_1":[11955,1630],"OKV-02_long18_22_1":[12255,1630],"OKV-02_long18_23_1":[11573,1630],"OKV-02_long18_24_1":[12185,2050],"OKV-12_long18_1_1":[11201,1630],"OKV-12_long18_3_1":[11736,1630],"OKV-12_long18_4_1":[11428,1630],"OKV-12_long18_5_1":[10743,1630],"OKV-12_long18_6_1":[12265,2050],"OKV-12_long18_8_1":[11428,1630],"OKV-12_long18_9_1":[11385,1630],"OKV-12_long18_10_1":[11197,1630],"OKV-12_long18_11_1":[12347,2020],"OKV-12_long18_13_1":[11706,2050],"OKV-12_long18_14_1":[11321,1630],"OKV-12_long18_16_1":[12865,1630],"OKV-12_long18_17_1":[12945,1630],"OKV-12_long18_18_1":[11175,2020],"OKV-12_long18_19_1":[14235,2050],"OKV-12_long18_20_1":[11655,1630],"OKV-12_long18_21_1":[11575,1630],"OKV-12_long18_22_1":[11481,1630],"OKV-12_long18_23_1":[11725,2020],"OKV-12_long18_24_1":[11211,2050],"OKV-13_long18_1_2":[11445,2020],"OKV-13_long18_3_2":[12865,1630],"OKV-13_long18_4_2":[11175,2020],"OKV-13_long18_5_2":[12275,1630],"OKV-13_long18_6_2":[11195,1630],"OKV-13_long18_7_2":[11595,2050],"OKV-13_long18_8_2":[15304,1630],"OKV-13_long18_9_2":[11425,1630],"OKV-13_long18_10_2":[10855,2020],"OKV-13_long18_11_2":[14092,1630],"OKV-13_long18_12_2":[12715,1630],"OKV-13_long18_13_2":[11685,2050],"OKV-13_long18_14_2":[13903,1630],"OKV-13_long18_15_2":[13479,1630],"OKV-13_long18_16_2":[12615,1630],"OKV-13_long18_17_2":[13095,1630],"OKV-13_long18_18_2":[11615,2050],"OKV-13_long18_19_2":[11045,2020],"OKV-13_long18_20_2":[10995,1630],"OKV-13_long18_21_2":[11725,1630],"OKV-13_long18_22_2":[11052,1630],"OKV-13_long18_23_2":[14493,2020],"OKV-13_long18_24_2":[13322,2050],"OKV-05_long21_4_1":[10594,1630],"OKV-06_long21_4_1":[10594,1630],"OKV-07_long21_4_1":[10594,2050],"OKV-08_long21_4_1":[10594,1630],"OKV-09_long21_4_1":[10594,1630],"OKV-10_long21_4_1":[10594,1630],"OKV-11_long21_4_1":[10594,1630],"OKV-05_long21_5_1":[10222,1630],"OKV-06_long21_5_1":[10222,2050],"OKV-07_long21_5_1":[10222,1630],"OKV-08_long21_5_1":[10222,1630],"OKV-09_long21_5_1":[10222,1630],"OKV-10_long21_5_1":[10222,1630],"OKV-11_long21_5_1":[10222,1630],"OKV-05_long21_6_1":[10189,2050],"OKV-06_long21_6_1":[10189,2050],"OKV-07_long21_6_1":[10189,2050],"OKV-08_long21_6_1":[10189,1630],"OKV-09_long21_6_1":[10189,1630],"OKV-10_long21_6_1":[10189,2050],"OKV-11_long21_6_1":[10189,1630],"OKV-05_long21_7_1":[10194,1630],"OKV-06_long21_7_1":[10194,1630],"OKV-07_long21_7_1":[10194,1630],"OKV-08_long21_7_1":[10194,1630],"OKV-09_long21_7_1":[10194,2050],"OKV-10_long21_7_1":[10194,1630],"OKV-11_long21_7_1":[10194,2050],"OKV-05_long21_8_1":[10105,2050],"OKV-06_long21_8_1":[10105,1630],"OKV-07_long21_8_1":[10105,2050],"OKV-08_long21_8_1":[10105,2050],"OKV-09_long21_8_1":[10105,1630],"OKV-10_long21_8_1":[10105,2050],"OKV-11_long21_8_1":[10105,1630],"OKV-05_long21_10_1":[9995,2050],"OKV-06_long21_10_1":[9995,1470],"OKV-07_long21_10_1":[9995,1470],"OKV-08_long21_10_1":[9995,1470],"OKV-09_long21_10_1":[9995,2050],"OKV-10_long21_10_1":[9995,2050],"OKV-11_long21_10_1":[9995,1470],"OKV-05_long21_11_1":[9302,1470],"OKV-06_long21_11_1":[9302,1470],"OKV-07_long21_11_1":[9302,1470],"OKV-08_long21_11_1":[9302,2050],"OKV-09_long21_11_1":[9302,1470],"OKV-10_long21_11_1":[9302,1470],"OKV-11_long21_11_1":[9302,2050],"OKV-05_long21_13_1":[10475,1630],"OKV-06_long21_13_1":[10475,1630],"OKV-10_long21_13_1":[10475,2050],"OKV-05_long21_14_1":[10506,1630],"OKV-06_long21_14_1":[10506,1630],"OKV-10_long21_14_1":[10506,1630],"OKV-05_long21_15_1":[10595,1630],"OKV-06_long21_15_1":[10595,2050],"OKV-10_long21_15_1":[10595,1630],"OKV-05_long21_16_1":[9975,1470],"OKV-06_long21_16_1":[9975,2050],"OKV-10_long21_16_1":[9975,1470],"OKV-05_long21_17_1":[11905,1630],"OKV-06_long21_17_1":[11905,1630],"OKV-10_long21_17_1":[11905,1630],"OKV-05_long21_18_1":[10325,2050],"OKV-06_long21_18_1":[10325,2050],"OKV-10_long21_18_1":[10325,2050],"OKV-05_long21_20_1":[10205,2050],"OKV-06_long21_20_1":[10205,2050],"OKV-10_long21_20_1":[10205,1630],"OKV-05_long21_22_1":[10935,1630],"OKV-10_long21_22_1":[10935,1630],"OKV-05_long21_23_1":[9952,2050],"OKV-10_long21_23_1":[9952,1470],"OKV-05_long21_24_1":[9893,1470],"OKV-10_long21_24_1":[9893,2050],"OKV-05_long21_25_1":[10226,2050],"OKV-10_long21_25_1":[10226,1630],"OKV-05_long21_26_1":[11475,2020],"OKV-10_long21_26_1":[11475,2020],"OKV-05_long21_27_1":[10029,1630],"OKV-10_long21_27_1":[10029,1630],"OKV-07_long21_29_1":[9892,1470],"OKV-11_long21_29_1":[9892,1470],"OKV-07_long21_30_1":[11525,2050],"OKV-11_long21_30_1":[11525,1630],"OKV-07_long21_31_1":[9619,1470],"OKV-11_long21_31_1":[9619,1470],"OKV-07_long21_32_1":[9616,2050],"OKV-11_long21_32_1":[9616,1470],"OKV-07_long21_33_1":[10200,1630],"OKV-11_long21_33_1":[10200,1630],"OKV-07_long21_34_1":[9885,2050],"OKV-11_long21_34_1":[9885,1470],"OKV-07_long21_35_1":[9978,1470],"OKV-11_long21_35_1":[9978,1470],"OKV-07_long21_36_1":[11055,2050],"OKV-11_long21_36_1":[11055,1630],"OKV-15_long22_2_2":[15423,1630],"OKV-16_long22_2_2":[15423,2050],"OKV-17_long22_2_2":[15423,1630],"OKV-18_long22_2_2":[15423,1630],"OKV-19_long22_2_2":[15423,2050],"OKV-20_long22_2_2":[15423,1630],"OKV-22_long22_2_2":[15423,1630],"OKV-15_long22_3_2":[11375,2020],"OKV-16_long22_3_2":[11375,2050],"OKV-17_long22_3_2":[11375,2020],"OKV-18_long22_3_2":[11375,2020],"OKV-19_long22_3_2":[11375,2020],"OKV-20_long22_3_2":[11375,2020],"OKV-22_long22_3_2":[11375,2050],"OKV-15_long22_4_2":[10645,1630],"OKV-16_long22_4_2":[10645,1630],"OKV-17_long22_4_2":[10645,2050],"OKV-18_long22_4_2":[10645,1630],"OKV-19_long22_4_2":[10645,1630],"OKV-20_long22_4_2":[10645,2050],"OKV-22_long22_4_2":[10645,1630],"OKV-15_long22_5_2":[9505,1470],"OKV-16_long22_5_2":[9505,1470],"OKV-17_long22_5_2":[9505,1470],"OKV-18_long22_5_2":[9505,1470],"OKV-19_long22_5_2":[9505,1470],"OKV-20_long22_5_2":[9505,1470],"OKV-22_long22_5_2":[9505,1470],"OKV-15_long22_6_2":[9715,2020],"OKV-16_long22_6_2":[9715,2020],"OKV-17_long22_6_2":[9715,2050],"OKV-18_long22_6_2":[9715,2020],"OKV-19_long22_6_2":[9715,2050],"OKV-20_long22_6_2":[9715,2020],"OKV-22_long22_6_2":[9715,2020],"OKV-15_long22_7_2":[11535,1630],"OKV-16_long22_7_2":[11535,2050],"OKV-17_long22_7_2":[11535,1630],"OKV-18_long22_7_2":[11535,1630],"OKV-19_long22_7_2":[11535,1630],"OKV-20_long22_7_2":[11535,1630],"OKV-22_long22_7_2":[11535,2050],"OKV-15_long22_8_2":[11595,1630],"OKV-16_long22_8_2":[11595,1630],"OKV-17_long22_8_2":[11595,1630],"OKV-18_long22_8_2":[11595,1630],"OKV-19_long22_8_2":[11595,1630],"OKV-20_long22_8_2":[11595,1630],"OKV-22_long22_8_2":[11595,1630],"OKV-15_long22_9_2":[13199,1630],"OKV-16_long22_9_2":[13199,2050],"OKV-17_long22_9_2":[13199,1630],"OKV-18_long22_9_2":[13199,1630],"OKV-19_long22_9_2":[13199,1630],"OKV-20_long22_9_2":[13199,1630],"OKV-22_long22_9_2":[13199,1630],"OKV-15_long22_10_2":[12335,1630],"OKV-16_long22_10_2":[12335,2050],"OKV-17_long22_10_2":[12335,1630],"OKV-18_long22_10_2":[12335,2050],"OKV-19_long22_10_2":[12335,1630],"OKV-20_long22_10_2":[12335,2050],"OKV-22_long22_10_2":[12335,2050],"OKV-15_long22_11_2":[11435,1630],"OKV-16_long22_11_2":[11435,1630],"OKV-17_long22_11_2":[11435,1630],"OKV-18_long22_11_2":[11435,1630],"OKV-19_long22_11_2":[11435,2050],"OKV-20_long22_11_2":[11435,1630],"OKV-22_long22_11_2":[11435,2050],"OKV-15_long22_12_2":[10512,2050],"OKV-16_long22_12_2":[10512,2050],"OKV-17_long22_12_2":[10512,1630],"OKV-18_long22_12_2":[10512,1630],"OKV-19_long22_12_2":[10512,2050],"OKV-20_long22_12_2":[10512,1630],"OKV-22_long22_12_2":[10512,2050],"OKV-15_long22_13_2":[15441,1630],"OKV-16_long22_13_2":[15441,1630],"OKV-17_long22_13_2":[15441,1630],"OKV-18_long22_13_2":[15441,2050],"OKV-19_long22_13_2":[15441,1630],"OKV-20_long22_13_2":[15441,1630],"OKV-22_long22_13_2":[15441,1630],"OKV-15_long22_15_2":[11465,2020],"OKV-16_long22_15_2":[11465,2020],"OKV-15_long22_16_2":[11785,1630],"OKV-16_long22_16_2":[11785,1630],"OKV-15_long22_17_2":[11955,1630],"OKV-16_long22_17_2":[11955,1630],"OKV-15_long22_18_2":[11085,1630],"OKV-16_long22_18_2":[11085,1630],"OKV-15_long22_19_2":[10809,2050],"OKV-16_long22_19_2":[10809,1630],"OKV-15_long22_20_2":[11475,1630],"OKV-16_long22_20_2":[11475,1630],"OKV-15_long22_21_2":[11925,1630],"OKV-16_long22_21_2":[11925,1630],"OKV-15_long22_22_2":[11525,1630],"OKV-16_long22_22_2":[11525,1630],"OKV-15_long22_23_2":[14855,2050],"OKV-16_long22_23_2":[14855,1630],"OKV-15_long22_24_2":[11195,1630],"OKV-16_long22_24_2":[11195,1630],"OKV-17_long22_26_2":[9255,2050],"OKV-18_long22_26_2":[9255,1470],"OKV-19_long22_26_2":[9255,1470],"OKV-20_long22_26_2":[9255,2050],"OKV-17_long22_27_2":[10325,1630],"OKV-18_long22_27_2":[10325,1630],"OKV-19_long22_27_2":[10325,1630],"OKV-20_long22_27_2":[10325,1630],"OKV-17_long22_28_2":[11505,2050],"OKV-18_long22_28_2":[11505,2050],"OKV-19_long22_28_2":[11505,1630],"OKV-20_long22_28_2":[11505,1630],"OKV-17_long22_29_2":[11275,1630],"OKV-18_long22_29_2":[11275,1630],"OKV-19_long22_29_2":[11275,1630],"OKV-20_long22_29_2":[11275,1630],"OKV-17_long22_30_2":[9585,1470],"OKV-18_long22_30_2":[9585,1470],"OKV-19_long22_30_2":[9585,1470],"OKV-20_long22_30_2":[9585,1470],"OKV-17_long22_31_2":[10615,2050],"OKV-18_long22_31_2":[10615,2050],"OKV-19_long22_31_2":[10615,1630],"OKV-20_long22_31_2":[10615,2050],"OKV-17_long22_32_2":[11742,2050],"OKV-18_long22_32_2":[11742,1630],"OKV-19_long22_32_2":[11742,2050],"OKV-20_long22_32_2":[11742,2050],"OKV-17_long22_33_2":[9582,2050],"OKV-18_long22_33_2":[9582,1470],"OKV-19_long22_33_2":[9582,1470],"OKV-20_long22_33_2":[9582,2050],"OKV-18_long22_36_2":[9932,2020],"OKV-19_long22_36_2":[9932,2020],"OKV-20_long22_36_2":[9932,2020],"OKV-18_long22_37_2":[11135,1630],"OKV-19_long22_37_2":[11135,1630],"OKV-20_long22_37_2":[11135,1630],"OKV-18_long22_38_2":[10036,1630],"OKV-19_long22_38_2":[10036,2050],"OKV-20_long22_38_2":[10036,1630],"OKV-18_long22_39_2":[10475,1630],"OKV-19_long22_39_2":[10475,1630],"OKV-20_long22_39_2":[10475,1630],"OKV-23_long23_2_3":[10945,1630],"OKV-24_long23_2_3":[10945,1630],"OKV-25_long23_2_3":[10945,1630],"OKV-26_long23_2_3":[10945,1630],"OKV-27_long23_2_3":[10945,2050],"OKV-28_long23_2_3":[10945,1630],"OKV-31_long23_2_3":[10945,1630],"OKV-33_long23_2_3":[10945,1630],"OKV-23_long23_3_3":[11485,1630],"OKV-24_long23_3_3":[11485,1630],"OKV-25_long23_3_3":[11485,1630],"OKV-26_long23_3_3":[11485,1630],"OKV-27_long23_3_3":[11485,1630],"OKV-28_long23_3_3":[11485,1630],"OKV-31_long23_3_3":[11485,1630],"OKV-33_long23_3_3":[11485,2050],"OKV-23_long23_4_3":[12175,1630],"OKV-24_long23_4_3":[12175,1630],"OKV-25_long23_4_3":[12175,2050],"OKV-26_long23_4_3":[12175,1630],"OKV-27_long23_4_3":[12175,2050],"OKV-28_long23_4_3":[12175,1630],"OKV-31_long23_4_3":[12175,2050],"OKV-33_long23_4_3":[12175,1630],"OKV-23_long23_5_3":[13905,1630],"OKV-24_long23_5_3":[13905,2050],"OKV-25_long23_5_3":[13905,1630],"OKV-26_long23_5_3":[13905,1630],"OKV-27_long23_5_3":[13905,1630],"OKV-28_long23_5_3":[13905,2050],"OKV-31_long23_5_3":[13905,1630],"OKV-33_long23_5_3":[13905,1630],"OKV-23_long23_6_3":[11945,2050],"OKV-24_long23_6_3":[11945,2050],"OKV-25_long23_6_3":[11945,1630],"OKV-26_long23_6_3":[11945,1630],"OKV-27_long23_6_3":[11945,1630],"OKV-28_long23_6_3":[11945,2050],"OKV-31_long23_6_3":[11945,1630],"OKV-33_long23_6_3":[11945,1630],"OKV-23_long23_7_3":[10205,2020],"OKV-24_long23_7_3":[10205,2020],"OKV-25_long23_7_3":[10205,2050],"OKV-26_long23_7_3":[10205,2050],"OKV-27_long23_7_3":[10205,2050],"OKV-28_long23_7_3":[10205,2020],"OKV-31_long23_7_3":[10205,2050],"OKV-33_long23_7_3":[10205,2020],"OKV-23_long23_9_3":[11069,2050],"OKV-24_long23_9_3":[11069,2050],"OKV-25_long23_9_3":[11069,1630],"OKV-26_long23_9_3":[11069,1630],"OKV-27_long23_9_3":[11069,1630],"OKV-28_long23_9_3":[11069,1630],"OKV-31_long23_9_3":[11069,1630],"OKV-33_long23_9_3":[11069,1630],"OKV-23_long23_10_3":[10675,1630],"OKV-24_long23_10_3":[10675,1630],"OKV-25_long23_10_3":[10675,2050],"OKV-26_long23_10_3":[10675,2050],"OKV-27_long23_10_3":[10675,1630],"OKV-28_long23_10_3":[10675,2050],"OKV-31_long23_10_3":[10675,2050],"OKV-33_long23_10_3":[10675,2050],"OKV-23_long23_11_3":[10295,1630],"OKV-24_long23_11_3":[10295,1630],"OKV-25_long23_11_3":[10295,1630],"OKV-26_long23_11_3":[10295,1630],"OKV-27_long23_11_3":[10295,1630],"OKV-28_long23_11_3":[10295,1630],"OKV-31_long23_11_3":[10295,2050],"OKV-33_long23_11_3":[10295,1630],"OKV-23_long23_12_3":[10683,1630],"OKV-24_long23_12_3":[10683,1630],"OKV-25_long23_12_3":[10683,1630],"OKV-26_long23_12_3":[10683,2050],"OKV-27_long23_12_3":[10683,1630],"OKV-28_long23_12_3":[10683,1630],"OKV-31_long23_12_3":[10683,1630],"OKV-33_long23_12_3":[10683,1630],"OKV-23_long23_13_3":[11905,1630],"OKV-24_long23_13_3":[11905,2050],"OKV-25_long23_13_3":[11905,1630],"OKV-26_long23_13_3":[11905,1630],"OKV-27_long23_13_3":[11905,1630],"OKV-28_long23_13_3":[11905,2050],"OKV-31_long23_13_3":[11905,1630],"OKV-33_long23_13_3":[11905,1630],"OKV-23_long23_15_3":[10235,2050],"OKV-24_long23_15_3":[10235,2020],"OKV-25_long23_15_3":[10235,2050],"OKV-27_long23_15_3":[10235,2050],"OKV-28_long23_15_3":[10235,2020],"OKV-31_long23_15_3":[10235,2020],"OKV-33_long23_15_3":[10235,2050],"OKV-23_long23_16_3":[10434,2020],"OKV-24_long23_16_3":[10434,2020],"OKV-25_long23_16_3":[10434,2050],"OKV-27_long23_16_3":[10434,2020],"OKV-28_long23_16_3":[10434,2020],"OKV-31_long23_16_3":[10434,2020],"OKV-33_long23_16_3":[10434,2020],"OKV-23_long23_17_3":[13515,2050],"OKV-24_long23_17_3":[13515,1630],"OKV-25_long23_17_3":[13515,1630],"OKV-27_long23_17_3":[13515,1630],"OKV-28_long23_17_3":[13515,1630],"OKV-31_long23_17_3":[13515,1630],"OKV-33_long23_17_3":[13515,1630],"OKV-23_long23_18_3":[14085,1630],"OKV-24_long23_18_3":[14085,2050],"OKV-25_long23_18_3":[14085,1630],"OKV-27_long23_18_3":[14085,1630],"OKV-28_long23_18_3":[14085,1630],"OKV-31_long23_18_3":[14085,2050],"OKV-33_long23_18_3":[14085,1630],"OKV-23_long23_19_3":[11465,2050],"OKV-24_long23_19_3":[11465,1630],"OKV-25_long23_19_3":[11465,1630],"OKV-27_long23_19_3":[11465,1630],"OKV-28_long23_19_3":[11465,2050],"OKV-31_long23_19_3":[11465,1630],"OKV-33_long23_19_3":[11465,2050],"OKV-23_long23_20_3":[12975,2050],"OKV-24_long23_20_3":[12975,2050],"OKV-25_long23_20_3":[12975,2050],"OKV-27_long23_20_3":[12975,2050],"OKV-28_long23_20_3":[12975,1630],"OKV-31_long23_20_3":[12975,2050],"OKV-33_long23_20_3":[12975,1630],"OKV-23_long23_21_3":[11035,2050],"OKV-24_long23_21_3":[11035,1630],"OKV-25_long23_21_3":[11035,2050],"OKV-27_long23_21_3":[11035,1630],"OKV-28_long23_21_3":[11035,1630],"OKV-31_long23_21_3":[11035,1630],"OKV-33_long23_21_3":[11035,2050],"OKV-23_long23_22_3":[13845,1630],"OKV-24_long23_22_3":[13845,2050],"OKV-25_long23_22_3":[13845,1630],"OKV-27_long23_22_3":[13845,1630],"OKV-28_long23_22_3":[13845,2050],"OKV-31_long23_22_3":[13845,2050],"OKV-33_long23_22_3":[13845,1630],"OKV-23_long23_23_3":[11795,1630],"OKV-24_long23_23_3":[11795,1630],"OKV-25_long23_23_3":[11795,1630],"OKV-27_long23_23_3":[11795,1630],"OKV-28_long23_23_3":[11795,1630],"OKV-31_long23_23_3":[11795,1630],"OKV-33_long23_23_3":[11795,1630],"OKV-23_long23_24_3":[10955,2020],"OKV-24_long23_24_3":[10955,2050],"OKV-25_long23_24_3":[10955,2020],"OKV-27_long23_24_3":[10955,2020],"OKV-28_long23_24_3":[10955,2020],"OKV-31_long23_24_3":[10955,2020],"OKV-33_long23_24_3":[10955,2020],"OKV-23_long23_25_3":[10585,2050],"OKV-24_long23_25_3":[10585,2050],"OKV-25_long23_25_3":[10585,2020],"OKV-27_long23_25_3":[10585,2020],"OKV-28_long23_25_3":[10585,2020],"OKV-31_long23_25_3":[10585,2020],"OKV-33_long23_25_3":[10585,2050],"OKV-23_long23_26_3":[9893,2020],"OKV-24_long23_26_3":[9893,2050],"OKV-25_long23_26_3":[9893,2020],"OKV-27_long23_26_3":[9893,2020],"OKV-28_long23_26_3":[9893,2050],"OKV-31_long23_26_3":[9893,2020],"OKV-33_long23_26_3":[9893,2020],"OKV-23_long23_27_3":[10945,1630],"OKV-24_long23_27_3":[10945,1630],"OKV-25_long23_27_3":[10945,1630],"OKV-27_long23_27_3":[10945,1630],"OKV-28_long23_27_3":[10945,1630],"OKV-31_long23_27_3":[10945,1630],"OKV-33_long23_27_3":[10945,1630],"OKV-23_long23_28_3":[12625,2050],"OKV-24_long23_28_3":[12625,1630],"OKV-25_long23_28_3":[12625,2050],"OKV-27_long23_28_3":[12625,2050],"OKV-28_long23_28_3":[12625,2050],"OKV-31_long23_28_3":[12625,1630],"OKV-33_long23_28_3":[12625,1630],"OKV-23_long23_30_3":[10325,2020],"OKV-24_long23_30_3":[10325,2020],"OKV-25_long23_30_3":[10325,2020],"OKV-28_long23_30_3":[10325,2020],"OKV-23_long23_31_3":[11155,1630],"OKV-24_long23_31_3":[11155,1630],"OKV-25_long23_31_3":[11155,1630],"OKV-28_long23_31_3":[11155,1630],"OKV-23_long23_32_3":[10915,1630],"OKV-24_long23_32_3":[10915,1630],"OKV-25_long23_32_3":[10915,2050],"OKV-28_long23_32_3":[10915,2050],"OKV-26_long23_34_3":[11027,1630],"OKV-26_long23_35_3":[10905,2050],"OKV-26_long23_36_3":[10515,2050],"OKV-26_long23_37_3":[12155,2050],"OKV-26_long23_38_3":[10692,1630],"OKV-26_long23_39_3":[12985,1630],"OKV-26_long23_40_3":[10197,1630],"OKV-26_long23_41_3":[9184,2050],"OKV-26_long23_42_3":[10135,1630],"OKV-26_long23_43_3":[10197,1630],"OKV-26_long23_44_3":[15245,1630],"OKV-26_long23_45_3":[11315,2050],"OKV-26_long23_46_3":[10575,2020],"OKV-34_long24_2_4":[10955,2050],"OKV-35_long24_2_4":[10955,1630],"OKV-36_long24_2_4":[10955,1630],"OKV-37_long24_2_4":[10955,1630],"OKV-38_long24_2_4":[10955,1630],"OKV-40_long24_2_4":[10955,1630],"OKV-42_long24_2_4":[10955,1630],"OKV-44_long24_2_4":[10955,1630],"OKV-34_long24_3_4":[11118,1630],"OKV-35_long24_3_4":[11118,1630],"OKV-36_long24_3_4":[11118,2050],"OKV-37_long24_3_4":[11118,2050],"OKV-38_long24_3_4":[11118,1630],"OKV-40_long24_3_4":[11118,2050],"OKV-42_long24_3_4":[11118,2050],"OKV-44_long24_3_4":[11118,1630],"OKV-34_long24_4_4":[8474,2020],"OKV-35_long24_4_4":[8474,2020],"OKV-36_long24_4_4":[8474,2020],"OKV-37_long24_4_4":[8474,2050],"OKV-38_long24_4_4":[8474,2050],"OKV-40_long24_4_4":[8474,2020],"OKV-42_long24_4_4":[8474,2020],"OKV-44_long24_4_4":[8474,2020],"OKV-34_long24_5_4":[11965,1630],"OKV-35_long24_5_4":[11965,1630],"OKV-36_long24_5_4":[11965,2050],"OKV-37_long24_5_4":[11965,1630],"OKV-38_long24_5_4":[11965,2050],"OKV-40_long24_5_4":[11965,1630],"OKV-42_long24_5_4":[11965,2050],"OKV-44_long24_5_4":[11965,1630],"OKV-34_long24_6_4":[9654,2050],"OKV-35_long24_6_4":[9654,1470],"OKV-36_long24_6_4":[9654,1470],"OKV-37_long24_6_4":[9654,1470],"OKV-38_long24_6_4":[9654,2050],"OKV-40_long24_6_4":[9654,1470],"OKV-42_long24_6_4":[9654,1470],"OKV-44_long24_6_4":[9654,2050],"OKV-34_long24_7_4":[10579,2050],"OKV-35_long24_7_4":[10579,1630],"OKV-36_long24_7_4":[10579,1630],"OKV-37_long24_7_4":[10579,1630],"OKV-38_long24_7_4":[10579,1630],"OKV-40_long24_7_4":[10579,1630],"OKV-42_long24_7_4":[10579,1630],"OKV-44_long24_7_4":[10579,1630],"OKV-34_long24_8_4":[11124,1630],"OKV-35_long24_8_4":[11124,2050],"OKV-36_long24_8_4":[11124,1630],"OKV-37_long24_8_4":[11124,2050],"OKV-38_long24_8_4":[11124,1630],"OKV-40_long24_8_4":[11124,1630],"OKV-42_long24_8_4":[11124,1630],"OKV-44_long24_8_4":[11124,1630],"OKV-34_long24_9_4":[10549,1630],"OKV-35_long24_9_4":[10549,2050],"OKV-36_long24_9_4":[10549,1630],"OKV-37_long24_9_4":[10549,2050],"OKV-38_long24_9_4":[10549,2050],"OKV-40_long24_9_4":[10549,1630],"OKV-42_long24_9_4":[10549,1630],"OKV-44_long24_9_4":[10549,1630],"OKV-34_long24_10_4":[9581,2050],"OKV-35_long24_10_4":[9581,2020],"OKV-36_long24_10_4":[9581,2020],"OKV-37_long24_10_4":[9581,2020],"OKV-38_long24_10_4":[9581,2020],"OKV-40_long24_10_4":[9581,2020],"OKV-42_long24_10_4":[9581,2020],"OKV-44_long24_10_4":[9581,2050],"OKV-34_long24_13_4":[9708,1470],"OKV-35_long24_13_4":[9708,2050],"OKV-36_long24_13_4":[9708,1470],"OKV-37_long24_13_4":[9708,2050],"OKV-38_long24_13_4":[9708,2050],"OKV-34_long24_14_4":[9892,1470],"OKV-35_long24_14_4":[9892,1470],"OKV-36_long24_14_4":[9892,2050],"OKV-37_long24_14_4":[9892,1470],"OKV-38_long24_14_4":[9892,1470],"OKV-34_long24_15_4":[10503,1630],"OKV-35_long24_15_4":[10503,1630],"OKV-36_long24_15_4":[10503,1630],"OKV-37_long24_15_4":[10503,1630],"OKV-38_long24_15_4":[10503,2050],"OKV-34_long24_17_4":[9699,2050],"OKV-35_long24_17_4":[9699,2050],"OKV-36_long24_17_4":[9699,1470],"OKV-37_long24_17_4":[9699,2050],"OKV-38_long24_17_4":[9699,2050],"OKV-34_long24_18_4":[9615,2050],"OKV-35_long24_18_4":[9615,1470],"OKV-36_long24_18_4":[9615,1470],"OKV-37_long24_18_4":[9615,1470],"OKV-38_long24_18_4":[9615,1470],"OKV-34_long24_19_4":[10175,1630],"OKV-35_long24_19_4":[10175,1630],"OKV-36_long24_19_4":[10175,1630],"OKV-37_long24_19_4":[10175,2050],"OKV-38_long24_19_4":[10175,1630],"OKV-34_long24_20_4":[10865,2020],"OKV-35_long24_20_4":[10865,2050],"OKV-36_long24_20_4":[10865,2020],"OKV-37_long24_20_4":[10865,2020],"OKV-38_long24_20_4":[10865,2020],"OKV-34_long24_22_4":[10715,2020],"OKV-35_long24_22_4":[10715,2020],"OKV-36_long24_22_4":[10715,2050],"OKV-34_long24_23_4":[11305,1630],"OKV-35_long24_23_4":[11305,1630],"OKV-36_long24_23_4":[11305,1630],"OKV-34_long24_24_4":[9887,1470],"OKV-35_long24_24_4":[9887,1470],"OKV-36_long24_24_4":[9887,1470],"OKV-34_long24_25_4":[9582,1470],"OKV-35_long24_25_4":[9582,2050],"OKV-36_long24_25_4":[9582,1470],"OKV-34_long24_26_4":[11085,1630],"OKV-35_long24_26_4":[11085,1630],"OKV-36_long24_26_4":[11085,1630],"OKV-34_long24_27_4":[10075,2050],"OKV-35_long24_27_4":[10075,2050],"OKV-36_long24_27_4":[10075,1630],"OKV-34_long24_28_4":[10196,2050],"OKV-35_long24_28_4":[10196,1630],"OKV-36_long24_28_4":[10196,2050],"OKV-40_long24_30_4":[9043,2020],"OKV-42_long24_30_4":[9043,2020],"OKV-44_long24_30_4":[9043,2020],"OKV-40_long24_31_4":[9853,1470],"OKV-42_long24_31_4":[9853,1470],"OKV-44_long24_31_4":[9853,1470],"OKV-40_long24_32_4":[10165,1630],"OKV-42_long24_32_4":[10165,2050],"OKV-44_long24_32_4":[10165,1630],"OKV-40_long24_33_4":[10195,1630],"OKV-42_long24_33_4":[10195,1630],"OKV-44_long24_33_4":[10195,2050],"OKV-40_long24_34_4":[10400,1630],"OKV-42_long24_34_4":[10400,1630],"OKV-44_long24_34_4":[10400,1630],"OKV-40_long24_35_4":[10539,1630],"OKV-42_long24_35_4":[10539,2050],"OKV-44_long24_35_4":[10539,1630],"OKV-40_long24_37_4":[10499,1630],"OKV-42_long24_37_4":[10499,1630],"OKV-44_long24_37_4":[10499,2050],"OKV-42_long24_40_4":[9815,2050],"OKV-44_long24_40_4":[9815,1470],"OKV-42_long24_41_4":[10742,1630],"OKV-44_long24_41_4":[10742,2050],"OKV-42_long24_42_4":[8715,1470],"OKV-44_long24_42_4":[8715,1470],"OKV-42_long24_43_4":[10010,2050],"OKV-44_long24_43_4":[10010,1630],"OKV-47_long25_2_5":[11114,1630],"OKV-48_long25_2_5":[11114,1630],"OKV-47_long25_3_5":[12965,2050],"OKV-48_long25_3_5":[12965,2050],"OKV-47_long25_4_5":[12005,1630],"OKV-48_long25_4_5":[12005,1630],"OKV-47_long25_5_5":[11117,2050],"OKV-48_long25_5_5":[11117,1630],"OKV-47_long25_6_5":[12925,1630],"OKV-48_long25_6_5":[12925,1630],"OKV-47_long25_7_5":[11445,2050],"OKV-48_long25_7_5":[11445,1630],"OKV-47_long25_8_5":[10314,2020],"OKV-48_long25_8_5":[10314,2020],"OKV-47_long25_9_5":[12445,1630],"OKV-48_long25_9_5":[12445,2050],"OKV-47_long25_10_5":[10325,2050],"OKV-48_long25_10_5":[10325,2020],"OKV-47_long25_11_5":[12095,1630],"OKV-48_long25_11_5":[12095,2050],"OKV-47_long25_12_5":[10061,1630],"OKV-48_long25_12_5":[10061,1630],"OKV-47_long25_13_5":[9581,1470],"OKV-48_long25_13_5":[9581,1470],"OKV-47_long25_14_5":[11581,2050],"OKV-48_long25_14_5":[11581,1630],"OKV-47_long25_15_5":[10745,1630],"OKV-48_long25_15_5":[10745,1630],"OKV-47_long25_16_5":[11349,1630],"OKV-48_long25_16_5":[11349,1630],"OKV-47_long25_18_5":[10202,1630],"OKV-48_long25_18_5":[10202,1630],"OKV-47_long25_19_5":[10565,2050],"OKV-48_long25_19_5":[10565,1630],"OKV-47_long25_21_5":[12295,2020],"OKV-47_long25_22_5":[9882,1470],"OKV-47_long25_23_5":[12401,2050],"OKV-47_long25_24_5":[11805,2020],"OKV-47_long25_25_5":[10905,1630],"OKV-47_long25_26_5":[11825,1630],"OKV-47_long25_27_5":[10265,2050],"OKV-47_long25_28_5":[10105,1630],"OKV-48_long25_30_5":[11685,2020],"OKV-48_long25_31_5":[12225,2050],"OKV-48_long25_32_5":[10125,2050],"OKV-48_long25_33_5":[11375,2050],"OKV-48_long25_34_5":[9819,1470],"OKV-48_long25_35_5":[12083,2050],"OKV-48_long25_36_5":[11567,1630],"OKV-48_long25_37_5":[10525,2050],"OKV-47_long25_39_5":[13563,2050],"OKV-48_long25_39_5":[13563,1630],"OKV-49_long25_39_5":[13563,1630],"OKV-47_long25_40_5":[11535,2020],"OKV-48_long25_40_5":[11535,2020],"OKV-49_long25_40_5":[11535,2020],"OKV-47_long25_42_5":[11425,1630],"OKV-48_long25_42_5":[11425,1630],"OKV-49_long25_42_5":[11425,2050],"OKV-47_long25_43_5":[12025,2050],"OKV-48_long25_43_5":[12025,1630],"OKV-49_long25_43_5":[12025,1630],"OKV-47_long25_44_5":[11505,1630],"OKV-48_long25_44_5":[11505,2050],"OKV-49_long25_44_5":[11505,1630],"OKV-49_long26_2_5":[10566,1630],"OKV-49_long26_3_5":[10503,1630],"OKV-49_long26_4_5":[11145,2050],"OKV-49_long26_5_5":[11225,2050],"OKV-49_long26_7_5":[13115,1630],"OKV-49_long26_8_5":[10630,1630],"OKV-49_long26_9_5":[11654,2050],"OKV-49_long26_10_5":[11665,1630],"OKV-49_long26_11_5":[11935,1630],"OKV-49_long26_13_5":[10895,1630],"OKV-49_long26_14_5":[10625,2050],"OKV-49_long26_15_5":[12675,2050],"OKV-49_long26_16_5":[12719,1630],"OKV-49_long26_17_5":[11645,1630],"OKV-49_long26_18_5":[9184,1470],"OKV-49_long26_19_5":[11385,1630],"OKV-49_long26_20_5":[8967,1470],"OKV-49_long26_21_5":[10806,1630],"OKV-49_long26_23_5":[9107,2050],"OKV-49_long26_24_5":[9607,1470],"OKV-49_long26_25_5":[10809,1630],"OKV-54_long26_27_6":[11275,1630],"OKV-54_long26_28_6":[11585,1630],"OKV-54_long26_29_6":[11575,1630],"OKV-54_long26_30_6":[10414,2050],"OKV-54_long26_31_6":[10985,2020],"OKV-54_long26_32_6":[10595,1630],"OKV-54_long26_33_6":[11495,1630],"OKV-54_long26_35_6":[11055,2020],"OKV-54_long26_36_6":[10183,1630],"OKV-54_long26_37_6":[10011,2050],"OKV-54_long26_38_6":[11345,1630],"OKV-54_long26_39_6":[11735,1630],"OKV-54_long26_40_6":[11765,2050],"OKV-54_long26_41_6":[10225,1630],"OKV-54_long26_42_6":[9951,2050],"OKV-54_long26_43_6":[10506,1630],"OKV-54_long26_44_6":[10839,2050],"OKV-54_long26_45_6":[11505,2050],"OKV-54_long26_46_6":[10503,1630],"OKV-54_long26_47_6":[10965,2050],"OKV-54_long26_48_6":[10155,2050],"OKV-54_long26_49_6":[10625,1630],"OKV-54_long26_50_6":[13454,1630],"OKV-54_long26_51_6":[9625,1470],"OKV-54_long26_52_6":[12265,2050],"OKV-54_long26_53_6":[16858,1630],"OKV-54_long26_54_6":[9662,2050],"OKV-54_long26_55_6":[10215,1630],"OKV-54_long26_56_6":[10495,1630],"OKV-54_long26_57_6":[9715,1470],"OKV-05_long27_2_1":[9042,1470],"OKV-05_long27_3_1":[10325,2020],"OKV-05_long27_4_1":[11095,1630],"OKV-05_long27_5_1":[10504,2050],"OKV-05_long27_6_1":[11119,1630],"OKV-05_long27_7_1":[9692,1470],"OKV-05_long27_8_1":[9883,1470],"OKV-06_long27_10_1":[10502,2050],"OKV-06_long27_11_1":[10808,2020],"OKV-06_long27_12_1":[9274,2050],"OKV-06_long27_13_1":[10865,1630],"OKV-06_long27_14_1":[9004,2050],"OKV-06_long27_15_1":[11285,2020],"OKV-06_long27_16_1":[11017,1630],"OKV-06_long27_17_1":[9184,1470],"OKV-06_long27_18_1":[8281,1470],"OKV-07_long27_20_1":[9274,1470],"OKV-07_long27_21_1":[9887,1470],"OKV-07_long27_22_1":[10375,1630],"OKV-07_long27_23_1":[8780,1470],"OKV-07_long27_24_1":[10485,1630],"OKV-07_long27_25_1":[10605,1630],"OKV-07_long27_26_1":[9583,1470],"OKV-07_long27_27_1":[9635,1470],"OKV-10_long27_29_1":[11385,2050],"OKV-10_long27_30_1":[9925,1470],"OKV-10_long27_31_1":[8995,2050],"OKV-10_long27_32_1":[9654,2020],"OKV-10_long27_33_1":[8705,1470],"OKV-10_long27_34_1":[11105,1630],"OKV-10_long27_35_1":[10501,1630],"OKV-11_long27_38_1":[10494,1630],"OKV-11_long27_39_1":[8750,1470],"OKV-11_long27_40_1":[10816,2050],"OKV-11_long27_41_1":[10395,2050],"OKV-11_long27_42_1":[9723,1470],"OKV-11_long27_43_1":[9024,2050],"OKV-11_long27_44_1":[11930,2050],"OKV-11_long27_45_1":[10187,2050],"OKV-08_long28_2_1":[10769,2020],"OKV-09_long28_2_1":[10769,2050],"OKV-08_long28_3_1":[10812,1630],"OKV-09_long28_3_1":[10812,1630],"OKV-08_long28_4_1":[9814,2050],"OKV-09_long28_4_1":[9814,1470],"OKV-08_long28_5_1":[10411,1630],"OKV-09_long28_5_1":[10411,1630],"OKV-08_long28_6_1":[10945,1630],"OKV-09_long28_6_1":[10945,1630],"OKV-08_long28_7_1":[9328,1470],"OKV-09_long28_7_1":[9328,1470],"OKV-08_long28_8_1":[10197,2050],"OKV-09_long28_8_1":[10197,1630],"OKV-08_long28_9_1":[9235,2050],"OKV-09_long28_9_1":[9235,2050],"OKV-08_long28_10_1":[11365,1630],"OKV-09_long28_10_1":[11365,1630],"OKV-08_long28_11_1":[10255,2050],"OKV-09_long28_11_1":[10255,2020],"OKV-08_long28_13_1":[10065,1630],"OKV-08_long28_14_1":[8587,1470],"OKV-08_long28_16_1":[12285,2050],"OKV-08_long28_17_1":[11117,2020],"OKV-08_long28_18_1":[10499,1630],"OKV-08_long28_19_1":[10185,1630],"OKV-08_long28_20_1":[9580,1470],"OKV-08_long28_22_1":[11311,2050],"OKV-08_long28_24_1":[9995,1470],"OKV-08_long28_25_1":[10773,1630],"OKV-08_long28_26_1":[10030,1630],"OKV-09_long28_28_1":[11355,2050],"OKV-09_long28_29_1":[9582,1470],"OKV-09_long28_30_1":[10385,1630],"OKV-09_long28_31_1":[10198,2050],"OKV-09_long28_32_1":[10798,1630],"OKV-09_long28_33_1":[10685,1630],"OKV-09_long28_34_1":[13285,1630],"OKV-09_long28_35_1":[13815,1630],"OKV-09_long28_36_1":[9242,2050],"OKV-09_long28_38_1":[9651,2050],"OKV-09_long28_39_1":[9890,2020],"OKV-09_long28_40_1":[9502,1470],"OKV-09_long28_41_1":[10300,1630],"OKV-15_long29_2_2":[13866,2050],"OKV-15_long29_3_2":[10045,2050],"OKV-15_long29_4_2":[14040,2050],"OKV-15_long29_5_2":[12310,1630],"OKV-15_long29_6_2":[9589,1470],"OKV-15_long29_7_2":[12878,1630],"OKV-15_long29_8_2":[10405,1630],"OKV-15_long29_9_2":[12694,1630],"OKV-16_long29_11_2":[11645,2020],"OKV-16_long29_12_2":[12305,1630],"OKV-16_long29_13_2":[9270,1470],"OKV-16_long29_14_2":[12890,1630],"OKV-16_long29_15_2":[12642,1630],"OKV-16_long29_16_2":[11315,1630],"OKV-16_long29_17_2":[13031,2020],"OKV-16_long29_18_2":[12464,2050],"OKV-17_long29_20_2":[9845,1470],"OKV-17_long29_21_2":[11765,1630],"OKV-17_long29_22_2":[10375,1630],"OKV-17_long29_23_2":[11295,1630],"OKV-17_long29_24_2":[11725,1630],"OKV-17_long29_25_2":[12125,1630],"OKV-17_long29_26_2":[11123,1630],"OKV-17_long29_27_2":[10812,2050],"OKV-18_long29_29_2":[12392,2050],"OKV-18_long29_30_2":[12359,1630],"OKV-18_long29_31_2":[11351,1630],"OKV-18_long29_32_2":[12585,1630],"OKV-18_long29_33_2":[13452,1630],"OKV-18_long29_34_2":[10435,2050],"OKV-19_long29_36_2":[10645,2020],"OKV-19_long29_37_2":[11119,1630],"OKV-19_long29_38_2":[12699,2050],"OKV-19_long29_39_2":[11475,1630],"OKV-19_long29_40_2":[10505,2020],"OKV-19_long29_41_2":[11615,1630],"OKV-20_long29_43_2":[11315,1630],"OKV-20_long29_44_2":[11745,1630],"OKV-20_long29_45_2":[10501,1630],"OKV-20_long29_46_2":[10445,2050],"OKV-20_long29_47_2":[11625,1630],"OKV-20_long29_48_2":[11695,1630],"OKV-22_long29_50_2":[14314,1630],"OKV-22_long29_51_2":[10515,1630],"OKV-22_long29_52_2":[11515,1630],"OKV-22_long29_53_2":[14820,1630],"OKV-22_long29_55_2":[10645,1630],"OKV-22_long29_56_2":[10765,1630],"OKV-22_long29_57_2":[12776,2050],"OKV-22_long29_58_2":[10665,1630],"OKV-22_long29_59_2":[10514,1630],"OKV-22_long29_60_2":[11185,1630],"OKV-22_long29_61_2":[10817,2050],"OKV-22_long29_62_2":[14280,2020],"OKV-22_long29_63_2":[12392,1630],"OKV-23_long30_2_3":[10235,1630],"OKV-23_long30_3_3":[10503,2050],"OKV-23_long30_4_3":[9729,1470],"OKV-23_long30_5_3":[10395,2050],"OKV-23_long30_6_3":[10935,1630],"OKV-24_long30_8_3":[10975,1630],"OKV-24_long30_9_3":[10095,1630],"OKV-24_long30_10_3":[13175,2020],"OKV-24_long30_11_3":[12495,1630],"OKV-24_long30_12_3":[10285,1630],"OKV-25_long30_14_3":[10145,1630],"OKV-25_long30_15_3":[10175,1630],"OKV-25_long30_16_3":[13195,2050],"OKV-25_long30_17_3":[10785,1630],"OKV-25_long30_18_3":[10547,1630],"OKV-27_long30_20_3":[9855,2050],"OKV-27_long30_21_3":[11175,2020],"OKV-27_long30_22_3":[11745,2050],"OKV-27_long30_23_3":[10565,1630],"OKV-27_long30_24_3":[11075,1630],"OKV-27_long30_25_3":[9718,1470],"OKV-27_long30_26_3":[10810,2050],"OKV-28_long30_28_3":[10215,1630],"OKV-28_long30_29_3":[11545,2050],"OKV-28_long30_30_3":[10045,1630],"OKV-28_long30_31_3":[10805,1630],"OKV-28_long30_32_3":[12645,1630],"OKV-31_long30_34_3":[13185,1630],"OKV-31_long30_35_3":[11715,2050],"OKV-31_long30_36_3":[10042,2020],"OKV-31_long30_37_3":[10755,1630],"OKV-31_long30_38_3":[13095,1630],"OKV-31_long30_39_3":[10685,1630],"OKV-31_long30_40_3":[10415,2050],"OKV-33_long30_42_3":[10725,2050],"OKV-33_long30_43_3":[9014,2050],"OKV-33_long30_44_3":[10275,2050],"OKV-33_long30_45_3":[12345,1630],"OKV-33_long30_46_3":[10595,1630],"OKV-33_long30_47_3":[9522,1470],"OKV-33_long30_48_3":[10745,2020],"OKV-34_long31_2_4":[9579,2020],"OKV-35_long31_2_4":[9579,2020],"OKV-34_long31_3_4":[9887,1470],"OKV-35_long31_3_4":[9887,2050],"OKV-34_long31_8_4":[9886,1470],"OKV-34_long31_9_4":[9582,2050],"OKV-34_long31_10_4":[9270,1470],"OKV-34_long31_11_4":[10321,1630],"OKV-35_long31_13_4":[10565,2050],"OKV-35_long31_14_4":[10949,1630],"OKV-35_long31_15_4":[11415,1630],"OKV-35_long31_16_4":[11665,2050],"OKV-36_long31_18_4":[9582,2050],"OKV-36_long31_19_4":[9585,1470],"OKV-36_long31_20_4":[10197,1630],"OKV-36_long31_21_4":[10515,1630],"OKV-36_long31_22_4":[11425,1630],"OKV-36_long31_24_4":[8678,2050],"OKV-36_long31_25_4":[10582,2050],"OKV-37_long31_27_4":[10989,2020],"OKV-37_long31_28_4":[10525,2050],"OKV-37_long31_30_4":[11195,1630],"OKV-37_long31_31_4":[10185,2050],"OKV-37_long31_33_4":[10501,1630],"OKV-37_long31_34_4":[11025,1630],"OKV-37_long31_35_4":[9124,2050],"OKV-37_long31_36_4":[11121,1630],"OKV-37_long31_37_4":[10670,1630],"OKV-38_long31_39_4":[10095,1630],"OKV-38_long31_40_4":[9655,2050],"OKV-38_long31_41_4":[10504,2020],"OKV-38_long31_42_4":[11788,1630],"OKV-38_long31_44_4":[9889,2050],"OKV-38_long31_45_4":[10800,1630],"OKV-38_long31_46_4":[8967,2050],"OKV-38_long31_48_4":[8945,1470],"OKV-38_long31_49_4":[10175,2050],"OKV-40_long31_51_4":[10755,2050],"OKV-40_long31_52_4":[10085,2020],"OKV-40_long31_53_4":[9623,2050],"OKV-40_long31_54_4":[10502,1630],"OKV-40_long31_55_4":[8645,1470],"OKV-40_long31_56_4":[9896,2050],"OKV-40_long31_57_4":[9615,1470],"OKV-40_long31_58_4":[10005,2050],"OKV-40_long31_59_4":[10185,2050],"OKV-40_long31_60_4":[10405,2050],"OKV-40_long31_62_4":[11295,1630],"OKV-40_long31_63_4":[9825,1470],"OKV-40_long31_64_4":[10157,1630],"OKV-42_long31_66_4":[9973,1470],"OKV-42_long31_67_4":[9582,2050],"OKV-42_long31_68_4":[9195,2050],"OKV-42_long31_69_4":[10655,1630],"OKV-42_long31_70_4":[9455,1470],"OKV-42_long31_71_4":[10778,2020],"OKV-42_long31_72_4":[9270,1470],"OKV-42_long31_73_4":[10192,1630],"OKV-44_long31_75_4":[9885,1470],"OKV-44_long31_76_4":[10693,2050],"OKV-44_long31_77_4":[10015,1630],"OKV-44_long31_78_4":[11205,2020],"OKV-44_long31_79_4":[9920,2050],"OKV-44_long31_80_4":[10189,1630],"OKV-44_long31_81_4":[11125,1630],"OKV-44_long31_82_4":[11555,1630],"OKV-05_long32_2_1":[11438,2050],"OKV-06_long32_2_1":[11438,2050],"OKV-07_long32_2_1":[11438,2020],"OKV-08_long32_2_1":[11438,2020],"OKV-09_long32_2_1":[11438,2050],"OKV-10_long32_2_1":[11438,2020],"OKV-11_long32_2_1":[11438,2020],"OKV-05_long32_3_1":[11120,2050],"OKV-06_long32_3_1":[11120,1630],"OKV-07_long32_3_1":[11120,1630],"OKV-08_long32_3_1":[11120,1630],"OKV-09_long32_3_1":[11120,1630],"OKV-10_long32_3_1":[11120,2050],"OKV-11_long32_3_1":[11120,1630],"OKV-05_long32_4_1":[11731,2050],"OKV-06_long32_4_1":[11731,1630],"OKV-07_long32_4_1":[11731,1630],"OKV-08_long32_4_1":[11731,1630],"OKV-09_long32_4_1":[11731,2050],"OKV-10_long32_4_1":[11731,1630],"OKV-11_long32_4_1":[11731,1630],"OKV-05_long32_5_1":[10945,1630],"OKV-06_long32_5_1":[10945,1630],"OKV-07_long32_5_1":[10945,1630],"OKV-08_long32_5_1":[10945,1630],"OKV-09_long32_5_1":[10945,1630],"OKV-10_long32_5_1":[10945,1630],"OKV-11_long32_5_1":[10945,1630],"OKV-05_long32_6_1":[10139,1630],"OKV-06_long32_6_1":[10139,1630],"OKV-07_long32_6_1":[10139,2050],"OKV-08_long32_6_1":[10139,1630],"OKV-09_long32_6_1":[10139,2050],"OKV-10_long32_6_1":[10139,2050],"OKV-11_long32_6_1":[10139,1630],"OKV-05_long32_8_1":[10502,2050],"OKV-06_long32_8_1":[10502,2050],"OKV-07_long32_8_1":[10502,1630],"OKV-08_long32_8_1":[10502,1630],"OKV-09_long32_8_1":[10502,1630],"OKV-10_long32_8_1":[10502,1630],"OKV-11_long32_8_1":[10502,1630],"OKV-05_long32_9_1":[11064,1630],"OKV-06_long32_9_1":[11064,1630],"OKV-07_long32_9_1":[11064,1630],"OKV-08_long32_9_1":[11064,2050],"OKV-09_long32_9_1":[11064,2050],"OKV-10_long32_9_1":[11064,2050],"OKV-11_long32_9_1":[11064,1630],"OKV-05_long32_11_1":[9755,1470],"OKV-06_long32_11_1":[9755,1470],"OKV-07_long32_11_1":[9755,1470],"OKV-10_long32_11_1":[9755,1470],"OKV-11_long32_11_1":[9755,2050],"OKV-05_long32_12_1":[12305,1630],"OKV-06_long32_12_1":[12305,1630],"OKV-07_long32_12_1":[12305,1630],"OKV-10_long32_12_1":[12305,2050],"OKV-11_long32_12_1":[12305,2050],"OKV-05_long32_13_1":[10885,1630],"OKV-06_long32_13_1":[10885,1630],"OKV-07_long32_13_1":[10885,1630],"OKV-10_long32_13_1":[10885,1630],"OKV-11_long32_13_1":[10885,1630],"OKV-06_long32_15_1":[10489,1630],"OKV-07_long32_15_1":[10489,1630],"OKV-11_long32_15_1":[10489,1630],"OKV-06_long32_16_1":[10031,1630],"OKV-07_long32_16_1":[10031,1630],"OKV-11_long32_16_1":[10031,2050],"OKV-06_long32_17_1":[9924,2020],"OKV-07_long32_17_1":[9924,2020],"OKV-11_long32_17_1":[9924,2020],"OKV-06_long32_18_1":[10625,2050],"OKV-07_long32_18_1":[10625,2050],"OKV-11_long32_18_1":[10625,1630],"OKV-07_long32_20_1":[9302,2050],"OKV-11_long32_20_1":[9302,1470],"OKV-07_long32_21_1":[11085,1630],"OKV-11_long32_21_1":[11085,1630],"OKV-15_long32_23_2":[11465,2050],"OKV-16_long32_23_2":[11465,1630],"OKV-17_long32_23_2":[11465,1630],"OKV-18_long32_23_2":[11465,1630],"OKV-19_long32_23_2":[11465,1630],"OKV-20_long32_23_2":[11465,2050],"OKV-22_long32_23_2":[11465,1630],"OKV-15_long32_24_2":[12440,1630],"OKV-16_long32_24_2":[12440,1630],"OKV-17_long32_24_2":[12440,2050],"OKV-18_long32_24_2":[12440,2050],"OKV-19_long32_24_2":[12440,1630],"OKV-20_long32_24_2":[12440,2050],"OKV-22_long32_24_2":[12440,1630],"OKV-15_long32_25_2":[9895,2050],"OKV-16_long32_25_2":[9895,1470],"OKV-17_long32_25_2":[9895,1470],"OKV-18_long32_25_2":[9895,1470],"OKV-19_long32_25_2":[9895,2050],"OKV-20_long32_25_2":[9895,1470],"OKV-22_long32_25_2":[9895,1470],"OKV-15_long32_26_2":[11865,2050],"OKV-16_long32_26_2":[11865,2050],"OKV-17_long32_26_2":[11865,1630],"OKV-18_long32_26_2":[11865,2050],"OKV-19_long32_26_2":[11865,2050],"OKV-20_long32_26_2":[11865,1630],"OKV-22_long32_26_2":[11865,2050],"OKV-15_long32_27_2":[11545,1630],"OKV-16_long32_27_2":[11545,2050],"OKV-17_long32_27_2":[11545,1630],"OKV-18_long32_27_2":[11545,2050],"OKV-19_long32_27_2":[11545,1630],"OKV-20_long32_27_2":[11545,1630],"OKV-22_long32_27_2":[11545,1630],"OKV-17_long32_29_2":[10690,1630],"OKV-22_long32_29_2":[10690,1630],"OKV-17_long32_30_2":[10895,2050],"OKV-22_long32_30_2":[10895,2050],"OKV-17_long32_31_2":[12513,2020],"OKV-22_long32_31_2":[12513,2050],"OKV-26_long32_33_3":[11835,2020],"OKV-26_long32_34_3":[12165,1630],"OKV-26_long32_35_3":[10525,2050],"OKV-26_long32_36_3":[11645,2050],"OKV-26_long32_37_3":[11685,1630],"OKV-26_long32_38_3":[11065,1630],"OKV-26_long32_39_3":[9795,1470],"OKV-26_long32_40_3":[10125,2050],"OKV-34_long33_2_4":[11733,1630],"OKV-35_long33_2_4":[11733,1630],"OKV-36_long33_2_4":[11733,1630],"OKV-37_long33_2_4":[11733,2050],"OKV-38_long33_2_4":[11733,1630],"OKV-40_long33_2_4":[11733,1630],"OKV-42_long33_2_4":[11733,1630],"OKV-44_long33_2_4":[11733,2050],"OKV-34_long33_3_4":[10762,1630],"OKV-35_long33_3_4":[10762,1630],"OKV-36_long33_3_4":[10762,2050],"OKV-37_long33_3_4":[10762,1630],"OKV-38_long33_3_4":[10762,1630],"OKV-40_long33_3_4":[10762,1630],"OKV-42_long33_3_4":[10762,2050],"OKV-44_long33_3_4":[10762,2050],"OKV-34_long33_4_4":[9270,2020],"OKV-35_long33_4_4":[9270,2020],"OKV-36_long33_4_4":[9270,2020],"OKV-37_long33_4_4":[9270,2020],"OKV-38_long33_4_4":[9270,2020],"OKV-40_long33_4_4":[9270,2020],"OKV-42_long33_4_4":[9270,2020],"OKV-44_long33_4_4":[9270,2020],"OKV-34_long33_5_4":[10504,1630],"OKV-35_long33_5_4":[10504,1630],"OKV-36_long33_5_4":[10504,2050],"OKV-37_long33_5_4":[10504,2050],"OKV-38_long33_5_4":[10504,1630],"OKV-40_long33_5_4":[10504,2050],"OKV-42_long33_5_4":[10504,2050],"OKV-44_long33_5_4":[10504,1630],"OKV-34_long33_6_4":[9951,1470],"OKV-35_long33_6_4":[9951,1470],"OKV-36_long33_6_4":[9951,1470],"OKV-37_long33_6_4":[9951,1470],"OKV-38_long33_6_4":[9951,1470],"OKV-40_long33_6_4":[9951,2050],"OKV-42_long33_6_4":[9951,1470],"OKV-44_long33_6_4":[9951,1470],"OKV-34_long33_7_4":[9902,2050],"OKV-35_long33_7_4":[9902,1470],"OKV-36_long33_7_4":[9902,1470],"OKV-37_long33_7_4":[9902,1470],"OKV-38_long33_7_4":[9902,1470],"OKV-40_long33_7_4":[9902,2050],"OKV-42_long33_7_4":[9902,1470],"OKV-44_long33_7_4":[9902,1470],"OKV-34_long33_8_4":[11655,1630],"OKV-35_long33_8_4":[11655,1630],"OKV-36_long33_8_4":[11655,2050],"OKV-37_long33_8_4":[11655,1630],"OKV-38_long33_8_4":[11655,1630],"OKV-40_long33_8_4":[11655,2050],"OKV-42_long33_8_4":[11655,1630],"OKV-44_long33_8_4":[11655,2050],"OKV-34_long33_9_4":[9845,2020],"OKV-35_long33_9_4":[9845,2020],"OKV-36_long33_9_4":[9845,2020],"OKV-37_long33_9_4":[9845,2020],"OKV-38_long33_9_4":[9845,2020],"OKV-40_long33_9_4":[9845,2050],"OKV-42_long33_9_4":[9845,2050],"OKV-44_long33_9_4":[9845,2020],"OKV-37_long33_11_4":[10938,2050],"OKV-38_long33_11_4":[10938,2020],"OKV-37_long33_12_4":[10757,1630],"OKV-38_long33_12_4":[10757,1630],"OKV-37_long33_13_4":[11096,1630],"OKV-38_long33_13_4":[11096,1630],"OKV-37_long33_16_4":[9724,1470],"OKV-37_long33_17_4":[9668,1470],"OKV-38_long33_20_4":[10892,1630],"OKV-42_long33_23_4":[10502,1630],"OKV-44_long33_23_4":[10502,2050],"OKV-47_long33_25_5":[10973,1630],"OKV-48_long33_25_5":[10973,1630],"OKV-47_long33_26_5":[12569,1630],"OKV-48_long33_26_5":[12569,1630],"OKV-47_long33_27_5":[11124,1630],"OKV-48_long33_27_5":[11124,1630],"OKV-47_long33_28_5":[10816,2050],"OKV-48_long33_28_5":[10816,1630],"OKV-49_long33_30_5":[12615,1630],"OKV-49_long33_31_5":[11265,2050],"OKV-49_long33_32_5":[9195,1470],"OKV-49_long33_33_5":[12454,2050],"OKV-49_long33_34_5":[10094,1630],"OKV-49_long33_35_5":[11815,1630],"OKV-49_long33_36_5":[11615,2050],"OKV-49_long33_37_5":[11051,1630],"OKV-54_long33_39_6":[11126,1630],"OKV-54_long33_40_6":[12355,1630],"OKV-54_long33_41_6":[12635,2050],"OKV-54_long33_42_6":[12405,1630],"OKV-39_long34_2_4":[10851,1630],"OKV-39_long34_3_4":[10254,2050],"OKV-39_long34_4_4":[10305,2050],"OKV-39_long34_5_4":[10069,1630],"OKV-39_long34_6_4":[11255,1630],"OKV-39_long34_8_4":[11735,1630],"OKV-39_long34_9_4":[9579,1470],"OKV-52_long34_12_5":[14906,1630],"OKV-52_long34_13_5":[10985,1630],"OKV-52_long34_14_5":[10435,1630],"OKV-52_long34_15_5":[12855,1630],"OKV-52_long34_16_5":[10945,1630],"OKV-53_long34_18_6":[12435,1630],"OKV-53_long34_19_6":[11155,1630],"OKV-53_long34_20_6":[13633,1630],"OKV-53_long34_21_6":[11715,1630],"OKV-53_long34_22_6":[12115,1630],"OKV-47_long34_25_5":[12265,1630],"OKV-48_long34_25_5":[12265,2050],"OKV-47_long34_26_5":[11575,1630],"OKV-48_long34_26_5":[11575,1630],"OKV-49_long34_28_5":[11120,1630],"OKV-49_long34_29_5":[12325,2050]};
 const key=id=>'desk.v67.post.'+id;
 const make=id=>({id,desk:id<4?'A':'B',pick:'',next:'',code:'',saved:null,offer:null,busy:false,previous:0,clock:null});
 const posts=Array.from({length:6},(_,i)=>make(i+1));
 const groups=['A','B'].map(key=>({key,posts:posts.filter(p=>p.desk===key)}));
 const at=id=>posts[id-1],pad=id=>String(id).padStart(2,'0');
 const part=(t,k)=>$('dt-'+k+'-'+t.id);
 const esc=escapeHtml,desc=p=>p?L(p.productName,p.shortFr||p.productNameLocal||p.productName):'';
 const active=t=>ensurePlayer(t.id).playing;
 const selected=t=>byCode(t.pick)||byCode(t.code);
 const short=p=>units[p.code]<240;
 const title=t=>L('机位 ','Poste ')+pad(t.id);
 let visible=false;
 function text(el,value){if(el&&el.textContent!==String(value))el.textContent=value;}
 const roleCache=new WeakMap();
 // The manifest is kept intact for integrity checks and future Paris days.
 // Only unlocked lines ever enter the table queues or the six-post view.
 const material=new WeakMap();
 function install(prod,day) {
   const full=material.get(prod);
   prod.day=day;
   prod.takes=full.filter(c=>c.open<=day);
   const groups=new Map();
   let duration=0;
   for(const c of prod.takes){
    if(!groups.has(c.group))groups.set(c.group,{id:c.group,open:c.open,intro:c.intro,avoid:c.avoid,theme:c.theme,rows:[]});
    groups.get(c.group).rows.push(c);
    timing[c.id]=[c.voiceMs,c.gapMs];
    duration+=c.voiceMs+c.gapMs;
   }
   const ids=prod.takes.map(c=>c.id);
   roleIndex[prod.code]=[ids,ids,ids];
   units[prod.code]=Math.ceil(duration/1000);
   roleCache.set(prod,{groups:[...groups.values()],schedules:new Map()});
 }
 function activate(catalog){
   cueMemo.clear();
   const day=SampleRoom.day();
   return catalog.map(src=>{
    if(!src.studio)return src;
    const prod={...src};
    material.set(prod,src.takes);install(prod,day);
    return prod;
   });
 }
 function scheduleRows(prod,id,round) {
   const {groups,schedules}=roleCache.get(prod);
   const key=id+':'+(round===1?'opening':'next');
   let known=schedules.get(key);
   if(known?.round===round)return known.rows;
   const active=players.get(id)?.programmes?.get(prod.code);
   const prior=round>1?(active||resumeCue(id,prod.code)):null;
   const history=prior?.round===round-1?[...(prior.trail||[])]:[];
   // The next line is shown while the final topic may still be playing.
   if(active?.round===round-1&&active.pending?.length){
     for(const c of active.pending)if(history.at(-1)!==c.group)history.push(c.group);
   }
   const rows=SampleRoom.plan({sku:Number(prod.code.slice(-2)),groups},prod.day,id,round,history).flatMap(g=>g.rows);
   schedules.set(key,{round,rows});return rows;
 }
 // Complete the sentence and its topic, then insert the newly available chapter.
 function addUnheard(rows,fresh){
   if(!rows.length||!fresh.length)return rows;
   const split=list=>{
    const blocks=[];
    for(const r of list){
      if(blocks.at(-1)?.[0].group!==r.group)blocks.push([]);
      blocks.at(-1).push(r);
    }
    return blocks;
   };
   const rest=split(rows),add=split(fresh),n=rest.length;
   add.forEach((block,i)=>rest.splice(1+i+Math.floor(i*n/add.length),0,block));
   return rest.flat();
 }
 function advanceCue(c,prod,lane=1){
   if(!prod?.studio||!c||c.series!==prod.seriesId)return;
   if(c.day>=prod.day&&c.revision===75&&c.size===prod.takes.length)return;
   const prop=Array.isArray(c.left)?'left':'remaining';
   if(c[prop]?.length){
    const pool=new Map(prod.takes.map(r=>[r.id,r]));
    const rest=c[prop].map(k=>pool.get(k));
    if(rest.every(Boolean)){
     const already=new Set(c[prop]);
     const played=new Set(c.trail||[]);
     const fresh=scheduleRows(prod,lane,1).filter(r=>{
       if(already.has(r.id))return false;
       if(r.open>(c.day||0))return true;
       const topic=Number(r.id.split('_atelier_')[1]?.split('_')[0]);
       // A new release may arrive after local midnight while a bookmark
       // already carries today's date. Never replay a partly heard topic.
       if(topic>=20000&&c.revision===75&&c.size<prod.takes.length&&r.open===c.day)
         return !played.has(r.group);
       return topic>18000&&topic<20000&&(c.revision||73)<(topic<18100?74:75);
     });
     c[prop]=addUnheard(rest,fresh).map(r=>r.id);
     c.at=prod.takes.length-c[prop].length;
    }
   }else c.at=prod.takes.length;
   c.day=prod.day;c.revision=75;c.size=prod.takes.length;
 }
 function newDay(){
   const day=SampleRoom.day();
   for(const prod of appState.catalog){
    if(!prod.studio||day<=prod.day)continue;
    const before=prod.day;
    install(prod,day);
    const fresh=prod.takes.filter(c=>c.open>before);
    for(const t of posts){
      const orderedFresh=fresh.length>4?scheduleRows(prod,t.id,1).filter(c=>c.open>before):fresh;
     const st=players.get(t.id)?.programmes?.get(prod.code);
     if(st?.pending.length&&fresh.length){
        st.pending=addUnheard(st.pending,orderedFresh);
      st.reordered=true;
     }
     const saved=t.trip?.cue;
     if(fresh.length&&saved?.code===prod.code&&saved.left?.length){
      const pool=new Map(prod.takes.map(r=>[r.id,r]));
      const rest=saved.left.map(k=>pool.get(k));
        if(rest.every(Boolean)){saved.left=addUnheard(rest,orderedFresh).map(c=>c.id);saved.day=day;saved.size=prod.takes.length;}
     }
    }
   }
   cueMemo.clear();
   if(visible){updateCache();render();}
 }

 const byRole=(prod,id)=>{
  if(!prod)return [];
  if(prod.studio)return scheduleRows(prod,id,1);
  if(!roleCache.has(prod))roleCache.set(prod,new Map());
  const memo=roleCache.get(prod);if(memo.has(id))return memo.get(id);
  const shiftBy=Math.max(0,defaults.indexOf(prod?.code));
  const indices=roleIndex[prod?.code]?.[(id+5-shiftBy)%3]||[];
  const clips=new Map(prod.takes.map(t=>[t.id,t]));
  const ready=indices.map(key=>clips.get(key)).filter(x=>x?.audioUrl&&x.audioStatus==='matched'&&!x.audioStaleForUpdatedText);
  memo.set(id,ready);return ready;
 };
 const inTable=id=>visible&&!!at(id).code;
 const taking=id=>visible&&at(id).offer?.stage==='draining';
 const eligible=prod=>!!prod&&valid(prod.code)&&roleIndex[prod.code]?.length===3&&[1,2,3].every(id=>byRole(prod,id).length>=2);
 const cursorKey=(id,code)=>'desk.v67.cue.'+id+'.'+code;
 const cueMemo=new Map();
 function resumeCue(id,code){
  const storageKey=cursorKey(id,code);
  if(!cueMemo.has(storageKey)){
   const c=read(storageKey,null);
   if(c&&c.series===byCode(code)?.seriesId)advanceCue(c,byCode(code),id);
   cueMemo.set(storageKey,c&&c.series&&c.series===byCode(code)?.seriesId&&Number.isInteger(c.round)&&c.round>=1&&Number.isInteger(c.at)&&c.at>0?c:null);
  }
  return cueMemo.get(storageKey);
 }
 function remember(p,prod,plan,played){
  if(prod.studio&&played?.group){
   const history=plan.trail??=[];
   if(history.at(-1)!==played.group)history.push(played.group);
   if(history.length>roleCache.get(prod).groups.length)history.shift();
  }
  const rows=byRole(prod,p.id);
  if(!rows.length||!plan.round||OKAudio.status(p.id).simulation)return;
  const point={series:prod.seriesId,time:Date.now(),round:plan.round,at:rows.length-plan.pending.length};
  if(prod.studio)Object.assign(point,{revision:75,day:prod.day,size:prod.takes.length,trail:plan.trail});
  if((plan.reordered||prod.studio)&&plan.pending.length)point.remaining=plan.pending.map(c=>c.id);
  const t=at(p.id);
  if(t.trip&&t.pick===prod.code){
   t.trip.cue={code:prod.code,series:prod.seriesId,day:prod.day,revision:75,size:prod.takes.length,trail:plan.trail,round:plan.round,left:plan.pending.map(c=>c.id)};
   snapshot(deskOf(t));
  }
  const k=cursorKey(p.id,prod.code);
  cueMemo.set(k,point);
  try{write(k,point);}catch{}
 }
 function ordered(prod,id,round){
  if(prod.studio)return scheduleRows(prod,id,round);
  const rows=byRole(prod,id);
  if(round===1||rows.length<24)return rows;
  // Only change the order of complete scenes within a short window.
  const blocks=[];
  for(const c of rows){
   if(!blocks.length||blocks.at(-1)[0].scene!==c.scene||blocks.at(-1).length>=7||
     timing[blocks.at(-1).at(-1).id][1]===2050)blocks.push([]);
   blocks.at(-1).push(c);
  }
  const next=[];
  if(rows.length<64){
   // Revisit topics in a different sequence without repeating the end of the last visit.
   const head=blocks.splice(0,Math.min(6,Math.floor(blocks.length/2)));
   const shift=(round-1)%head.length;
   next.push(...head.slice(shift),...head.slice(0,shift));
  }
  for(let i=0;i<blocks.length;i+=4){
   const section=blocks.slice(i,i+4),cut=(round-1+i/4)%section.length;
   next.push(...section.slice(cut),...section.slice(0,cut));
  }
  return next.flat();
 }
 function source(t,prod){
  const live=prod.studio||t.code?ensurePlayer(t.id).programmes?.get(prod.code):null;
  if(!live&&t.trip&&t.code&&t.pick===prod.code&&(!prod.studio||t.trip.cue?.code===prod.code))return visitSource(t,prod);
  const last=live?null:resumeCue(t.id,prod.code);
  if(live?.pending.length)return {round:live.round,rows:live.pending};
  const len=byRole(prod,t.id).length;
  const round=live?live.round+1:last?last.round+Number(last.at>=len):1;
  const pos=last&&last.at<len?last.at:0;
  const all=ordered(prod,t.id,round);
  if(last?.remaining?.length===len-pos&&pos>0){
   const lookup=new Map(all.map(c=>[c.id,c])),rest=last.remaining.map(k=>lookup.get(k));
   if(rest.every(Boolean)&&new Set(rest).size===rest.length)return {round,rows:rest,reordered:true};
  }
  return {round,rows:all.slice(pos)};
 }
 function plan(p,prod){
  p.programmes??=new Map();
  let state=p.programmes.get(prod.code);
  if(!state||!state.pending.length){
   const order=source(at(p.id),prod);
   const prior=prod.studio?(state||resumeCue(p.id,prod.code)):null;
   state={round:order.round,trail:prior?.round===order.round&&Array.isArray(prior.trail)?prior.trail.slice():[],reordered:order.reordered,pending:order.rows.map(c=>({...c,gapMs:timing[c.id][1]})),recent:state?.recent||[]};
   p.programmes.set(prod.code,state);
  }
  prefetch();
  return state;
 }
 function laneIssue(id){
  const s=OKAudio.status(id);
  if(!s.bound||!s.sinkId||s.sinkId==='@default')return L('请选择独立声卡','Sélectionnez une sortie');
  if(s.fault)return explain(s.fault);
  if(s.routeScanUnknown&&!s.simulation)return L('重新识别声卡','Vérifiez la sortie');
  return '';
 }
 function problem(t,o,id){
  const prod=byCode(o.code);
  if(!prod||o.build!==appState.buildId||prod.pid!==o.pid||!allowed(id,o.code)||byRole(prod,id).length<2)return L('缺少讲解','Série indisponible');
  if(o.failed)return L('音频未就绪','Audio à recharger');
  if(o.bound&&o.bound!==OKAudio.status(id).sinkId)return L('声卡已更换，请取消后重新核对','Sortie modifiée · annulez puis vérifiez');
  if(o.live&&(!ensurePlayer(id).playing||!OKAudio.status(id).running))return L('请恢复或取消','Relancez ou annulez');
  return laneIssue(id);
 }

 function canConfirm(t,o){
  return t.offer===o&&o?.stage==='draining'&&(!o.live||ensurePlayer(t.id).state==='hold')&&!problem(t,o,t.id);
 }
 function hold(p,b){
  if(!taking(p.id)||!p.playing)return false;
  clearTimeout(p.timer);p.timer=null;countRuntime(p);pauseClock(p);
  p.seg=null;p.heard=false;p.state='hold';p.accounted=0;
  updateTeleprompter(p.id,{badge:L('收句完成','Phrase terminée')},p.spokenCount);
  render();return true;
 }

 function cancel(t,resume=true){
  const o=t.offer;if(!o)return;
  t.offer=null;o.abort?.abort();prefetch();
  const p=ensurePlayer(t.id);
  if(resume&&p.playing&&p.state==='hold'){
   p.state='gap';p.countedAt=performance.now();schedule(p,120);
  }
  render();
 }
 async function prepare(t){
  const o=t.offer,id=t.id,p=ensurePlayer(id);
  if(!o||o.stage!=='select')return;
  o.stage='checking';o.attempt=0;o.url='';o.failed=false;o.abort=new AbortController();
  o.bound=OKAudio.status(id).sinkId;render();
  const signal=o.abort.signal;
  try{
   await OKAudio.checkRoutes();
   if(t.offer!==o||signal.aborted)return;
   if(problem(t,o,id)){o.stage='select';o.bound=null;return;}
   const item=byCode(o.code);
   const lead=source(t,item).rows.slice(0,8),clip=lead[0];
   o.lead=lead;
   for(let attempt=1;attempt<=2;attempt++){
    if(t.offer!==o||signal.aborted)return;
    o.attempt=attempt;o.url=clip.audioUrl;render();
    try{
     // The desktop plays locally. Keep several complete phrases ahead on every route.
     for(const line of lead){
      if(t.offer!==o||signal.aborted)return;
      await OKOffline.warmVoice?.(line.audioUrl,signal);
     }
     if(t.offer!==o||signal.aborted)return;
     await OKAudio.prime(clip.audioUrl,signal);
     break;
    }catch(err){
     if(t.offer!==o||signal.aborted)return;
     if(attempt===2||navigator.onLine===false||/HASH_MISMATCH|MP3_INVALID|invalid_audio|silence|HTTP_40[134]/.test(err.message))throw err;
     o.attempt=2;render();
     await new Promise(resolve=>setTimeout(resolve,650));
    }
   }
   if(t.offer!==o||signal.aborted)return;
   if(problem(t,o,id)){o.stage='select';o.bound=null;return;}
   o.stage='draining';
   if(p.playing&&!p.starting&&['gap','retry','hold'].includes(p.state))hold(p,booth(id));
  }catch{if(t.offer===o){o.stage='select';o.bound=null;o.failed=true;}}
  finally{if(t.offer===o)render();}
 }
 function clearQuestions(id){
  appState.customerCards[id]=[];renderCustomerFeedDom(id);
  const input=$('chat-input-'+id);if(input)input.value='';
  const q=$('dt-question-'+id);if(q)q.value='';
  text($('dt-answer-'+id),'');showAnswerPreview(id);
 }

 function confirmChange(t){
  const o=t.offer;
  if(!o||!canConfirm(t,o))return;
  const item=byCode(o.code),b=booth(t.id),p=ensurePlayer(t.id);
  if(!t.saved)t.saved={
   fields:{primaryCode:b.primaryCode,secondaryCode:b.secondaryCode,activeSlot:b.activeSlot,
    displayMode:b.displayMode,rotationEnabled:b.rotationEnabled,product:b.product},
   plans:p.programmes,time:p.itemTime,last:p.lastLine,segments:p.segmentsOnProduct
  };
  moved(t,o);
  if(t.clock)t.previous+=clock(t).elapsed;
  pauseClock(p);cancelVoice(p);p.queue=[];p.itemTime=null;p.lastLine=null;p.segmentsOnProduct=0;p.countedAt=performance.now();
  if(!t.code)p.programmes=new Map();
  b.offer=null;b.product=item;b.primaryCode=o.code;b.secondaryCode='';b.activeSlot=1;b.displayMode='single';b.rotationEnabled=false;
  t.pick=t.code=o.code;if(t.next===o.code)t.next='';
  t.offer=null;save(t);
  t.clock={first:source(t,item).round,extra:0,override:0};
  clearQuestions(b.id);updateBoothProductHeaderDom(b.id);
  if(p.playing&&!p.starting){p.state='gap';schedule(p,80);}
  updateCache();render();
 }
 function stop(t){
  t.busy=false;cancel(t,false);stopBooth(t.id);render();
 }
 function stoppedAll(){
  if(!visible)return;
  closePicker();
  for(const t of posts){t.busy=false;cancel(t,false);}
 }
 function exit(){
  if(!visible)return;
  if(posts.some(t=>active(t)||t.offer||t.busy)&&
     !confirm(L('停止当前播音并回到原控制台的选品？','Arrêter les voix et retrouver les articles de la régie classique ?')))return;
  for(const t of posts){
   cancel(t,false);
   if(t.saved){
    const id=t.id,b=booth(id),p=ensurePlayer(id),s=t.saved;
    stop(t);
    Object.assign(b,s.fields);
    p.programmes=s.plans;p.itemTime=s.time;p.lastLine=s.last;p.segmentsOnProduct=s.segments;
    p.queue=[];clearQuestions(id);updateBoothProductHeaderDom(id);
   }
   t.trip=null;Object.assign(t,make(t.id));
  }
  for(const g of groups){snapshot(g);initialise(g);}
  visible=false;closePicker();
  document.querySelector('.topbar-right').prepend(document.querySelector('.lang-switch'));
  document.body.classList.remove('two-tables');
  $('table-board').replaceChildren();
  $('toggle-tables').setAttribute('aria-pressed','false');
  showControls();refreshShell();OKOffline.select(appState.booths);heartbeat();
 }
 function fillOutput(id){
  const sel=$('dt-sink-'+id);if(!sel)return;
  const s=OKAudio.status(id);
  sel.replaceChildren(...getDeviceRows(s.sinkId,false).map(([key,label])=>new Option(label,key)));
  sel.value=s.bound?s.sinkId:'';
 }

async function alternate(id,prod,failed){
  const st=ensurePlayer(id).programmes?.get(prod.code);
  if(!st?.pending.length)return null;
  // If a file fails, never fill the gap with a line already consumed this round.
  if(prod.studio){
   const next=st.pending.find(c=>c.audioUrl!==failed&&OKOffline.voiceReady(c.audioUrl));
   if(!next)return null;
   const cached=await OKOffline.fallback({...prod,takes:[next]},failed,true);
   if(cached?.id!==next.id||ensurePlayer(id).programmes?.get(prod.code)!==st)return null;
   const block=st.pending.filter(c=>c.group===next.group);
   st.pending=[...block,...st.pending.filter(c=>c.group!==next.group)];
   st.reordered=true;
   return next;
  }
  const usable=st.pending.filter(c=>c.audioUrl!==failed&&OKOffline.voiceReady(c.audioUrl));
  if(!usable.length)return null;
  if(st.pending[0].audioUrl===failed){
   st.reordered=true;st.pending.push(st.pending.shift());
  }
  if(usable[0].id!==st.pending[0].id)st.reordered=true;
  return OKOffline.fallback({...prod,takes:[usable[0]]},failed,true);
 }
 function displayTips(prod,tm){
  if(!prod||!tm)return ['',''];
  const examples={
   'OKV-01':[L('展示包装上的星形图案','Laissez voir les étoiles sur le sachet'),L('让包装上的重量清晰可见','Gardez le poids du sachet lisible')],
   'OKV-02':[L('展示盒装威化的正面','Gardez le nom B-ready visible'),L('留出净含量的位置','Laissez lire le poids de la boîte')],
   'OKV-03':[L('核对饼干数量和净重','Vérifiez le nombre de biscuits et le poids'),L('把品名朝向镜头','Gardez le nom du produit visible')],
   'OKV-12':[L('保留罐子和正标全貌','Gardez le pot entier dans le cadre'),L('避开玻璃反光','Évitez les reflets sur le verre')],
   'OKV-13':[L('核对系列，别和亮白款混用','Vérifiez la référence exacte sur le tube'),L('让容量和系列都清晰可见','Laissez lire le nom et la contenance')],
   'OKV-14':[L('保留品名和系列名称','Laissez lire Soin Blancheur et Triple Action'),L('留出标注容量的位置','Laissez la contenance visible')],
   'OKV-30':[L('让瓶身轮廓清楚','Laissez voir les contours du flacon'),L('避免标签上有反光','Évitez les reflets sur l’étiquette')],
   'OKV-39':[L('保留 Centella 字样','Laissez lire la mention Centella'),L('展示包装标注的贴片数量','Gardez le nombre de patchs visible')],
   'OKV-52':[L('让整张纸的边角都在画面里','Gardez les coins de la feuille dans le cadre'),L('展示纸张尺寸标记','Laissez lire les dimensions sur la pochette')],
   'OKV-53':[L('展示袜子颜色和闪片','Laissez voir la couleur et les paillettes'),L('保留图案和尺寸信息','Gardez le motif et la pointure visibles')]
  };
  const tips=[L('商品居中，名称清晰','Gardez l’article centré et son nom lisible'),
    ...(examples[prod.code]||[L('让实物细节清晰可见','Laissez voir le détail du produit'),L('让观众看清商品规格','Gardez le format lisible')]),
    L('按自己的节奏保持实物可见','Montrez l’ensemble à votre rythme')];
  const pos=Math.floor(tm.elapsed/(tm.short?45000:120000))%tips.length;
  return [tips[pos],tips[(pos+1)%tips.length]];
 }
 function preview(id){
  const prod=booth(id).product,raw=$('dt-question-'+id).value.trim();
  const answer=raw&&prod?replyClip(id,prod,answerKey(prod,raw)):null;
  text($('dt-answer-'+id),answer?L('待播 · ','Réponse prévue · ')+L(answer.zh,answer.text):'');
  renderPost(at(id));
 }

// The desk timer never switches a product or controls a phone.
 const MIN=60000,SIX=360*MIN;
 const recentSamples=['OKV-02','OKV-14','OKV-12','OKV-03','OKV-13'];
 const defaults=[...recentSamples,'OKV-30'];
 const deskOf=t=>groups[t.id>3?1:0];
 const windows=[65,135,210,285];
 const hh=m=>Math.floor(m/60)+':'+pad(m%60);
 const running=t=>active(t)&&ensurePlayer(t.id).itemTime?.since!=null;
 const sixKey='desk.v68.six.A';
 const article=(t,n)=>n>4?'':recentSamples[(t.id-1+3*n)%5];
 const when=t=>t.trip&&t.trip.step<4?windows[t.trip.step]+5*(t.id-1):360;
 const occupied=t=>t.trip&&t.next&&deskOf(t).posts.find(x=>x!==t&&(x.pick===t.next||x.offer?.code===t.next));
 const freeToPlan=g=>g.posts.every(t=>!active(t)&&!t.offer&&!t.busy&&!OKAudio.status(t.id).preview);
 function initialise(g){
  g.played=0;g.since=null;g.guide=false;g.savedAt=-1;
 }
 function snapshot(g){
  if(!g.guide)return;
  g.savedAt=Math.floor(g.played/10000);
  try{sessionStorage.setItem(sixKey,JSON.stringify({build:appState.buildId,time:Date.now(),played:g.played,rows:g.posts.map(t=>t.trip)}));}catch{}
 }
 function recover(g){
  if(g.key!=='A'||g.guide)return;
  let data;
  try{data=JSON.parse(sessionStorage.getItem(sixKey));}catch{return;}
  if(!data||data.build!==appState.buildId||Date.now()-data.time>10*3600000||
     !Number.isFinite(data.played)||data.played<0||data.played>SIX||data.rows?.length!==3||
     !data.rows.every(r=>Number.isInteger(r?.step)&&r.step>=0&&r.step<=4)||
     new Set(g.posts.map((t,i)=>article(t,data.rows[i].step))).size!==3)return;
  prepareSix(g,data);
 }
 function prepareSix(g,data=null){
  if(g.key!=='A'||!freeToPlan(g))return;
  if(!recentSamples.every(c=>eligible(byCode(c))&&units[c]>=4800))return showToast(L('五款长讲解未齐，请先自由选品。','Séries incomplètes. Utilisez le mode libre.'));
  if(!data&&g.played>0&&!confirm(L('从开场三款重新排六小时？请先核对实物和商品卡。','Repartir des trois premiers articles pour six heures ? Vérifiez les produits et les fiches.')))return;
  g.guide=true;g.played=data?.played||0;g.since=null;
  for(const [i,t] of g.posts.entries()){
   t.trip=data?.rows[i]||{step:0,cue:null};
   t.pick=article(t,t.trip.step);t.next=article(t,t.trip.step+1);
   t.code='';t.clock=null;t.previous=0;t.snooze=0;
   if(visible)clearQuestions(t.id);
  }
  snapshot(g);updateCache();render();
 }
 function freeMode(g){
  if(!g.guide||g.posts.some(t=>t.offer||t.busy))return;
  if(g.played&&!confirm(L('退出六小时安排？当前讲解继续，之后每台自己选品。','Quitter le planning ? Les voix en cours continuent. Choisissez ensuite chaque article.')))return;
  try{sessionStorage.removeItem(sixKey);}catch{}
  initialise(g);
  for(const t of g.posts){
   t.trip=null;t.snooze=0;t.next='';
   if(!t.code){
    const conf=read(key(t.id),{});
    if(eligible(byCode(conf.pick)))t.pick=conf.pick;
    if(conf.next!==t.pick&&eligible(byCode(conf.next)))t.next=conf.next;
   }
   save(t);
  }
  updateCache();render();
 }
 function moved(t,o){
  t.snooze=0;
  if(t.trip&&!o.initial){
   t.trip={step:t.trip.step+1,cue:null};
   t.next=article(t,t.trip.step+1);snapshot(deskOf(t));
  }
 }
 // A new visit starts at the saved next line with the entire list available once.
 // Recovery within this tab restores only the still unplayed part of this visit.
 function visitSource(t,prod){
  const rows=byRole(prod,t.id),saved=t.trip.cue;
  if(saved?.code===prod.code)advanceCue(saved,prod,t.id);
  if(saved?.code===prod.code&&saved.series===prod.seriesId&&saved.left?.length){
   const lookup=new Map(rows.map(c=>[c.id,c])),rest=saved.left.map(k=>lookup.get(k));
   if(rest.every(Boolean)&&new Set(rest).size===rest.length)return {round:saved.round,rows:rest,reordered:true};
  }
  if(saved?.code===prod.code&&saved.series===prod.seriesId&&saved.left?.length===0)
   return {round:saved.round+1,rows:ordered(prod,t.id,saved.round+1)};
  const last=resumeCue(t.id,prod.code);
  const pos=last?(last.remaining?.[0]||ordered(prod,t.id,last.round)[last.at]?.id):null;
  const cut=Math.max(0,rows.findIndex(r=>r.id===pos));
  return {round:1,rows:[...rows.slice(cut),...rows.slice(0,cut)],reordered:cut>0};
 }
 function tick(g,now=performance.now()){
  if(g.since!==null)g.played=Math.min(SIX,g.played+Math.max(0,now-g.since));
  g.since=g.posts.some(running)?now:null;
  if(g.guide&&Math.floor(g.played/10000)!==g.savedAt)snapshot(g);
 }
 function changeTime(t){
  const g=deskOf(t),due=when(t)*MIN;
  if(!t.trip||due===SIX||g.played>=SIX)return Infinity;
  let target=due;
  if(t.clock&&active(t)&&t.pick===t.code){
   const v=progress(ensurePlayer(t.id),byCode(t.code));
   target=Math.min(target,g.played+(v.round>1?0:Math.max(0,v.remaining-3*MIN)));
  }
  return target-g.played;
 }
 function review(g){
  tick(g);
  const k=g.key,view=$('dt-'+k+'-review');
  if(k!=='A'||!g.guide){
   if(k==='A')$('dt-A-six').disabled=!freeToPlan(g);
   text(view,k==='A'?L('五款齐全再点。开场 02、14、12，备用 03、13。','5 articles requis · départ 02, 14, 12 · réserve 03, 13.'):L('每台单独选品、提醒和换品','Articles et rappels indépendants'));
   view.dataset.due='false';
   if(k==='A')for(const s of ['free','reset','grid','elapsed'])$('dt-A-'+s).hidden=true;
   if(k==='A')$('dt-A-six').hidden=false;
   return;
  }
  $('dt-A-six').hidden=true;
  $('dt-A-free').hidden=false;$('dt-A-free').disabled=g.posts.some(t=>t.offer||t.busy);
  $('dt-A-grid').hidden=false;$('dt-A-elapsed').hidden=false;
  $('dt-A-reset').hidden=!freeToPlan(g)||!g.played;
  text($('dt-A-elapsed'),L('本桌 ','Table ')+fmtHms(Math.floor(g.played/1000))+' / 6 h');
  const busy=g.posts.find(t=>t.offer&&!t.offer.initial);
  const queue=g.posts.filter(t=>t.next).sort((a,b)=>changeTime(a)-changeTime(b)||when(a)-when(b));
  const target=busy||queue.find(t=>!occupied(t))||queue[0];
  const due=target&&changeTime(target)<=0;
  const held=target&&occupied(target);
  let msg;
  if(busy)msg=title(busy)+' · '+L('先完成这台换品','Terminez ce changement')+' → '+busy.offer.code;
  else if(g.played>=SIX)msg=L('已到 6 小时，请手动收尾。网页不会自动停。','6 h écoulées · terminez manuellement. La voix continue.');
  else if(!g.played)msg=L('按下方摆好三款，03 和 13 放手边。核对商品卡再启动。','Placez les trois articles, gardez 03 et 13 en réserve. Vérifiez les fiches.');
  else if(!target)msg=L('已换完四轮，六小时时手动收尾。','Derniers articles · terminez à 6 h.');
  else if(held)msg=L('先等机位 ','Attendez le poste ')+pad(held.id)+' · '+target.next;
  else msg=(due?L('现在换 ','À changer · '):L('下次 ','À suivre · '))+title(target)+' → '+target.next+' · '+desc(byCode(target.next))+
     (due?'':L(' · 约 ',' · dans ')+mmss(Math.ceil(changeTime(target)/1000))+L(' 后',''))+
     (!active(target)?L(' · 本机已暂停',' · en pause'):'');
  text(view,msg);view.dataset.due=String(!!busy||!!due||g.played>=SIX);
 }
 function sessionPanel(g){
  const k=g.key;
  if(k!=='A')return '<div class="ds-agenda"><span id="dt-B-review"></span></div>';
  const b=(name,title)=>`<button type="button" id="dt-A-${name}" class="dt-button" data-trip="${name}">${title}</button>`;
  return `<div class="ds-agenda">${b('six',L('准备 6 小时','Préparer 6 h'))}<b id="dt-A-elapsed"></b>
   <span id="dt-A-review" role="status" aria-live="off"></span>
   <details id="dt-A-grid"><summary>${L('换品表','Planning')}</summary><div><table>
   <tr><th>${L('手机','Poste')}</th><th>${L('开场','Départ')}</th>${windows.map((m,i)=>'<th>№ '+(i+1)+'</th>').join('')}</tr>
   ${g.posts.map(t=>`<tr><th>${pad(t.id)}</th><td>${article(t,0).slice(-2)}</td>${windows.map((m,i)=>`<td>${hh(m+5*(t.id-1))} → <strong>${article(t,i+1).slice(-2)}</strong></td>`).join('')}</tr>`).join('')}
   </table><small>${L('按本桌已播时间。换下的实物放回手边。','Temps écoulé. Remettez chaque article retiré en réserve.')}</small></div></details>
   ${b('reset',L('新一场','Nouvelle session'))} ${b('free',L('自由选品','Mode libre'))}</div>`;
 }

// Audio shown here is local. TikTok is sampled separately by the private control room.
 const mmss=sec=>sec>=3600?fmtHms(sec):String(Math.floor(sec/60))+':'+pad(sec%60);
 const lengthLabel=code=>L('机位一轮约 ','Un tour ≈ ')+mmss(units[code]);
 function progress(p,prod){
  const st=p.programmes?.get(prod.code),n=roleIndex[prod.code][(p.id-1)%3].length;
  const pending=st?.pending,round=st?.round||1;
  const now=Boolean(p.heard&&p.seg&&pending?.[0]?.id===p.seg.id);
  const done=pending?n-pending.length:0;
  const next=p.queue.find(x=>x.code===prod.code)||pending?.[now?1:0]||(pending?ordered(prod,p.id,round+1):byRole(prod,p.id))[0];
  const remaining=pending?pending.reduce((a,c)=>a+timing[c.id][0]+timing[c.id][1],0):units[prod.code]*1000;
  return {pos:Math.min(n,done+Number(now)),n,round,next,remaining:Math.max(0,remaining-(now?1000*OKAudio.status(p.id).progressSec:0))};
 }
 function lineInfo(t,p,s,live){
  const id=p.id,prod=selected(t),bar=$('dt-meter-'+id),part=$('dt-count-'+id);
  const show=p.playing&&!t.offer&&!!prod;
  part.hidden=!show;
  bar.hidden=!(p.playing||s.preview==='tone')||s.simulation||!!s.fault||!s.bound||!s.sentSignal;
  bar.value=bar.hidden?0:Math.max(0,Math.min(60,60+s.levels.mix));
  if(!show)return;
  const v=progress(p,prod);
  const label=L((v.round>1?'循环 · ':'')+'第 '+v.round+' 轮',(v.round>1?'Reprise ':'Série ')+v.round)+' · '+v.pos+'/'+v.n;
  text(part,label);
  part.dataset.repeat=String(v.round>1);
  text($('dt-next-'+id),L('下一句 · ','Ensuite · ')+L(v.next.id?.includes('_long')?v.next.text:v.next.zh||v.next.text,v.next.text));
  text($('dt-path-'+id),(s.sinkLabel||pad(id))+' · '+L('本轮还剩约 ','Fin du tour dans ≈ ')+mmss(Math.ceil(v.remaining/1000)));
 }

 function clock(t){
  if(!t.clock)return null;
  const p=ensurePlayer(t.id),c=t.clock,base=p.itemTime;
  const elapsed=base?.code===t.code?base.played+(base.since==null?0:Math.max(0,performance.now()-base.since)):0;
  const prod=byCode(t.code),brief=short(prod);
  const byRound=t.mode==='round';
  if(t.trip)return {elapsed,short:brief,byRound:false,left:changeTime(t),due:changeTime(t)<=0};
  if(t.mode==='shift'){
   const v=progress(p,prod);
   const left=v.remaining-Math.min(180000,units[prod.code]*160);
   return {elapsed,short:brief,byRound:false,left,due:left<=0&&t.snooze!==v.round};
  }
  let left=(c.override||t.minutes*60000)-elapsed;
  if(byRound){
   const v=progress(p,prod);
   const dueAt=c.first+t.rounds-1+c.extra;
   left=v.remaining+(dueAt-v.round)*units[t.code]*1000-(brief?14000:40000);
  }
  return {elapsed,short:brief,byRound,left,due:t.mode!=='manual'&&left<=0};
 }
 function extend(t){
  const tm=clock(t);
  if(!tm?.due||t.offer||!active(t))return;
  if(t.trip)return;
  if(t.mode==='shift'){t.snooze=progress(ensurePlayer(t.id),byCode(t.code)).round;return;}
  if(tm.byRound){
   const v=progress(ensurePlayer(t.id),byCode(t.code));
   t.clock.extra=Math.max(t.clock.extra+1,v.round-t.clock.first-t.rounds+2);
  }else t.clock.override=tm.elapsed+t.minutes*60000;
 }

let scope=new URLSearchParams(location.search).get('desk')||storage.getItem('desk.v64.focus');
 if(!['A','B','AB'].includes(scope))scope='AB';
 let picker=null,planning=false,language='',lengthFilter='all';
 const elsewhere=(t,code)=>posts.filter(x=>x!==t&&scope.includes(x.desk)&&(x.pick===code||x.offer?.code===code)).map(x=>pad(x.id)).join(', ');
 const save=t=>!t.trip&&write(key(t.id),{pick:t.pick,next:t.next,mode:t.mode,minutes:t.minutes,rounds:t.rounds});
 const bounded=(n,max,fallback)=>Number.isInteger(n)&&n>=1&&n<=max?n:fallback;
 function updateCache(){
  if(!visible)return;
  OKOffline.select(appState.booths.map(b=>{
   const t=at(b.id),product=selected(t);
   return product?{...b,product,primaryCode:product.code,secondaryCode:''}:b;
  }));
  prefetch();
 }
 function prefetch(){
  if(!visible)return;
  const shown=posts.filter(t=>scope.includes(t.desk));
  const live=shown.map(t=>source(t,selected(t)).rows);
  const inChange=shown.filter(t=>t.offer&&!t.offer.initial).map(t=>source(t,byCode(t.offer.code)).rows);
  const waiting=shown.filter(t=>t.next&&t.next!==t.offer?.code).map(t=>source(t,byCode(t.next)).rows);
  const files=rows=>[...new Set(rows.map(c=>c.audioUrl))].map(audioUrl=>({audioUrl}));
  for(const batch of [live,inChange,waiting])batch.forEach((rows,i)=>batch[i]=files(rows.slice(0,64)));
  const queue=[];
  for(let i=0;i<16;i++){
   for(const rows of [...live,...inChange])if(rows[i])queue.push(rows[i].audioUrl);
   if(i>=6&&i<14)for(const rows of waiting)if(rows[i-6])queue.push(rows[i-6].audioUrl);
  }
  OKOffline.prioritize?.(queue,true);
 }
 function makeOffer(t,item,initial){
  const o={code:item.code,pid:item.pid,build:appState.buildId,stage:'select',failed:false,initial,live:active(t)};
  t.offer=o;prefetch();return o;
 }
 async function choose(t,code,reserve=false){
  const item=byCode(code);
  if(!visible||!eligible(item)||t.busy||t.offer||t.pick===code)return;
  if(t.trip&&(reserve||code!==t.next||!active(t)||occupied(t)||deskOf(t).posts.some(x=>x!==t&&x.offer&&!x.offer.initial)))return;
  if(reserve){t.next=code;save(t);updateCache();render();return;}
  if(!active(t)){
   t.pick=code;if(t.next===code)t.next='';
   clearQuestions(t.id);save(t);updateCache();render();return;
  }
  if(ensurePlayer(t.id).starting)return;
  makeOffer(t,item,false);
  await prepare(t);
 }
 const available=t=>!t.offer&&!t.busy&&!active(t)&&!laneIssue(t.id)&&!OKAudio.status(t.id).preview&&!!selected(t);
 async function begin(t){
  if(!available(t))return;
  const item=selected(t);
  if(!eligible(item)||(!OKAudio.status(t.id).simulation&&!requireHandover()))return;
  const o=makeOffer(t,item,true);
  await prepare(t);
  if(!visible||t.offer!==o)return;
  if(!canConfirm(t,o)){o.stage='select';render();return;}
  if(t.code===o.code)t.offer=null;
  else confirmChange(t);
  t.busy=true;
  try{await startBooth(t.id);}
  finally{t.busy=false;render();}
 }
 function groupReady(g){
  return g.posts.every(available)&&new Set(g.posts.map(t=>OKAudio.status(t.id).simulation)).size===1;
 }
 function setScope(key){
  if(posts.some(t=>!key.includes(t.desk)&&(active(t)||t.offer||t.busy||OKAudio.status(t.id).preview))){
   showToast(L('正在使用的桌子会保留在屏幕上。','La table en cours reste visible.'));return;
  }
  scope=key;storage.setItem('desk.v64.focus',key);
  for(const g of groups)$('dt-'+g.key+'-panel').hidden=!scope.includes(g.key);
  $('table-board').dataset.scope=key;
  for(const el of document.querySelectorAll('button[data-scope]'))el.setAttribute('aria-pressed',String(el.dataset.scope===scope));
  updateCache();render();
 }
 function open(){
  if(visible)return;
  if(appState.booths.some(b=>b.offer)||$('btn-sync-manifest').disabled)return showToast(L('请先处理换品或同步。','Terminez le changement ou la synchronisation.'));
  if(appState.booths.some(b=>ensurePlayer(b.id).playing||OKAudio.status(b.id).preview))
   return showToast(L('请先暂停原控制台的播放和试听。','Arrêtez les lectures et les tests de la régie avant de changer de vue.'));
  for(const g of groups)initialise(g);
  const saved=posts.map(t=>{
   const current=read(key(t.id),null);
   if(current)return current;
   const old=read('desk.v66.post.'+t.id,{});
   return {...old,mode:old.mode==='round'&&old.rounds===1?'shift':old.mode};
  });
  const used=new Set(saved.map(o=>o.pick).filter(Boolean));
  for(const t of posts){
   const conf=saved[t.id-1],savedItem=byCode(conf.pick);
   const mine=appState.catalog.filter(p=>Number(p.boothGroup)===t.id&&eligible(p));
   const choices=[byCode(defaults[t.id-1]),booth(t.id).product,mine.find(p=>!short(p)),...mine,...appState.catalog].filter(eligible);
   t.pick=(eligible(savedItem)?savedItem:choices.find(p=>!used.has(p.code))||choices[0]).code;
   used.add(t.pick);
   t.next=conf.next!==t.pick&&eligible(byCode(conf.next))?conf.next:'';
   t.minutes=bounded(conf.minutes,360,60);t.rounds=bounded(conf.rounds,99,1);
   t.mode=['manual','round','auto','shift'].includes(conf.mode)?conf.mode:'shift';
  }
  recover(groups[0]);
  visible=true;language='';
  document.body.classList.remove('team-view');document.body.classList.add('two-tables');
  document.querySelector('.action-bar .action-group').append(document.querySelector('.lang-switch'));
  $('toggle-tables').setAttribute('aria-pressed','true');
  labels();
 }
 function labels(){
  text($('toggle-tables'),visible?L('原控制台','Régie classique'):L('双桌模式','Deux tables'));
  if(!visible)return;
  text($('btn-unlock-audio'),L('识别声卡','Détecter les sorties'));
  if(language===appState.uiLang)return;
  const drafts=posts.map(({id})=>[$('dt-question-'+id)?.value,$('dt-extra-'+id)?.open,$('dt-settings-'+id)?.open]);
  closePicker();language=appState.uiLang;
  $('table-board').innerHTML=toolbar()+groups.map(layout).join('')+dialogHTML();
  $('dt-products').addEventListener('click',e=>{if(e.target!==$('dt-products'))return;const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePicker();});
  $('dt-products').addEventListener('close',()=>{if(!$('dt-products')?.open)picker=null;});
  for(const t of posts){
   const id=t.id;fillOutput(id);
   const [value,open,settings]=drafts[id-1];
   if(open)part(t,'extra').open=true;
   if(settings)part(t,'settings').open=true;
   if(value){part(t,'question').value=value;preview(id);}
  }
  setScope(scope);
 }
 function refreshDevices(){
  if(!visible)return;
  for(const t of posts)fillOutput(t.id);
  render();
 }
 const normal=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-_,.。·/ ]+/g,' ');
 function listProducts(){
  if(!picker)return;
  const words=normal($('dt-query').value).trim().split(/\s+/);
  for(const toggle of $('dt-products').querySelectorAll('[data-length]'))toggle.setAttribute('aria-pressed',String(toggle.dataset.length===lengthFilter));
  const items=appState.catalog.filter(p=>eligible(p)&&(lengthFilter==='all'||units[p.code]>=3600)&&words.every(w=>normal([p.code,p.pid,p.shortFr,p.productName,p.rawTitleFr,p.productNameLocal,p.specFr,p.specZh,p.regularPrice,p.category].join(' ')).includes(w)));
  const digits=words.length===1&&/^\d{1,2}$/.test(words[0])?Number(words[0]):null;
  const tried=p=>ensurePlayer(picker.id).programmes?.get(p.code)?.recent.length||resumeCue(picker.id,p.code);
  const rank=p=>digits!==null&&Number(p.code.slice(-2))===digits?-1:
    (recentSamples.includes(p.code)?recentSamples.indexOf(p.code):units[p.code]>=1800?6:short(p)?12:9)+Number(!!tried(p))*2+Number(!!elsewhere(picker,p.code))*20;
  items.sort((a,b)=>rank(a)-rank(b)||a.code.localeCompare(b.code));
  const list=$('dt-results');
  list.innerHTML=items.map(p=>{
   const current=p.code===picker.pick,used=elsewhere(picker,p.code);
   return `<button type="button" data-product="${esc(p.code)}" ${current?'disabled':''} ${current?'data-current="true"':tried(p)?'data-seen="true"':''}><span class="ds-code">${esc(p.code)}</span>
    <span><strong>${esc(desc(p))}</strong><small>${esc(p.pid)} · ${lengthLabel(p.code)}</small></span>
    <em>${used?L('机位 ','Poste ')+used:current?L('当前','Actuel'):tried(p)?L('讲过','Déjà présenté'):recentSamples.includes(p.code)?L('核对规格','Vérifier le format'):short(p)?L('短款','Court'):units[p.code]>=3600?'1 h +':units[p.code]<900?L('日常讲解','Découverte'):L('主推','Principal')}</em></button>`;
  }).join('')||`<p>${L('没有找到，试试商品编号或换个关键词。','Aucun résultat. Essayez le code ou un autre mot.')}</p>`;
  list.scrollTop=0;
 }

 function closePicker(){
  const dialog=$('dt-products');
  if(dialog?.open)dialog.close();
  picker=null;
 }
 function showPicker(t,reserve=false){
  if(t.trip||t.offer||t.busy||picker)return;
  picker=t;planning=reserve;lengthFilter='all';
  text($('dt-dialog-title'),title(t)+' · '+(reserve?L('预选下一款','Prévoir la suite'):active(t)?L('换商品','Changer d’article'):L('选商品','Choisir un article')));
  text($('dt-dialog-tip'),reserve?L('只记下下一款，当前播放不变。','La lecture continue. Vous lancerez le changement vous-même.'):active(t)?L('只等本机讲完这一句，其他机位继续。','Seul ce poste attendra en fin de phrase. Les autres continuent.'):L('请核对今天的实物、规格和手机上的商品卡。','Vérifiez le format sur le produit et sa fiche sur ce téléphone.'));
  $('dt-query').value='';listProducts();$('dt-products').showModal();$('dt-query').focus();
 }
 function changePace(t,el){
  if(el===part(t,'style'))t.mode=el.value;
  else {
   const k=t.mode==='round'?'rounds':'minutes',v=Number(el.value),max=k==='rounds'?99:360;
   if(!Number.isInteger(v)||v<1||v>max)showToast(L('请输入 1 到 ','Saisissez un nombre de 1 à ')+max);
   else t[k]=v;
  }
  if(t.clock){t.clock.override=0;t.clock.extra=0;}
  const num=part(t,'time');
  num.max=t.mode==='round'?99:360;num.value=t.mode==='round'?t.rounds:t.minutes;
  save(t);render();
 }
 async function handle(e){
  if(!visible)return;
  const el=e.target.closest('button,select,input');
  if(!el||el.disabled)return;
  const id=Number(el.closest('[data-post]')?.dataset.post),t=at(id);
  try{
   if(t&&el===part(t,'phone')){if(e.type==='input'||e.type==='change')usbDesk.phone(id,el.value);return}
   if(t&&el.dataset.usb&&e.type==='click'){await usbDesk.action(id,el.dataset.usb);render();return}
   if(e.type==='input'){
    if(el.id==='dt-query')listProducts();
    else if(el.id.startsWith('dt-question-'))preview(id);
    else if(el.id.startsWith('dt-volume-')){await action('voice',id,Number(el.value));text(part(t,'pct'),el.value+'%');}
    return;
   }
   if(e.type==='click'&&el.dataset.trip){if(el.dataset.trip==='free')freeMode(groups[0]);else prepareSix(groups[0]);return;}
   if(e.type==='change'&&t){
    if(el===part(t,'time')||el===part(t,'style'))changePace(t,el);
    if(el===part(t,'sink')){try{await applySink(id,el.value);}finally{refreshDevices();}}
   }
   if(e.type!=='click'||el.tagName!=='BUTTON')return;
   if(t?.trip&&['clear','plan','pick'].includes(el.dataset.do))return;
   if(el.dataset.scope){setScope(el.dataset.scope);return;}
   if(el.id==='dt-help'){const box=$('dt-public');box.hidden=!box.hidden;el.setAttribute('aria-expanded',String(!box.hidden));return;}
   if(el.dataset.length){lengthFilter=el.dataset.length;listProducts();$('dt-query').focus();return;}
   if(el.id==='dt-close'){closePicker();return;}
   if(el.dataset.product&&picker){
    const target=picker,reserve=planning;closePicker();await choose(target,el.dataset.product,reserve);return;
   }
   if(el.dataset.batch){
    const g=groups.find(v=>v.key===el.dataset.batch);
    if(el.dataset.do==='stop')g.posts.forEach(stop);
    else if(groupReady(g)){
     if(!OKAudio.status(g.posts[0].id).simulation&&!requireHandover())return;
     await Promise.allSettled(g.posts.map(begin));
    }
    return;
   }
   if(!t)return;
   switch(el.dataset.do){
    case 'pick':showPicker(t);break;
    case 'plan':showPicker(t,true);break;
    case 'clear':t.next='';save(t);updateCache();break;
    case 'advance':await choose(t,t.next);break;
    case 'start':await begin(t);break;
    case 'cancel':cancel(t);break;
    case 'retry':if(t.offer?.initial){cancel(t);await begin(t);}else await prepare(t);break;
    case 'confirm':confirmChange(t);break;
    case 'stop':stop(t);break;
    case 'extend':extend(t);break;
    case 'test':$('booth-card-'+id).querySelector('[data-action="find"]').click();break;
    case 'answer':{
     const input=part(t,'question'),q=input.value.trim();
     if(!q||!t.code||!active(t)||t.offer)break;
     await triggerQuickInterject(id,answerKey(booth(id).product,q),q);
     if(input.value.trim()===q)input.value='';
     preview(id);break;
    }
   }
  }catch(error){report(error,Number.isInteger(id)?id:0);}
  finally{if(visible&&e.type!=='input')render();}
 }
 function connect(){
  // Use the existing voice analyser. No separate input stream or capture device.
  setInterval(()=>{
   if(!visible||document.hidden)return;
   for(const {id,desk} of posts)if(scope.includes(desk)){
    const bar=$('dt-meter-'+id);
    if(!bar)continue;
    const sound=OKAudio.status(id);
    bar.hidden=!sound.sentSignal||!sound.bound||sound.simulation||!!sound.fault||!(sound.running||sound.preview==='tone');
    bar.value=bar.hidden?0:Math.max(0,Math.min(60,60+sound.levels.mix));
   }
  },160);
  $('toggle-tables').addEventListener('click',()=>visible?exit():open());
  for(const name of ['change','input','click'])$('table-board').addEventListener(name,handle);
  $('table-board').addEventListener('keydown',e=>{
   if(e.key==='Enter'&&e.target.id==='dt-query'){
    const options=$('dt-results').querySelectorAll('button:enabled');
    if(options.length===1&&!e.isComposing){e.preventDefault();options[0].click();}
   }
   if(e.key==='Enter'&&e.target.id.startsWith('dt-time-'))e.target.blur();
  });

 }

function toolbar(){
  return `<section class="dt-bar" id="dt-toolbar">
   <div class="dt-tabs" aria-label="${L('显示哪桌','Affichage')}">
   ${['AB','A','B'].map(k=>`<button type="button" data-scope="${k}">${k==='AB'?L('双桌','A + B'):L(k+' 桌','Table '+k)}</button>`).join('')}</div>
   <button type="button" id="dt-samples" class="atelier-link" aria-haspopup="dialog">${L('样品试听','Écouter les échantillons')}</button>
   <span class="dt-explain" id="dt-explain">${L('仅供内部排练，预录语音请勿接入直播。','Répétition uniquement · Ne pas diffuser les voix préenregistrées en direct.')}</span>
   <div class="dt-insight"><span>${L('音量条显示电脑输出','Niveaux du PC')}</span> · <button type="button" id="dt-help" aria-expanded="false" aria-controls="dt-public">${L('观众端巡检','Retour du direct')}</button></div>
  </section>
  <div class="usb-tip">${L('手机、机位和 Windows 声卡名各自独立，声卡数字不是孔位。新网址需重新选卡。','Téléphone, poste et sortie Windows sont indépendants. Le numéro de la carte ne désigne pas le port USB. Sur une autre adresse, choisissez de nouveau la sortie.')}</div>
  <section id="dt-public" hidden>${L('音量条只显示这台电脑的人声。观众端的声音、画面和飞书状态请看管理电脑上的「直播巡检」。没有检测结果时，用另一台设备打开直播间回听。','Les barres indiquent la voix émise par cet ordinateur. Sur le poste de supervision, ouvrez le contrôle du direct pour vérifier le son et l’image reçus sur TikTok. Sans résultat, écoutez le direct sur un autre appareil.')}
  ${location.hostname==='127.0.0.1'&&location.port==='18633'?'<a href="http://127.0.0.1:38962/" target="_blank" rel="noopener noreferrer">'+L('本机已启动巡检时，点这里查看','Ouvrir le contrôle déjà lancé sur ce PC')+'</a>':''}</section>`;
 }
 function dialogHTML(){
  return `<dialog id="dt-products" aria-labelledby="dt-dialog-title">
   <header><strong id="dt-dialog-title"></strong><button id="dt-close" type="button" aria-label="${L('关闭','Fermer')}">×</button></header>
   <p id="dt-dialog-tip"></p><input type="search" id="dt-query" autocomplete="off" aria-label="${L('搜索商品','Rechercher un article')}" placeholder="${L('搜商品名、编号或商品 ID','Nom, code ou identifiant de l’article')}">
   <div class="ds-length-filter" role="group" aria-label="${L('按讲解时长筛选','Durée de la série')}">
    <button type="button" data-length="all" aria-pressed="true">${L('全部商品','Tous les articles')} · ${appState.catalog.filter(eligible).length}</button>
    <button type="button" data-length="hour" aria-pressed="false">${L('一小时以上','1 h et plus')} · ${appState.catalog.filter(p=>eligible(p)&&units[p.code]>=3600).length}</button>
   </div>
   <section id="dt-results"></section>
  </dialog>`;
 }

 function layout(g){
  const key=g.key;
  return `<section id="dt-${key}-panel" class="dt-group" data-table="${key}">
   <header class="dt-top"><h2>${L('<b>'+key+'</b> 桌','Table <b>'+key+'</b>')}</h2>
    <span class="dt-summary" id="dt-${key}-state"></span>
    <button type="button" data-batch="${key}" data-do="start" id="dt-${key}-start" class="dt-button">${L('启动本桌','Démarrer la table')}</button>
    <button type="button" data-batch="${key}" data-do="stop" id="dt-${key}-stop" class="dt-button dt-stop" hidden>${L('停止本桌','Arrêter la table')}</button>
   </header>
   ${sessionPanel(g)}
   <div class="dt-grid">${g.posts.map(postCard).join('')}</div></section>`;
 }
 function postCard(t){
  const id=t.id,range=t.mode==='round',hint=pad(id)+' · ';
  const btn=(op,label,cls='',hidden=false)=>`<button type="button" data-do="${op}" id="dt-${op==='answer'?'answerBtn':op}-${id}" class="dt-button ${cls}" ${hidden?'hidden':''}>${label}</button>`;
  return `<article class="dt-panel" data-post="${id}" id="dt-row-${id}">
   <header class="dt-head"><h3>${L('机位','Poste')} <b>${pad(id)}</b></h3>
    <progress id="dt-meter-${id}" max="60" value="0" class="dt-meter" aria-label="${hint+L('电脑实际输出电平','Niveau de sortie du PC')}" hidden></progress>
    <span class="dt-state" id="dt-status-${id}"></span>
    ${btn('start',L('启动','Démarrer'),'dt-go') }${btn('stop',L('暂停','Pause'),'dt-stop',true)}
   </header>
   <div class="dt-body">
    <button type="button" class="dt-product" data-do="pick" id="dt-pick-${id}" aria-haspopup="dialog">
     <span class="dt-kind"><span id="dt-kind-${id}"></span><b id="dt-change-${id}"></b></span>
     <strong id="dt-title-${id}"></strong><small id="dt-pid-${id}"></small>
    </button>
    <button type="button" class="atelier-link one" id="dt-listen-${id}" aria-haspopup="dialog" hidden></button>
    <div id="dt-same-${id}" class="dt-warning" hidden></div>
    <section id="dt-offer-${id}" class="dt-offer" role="status" hidden>
     <strong id="dt-proposal-${id}"></strong><small id="dt-nextid-${id}"></small>
     <p id="dt-progress-${id}"></p><div>${btn('confirm',L('已换好，继续讲','Reprendre'),'dt-go',true)}${btn('retry',L('重试','Réessayer'),'',true)}${btn('cancel',L('取消','Annuler'))}</div>
    </section>
    <div class="dt-upcoming" id="dt-upcoming-${id}">
     ${btn('plan',L('＋ 预选下一款','＋ Prévoir la suite'),'dt-link')}
     ${btn('advance',L('换这款','Passer à cet article'),'',true)}
     ${btn('clear','×','dt-clear',true)}
    </div>
    ${usbDesk.markup(id)}
    <section class="dt-routing" id="dt-route-${id}">
     <select id="dt-sink-${id}" aria-label="${hint+L('选声卡','Sortie audio')}"></select>
     <button type="button" data-usb="quick" class="dt-button" id="dt-quick-${id}">${L('试音','Tester')}</button>
    </section>
    ${usbDesk.panel(id)}
    <p id="dt-error-${id}" class="dt-warning" hidden></p>
    <section id="dt-onair-${id}" class="dt-onair" hidden>
     <div class="dt-livehead"><span id="dt-counter-${id}"></span><span id="dt-count-${id}" class="dt-count"></span></div>
     <div class="dt-speech" lang="fr" id="dt-speech-${id}"></div>
     <div class="dt-cue" id="dt-tip-${id}"></div>
    </section>
    <section id="dt-rhythm-${id}" class="dt-rhythm">
     <div class="dt-controls">
      <select id="dt-style-${id}" aria-label="${hint+L('提醒方式','Rappel')}">
       ${[['shift',L('即将讲完','Fin de série')],['auto',L('本机定时','Minuteur')],['manual',L('只手动','Sans rappel')],['round',L('按轮提醒','Par série')]].map(([k,name])=>`<option value="${k}" ${t.mode===k?'selected':''}>${name}</option>`).join('')}
      </select>
      <label id="dt-period-${id}"><input type="number" min="1" step="1" max="${range?99:360}" value="${range?t.rounds:t.minutes}" id="dt-time-${id}" aria-label="${hint+L('提醒数值','Valeur du rappel')}"> <span id="dt-unit-${id}"></span></label>
      <span class="dt-length" id="dt-length-${id}"></span>
     </div>
     <div class="dt-countdown"><span id="dt-note-${id}"></span>${btn('extend','','',true)}</div>
    </section>
    <details id="dt-extra-${id}" class="dt-extra" hidden>
     <summary>${L('下一句和回应','Suite et réponse')}</summary>
     <div id="dt-path-${id}" class="dt-path"></div>
     <div id="dt-next-${id}" class="dt-next"></div>
     <div><input id="dt-question-${id}" maxlength="300" placeholder="${L('粘贴法语问题','Question en français')}" aria-label="${hint+L('法语问题','Question')}">
      ${btn('answer',L('播放回应','Répondre'))}</div>
     <div id="dt-answer-${id}"></div>
    </details>
    <details id="dt-settings-${id}" class="dt-extra">
     <summary>${L('本机音量和声卡','Volume et sortie')}</summary>
     <div><label for="dt-volume-${id}">${L('人声','Voix')}</label><input id="dt-volume-${id}" type="range" min="30" max="150" step="5" value="${OKAudio.status(id).voicePct}">
      <b id="dt-pct-${id}"></b></div>
     <div class="dt-path" id="dt-output-${id}"></div><div id="dt-session-${id}"></div>
    </details>
   </div></article>`;
 }
 function renderPost(t){
  const id=t.id,p=ensurePlayer(id),s=OKAudio.status(id),prod=selected(t),o=t.offer;
  if(!prod)return;
  const node=k=>part(t,k),put=(k,v)=>text(node(k),v);
  const live=p.playing,ready=o&&canConfirm(t,o),changing=!!o,issue=laneIssue(id),busy=t.busy||p.starting||!!s.preview;
  const fault=(s.fault||p.fault)?explain(s.fault||p.fault):s.bound&&issue?issue:'';
  const tm=t.clock&&t.code===prod.code?clock(t):null;
  const sim=s.simulation,paused=!live&&!!tm;
  const last=!t.trip&&!live&&!sim&&resumeCue(id,prod.code);
  const resume=last?source(t,prod):null;
  lineInfo(t,p,s,live);
  const state=fault?L('请检查','À vérifier'):s.preview?L('测音中','Test'):ready?L('等你换品','À changer'):o?.stage==='draining'?L('正在收句','Fin de phrase'):
    o?.failed?L('请重试','À réessayer'):o?.stage==='checking'?(o.attempt===2?L('重试中','Nouvel essai'):L('准备中','Chargement')):!live?(paused?L('已暂停','En pause'):issue?L('未接线','À connecter'):sim?L('无声演练','Simulation'):source(t,prod).rows.slice(0,8).every(c=>OKOffline.voiceReady?.(c.audioUrl))?L('已就绪','Prêt'):L('已接线','Sortie OK')):
    sim?L('无声演练','Simulation'):p.state==='retry'?L('重试中','Nouvel essai'):p.state==='gap'?L('句间','Respiration'):p.heard?L('播放中','En cours'):L('加载中','Chargement');
  put('status',state);
  node('row').dataset.state=fault?'error':o||live&&tm?.due?'attention':live?'live':'idle';
  node('error').hidden=!fault;put('error',fault);
  node('start').hidden=live||changing;node('start').disabled=!available(t);
  put('start',sim?L('演练','Simuler'):paused||resume?L('继续讲','Reprendre'):L('启动','Démarrer'));
  node('stop').hidden=!live;node('stop').disabled=busy;
  node('route').hidden=live;
  node('sink').disabled=busy||changing&&o.stage!=='select';
  usbDesk.render(id);
  node('pick').disabled=busy||changing||!!t.trip;node('row').dataset.guided=String(!!t.trip);
  put('kind',prod.code+' · '+(short(prod)?L('短款','Série courte'):units[prod.code]>=3600?L('一小时以上','1 h et plus'):units[prod.code]<900?L('日常讲解','Découverte'):L('主推','Principal')));
  put('title',desc(prod));put('pid','ID '+prod.pid);
  const audition=window.SampleRoom?.summary(prod.code);
  node('listen').hidden=!audition;
  if(audition)put('listen',L('样品试听','Écouter au casque')+'  ·  '+audition);
  put('change',t.trip?L('第 '+(t.trip.step+1)+' / 5 款','Article '+(t.trip.step+1)+' / 5'):o?L('当前','En place'):(live?L('换商品','Changer'):L('选商品','Choisir'))+'  ⌄');
  const also=elsewhere(t,prod.code);
  node('same').hidden=!also;
  put('same',L('同款也在机位 ','Même article au poste ')+also);
  if(!also&&!live&&!changing&&['OKV-03','OKV-13'].includes(prod.code)){
   node('same').hidden=false;
   put('same',prod.code==='OKV-03'?L('核对实物为 12 块、166 克，留意节日版规格。','Vérifiez les 12 biscuits et le poids de 166 g, surtout pour une boîte de Noël.'):L('请核对牙膏系列和 75 毫升规格，勿与亮白款混用。','Vérifiez la mention Soin Anti-Caries et le volume de 75 ml sur le tube.'));
  }
  node('offer').hidden=!o;
  if(o){
   const item=byCode(o.code),bad=problem(t,o,id);
   const filled=o.lead?.filter(r=>OKOffline.voiceReady?.(r.audioUrl)).length||0;
   put('proposal',(o.initial?L('准备播放','Démarrage'):L('下一款','À suivre'))+' · '+o.code+' '+desc(item));
   put('nextid','ID '+item.pid);
   put('progress',bad|| (o.stage==='select'?L('检查声卡和音频后重试。','Vérifiez la sortie et réessayez.'):
    o.stage==='checking'?(o.attempt===2?L('网络慢，正在自动重试…','Nouvel essai automatique…'):o.lead&&filled<o.lead.length?L('提前准备讲解 ','Préparation des voix · ')+filled+' / '+o.lead.length:L('检查音频中…','Vérification du son…')):
    ready?L('本机已收句。换好这台的实物和商品卡后再继续。','Voix en pause. Changez le produit et sa fiche sur ce téléphone avant de reprendre.'):
    L('本机还在讲，先保留原商品。','Laissez l’article en place jusqu’à la fin de la phrase.')));
   node('offer').dataset.ready=String(!!ready);
   node('confirm').hidden=!ready||o.initial;node('confirm').disabled=!ready;
   node('retry').hidden=o.stage!=='select';node('retry').disabled=busy||!!issue||!!o.live&&!live;
  }
  node('upcoming').hidden=changing||!!t.trip&&!t.next;
  const next=byCode(t.next);
  put('plan',next?L('下款 · ','Ensuite · ')+next.code+' '+desc(next):L('＋ 预选下一款','＋ Prévoir la suite'));
  node('plan').disabled=busy||!!t.trip;node('plan').title=next?desc(next):'';
  node('clear').hidden=node('advance').hidden=!next;node('advance').disabled=busy;
  const blocked=occupied(t);
  const inProgress=t.trip&&deskOf(t).posts.find(x=>x!==t&&x.offer&&!x.offer.initial);
  if(t.trip){
   node('clear').hidden=true;node('advance').hidden=!next||!live;
   node('advance').disabled=!!(busy||blocked||inProgress||!live);
   node('advance').classList.toggle('dt-go',!!tm?.due&&!blocked);
  }
  node('clear').title=L('清除预选','Effacer la sélection');
  put('advance',live?L('换这款','Passer à la suite'):L('选这款','Choisir'));
  node('onair').hidden=!live||!!ready;
  if(live&&tm){
   put('counter',L('本款 ','Article ')+mmss(Math.floor(tm.elapsed/1000)));
   const line=p.heard&&p.seg?p.seg.text:p.state==='gap'&&p.lastLine?.code===t.code?p.lastLine.text:'';
   put('speech',line||state);put('tip',displayTips(prod,tm)[0]);
  }
  node('rhythm').hidden=!!o;
  node('style').hidden=!!t.trip;node('period').hidden=!!t.trip||['manual','shift'].includes(t.mode);
  put('unit',t.mode==='round'?L('轮',t.rounds>1?'tours':'tour'):L('分钟','min'));
  put('length',lengthLabel(prod.code));
  const due=live&&tm?.due;
  node('rhythm').dataset.due=String(!!due);
  node('extend').hidden=!due||!!t.trip;
  put('extend',t.mode==='shift'?L('这款继续','Garder cet article'):t.mode==='round'?L('再讲一轮','Encore un tour'):'＋ '+t.minutes+' min');
  const lead=short(prod)?14:40;
  const before=t.mode==='round'?units[prod.code]*t.rounds-lead:t.minutes*60;
  const remain=tm?Math.ceil(tm.left/1000):before;
  const info=live&&tm?progress(p,prod):null;
  const detail=info?(info.round>1?L('已循环 · 第 '+info.round+' 轮','Rediffusion · série '+info.round):L('约 '+mmss(Math.ceil(info.remaining/1000))+' 后循环','Reprise dans ≈ '+mmss(Math.ceil(info.remaining/1000)))):short(prod)?L('短讲解，播完会循环','Série courte · lecture en boucle'):L('讲完循环，不会自动换品','Lecture en boucle · changement manuel');
  const leftInSeries=resume?mmss(Math.ceil(resume.rows.reduce((a,r)=>a+timing[r.id][0]+timing[r.id][1],0)/1000)):'';
  if(info&&!t.trip&&t.mode!=='shift')put('length',detail);
  const restart=resume&&(resume.round>1?L('已讲过一轮 · 第 '+resume.round+' 轮','Déjà diffusé · série '+resume.round):L('接着上次讲 · 本轮还剩约 ','Suite · il reste ≈ ')+leftInSeries);
  put('note',restart|| (t.mode==='shift'?(due?L('现在方便换品吗？','Changer si besoin'):detail):t.mode==='manual'?L('手动换品，语音循环','Lecture en boucle, sans rappel'):
   due?L('可以换品了，语音会继续','Vous pouvez changer d’article'):
   paused?L('提醒已暂停','Rappel en pause'):
   (live?L('约 ','Rappel dans ≈ '):L('开始后约 ','Rappel après ≈ '))+mmss(Math.max(0,remain))+L(' 后提醒','')));
  if(t.trip){
   const done=deskOf(t).played>=SIX;
   const msg=done?L('6 小时已到，手动收尾','6 h écoulées · terminez'):
    !next?L('最后一款，6 小时收尾','Dernier article · fin à 6 h'):
    blocked&&due?L('等 '+pad(blocked.id)+' 号放回 '+t.next,'Attendez que le poste '+pad(blocked.id)+' libère '+t.next):
    inProgress?L('先换好 '+pad(inProgress.id)+' 号','Terminez le poste '+pad(inProgress.id)):
    due?L('现在换 '+t.next+'，先等收句','Passez à '+t.next+' en fin de phrase'):
    L('本桌到 '+hh(when(t))+' 换 '+t.next,'À '+hh(when(t))+' → '+t.next);
   put('note',msg);
   if(info)put('length',detail);
  }
  node('extra').hidden=!live||changing;
  node('answer').hidden=!node('answer').textContent;
  node('answerBtn').disabled=!live||changing||!node('question').value.trim();
  if(document.activeElement!==node('volume'))node('volume').value=s.voicePct;
  put('pct',s.voicePct+'%');put('output',s.bound?s.sinkLabel||state:issue||state);
  put('session',L('本机累计 ','Durée du poste ')+fmtHms(Math.floor((t.previous+((tm||clock(t))?.elapsed??0))/1000)));
 }
 function render(){
  if(!visible||!$('dt-B-panel'))return;
  for(const g of groups){
   review(g);
   const playing=g.posts.filter(active).length,waiting=g.posts.some(t=>t.offer||t.busy);
   const started=playing>0||waiting;
   const held=g.posts.filter(t=>active(t)&&ensurePlayer(t.id).state==='hold').length;
   const summary=L((playing-held)+' 路播放',(playing-held)+' en lecture')+(held?L(' · '+held+' 路等换品',' · '+held+' en attente'):'');
   const start=$('dt-'+g.key+'-start');
   start.hidden=started;start.disabled=!groupReady(g);
   const sim=g.posts.every(t=>OKAudio.status(t.id).simulation);
   text(start,sim?L('整桌演练','Simuler la table'):L('启动本桌','Démarrer la table'));
   $('dt-'+g.key+'-stop').hidden=!started;
   const missing=g.posts.filter(t=>laneIssue(t.id)).length;
   text($('dt-'+g.key+'-state'),playing?summary:
    missing?L('先识别声卡，再逐台测音','Détectez et testez les sorties'):
    L('核对每台的实物和商品卡','Vérifiez chaque produit et sa fiche'));
   for(const t of g.posts)renderPost(t);
  }
 }
 return {activate,newDay,connect,open,labels,inTable,taking,hold,render,plan,remember,alternate,stoppedAll,refreshDevices,
  participating:id=>!visible||scope.includes(at(id).desk),product:id=>visible?selected(at(id)):null,
  next:id=>visible?(at(id).offer?.code||at(id).next||''):'',
  enabled:()=>visible,clips:(id,p)=>byRole(p,id)};
})();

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
 tableDesk.open();
 renderGuideContent();
}
bootstrap().catch(err=>{
 console.error(err);
 $('engine-pill').textContent=L('打开失败：请联网后点重试，直播期间不要刷新其他页面。','Connexion nécessaire. Réessayez en ligne sans recharger une régie en direct.');
 $('btn-start-all').disabled=true;
 const retry=$('btn-sync-manifest');retry.textContent=L('重试加载','Réessayer');retry.onclick=()=>location.reload();
});
