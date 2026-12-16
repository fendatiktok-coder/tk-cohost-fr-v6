// OKAVOL · V6 / bilingual studio controls (classic script).
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const by = (sel, root = document) => root.querySelector(sel);
  const all = (sel, root = document) => root.querySelectorAll(sel);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const txt = (target, value) => {
    const node = typeof target === 'string' ? $(target) : target;
    const str = String(value ?? '–');
    if (node && node.textContent !== str) node.textContent = str;
  };
  const put = (id, val) => {
    const el = $(id);
    if (el && el.value !== String(val)) el.value = String(val);
  };
  const prop = (el, key, val) => {
    if (el && el.getAttribute(key) !== String(val)) el.setAttribute(key, val);
  };
  const fmt = v => v == null || v === '' ? '–' : v;
  const n2 = n => String(n).padStart(2, '0');
  function clock(seconds) {
    if (!Number.isFinite(seconds)) return '–';
    const s = Math.max(0, Math.floor(seconds));
    return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n2).join(':');
  }
  const ids = [1, 2, 3, 4, 5, 6];
  let headerObserver, pendingPreview;
  const channels = ['voice', 'music', 'mix'];
  const glyph = {
    check: 'M22 11.5v.5a10 10 0 1 1-5.7-9M8 11.5l4 4L22 5',
    mixer: 'M4 4v10m0 4v2M12 4v3m0 4v9M20 4v8m0 4v4M1 14h6v4H1zm8-7h6v4H9zm8 5h6v4h-6z',
    tools: 'M4 7h16M4 12h16M4 17h16',
    close: 'M6 6l12 12M18 6 6 18',
    music: 'M10 17V5l11-2v12M10 17c0 4-7 5-7 1s7-5 7-1M21 15c0 4-7 5-7 1s7-5 7-1',
    cache:'M3 15v4c0 1 1 2 2 2h14c1 0 2-1 2-2v-4M12 3v12m-5-5 5 5 5-5',
    next: 'M19 5v14M5 5l11 7-11 7z',
    prev: 'M5 5v14M19 5 8 12l11 7z',
    jump: 'M7 7h10v10M17 7 7 17',
    down: 'M6 9l6 6 6-6'
  };
  const icon = k => `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[k]}"/></svg>`;
  const button = (cmd, label, attr='', style='btn-outline') =>
    `<button type="button" class="btn ${style}" data-v6="${cmd}" ${attr}>${label}</button>`;
  const list = options => Object.entries(options).map(([k,v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('');
  let api, snapshot, timer, toastTimer, events, generation=0, preflightId=0, checking=false;
  let lang, panel='', detail=0, scope=1, audition=1, trackKey='', refreshing=false;
  let lastError='';
  const t = (zh, fr) => lang === 'fr' ? fr : zh;
  const name = id => t(`${id} 号机`, `Poste ${id}`);
  const signal = k => ({voice:t('人声','Voix'), music:t('音乐','Musique'), mix:t('混音','Mix')})[k];
  const booth = id => snapshot.booths?.find(b => Number(b.id) === Number(id));
  const network = () => snapshot.online === true ? t('在线','En ligne') : snapshot.online === false ? t('离线','Hors ligne') : t('网络未知','Réseau inconnu');
  const level = v => ['ok','warn','error'].includes(v) ? v : 'idle';
  const stateWord = sev => ({ok:t('正常','OK'),warn:t('注意','À vérifier'),error:t('异常','Erreur')})[sev] || '–';
  const cacheSummary = c => `${fmt(c?.done)} / ${fmt(c?.total)}`;
  function statusCache(c) {
    if (c?.ready) return t('可离线重开','Réouverture hors ligne prête');
    if (c?.failed) return t(`${c.failed} 项失败`,`${c.failed} échec(s)`);
    if (c?.busy) return t('缓存中','En cours');
    if (c?.playable && !c.sw) return t('可离线播放，别关网页','Lecture locale, garder la page ouverte');
    return t('离线未就绪','Hors ligne non prêt');
  }
  function announce(message, error=false) {
    clearTimeout(toastTimer);
    const el = $('v6-feedback');
    if (!el) return;
    txt(el,message);
    el.hidden=false;
    el.dataset.sev = error ? 'error' : 'ok';
    toastTimer = setTimeout(() => { el.hidden=true; }, error ? 8000 : 3500);
  }
  function fail(ex) {
    console.error('[Studio UI]', ex);
    announce(ex?.message || t('操作未成功，请重试。','Échec de l’opération. Réessayez.'), true);
  }
  async function send(cmd, id, payload, trigger) {
    const run = generation;
    if (trigger?.disabled) return;
    if (trigger) trigger.disabled = true;
    try {
      const result = await api.action(cmd, id, payload);
      if (run !== generation) return;
      if (cmd === 'copyMusic' && result !== false) announce(t('已应用到全部机位','Réglages appliqués aux six postes'));
      refresh();
      return result;
    } catch (ex) {
      if (run === generation) { refresh(); fail(ex); }
    } finally {
      if (trigger) trigger.disabled = false;
    }
  }
  function reveal(el, focus=false) {
    if (!el) return;
    if (focus) {
      if (el.tabIndex < 0) el.tabIndex = -1;
      el.focus({preventScroll:true});
    }
    el.scrollIntoView({block:'start',behavior:'instant'});
  }

  // Keep the V5 nodes themselves: their listeners, language bindings and current selections survive.
  function shell() {
    if ($('v6-desk')) return;
    const top = by('.action-bar');
    if (!top || !$('booths-grid')) throw new Error('Missing console container');
    const keys = ['btn-unlock-audio','btn-start-all','btn-stop-all','btn-sync-manifest','watchdog-badge',
      'btn-wiring-guide','btn-export-catalog','btn-export-csv'];
    const nodes = Object.fromEntries(keys.map(k => [k,$(k)]));
    const monitor = by('.monitor-box');
    const pending = [...all('button, a.btn, input[type=file], [data-v6-tool]',top)]
      .filter(n=>!keys.includes(n.id)&&!n.parentElement.closest('[data-v6-tool]'));
    top.innerHTML = `<div class="v6-primary"></div><div class="v6-nav"></div><div class="v6-route"></div>`;
    const shelf = document.createElement('div');
    shelf.id='v6-desk';
    shelf.innerHTML = `<div id="v6-feedback" hidden role="status"></div>
      <section id="v6-preflight" class="v6-pane" hidden></section>
      <section id="v6-mixer" class="v6-pane" hidden></section>
      <section id="v6-tools" class="v6-pane" hidden>
        <div id="v6-tools-title"></div><div id="v6-tools-buttons" class="v6-row"></div><div id="v6-cache"></div>
      </section>
      <section id="v6-overview"></section>`;
    $('booths-grid').before(shelf);
    const place = (dest, ...items) => by(dest).append(...items.filter(Boolean));
    place('.v6-primary',nodes['btn-start-all'],nodes['btn-stop-all']);
    place('.v6-route',nodes['btn-unlock-audio'],monitor);
    place('#v6-tools-buttons',...keys.slice(3).map(k=>nodes[k]), ...pending);
  }
  const heading = (title,desc='') =>
    `<div class="v6-heading"><div><h2>${title}</h2>${desc?`<p>${desc}</p>`:''}</div>` +
    button('close', icon('close'),`aria-label="${t('收起','Fermer')}"`, 'v6-icon') + '</div>';
  function labelActions() {
    txt('btn-unlock-audio', t('识别 USB 声卡','Détecter les cartes USB'));
    txt(by('.monitor-box > span'),t('监听耳机','Casque'));
    txt('btn-start-all',t('▶︎ 全部开始','▶︎ Tout démarrer'));
    txt('btn-stop-all',t('Ⅱ 全部暂停','Ⅱ Tout arrêter'));
    txt(by('[data-i18n="kpiDone"]'),t('口播达标','Objectif voix'));
    prop($('kpi-qualified'),'title',t('本机台账，不代表平台有效直播时长。','Registre local, pas le temps de direct validé par la plateforme.'));
    prop($('goal-hours-select'),'aria-label',t('每日口播目标','Objectif vocal par jour'));
    prop($('btn-close-wiring'),'aria-label',t('关闭','Fermer'));
    for (const opt of all('#goal-hours-select option')) txt(opt,`${opt.value} ${t('小时','h')}`);
  }
  function translate() {
    const tools = t('工具','Outils');
    by('.v6-nav').innerHTML =
      button('preflight', icon('check') + t('一键开播体检','Vérifier avant le direct'), 'id="v6-check-btn" aria-controls="v6-preflight"', 'v6-check') +
      button('mixer',icon('mixer')+t('音乐与试听','Musique et écoute'),'id="v6-mix-btn" aria-controls="v6-mixer"') +
      button('tools',icon('tools')+tools,'id="v6-tools-btn" aria-controls="v6-tools"');
    labelActions();
    buildOverview();
    buildMixer();
    $('v6-tools-title').innerHTML = heading(t('工具与离线资源','Outils et ressources hors ligne'));
    $('v6-cache').innerHTML = `<div class="v6-cache-row">
      <div><b id="v6-offline-state"></b><progress id="v6-offline-progress"></progress><p id="v6-offline-count"></p></div>
      <div class="v6-row">${button('retryCache',icon('cache')+t('重试缺失','Réessayer les fichiers manquants'),'id="v6-retry"')}
        ${button('redownload', t('重新下载全部','Tout retélécharger'),'id="v6-redownload"','btn-ghost')}</div>
      </div>`;
    prop($('v6-offline-progress'),'aria-label',t('缓存进度','Progression du téléchargement'));
    preflightId++; checking=false;
    $('v6-preflight').innerHTML=heading(t('开播体检','Vérification avant le direct'))+'<div id="v6-results"></div>';
    if (panel === 'preflight') check();
    for (const el of all('[data-v6-extension]')) el.remove();
    show(panel,false);
  }
  function show(key, scroll=true) {
    panel=key;
    for (const k of ['preflight','mixer','tools']) {
      $('v6-'+k).hidden = k!==key;
      prop(by(`.v6-nav [data-v6="${k}"]`),'aria-expanded',k===key);
    }
    if (key && scroll) reveal($('v6-'+key));
  }


  function meters(id) {
    return `<span class="v6-levels">${channels.map(k=>`<span class="v6-level v6-${k}"><span>${signal(k)}</span><span class="v6-tube" aria-hidden="true"><i id="v6-${id}-${k}-fill"></i></span><span class="v6-db" id="v6-${id}-${k}">–</span></span>`).join('')}</span>`;
  }
  function updateLevels(key, levels) {
    for (const k of channels) {
      const raw = levels?.[k];
      const valid = Number.isFinite(raw);
      const db = valid ? Math.min(0,Math.max(-90,Math.round(raw))) : -90;
      const id = `v6-${key}-${k}`;
      txt(id, !valid ? '–' : db===-90 ? '≤−90' : String(db).replace('-','−'));
      const bar=$(id+'-fill');
      const pct = Math.max(0,Math.round(100*(db+72)/72));
      if (bar && bar.dataset.pct !== String(pct)) {
        bar.style.transform = `scaleX(${pct/100})`;
        bar.dataset.pct=String(pct);
        bar.classList.toggle('v6-hot', db>=-3);
      }
    }
  }
  function buildOverview() {
    const tiles = ids.map(id => `<div class="v6-channel" id="v6-ch-${id}">
      <button type="button" class="v6-view" data-v6="detail" data-id="${id}" aria-controls="v6-detail" aria-expanded="false">
        <span class="v6-signal"><b>${n2(id)}</b><span id="v6-status-${id}"></span>${icon('down')}</span>
        <span class="v6-code"><span id="v6-code-${id}"></span><span id="v6-next-${id}"></span></span>
        ${meters(id)}
      </button>
      <button type="button" class="v6-goto" data-v6="locate" data-id="${id}"><span id="v6-sink-${id}"></span>${icon('jump')}</button>
      <span id="v6-alarm-${id}" class="v6-alarm" hidden></span>
    </div>`).join('');
    $('v6-overview').innerHTML = `<div class="v6-overhead"><h2>${t('机位总览','Vue des postes')} <small>dBFS</small></h2>
      <div class="v6-sys">
      <span id="v6-count"></span><span id="v6-network"></span>
      ${button('tools','',`id="v6-mini-cache" aria-controls="v6-tools"`,'v6-text')}
      </div></div>
      <p id="v6-shared-issue" role="status" hidden></p>
      <div class="v6-bank">${tiles}</div>
      <div id="v6-detail" class="v6-pane" hidden></div>`;
    renderDetail();
  }
  function renderDetail() {
    const box = $('v6-detail');
    box.hidden = !detail;
    for (const el of all('.v6-view')) prop(el,'aria-expanded',Number(el.dataset.id)===detail);
    if (!detail) { box.replaceChildren(); return; }
    const stats = {
      sink:t('声卡输出','Sortie audio'), network:t('网络','Réseau'),
      cache:t('离线资源','Ressources locales'), failures:t('播放失败','Échecs de lecture'),
      recoveries:t('自动恢复','Reprises automatiques'), silence:t('异常静音','Silence anormal'),
      today:t('今日口播 · 巴黎','Voix du jour · Paris'), run:t('本次连续运行','Session en cours'),
      dayrun:t('今日运行 · 含演练','Activité du jour, essais inclus'), fault:t('页面内故障时长 · 含演练','Pannes depuis l’ouverture, essais inclus')
    };
    const data=`data-id="${detail}"`;
    box.innerHTML = `<div class="v6-heading"><h3>${name(detail)} · <span id="v6-det-status"></span></h3>
      ${button('fold',icon('close'),`aria-label="${t('收起','Fermer')}"`,'v6-icon')}</div>
      <p id="v6-det-issue" class="v6-issue" hidden></p>
      <b id="v6-det-product"></b><p id="v6-det-line"></p>
      <dl class="v6-stats">${Object.entries(stats).map(([k,label]) => `<div><dt>${label}</dt><dd id="v6-det-${k}"></dd></div>`).join('')}</dl>
      <p>${t('口播按电脑实际播放进度记录，演练不计入。运行时间不是平台有效直播时长。','Le registre compte la voix lue sur ordinateur, hors simulation. La durée de fonctionnement ne correspond pas au temps de direct validé par la plateforme.')}</p>
      <div class="v6-row">
      ${button('toggle','',`id="v6-det-toggle" ${data}`, 'btn-primary')}
      ${button('locate',t('查看机位','Voir le poste')+icon('jump'),data)}
      ${button('mixer',t('音乐与试听','Musique et écoute'),data)}
      ${button('reload',t('重载音频','Recharger l’audio'),data)}
      ${button('restart',t('重启这台','Redémarrer ce poste'),data)}
      </div>`;
  }
  function updateDetail(b) {
    const now = fmt(b.current);
    const next = fmt(b.next);
    txt('v6-det-status',b.simulation ? `${t('演练','Simulation')} · ${fmt(b.status)}` : fmt(b.status));
    txt('v6-det-issue',b.issue);
    $('v6-det-issue').hidden=!b.issue;
    prop($('v6-det-issue'),'data-sev',level(b.severity));
    txt('v6-det-product',t(`当前：${now}　下一件：${next}`,`Article actuel : ${now}　Suivant : ${next}`));
    txt('v6-det-line',b.line || t('当前无人声话术','Aucune phrase en cours'));
    txt('v6-det-sink',b.sink || t('未绑定','Non attribuée'));
    txt('v6-det-network',network());
    txt('v6-det-cache',cacheSummary(b.cache)+' · '+statusCache(b.cache));
    txt('v6-det-failures',b.failures);
    txt('v6-det-recoveries',b.recoveries);
    txt('v6-det-silence',`${Math.max(0,Math.floor(b.silentSec ?? b.silenceSec ?? 0))} s`);
    txt('v6-det-today',clock(b.todaySec));
    txt('v6-det-run',clock(b.runSec));
    txt('v6-det-dayrun',clock(b.todayRunSec));
    txt('v6-det-fault',clock(b.faultSec));
    txt('v6-det-toggle',b.running?t('暂停这台','Arrêter ce poste'):t('启动这台','Démarrer ce poste'));
    $('v6-det-toggle').disabled=!!$('btn-toggle-'+b.id)?.disabled;
  }
  function updateOverview() {
    const feed = snapshot.booths||[];
    const running = feed.filter(b=>b.running&&!b.simulation).length;
    const simulated = feed.filter(b=>b.running&&b.simulation).length;
    const issues = feed.filter(b=>b.severity==='error').length;
    const count = [t(`已启动 ${running} / 6`,`${running} / 6 démarrés`)];
    if (simulated) count.push(t(`演练 ${simulated}`,`Simulation : ${simulated}`));
    if (issues) count.push(t(`异常 ${issues}`,`À corriger : ${issues}`));
    txt('v6-count',count.join(' · '));
    prop($('v6-count'),'data-sev',issues?'error':'idle');
    txt('v6-network',network());
    prop($('v6-network'),'data-sev',snapshot.online?'ok':'warn');
    const c=snapshot.cache;
    txt('v6-mini-cache',`${t('缓存','Cache')} ${cacheSummary(c)}${c?.failed?t(` · 失败 ${c.failed}`,` · ${c.failed} échec(s)`):''} ›`);
    prop($('v6-mini-cache'),'data-sev',c?.failed?'error':c?.ready?'ok':'idle');
    if (panel==='tools') {
      txt('v6-offline-state',statusCache(c));
      const disk=Number.isFinite(c?.freeBytes) ? `${(c.freeBytes / 2**30).toFixed(2)} ${t('GB','Go')}` : t('未知','inconnu');
      txt('v6-offline-count',`${cacheSummary(c)} · ${t('下载失败','Échecs')} ${fmt(c?.failed)} · ${t('可用空间','Espace disponible')} ${disk}`);
      const progress=$('v6-offline-progress');
      if (c?.total>0) { prop(progress,'max',c.total); prop(progress,'value',c.done||0); } else progress.removeAttribute('value');
      for (const id of ['v6-retry','v6-redownload']) $(id).disabled = !!c?.busy || refreshing;
    }
    const common = feed.length === ids.length && feed[0].issue && feed.every(b=>b.severity==='error'&&b.issue===feed[0].issue) ? feed[0].issue : '';
    $('v6-shared-issue').hidden = !common;
    const allUnbound = common && feed.every(b=>b.verified===false && b.status===t('未绑定','Sans sortie'));
    txt('v6-shared-issue', allUnbound ?
      t('请先识别 USB 声卡，再给每台手机选择独立输出。','Détectez les cartes USB, puis attribuez une sortie distincte à chaque téléphone.') :
      common ? t('全部机位：','Tous les postes : ') + common : '');
    for (const id of ids) {
      const b=booth(id)||{};
      const tile=$('v6-ch-'+id);
      const state = b.simulation ? `${t('演练','Test')} · ${fmt(b.status)}` : fmt(b.status);
      prop(tile,'data-sev',level(b.severity));
      prop(tile,'data-running',!!b.running);
      prop(tile,'data-shared',!!common);
      txt('v6-status-'+id,state);
      txt('v6-code-'+id,fmt(b.current));
      txt('v6-next-'+id,b.next ? '→ '+b.next : '');
      txt('v6-sink-'+id,b.verified===false?t('前往绑定声卡','Attribuer une sortie'):b.sink || t('查看机位','Voir le poste'));
      const alarm=$('v6-alarm-'+id);
      const msg = b.severity==='error'&&!common ? b.issue : '';
      alarm.hidden=!msg;
      txt(alarm,msg||'');
      const jump=by('.v6-goto',tile);
      prop(jump,'title',`${name(id)} · ${b.sink || t('未绑定','Non attribuée')}`);
      prop(jump,'aria-label',t(`前往 ${name(id)}`,`Afficher le poste ${id}`));

      prop(by('.v6-view',tile),'title',`${name(id)} · ${t('查看详情','Voir le détail')} · ${b.line||state}`);
      updateLevels(id,b.levels);
      if (detail===id) updateDetail(b);
      if (b.id) updateCard(b);
    }
  }

  async function check() {
    if (checking) return;
    const seq=++preflightId;
    checking=true;
    const listView=$('v6-results');
    const words={error:t('异常','Erreur'),warn:t('注意','À vérifier'),ok:t('正常','OK')};
    txt(listView,t('正在静默检查，请稍等…','Vérification silencieuse en cours…'));
    try {
      const results=await api.action('preflight',0);
      if (seq!==preflightId) return;
      if (!Array.isArray(results) || !results.length) throw new Error(t('没有检测结果，请重试。','Aucun résultat. Réessayez.'));
      const rows=results.map(item => ({...item,level:Object.hasOwn(words,item.level)?item.level:'warn'}));
      const order=Object.keys(words);
      rows.sort((a,b)=>order.indexOf(a.level)-order.indexOf(b.level));
      const counts=order.map(sev=>`<span data-sev="${sev}">${words[sev]} · ${rows.filter(r=>r.level===sev).length}</span>`).join('');
      const items=rows.map(r=>{
        const id=Number(r.id);
        const hasId=ids.includes(id);
        const goCache=/缓存|cache|本路资源|ressources/i.test(r.label);
        const goMusic=/音乐|musique/i.test(r.label);
        const goUsb=/声卡权限|accès aux sorties/i.test(r.label);
        const goHeadphones=/耳机|casque/i.test(r.label);
        const dest=goCache?'tools':goMusic?'mixer':goUsb?'usbFocus':goHeadphones?'monitorFocus':hasId?'locate':'';
        const label=goCache?t('查看缓存','Voir le cache'):goMusic?t('音乐','Musique'):goUsb?t('定位声卡','Accès USB'):goHeadphones?t('选择耳机','Casque'):t('去处理','Voir le poste');
        return `<li data-sev="${r.level}"><b>${stateWord(r.level)}</b><div><strong>${hasId?name(id)+' · ':''}${esc(r.label)}</strong><p>${esc(r.message)}</p></div>
          ${dest && r.level!=='ok' ? button(dest,label+icon('jump'),`data-id="${id}"`,'btn-outline btn-sm'):''}</li>`;
      }).join('');
      const time=new Date().toLocaleTimeString(lang==='fr'?'fr-FR':'zh-CN',{hour12:false});
      listView.innerHTML=`<div class="v6-row v6-check-info">${counts}<small>${time} · ${t('本次结果，未向手机发声。变更后请复查。','Résultat à cet instant. Aucun son envoyé au téléphone. Relancez après tout changement.')}</small>${button('preflight',t('重新检查','Revérifier'))}</div><ul class="v6-list">${items}</ul>`;
    } catch(ex) { if (seq===preflightId) { txt(listView,ex?.message||t('请重试','Réessayez')); fail(ex); } }
    finally { if(seq===preflightId) checking=false; }
  }


  function buildMixer() {
    trackKey='';
    const group = {0:t('全部机位','Les six postes'), ...Object.fromEntries(ids.map(id=>[id,name(id)]))};
    const modes = {loop:t('单曲循环','En boucle'),sequence:t('顺序播放','Dans l’ordre'),shuffle:t('随机播放','Aléatoire'),auto:t('自动轮换','Rotation automatique')};
    const ducks = {off:t('关闭','Aucune'),weak:t('弱','Légère'),medium:t('中','Modérée'),strong:t('强','Forte'),custom:t('自定义','Personnalisée')};
    const source=Object.fromEntries(ids.map(id=>[id,name(id)]));
    const prev=t('上一首','Titre précédent'),next=t('下一首','Titre suivant');
    const previews=channels.map(k=>button('preview',({voice:t('只听人声','Voix seule'),music:t('只听音乐','Musique seule'),mix:t('听最终混音','Mix final')})[k],`data-kind="${k}" aria-pressed="false"`)).join('');
    $('v6-mixer').innerHTML=heading(t('音乐与试听','Musique et écoute'),t('调整立即影响所选机位；只有试听按钮的声音单独送入耳机。调试请选停播机位。','Les réglages modifient aussitôt le son du poste choisi. Seul l’essai est réservé au casque. Faites vos essais sur un poste à l’arrêt.'))+`<div class="v6-mixer-grid">
      <div class="v6-settings">
        <div class="v6-row">
          <label class="v6-inline">${t('调整范围','Appliquer à')}<select id="v6-scope">${list(group)}</select></label>
          <label class="v6-switch"><input type="checkbox" id="v6-enabled" data-v6-field="enabled"><span>${t('音乐','Musique')}</span></label>
          ${button('copyMusic',t('音乐配置应用到全部机位','Copier la musique sur les six postes'),'id="v6-copy"','v6-text')}
        </div>
        <p id="v6-mixed-hint" class="v6-issue" data-sev="warn" hidden></p>
        <div class="v6-song-row">
          ${button('prev',icon('prev'),`aria-label="${prev}" title="${prev}"`)}
          <select data-v6-field="trackId" id="v6-track" aria-label="${t('选择曲目','Choisir un titre')}"></select>
          ${button('next',icon('next'),`aria-label="${next}" title="${next}"`)}
        </div>
        <div class="v6-field-row">
          <label>${t('播放模式','Mode de lecture')}<select id="v6-mode" data-v6-field="mode">${list(modes)}</select></label>
          <label>${t('说话时降低音乐','Baisse pendant la parole')}<select id="v6-duck" data-v6-field="duck">${list(ducks)}</select></label>
        </div>
        <label class="v6-range" id="v6-duck-row" hidden><b>${t('降低幅度','Réduction')}</b>
          <input type="range" min="0" max="20" step="1" id="v6-duckDb" data-v6-field="duckDb"><output for="v6-duckDb" id="v6-db-out"></output>
        </label>
        <label class="v6-range v6-speech"><b id="v6-speech-label">${t('人声音量','Volume voix')}</b>
          <input type="range" min="30" max="150" step="5" id="v6-voice" data-v6-field="voice"><output for="v6-voice" id="v6-voice-out"></output>
        </label>
        <label class="v6-range"><b>${t('音乐音量','Volume musical')}</b>
          <input type="range" min="0" max="100" step="1" id="v6-volume" data-v6-field="volume"><output for="v6-volume" id="v6-vol-out"></output>
        </label>
        <div class="v6-row v6-import">
          ${button('upload',t('导入我的音乐','Importer un morceau'),'id="v6-upload-btn"','btn-ghost')}
          <input type="file" id="v6-upload" hidden accept="audio/*">
          <small>${t('仅存于本浏览器，限 25 MB、1 秒至 10 分钟。需有商业直播使用权。','Dans ce navigateur uniquement. 25 Mo max., de 1 s à 10 min. Droits de diffusion commerciale requis.')}</small>
        </div>
      </div>
      <div class="v6-audition">
        <div class="v6-row">
          <label id="v6-audition-label" class="v6-inline">${t('试听机位','Poste à écouter')}<select id="v6-audition">${list(source)}</select></label>
          <b id="v6-audition-name"></b>
          <b id="v6-audio-state"></b>
        </div>
        <div class="v6-title-now">${icon('music')}<strong id="v6-song"></strong></div>
        <div class="v6-audio-meter">${meters('head')}<small id="v6-meter-unit"></small></div>
        <div id="v6-route-slot"></div>
        <div class="v6-row v6-preview">${previews}${button('preview',t('停止试听','Arrêter l’essai'),'data-kind="stop"','btn-ghost')}</div>
        <p id="v6-headphones" role="status"></p>
        <p>${t('试听只进耳机，会接替实时监听。电脑端混音不等于手机或观众听到的声音。','L’essai au casque remplace le retour en direct. Le mix de l’ordinateur peut différer du son capté par le téléphone ou entendu par le public.')}</p>
      </div>
    </div>`;
  }
  function fillTracks(tracks) {
    const title = s => (lang==='fr'?s.fr:s.zh) || s.fr || s.zh || s.id;
    const key = JSON.stringify(tracks.map(tr=>[tr.id,tr.style,title(tr)]));
    if (key===trackKey) return;
    trackKey=key;
    const styles={cafe:t('法式咖啡厅','Café parisien'),jazz:t('轻爵士','Jazz doux'),shop:t('轻快购物','Boutique pop'),piano:t('舒缓钢琴','Piano calme'),home:t('温馨生活','Cocon'),custom:t('我的音乐','Mes morceaux')};
    const groups=new Map(Object.keys(styles).map(k=>[k,[]]));
    for (const tr of tracks) (groups.get(tr.style)||groups.get('custom')).push(tr);
    const select=$('v6-track');
    select.replaceChildren();
    for (const [style,group] of groups) {
      if (!group.length) continue;
      const tag=document.createElement('optgroup');
      tag.label=styles[style];
      for (const tr of group) tag.append(new Option(title(tr),tr.id));
      select.append(tag);
    }
    if (!tracks.length) select.add(new Option(t('暂无音乐','Aucun morceau'),''));
  }
  function mixedField(el, mixed) {
    const existing=by('[data-mixed]',el);
    if (mixed&&!existing) {
      const temp=new Option(t('各机位不同','Réglages différents'),'');
      temp.disabled=true; temp.dataset.mixed='true';
      el.prepend(temp);
    } else if (!mixed) existing?.remove();
  }
  function updateMixer() {
    const tracks=snapshot.tracks||[];
    fillTracks(tracks);
    put('v6-scope',scope); put('v6-audition',audition);
    const m=booth(scope || audition)?.music||{};
    const diff=k=>!scope && snapshot.booths.some(b=>b.music?.[k]!==m[k]);
    const enabled=$('v6-enabled');
    enabled.checked=!!m.enabled; enabled.indeterminate=diff('enabled');
    $('v6-copy').hidden=!scope;
    $('v6-audition-label').hidden=!!scope;
    $('v6-audition-name').hidden=!scope;
    txt('v6-audition-name', t(`试听 · ${name(audition)}`,`Essai · poste ${audition}`));
    const hint=$('v6-mixed-hint');
    hint.hidden=!!scope;
    txt(hint,t('调整立即作用于全部机位。试听只听所选的一台。','Chaque changement s’applique aux six postes. L’essai ne porte que sur le poste choisi.'));
    for (const [k,id] of [['trackId','track'],['mode','mode'],['duck','duck']]) {
      const el=$('v6-'+id);
      mixedField(el,diff(k));
      put(el.id,diff(k)?'':m[k]??'');
    }
    for (const el of all('#v6-mixer .v6-song-row > *')) el.disabled=!tracks.length;
    $('v6-duck-row').hidden=m.duck!=='custom'||diff('duck');
    const voiceLevel = row=>row?.voicePct ?? Number($('vol-'+row?.id)?.value);
    const voice = voiceLevel(booth(scope || audition));
    const mixedVoices=!scope && snapshot.booths.some(row=>voiceLevel(row)!==voice);
    put('v6-voice',Number.isFinite(voice)?voice:100);
    txt('v6-speech-label',scope?t(`人声 · ${name(scope)}`,`Voix · poste ${scope}`):t('人声 · 全部','Voix · tous'));
    txt('v6-voice-out',mixedVoices?t('不同','Variable'):Number.isFinite(voice)?voice+'%':'–');
    put('v6-volume',m.volume ?? 0);
    put('v6-duckDb',m.duckDb ?? 0);
    txt('v6-vol-out',diff('volume')?t('不同','Variable'):`${fmt(m.volume)}%`);
    txt('v6-db-out',diff('duckDb')?t('不同','Variable'):`${fmt(m.duckDb)} dB`);
    const b=booth(audition)||{};
    const track=tracks.find(s=>String(s.id)===String((b.musicPlaying && b.trackId) || b.music?.trackId));
    txt('v6-song',track?((lang==='fr'?track.fr:track.zh)||track.fr||track.zh||track.id):t('未选曲目','Aucun titre'));
    txt('v6-audio-state',b.musicPlaying?t('音乐播放中','Lecture en cours'):b.music?.enabled?t('音乐待播','Musique en attente'):t('音乐已关','Musique coupée'));
    updateLevels('head',b.levels);
    const source = b.running ? t('机位输出','Sortie du poste') : b.preview && b.preview!=='tone' ? t('耳机试听','Essai au casque') : t('输出电平','Niveaux de sortie');
    txt('v6-meter-unit',`${name(audition)} · ${source} · dBFS`);
    const ready=snapshot.monitorReady ?? !!$('monitor-sink-select')?.value;
    const active=snapshot.booths.find(it=>it.preview&&it.preview!=='tone');
    const live=snapshot.booths.find(it=>it.monitoring);
    for (const el of all('[data-v6="preview"]')) {
      const kind=el.dataset.kind;
      const selected=kind!=='stop'&&Number(active?.id)===audition&&kind===active?.preview;
      prop(el,'aria-pressed',selected);
      el.disabled=kind==='stop'?(!active&&!pendingPreview):(!ready || (kind!=='voice'&&!track));
    }
    txt('v6-headphones',!ready?t('先在「监听耳机」选择独立输出。','Choisissez une sortie dédiée dans « Casque ».'):
      pendingPreview&&!active?t('正在准备试听…','Préparation de l’essai…'):
      active?t(`正在试听 ${name(active.id)} · ${signal(active.preview)||'–'}`,`Essai du poste ${active.id} · ${signal(active.preview)||'–'}`):
      live?t(`实时监听 ${name(live.id)}`,`Retour en direct du poste ${live.id}`):
      snapshot.monitorLabel || t('耳机已选择','Casque sélectionné'));
  }

  function updateCard(b) {
    const id=Number(b.id);
    const card=$('booth-card-'+id);
    if (!card) return;
    prop(card,'data-v6-sev',level(b.severity));
    if (!$('v6-local-'+id)) {
      const cable=by('.cable-box',card);
      const product=by('.product-picker-box',card);
      if (!cable || !product) return;
      const voice=by('.vol-row',cable);
      if (voice) {
        txt(by('span',voice),signal('voice'));
        prop($('vol-'+id),'aria-label',name(id)+' · '+signal('voice'));
      }
      prop($('sink-'+id),'aria-label',name(id)+' · '+t('声卡输出','Sortie audio'));
      prop($('prod-select-'+id),'aria-label',name(id)+' · '+t('主商品','Article principal'));
      prop($('prod-select2-'+id),'aria-label',name(id)+' · '+t('副商品','Second article'));
      cable.insertAdjacentHTML('beforeend',`<div data-v6-extension id="v6-local-${id}">
        <label class="vol-row v6-local-vol"><span>${signal('music')}</span>
          <input type="range" data-v6-field="volume" data-id="${id}" min="0" max="100" step="1" id="v6-volume-${id}" aria-label="${name(id)} · ${signal('music')}">
          <span id="v6-volume-out-${id}" class="vol-val"></span></label>
        <div class="v6-local-song"><span id="v6-local-track-${id}"></span>
          ${button('mixer',icon('mixer')+t('音乐与试听','Musique et écoute'),`data-id="${id}"`,'v6-text')}</div>
        </div>`);
      product.insertAdjacentHTML('beforeend',`<div data-v6-extension id="v6-confirm-${id}" class="v6-confirm" hidden></div>`);
      by('.card-top',card)?.insertAdjacentHTML('afterend',`<p data-v6-extension class="v6-issue" id="v6-issue-${id}" hidden></p>`);
    }
    const alert=$('v6-issue-'+id);
    if (alert) {
      alert.hidden=!b.issue;
      txt(alert,b.issue||'');
      prop(alert,'data-sev',level(b.severity));
    }
    const m=b.music||{};
    if (Number.isFinite(b.voicePct)) {
      put('vol-'+id,b.voicePct);
      txt('vol-val-'+id,b.voicePct+'%');
    }
    put('v6-volume-'+id,m.volume??0);
    txt('v6-volume-out-'+id,`${fmt(m.volume)}%`);
    const track=snapshot.tracks?.find(s=>String(s.id)===String((b.musicPlaying && b.trackId) || m.trackId));
    const title=track ? ((lang==='fr'?track.fr:track.zh)||track.fr||track.zh||track.id) : '';
    const song=b.musicPlaying?t('播放中','Lecture'):m.enabled?t('已开启','Activée'):t('已关','Coupée');
    txt('v6-local-track-'+id,`${song}${title?' · '+title:''}`);
    const pending=$('v6-confirm-'+id);
    const codes=Array.isArray(b.needsConfirm)?b.needsConfirm:[];
    const key=JSON.stringify([codes,$('prod-select-'+id)?.value,$('prod-select2-'+id)?.value]);
    if (pending.dataset.key!==key) {
      pending.dataset.key=key; pending.hidden=!codes.length;
      // The legacy warning does not identify the slot. Replace it with one explicit prompt per code.
      const legacy=$('unavail-warn-'+id);
      if (legacy) legacy.classList.toggle('v6-superseded',!!codes.length);
      pending.replaceChildren();
      for (const code of codes) {
        const secondary=$('prod-select2-'+id)?.value===String(code)&&$('prod-select-'+id)?.value!==String(code);
        const slot=secondary?t('副商品','Second article'):t('主商品','Article principal');
        const msg=t(`${slot} ${code} 上架状态不明。请先在手机核实。`,`${slot} ${code} : présence non confirmée. Vérifiez sur le téléphone.`);
        const line=document.createElement('div');
        line.textContent=msg+' ';
        line.insertAdjacentHTML('beforeend',button('confirmProduct',t('确认已手动上架','Déjà ajouté manuellement'),`data-id="${id}" data-code="${esc(code)}"`,'btn-outline btn-sm'));
        pending.append(line);
      }
    }
  }


  function refresh() {
    if (!api) return;
    try {
      snapshot = api.getState();
      if (!snapshot || !Array.isArray(snapshot.booths)) throw new Error(t('未收到机位状态。','État des postes indisponible.'));
      const l = snapshot.lang === 'fr' ? 'fr' : 'zh';
      if (l !== lang) {
        lang=l;
        document.documentElement.lang=lang==='zh'?'zh-CN':'fr';
        translate();
      } else if (!$('v6-local-1')) labelActions();
      updateOverview();
      if (panel==='mixer') updateMixer();
      lastError='';
    } catch(ex) {
      if (ex?.message!==lastError) { lastError=ex?.message; fail(ex); }
    }
  }
  function stopPreview() {
    // Stop even during asynchronous route verification, before a meter or "playing" update arrives.
    const previouslyRequested = pendingPreview?.id;
    pendingPreview=undefined;
    const latest=api.getState().booths;
    for (const b of latest) {
      if (b.preview!=='tone' && (b.preview || previouslyRequested===b.id)) send('preview',b.id,'stop');
    }
  }
  function leave() {
    if (panel==='mixer') stopPreview();
    const old=panel;
    show('',false);
    if (old) by(`.v6-nav [data-v6="${old}"]`)?.focus({preventScroll:true});
  }
  async function onClick(e) {
    if (e.target.closest('#btn-stop-all')) { pendingPreview=undefined; refresh(); return; }
    const control=e.target.closest('[data-v6]');
    if (!control || control.disabled || !snapshot) return;
    const cmd=control.dataset.v6;
    const id=Number(control.dataset.id);
    const current = booth(id);
    if (cmd==='close') { leave(); return; }
    if (cmd==='preflight') {
      if (panel==='mixer') stopPreview();
      show('preflight');
      await check();
    } else if (cmd==='usbFocus' || cmd==='monitorFocus') {
      const target=$(cmd==='usbFocus'?'btn-unlock-audio':'monitor-sink-select');
      if (target) {
        target.focus({preventScroll:true});
        target.classList.remove('v6-highlight');
        void target.offsetWidth;
        target.classList.add('v6-highlight');
      }
    } else if (cmd==='tools') {
      if (panel==='mixer') stopPreview();
      if (panel==='tools' && control.id==='v6-tools-btn') leave();
      else { show('tools'); refresh(); }
    } else if (cmd==='mixer') {
      if (panel==='mixer'&&!id) { leave(); return; }
      if (id && current) { if (id!==audition) stopPreview(); scope=audition=id; }
      show('mixer');
      refresh();
    } else if (cmd==='detail'||cmd==='fold') {
      detail=detail===id||cmd==='fold'?0:id;
      renderDetail();
      refresh();
      if (detail && $('v6-detail').getBoundingClientRect().bottom>innerHeight) reveal($('v6-detail'));
    } else if (cmd==='locate') {
      if (current) reveal($('booth-card-'+id),true);
    } else if (cmd==='toggle') {
      if (current) $('btn-toggle-'+id)?.click();
    } else if (cmd==='prev'||cmd==='next') {
      await send(cmd,scope);
    } else if (cmd==='copyMusic') {
      if (!scope) return;
      const playing=snapshot.booths.some(b=>b.running && Number(b.id)!==scope);
      if (playing && !confirm(t(`将 ${name(scope)} 的音乐同步到全部机位？这会改变其他正在输出的声音。`,`Appliquer les réglages musicaux du poste ${scope} aux six postes ? Le son des postes en service sera modifié.`))) return;
      await send(cmd,scope,undefined,control);
    } else if (cmd==='upload') {
      $('v6-upload').click();
    } else if (cmd==='preview') {
      const kind=control.dataset.kind;
      if (kind==='stop') stopPreview();
      else {
        const ticket={id:audition};
        pendingPreview=ticket;
        const stop=by('[data-v6="preview"][data-kind="stop"]');
        if (stop) stop.disabled=false;
        try { await send(cmd,audition,kind); }
        finally {
          if (ticket===pendingPreview) { pendingPreview=undefined; refresh(); }
        }
      }
    } else if (cmd==='retryCache'||cmd==='redownload') {
      if (refreshing) return;
      if (cmd==='redownload' && !confirm(t('重新下载全部资源会消耗网络流量。继续吗？','Le téléchargement complet utilise des données réseau. Continuer ?'))) return;
      refreshing=true;
      refresh();
      try { await send('retryCache',0,cmd==='redownload'?true:undefined); }
      finally { refreshing=false; refresh(); }
    } else if (current && (cmd==='reload'||cmd==='restart')) {
      if (cmd==='restart' || current.running) {
        const action=cmd==='restart'?t('重启','Redémarrer'):t('重载音频','Recharger l’audio');
        if (!confirm(t(`仅对 ${name(id)} 执行「${action}」？可能中断当前声音或重新开始输出。`,`${action} sur le poste ${id} uniquement ? Le son peut être interrompu ou redémarrer.`))) return;
      }
      await send(cmd,id,undefined,control);
    } else if (cmd==='confirmProduct'&&current) {
      const code=control.dataset.code;
      if (!current.needsConfirm?.includes(code)) return;
      if (confirm(t(`已在 ${name(id)} 的手机上核实 ${code} 已经上架？这里只记录人工确认，不会自动上架。`,`Avez-vous vérifié que l’article ${code} est en vitrine sur le téléphone du poste ${id} ? Cette confirmation ne publie pas l’article.`))) {
        await send(cmd,id,code,control);
      }
    }
  }
  async function onInput(e) {
    const el=e.target;
    const key=el.dataset.v6Field;
    if (!snapshot || (el.type==='range')!==(e.type==='input')) return;
    if (key) {
      const id=el.dataset.id ? Number(el.dataset.id) : scope;
      let value = el.type==='checkbox' ? el.checked : el.type==='range' ? Number(el.value) : el.value;
      if (key==='voice') await send('voice',id,Number(value));
      else if (value!=='' && (id===0 || booth(id))) await send('config',id,{[key]:value});
    } else if (el.id==='v6-scope' || el.id==='v6-audition') {
      const value=Number(el.value);
      if (value!==audition && value>0) stopPreview();
      if (el.id==='v6-scope') { scope=value; if (scope) audition=scope; }
      else { audition=value; if (scope) scope=value; }
      refresh();
    } else if (el.id==='v6-upload') {
      const file=el.files?.[0];
      const target=scope;
      el.value='';
      if (!file || !confirm(t(`确认你有「${file.name}」商业直播使用权，并将它用于${target?name(target):'全部机位'}？`,`Confirmez-vous vos droits de diffusion commerciale pour « ${file.name} » et son utilisation ${target?'sur le poste '+target:'sur les six postes'} ?`))) return;
      await send('upload',target,file,$('v6-upload-btn'));
    }
  }

  function destroy() {
    if (pendingPreview && api) stopPreview();
    generation++;
    preflightId++;
    clearInterval(timer); clearTimeout(toastTimer);
    events?.abort();
    headerObserver?.disconnect();
    $('v6-feedback')?.setAttribute('hidden','');
    checking=refreshing=false;
    api=snapshot=lang=undefined;
    panel=lastError='';
    scope=audition=1; detail=0;
  }
  function mount(context) {
    destroy();
    api=context;
    shell();
    events=new AbortController();
    if (typeof ResizeObserver==='function') {
      headerObserver=new ResizeObserver(([entry])=>{
        const sticky = getComputedStyle(entry.target).position === 'sticky';
        document.documentElement.style.setProperty('--anchor', (sticky?entry.target.offsetHeight+12:12)+'px');
      });
      headerObserver.observe(by('.action-bar'));
    }
    const options={signal:events.signal};
    document.addEventListener('click',onClick,options);
    document.addEventListener('input',onInput,options);
    document.addEventListener('change',onInput,options);
    document.addEventListener('keydown',e=>{
      if (e.key==='Escape' && panel && !e.defaultPrevented && !by('.modal-backdrop:not(.hidden)')) leave();
    },options);
    document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); },options);
    refresh();
    timer=setInterval(()=>{ if (!document.hidden) refresh(); },250);
  }
  window.V6UI=Object.freeze({mount,refresh,destroy});

})();
