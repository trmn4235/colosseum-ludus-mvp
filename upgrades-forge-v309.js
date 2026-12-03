/* Presentation only. The server decides every upgrade result and resource debit. */
(function (root) {
  'use strict';
  let stage, scene, caption, itemArt, shards, active = false, current = null;
  let timer = null, settle = null, generation = 0, selectionKey = '', workingStarted = 0;
  const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const now = () => root.performance?.now?.() ?? Date.now();

  function hammer(side) {
    const metal = 'forge-steel-' + side;
    return '<div class="forge-tool forge-tool-' + side + '"><svg class="forge-tool-face" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="' + metal + '" x2="0.2" y2="1"><stop stop-color="#d8e0e3"/><stop offset=".22" stop-color="#87969f"/><stop offset=".5" stop-color="#303e49"/><stop offset=".74" stop-color="#657681"/><stop offset="1" stop-color="#17242d"/></linearGradient></defs><path d="M51 145 78 48 89 51 64 149Z" fill="#172630" stroke="#9aabaf" stroke-width="1.5"/><path d="M53 128 66 132M56 118 69 121M59 107 72 111M62 97 75 100" stroke="#a4a4a0" stroke-width="3"/><path d="M31 24 103 35 100 63 27 52 20 43 24 29Z" fill="url(#' + metal + ')" stroke="#b7bcb4" stroke-width="1"/><path d="M35 28 34 51M93 38 90 58" stroke="#d2af72" stroke-width="4"/><path d="M40 29 88 37" stroke="#e9e7d5" stroke-opacity=".7" stroke-width="2"/></svg></div>';
  }

  function mount() {
    const next = document.querySelector('.forge-stage');
    if (!next) return false;
    if (stage === next && scene?.isConnected) return true;
    stage = next;
    scene = document.createElement('div');
    scene.className = 'forge-scene-v309';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<div class="forge-aura"></div><div class="forge-sideglow forge-sideglow-left"></div><div class="forge-sideglow forge-sideglow-right"></div><div class="forge-workbench"><svg viewBox="0 0 640 140" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="forge-anvil-metal" x2="0" y2="1"><stop stop-color="#aebbc1"/><stop offset=".12" stop-color="#425867"/><stop offset=".4" stop-color="#142c3a"/><stop offset="1" stop-color="#091722"/></linearGradient></defs><path d="M55 23 492 23 588 45 490 54 412 54 393 77 418 107 437 112 437 126 205 126 205 112 231 103 245 75 214 54 115 48Z" fill="url(#forge-anvil-metal)" stroke="#718896" stroke-opacity=".5" stroke-width="1.5"/><path d="M57 24 491 24 583 45 490 49 115 44Z" fill="#8aa0ac" fill-opacity=".25"/><path d="M113 46H490M212 115H430" stroke="#bfaa7b" stroke-opacity=".5"/><path d="M299 64 320 95 341 64" fill="none" stroke="#bfa875" stroke-opacity=".5" stroke-width="3"/></svg></div><div class="forge-item-v309"></div><div class="forge-shards-v309"></div>' + hammer('left') + hammer('right') + '<div class="forge-contact forge-contact-left"></div><div class="forge-contact forge-contact-right"></div><div class="forge-smoke forge-smoke-left"><i></i><i></i><i></i></div><div class="forge-smoke forge-smoke-right"><i></i><i></i><i></i></div><div class="forge-flash"></div><div class="forge-wave"></div><div class="forge-particles"></div><div class="forge-dust"></div>';
    const particles = scene.querySelector('.forge-particles');
    for (let i = 0; i < 28; i++) {
      const spark = document.createElement('i');
      const left = i % 2 === 0;
      spark.style.setProperty('--spark-origin', left ? '38%' : '62%');
      spark.style.setProperty('--spark-x', ((left ? -1 : 1) * (12 + i % 7 * 4)) + 'cqw');
      spark.style.setProperty('--spark-y', (-12 + (i % 8) * 5) + 'cqh');
      spark.style.setProperty('--spark-delay', (0.22 + (left ? 0 : .46) + i % 4 * .025) + 's');
      spark.style.setProperty('--spark-rotation', (i * 53) + 'deg');
      particles.append(spark);
    }
    const dust = scene.querySelector('.forge-dust');
    for (let i = 0; i < 10; i++) {
      const fleck = document.createElement('i');
      fleck.style.setProperty('--dust-x', (i * 10 + 2) + '%');
      fleck.style.setProperty('--dust-delay', (i % 5 * .16) + 's');
      dust.append(fleck);
    }
    itemArt = scene.querySelector('.forge-item-v309');
    shards = scene.querySelector('.forge-shards-v309');
    caption = document.createElement('div');
    caption.className = 'forge-caption-v309';
    caption.textContent = 'EKİPMANINI SEÇ';
    stage.prepend(scene);
    stage.append(caption);
    stage.dataset.forgeReady = 'true';
    stage.dataset.forgeScene = 'smithing';
    stage.dataset.hasItem = 'false';
    stage.dataset.forgeState = 'idle';
    return true;
  }

  function stopPending() {
    ++generation;
    if (timer !== null) root.clearTimeout(timer);
    timer = null;
    if (settle) {
      const resolve = settle;
      settle = null;
      resolve({ cancelled: true });
    }
  }

  function paintItem(item) {
    itemArt.innerHTML = item && root.LudusIcons ? root.LudusIcons.svg(item) : '';
    stage.dataset.hasItem = String(!!item);
  }

  function paintLevel(value) {
    const badge = document.getElementById('levelBadge');
    if (!badge || !root.LudusWorkshopArt) return;
    if (value == null) {
      badge.replaceChildren();
      badge.dataset.level = '';
      badge.setAttribute('aria-label', 'Ekipman yok');
      return;
    }
    const level = Math.max(0, Math.floor(Number(value) || 0));
    badge.innerHTML = root.LudusWorkshopArt.level(level);
    badge.dataset.level = '+' + level;
    badge.setAttribute('aria-label', 'Ekipman seviyesi +' + level);
    badge.querySelector('svg')?.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  }

  function select(item) {
    if (!mount() || active) return;
    const key = item ? [item.id, item.enhancement, item.model].join(':') : '';
    current = item ? { ...item } : null;
    if (key === selectionKey) return;
    selectionKey = key;
    stage.dataset.forgeState = 'idle';
    shards.replaceChildren();
    paintItem(current);
    caption.textContent = current ? 'GELİŞTİRMEYE HAZIR' : 'EKİPMANINI SEÇ';
  }

  function cancel() {
    stopPending();
    active = false;
    workingStarted = 0;
    if (!mount()) return;
    stage.dataset.forgeState = 'idle';
    stage.removeAttribute('data-forge-action');
    shards.replaceChildren();
    paintItem(current);
    paintLevel(current?.enhancement);
    caption.textContent = current ? 'GELİŞTİRMEYE HAZIR' : 'EKİPMANINI SEÇ';
  }

  function start(options = {}) {
    stopPending();
    if (!mount()) return;
    current = options.item ? { ...options.item } : null;
    selectionKey = current ? [current.id, current.enhancement, current.model].join(':') : '';
    active = true;
    workingStarted = now();
    paintItem(current);
    paintLevel(current?.enhancement);
    shards.replaceChildren();
    stage.dataset.forgeAction = options.action || 'enhance';
    stage.dataset.forgeState = 'working';
    caption.textContent = 'EKİPMAN İŞLENİYOR';
  }

  function fracture() {
    const shapes = ['polygon(0 0,50% 0,46% 50%,0 44%)', 'polygon(50% 0,100% 0,100% 45%,46% 50%)', 'polygon(0 44%,46% 50%,40% 76%,0 100%)', 'polygon(46% 50%,100% 45%,100% 100%,40% 76%)', 'polygon(0 100%,40% 76%,54% 100%)'];
    for (let i = 0; i < shapes.length; i++) {
      const part = document.createElement('div');
      part.className = 'forge-shard';
      part.style.clipPath = shapes[i];
      part.style.setProperty('--shard-x', [-48, 48, -38, 40, 0][i] + 'px');
      part.style.setProperty('--shard-y', [-26, -15, 58, 72, 92][i] + 'px');
      part.style.setProperty('--shard-turn', [-24, 25, -40, 38, 12][i] + 'deg');
      part.innerHTML = itemArt.innerHTML;
      shards.append(part);
    }
  }

  function finish(result) {
    // A cancelled request cannot restart the scene when a late response arrives.
    if (!active) return Promise.resolve({ cancelled: true });
    stopPending();
    if (!mount()) return Promise.resolve({ cancelled: true });
    // Unknown or missing server responses must never be presented as success.
    if (!result || typeof result !== 'object') {
      cancel();
      return Promise.resolve({ cancelled: true });
    }
    active = true;
    const isStone = result.action === 'sapphire' || result.action === 'emerald';
    const state = result.destroyed ? 'destroyed' : result.protection ? 'protected' : isStone ? 'infused' : result.success === true ? 'success' : 'failed';
    const token = generation;
    const quiet = reduced();
    const workRemaining = quiet ? 0 : Math.max(0, 900 - (now() - workingStarted));
    return new Promise(resolve => {
      settle = resolve;
      const reveal = () => {
        if (token !== generation) return;
        if (state === 'destroyed') fracture();
        stage.dataset.forgeState = state;
        if (state === 'success') {
          paintLevel(result.plus);
          caption.textContent = 'GELİŞTİRME BAŞARILI';
        } else if (state === 'protected') {
          paintLevel(result.protection === 'VESPER' ? 4 : current?.enhancement);
          caption.textContent = result.protection === 'VESPER' ? 'VESPER KORUDU · +4' : 'TENAX EKİPMANI KORUDU';
        } else if (state === 'destroyed') {
          caption.textContent = 'EKİPMAN YOK OLDU';
        } else if (state === 'infused') {
          caption.textContent = (result.action === 'sapphire' ? 'SAFİR' : 'ZÜMRÜT') + ' · YENİ DEĞER %' + Number(result.percentage || 0);
        } else {
          caption.textContent = 'BAŞARISIZ · SEVİYE KORUNDU';
        }
        timer = root.setTimeout(() => {
          if (token !== generation) return;
          timer = null;
          settle = null;
          active = false;
          workingStarted = 0;
          if (state === 'destroyed') {
            current = null;
            selectionKey = '';
            paintLevel(null);
            paintItem(null);
          }
          resolve({ cancelled: false, state });
        }, quiet ? 40 : 900);
      };
      if (workRemaining > 0) timer = root.setTimeout(reveal, workRemaining);
      else reveal();
    });
  }

  root.LudusForgeV309 = Object.freeze({ start, finish, cancel, select });
})(typeof window !== 'undefined' ? window : globalThis);
