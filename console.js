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
  let lastError='', topTrackKey='', openedBy=null;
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
    const alerts=[$('v6-feedback'),$('v6-dialog-feedback')].filter(Boolean);
    for(const el of alerts) { txt(el,message); el.hidden=false; el.dataset.sev=error?'error':'ok'; }
    toastTimer=setTimeout(()=>alerts.forEach(el=>el.hidden=true),error?8000:3500);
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

  // Keep the old toolbar in place. Only the four new maintenance buttons move into a dialog.
  function shell() {
    if ($('v6-desk')) return;
    if (!$('booths-grid') || !$('v6-toolbank')) throw new Error('Missing classic console container');
    const shelf = document.createElement('div');
    shelf.id='v6-desk';
    shelf.innerHTML=`<div id="v6-feedback" hidden role="status"></div>
      <dialog id="v6-dialog" aria-labelledby="v6-dialog-title">
        <div class="modal-card">
          <div class="modal-body">
            <p id="v6-dialog-feedback" role="status" hidden></p>
            <section id="v6-preflight" class="v6-pane" hidden></section>
            <section id="v6-mixer" class="v6-pane" hidden></section>
            <section id="v6-tools" class="v6-pane" hidden>
              <div id="v6-tools-title"></div><div id="v6-tools-buttons" class="v6-row"></div><div id="v6-cache"></div>
            </section>
            <section id="v6-detail" class="v6-pane" hidden></section>
          </div>
        </div>
      </dialog>`;
    document.body.appendChild(shelf);
    $('v6-tools-buttons').append(...$('v6-toolbank').children);
    $('v6-toolbank').remove();
  }
  const panelTitle = title => title===t('开播体检','Vérification avant le direct')?'preflight':title===t('音乐与试听','Musique et écoute')?'mixer':'tools';
  const heading = (title,desc='') =>
    `<div class="v6-heading"><div><h2 id="v6-heading-${panelTitle(title)}">${title}</h2>${desc?`<p>${desc}</p>`:''}</div>` +
    button('close', icon('close'),`aria-label="${t('收起','Fermer')}"`, 'v6-icon') + '</div>';
  function labelActions() {
    const labels = {
      'v6-check-btn':t('一键开播体检','Vérifier avant le direct'),
      'v6-mix-btn':t('音乐与试听','Musique et écoute'),
      'v6-tools-btn':t('更多设置','Autres réglages'),
      'bgm-style-select':t('轻音乐 · 所有机位','Ambiance · tous les postes'),
      'bgm-volume-range':t('轻音乐音量 · 所有机位','Volume musique · tous les postes')
    };
    for (const [id,label] of Object.entries(labels)) {
      prop($(id),'title',label);prop($(id),'aria-label',label);
    }
    txt('v6-check-btn',t('✓ 体检','✓ Vérifier'));
    prop($('kpi-qualified'),'title',t('本机台账，不代表平台有效直播时长。','Registre local, pas le temps de direct validé par la plateforme.'));
    prop($('goal-hours-select'),'aria-label',t('每日口播目标','Objectif vocal par jour'));
    prop($('btn-close-wiring'),'aria-label',t('关闭','Fermer'));
  }
  function translate() {
    topTrackKey='';
    labelActions();
    buildMixer();
    $('v6-tools-title').innerHTML = heading(t('工具与离线资源','Outils et ressources hors ligne'));
    $('v6-cache').innerHTML = `<div class="v6-cache-row">
      <div><b id="v6-offline-state"></b><progress id="v6-offline-progress"></progress><p id="v6-offline-count"></p></div>
      <div class="v6-row">${button('retryCache',icon('cache')+t('重试缺失','Réessayer les fichiers manquants'),'id="v6-retry"')}
        ${button('redownload', t('重新下载全部','Tout retélécharger'),'id="v6-redownload"','btn-ghost')}</div>
      </div><p id="v6-failed-files"></p>`;
    prop($('v6-offline-progress'),'aria-label',t('缓存进度','Progression du téléchargement'));
    preflightId++; checking=false;
    $('v6-preflight').innerHTML=heading(t('开播体检','Vérification avant le direct'))+'<div id="v6-results"></div>';
    if (panel === 'preflight') check();
    renderDetail();
    show(panel,false);
  }
  function show(key, focus=true) {
    if (panel==='mixer' && key!=='mixer') stopPreview();
    panel=key;
    const dlg=$('v6-dialog');
    for (const k of ['preflight','mixer','tools','detail']) {
      $('v6-'+k).hidden=k!==key;
      for (const btn of all('[data-v6="'+k+'"][aria-haspopup]')) prop(btn,'aria-expanded',k===key && (k!=='detail'||Number(btn.dataset.id)===detail));
    }
    if (!key) {
      if (dlg.open) dlg.close();
      dlg.setAttribute('aria-labelledby','v6-dialog-title');
      return;
    }
    dlg.setAttribute('aria-labelledby','v6-heading-'+key);
    if (!dlg.open) dlg.showModal();
    if (focus) {
      const active=$('v6-'+key);
      active.querySelector('button[data-v6="close"],button[data-v6="fold"]')?.focus({preventScroll:true});
      dlg.querySelector('.modal-body').scrollTop=0;
    }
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
  function refreshTopMusic() {
    const tracks=snapshot.tracks||[];
    const select=$('bgm-style-select');
    const key=JSON.stringify([lang,tracks.map(q=>[q.id,q.fr,q.zh])]);
    if (topTrackKey!==key) {
      topTrackKey=key;
      select.replaceChildren(new Option(t('已关（纯净人声）','Coupée (voix pure)'),'off'));
      for (const tr of tracks) select.add(new Option((lang==='fr'?tr.fr:tr.zh)||tr.fr||tr.zh||tr.id,tr.id));
    }
    const first=snapshot.booths[0]?.music||{};
    const mixed=snapshot.booths.some(b=>b.music.enabled!==first.enabled||(first.enabled&&b.music.trackId!==first.trackId));
    const unavailable=first.enabled&&!tracks.some(tr=>tr.id===first.trackId);
    mixedField(select,mixed||unavailable);
    put(select.id,mixed||unavailable?'':first.enabled?first.trackId:'off');
    const differing=snapshot.booths.some(b=>b.music?.volume!==first.volume);
    put('bgm-volume-range',first.volume??64);
    txt('bgm-volume-val',differing?t('不同','Var.'):first.volume===undefined?'–':first.volume+'%');
    prop($('bgm-volume-range'),'aria-valuetext',differing?t('各机位不同','Réglages différents'):first.volume+'%');
    const test=$('v6-bgm-preview');
    const playing=snapshot.booths.find(b=>b.preview==='music');
    const running=!!playing||!!pendingPreview?.quick;
    const label=running?t('停止音乐试听','Arrêter l’essai musique'):t('耳机试听音乐','Écouter la musique au casque');
    txt('v6-bgm-glyph',running?'■':'▸');
    prop(test,'aria-pressed',running);prop(test,'aria-label',label);
    prop(test,'title',label+' · '+name(playing?.id||audition));
  }

  function renderDetail() {
    const box = $('v6-detail');
    if (!detail) { box.replaceChildren(); return; }
    const stats = {
      sink:t('声卡输出','Sortie audio'), network:t('网络','Réseau'),
      cache:t('离线资源','Ressources locales'), failures:t('播放失败','Échecs de lecture'),
      recoveries:t('自动恢复','Reprises automatiques'), silence:t('异常静音','Silence anormal'),
      today:t('今日口播 · 巴黎','Voix du jour · Paris'), run:t('本次连续运行','Session en cours'),
      dayrun:t('今日运行 · 含演练','Activité du jour, essais inclus'), fault:t('页面内故障时长 · 含演练','Pannes depuis l’ouverture, essais inclus')
    };
    const data=`data-id="${detail}"`;
    box.innerHTML = `<div class="v6-heading"><h3 id="v6-heading-detail">${name(detail)} · <span id="v6-det-status"></span></h3>
      ${button('fold',icon('close'),`aria-label="${t('收起','Fermer')}"`,'v6-icon')}</div>
      <p id="v6-det-issue" class="v6-issue" hidden></p>
      <b id="v6-det-product"></b><p id="v6-det-line"></p>
      <div class="v6-audio-meter">${meters('detail')}</div>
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
    updateLevels('detail',b.levels);
  }
  function updateOverview() {
    const c=snapshot.cache;
    const wake=$('watchdog-badge');
    const cache=cacheSummary(c);
    const warning=c?.failed?t(`失败 ${c.failed}`,`échecs ${c.failed}`):'';
    txt('v6-mini-cache',`${snapshot.online?c?.ready?'🟢':'🟡':'⚪'} ${t('缓存','Cache')} ${cache}${warning?' · '+warning:''}`);
    const msg=[network(),statusCache(c),c?.failed?warning:'',wake.dataset.awake==='true'?t('已请求防休眠','Écran maintenu allumé'):t('请保持电脑唤醒','Empêchez la mise en veille')].filter(Boolean).join(' · ');
    wake.classList.toggle('warn',!snapshot.online||!c?.ready||!!c?.failed);
    prop(wake,'title',msg);
    prop($('v6-tools-btn'),'aria-label',t('打开缓存与系统工具','Ouvrir le cache et les outils')+' · '+cache+' · '+msg);
    if (panel==='tools') {
      txt('v6-offline-state',network()+' · '+statusCache(c));
      const disk=Number.isFinite(c?.freeBytes) ? `${(c.freeBytes / 2**30).toFixed(2)} ${t('GB','Go')}` : t('未知','inconnu');
      txt('v6-offline-count',`${cache} · ${t('下载失败','Échecs')} ${fmt(c?.failed)} · ${t('可用空间','Espace disponible')} ${disk}`);
      const progress=$('v6-offline-progress');
      if (c?.total>0) { prop(progress,'max',c.total); prop(progress,'value',c.done||0); } else progress.removeAttribute('value');
      for (const id of ['v6-retry','v6-redownload']) $(id).disabled = !!c?.busy || refreshing;
      if (c?.failed) txt('v6-failed-files',(c.failedPaths||[]).slice(0,8).join(' · '));
      else txt('v6-failed-files','');
    }
    refreshTopMusic();
    for (const id of ids) {
      const b=booth(id);
      if (!b) continue;
      if (detail===id && panel==='detail') updateDetail(b);
      updateCard(b);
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
    // The old card layout is untouched. Status and three mix streams stay inside existing indicators.
    const dot=by('.v6-status-dot',card), meter=$('vu-'+id);
    const mark=b.severity==='error'&&(b.running||b.verified||b.status===t('异常','Incident'))?'error':b.severity==='warn'?'warn':b.running?'ok':'idle';
    prop(dot,'data-sev',mark);
    const desc=`${name(id)} · ${b.status}${b.issue?' · '+b.issue:''} · ${t('运行详情','Détails du poste')}`;
    prop(dot,'aria-label',desc);
    prop(dot,'title',desc);
    const values=channels.map(k=>signal(k)+' '+(Number.isFinite(b.levels?.[k])?Math.max(-90,Math.round(b.levels[k])):'–')+' dBFS').join(' · ');
    prop(meter,'title',t('点击查看三路电平','Cliquez pour les trois niveaux')+' · '+values);
    prop(meter,'aria-label',name(id)+' · '+t('查看三路电平','Voir les trois niveaux'));
    prop($('vol-'+id),'aria-label',name(id)+' · '+signal('voice'));
    prop($('sink-'+id),'aria-label',name(id)+' · '+t('声卡输出','Sortie audio'));
    prop($('prod-select-'+id),'aria-label',name(id)+' · '+t('主商品','Article principal'));
    prop($('prod-select2-'+id),'aria-label',name(id)+' · '+t('副商品','Second article'));
    if (Number.isFinite(b.voicePct)) {
      put('vol-'+id,b.voicePct);
      txt('vol-val-'+id,b.voicePct+'%');
    }
    const pending=$('unavail-warn-'+id);
    if (!pending) return;
    const codes=Array.isArray(b.needsConfirm)?b.needsConfirm:[];
    const key=JSON.stringify([lang,codes,$('prod-select-'+id)?.value,$('prod-select2-'+id)?.value]);
    if (pending.dataset.key===key) return;
    pending.dataset.key=key;
    pending.classList.toggle('hidden',!codes.length);
    pending.replaceChildren();
    for (const code of codes) {
      const secondary=$('prod-select2-'+id)?.value===String(code)&&$('prod-select-'+id)?.value!==String(code);
      const slot=secondary?t('副商品','Second article'):t('主商品','Article principal');
      const line=document.createElement('div');
      line.textContent=t(`⚠️ ${slot} ${code} 未确认入窗，先核实手机购物袋。`,`⚠️ ${slot} ${code} : vérifiez sa présence dans le panier du téléphone.`)+' ';
      line.insertAdjacentHTML('beforeend',button('confirmProduct',t('确认已手动上架','Déjà ajouté manuellement'),`data-id="${id}" data-code="${esc(code)}"`,'btn-outline btn-sm'));
      pending.append(line);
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
      }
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
  function leave(returnFocus=true) {
    const target=openedBy;
    detail=0;openedBy=null;
    show('',false);
    if (returnFocus && target?.isConnected) target.focus({preventScroll:true});
  }

  async function onClick(e) {
    if (e.target.closest('#btn-stop-all')) { pendingPreview=undefined; refresh(); return; }
    const control=e.target.closest('[data-v6]');
    if (!control || control.disabled || !snapshot) return;
    const cmd=control.dataset.v6;
    const id=Number(control.dataset.id);
    const current = booth(id);
    if (cmd==='close'||cmd==='fold') { leave(); return; }
    if (!panel && ['preflight','mixer','detail','tools'].includes(cmd)) openedBy=control;
    if (cmd==='preflight') {
      if (panel==='mixer') stopPreview();
      show('preflight');
      await check();
    } else if (cmd==='usbFocus' || cmd==='monitorFocus') {
      const target=$(cmd==='usbFocus'?'btn-unlock-audio':'monitor-sink-select');
      if (target) {
        leave(false);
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
      if (id && current) { if (id!==audition) stopPreview(); scope=audition=id; }
      show('mixer');
      refresh();
    } else if (cmd==='quickMusic') {
      const active=snapshot.booths.some(b=>b.preview==='music');
      if (active||pendingPreview?.quick) { stopPreview();refresh();return; }
      if (!snapshot.monitorReady || !booth(audition)?.music?.enabled) {
        openedBy=control;show('mixer');refresh();
        announce(t('请选择独立耳机，并给试听机位打开轻音乐。','Sélectionnez un casque dédié et activez la musique sur le poste à écouter.'),true);
        return;
      }
      const ticket={id:audition,quick:true};pendingPreview=ticket;refresh();
      try { await send('preview',audition,'music'); }
      finally { if (pendingPreview===ticket) { pendingPreview=undefined;refresh(); } }
    } else if (cmd==='detail') {
      if (!current) return;
      detail=id;renderDetail();show('detail');refresh();
    } else if (cmd==='locate') {
      if (current) {leave(false);reveal($('booth-card-'+id),true);}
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
    if (el.id==='bgm-style-select') {
      if (el.value==='off') await send('config',0,{enabled:false});
      else if (el.value) await send('config',0,{enabled:true,trackId:el.value});
    } else if (el.id==='bgm-volume-range') {
      await send('config',0,{volume:Number(el.value)});
    } else if (key) {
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
    if ($('v6-dialog')?.open) leave(false);
    generation++;
    preflightId++;
    clearInterval(timer); clearTimeout(toastTimer);
    events?.abort();
    headerObserver?.disconnect();
    $('v6-feedback')?.setAttribute('hidden','');
    checking=refreshing=false;
    api=snapshot=lang=undefined;
    panel=lastError='';
    scope=audition=1; detail=0; openedBy=null; topTrackKey='';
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
    $('v6-dialog').addEventListener('cancel',e=>{e.preventDefault();leave();},options);
    $('v6-dialog').addEventListener('click',e=>{
      const dlg=e.currentTarget,r=dlg.getBoundingClientRect();
      if (e.target===dlg && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) leave();
    },options);
    document.addEventListener('keydown',e=>{
      if (e.target.matches('canvas[data-v6="detail"]') && (e.key==='Enter'||e.key===' ')) {
        e.preventDefault();e.target.click();
      }
    },options);
    document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); },options);
    refresh();
    timer=setInterval(()=>{ if (!document.hidden) refresh(); },250);
  }
  window.V6UI=Object.freeze({mount,refresh,destroy});

})();
