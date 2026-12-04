/* Presentation only. The server decides every upgrade result and resource debit. */
(function (root) {
  'use strict';
  let stage, scene, caption, itemArt, gleam, shards, active = false, current = null;
  let timer = null, settle = null, generation = 0, selectionKey = '', workingStarted = 0;
  const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const now = () => root.performance?.now?.() ?? Date.now();

  function mount() {
    const next = document.querySelector('.forge-stage');
    if (!next) return false;
    if (stage === next && scene?.isConnected) return true;
    stage = next;
    scene = document.createElement('div');
    scene.className = 'forge-scene-v309';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<div class="forge-aura"></div><div class="forge-sideglow forge-sideglow-left"></div><div class="forge-sideglow forge-sideglow-right"></div><div class="forge-workbench">' + root.LudusForgeArtV312.anvil() + '</div><div class="forge-item-v309"></div><div class="forge-item-gleam"></div><div class="forge-shards-v309"></div><div class="forge-tool forge-tool-right">' + root.LudusForgeArtV312.hammer() + '</div><div class="forge-contact forge-contact-right"></div><div class="forge-smoke forge-smoke-left"><i></i><i></i><i></i></div><div class="forge-smoke forge-smoke-right"><i></i><i></i><i></i></div><div class="forge-flash"></div><div class="forge-wave"></div><div class="forge-particles"></div><div class="forge-dust"></div>';
    const particles = scene.querySelector('.forge-particles');
    for (let i = 0; i < 28; i++) {
      const spark = document.createElement('i');
      const left = i % 2 === 0;
      spark.style.setProperty('--spark-origin', '58%');
      spark.style.setProperty('--spark-x', ((left ? -1 : 1) * (12 + i % 7 * 4)) + 'cqw');
      spark.style.setProperty('--spark-y', (-12 + (i % 8) * 5) + 'cqh');
      spark.style.setProperty('--spark-delay', (0.25 + i % 4 * .025) + 's');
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
    gleam = scene.querySelector('.forge-item-gleam');
    shards = scene.querySelector('.forge-shards-v309');
    caption = document.createElement('div');
    caption.className = 'forge-caption-v309';
    caption.setAttribute('aria-hidden', 'true');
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
    const art = item && root.LudusIcons ? root.LudusIcons.svg({ ...item, enhancement: null }) : '';
    itemArt.innerHTML = art;
    gleam.innerHTML = art;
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
    const workRemaining = quiet ? 0 : Math.max(0, 2900 - (now() - workingStarted));
    return new Promise(resolve => {
      settle = resolve;
      const reveal = () => {
        if (token !== generation) return;
        // Remove the actual art before the curtain clears; no fragments or replacement.
        if (state === 'destroyed') {
          current = null;
          selectionKey = '';
          paintItem(null);
          paintLevel(null);
        } else if (current && Number.isInteger(result.plus)) {
          current.enhancement = result.plus;
          selectionKey = [current.id, current.enhancement, current.model].join(':');
        }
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
