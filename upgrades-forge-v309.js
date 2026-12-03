/* Presentation only. The server decides every upgrade result and resource debit. */
(function (root) {
  'use strict';
  let stage, scene, caption, itemArt, shards, active = false, current = null;
  let timer = null, settle = null, generation = 0, selectionKey = '';
  const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function mount() {
    const next = document.querySelector('.forge-stage');
    if (!next) return false;
    if (stage === next && scene?.isConnected) return true;
    stage = next;
    scene = document.createElement('div');
    scene.className = 'forge-scene-v309';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<div class="forge-aura"></div><div class="forge-orbit forge-orbit-outer"></div><div class="forge-orbit forge-orbit-inner"></div><div class="forge-orbit forge-orbit-dial"><span>XV</span><span>X</span><span>V</span><span>I</span></div><div class="forge-crosslight"></div><div class="forge-item-v309"></div><div class="forge-shards-v309"></div><div class="forge-flash"></div><div class="forge-wave"></div><div class="forge-particles"></div><div class="forge-pedestal"></div>';
    const particles = scene.querySelector('.forge-particles');
    for (let i = 0; i < 18; i++) {
      const spark = document.createElement('i');
      const angle = (i * 137.508) * Math.PI / 180;
      spark.style.setProperty('--spark-x', Math.round(Math.cos(angle) * (65 + i % 4 * 12)) + 'px');
      spark.style.setProperty('--spark-y', Math.round(Math.sin(angle) * (55 + i % 5 * 12)) + 'px');
      spark.style.setProperty('--spark-delay', (i % 6 * 0.055) + 's');
      spark.style.setProperty('--spark-rotation', (i * 53) + 'deg');
      particles.append(spark);
    }
    itemArt = scene.querySelector('.forge-item-v309');
    shards = scene.querySelector('.forge-shards-v309');
    caption = document.createElement('div');
    caption.className = 'forge-caption-v309';
    caption.textContent = 'EKİPMANINI SEÇ';
    stage.prepend(scene);
    stage.append(caption);
    stage.dataset.forgeReady = 'true';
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
    paintItem(current);
    paintLevel(current?.enhancement);
    shards.replaceChildren();
    stage.dataset.forgeAction = options.action || 'enhance';
    stage.dataset.forgeState = 'working';
    caption.textContent = 'TAŞIN GÜCÜ İŞLENİYOR';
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
    const token = generation;
    return new Promise(resolve => {
      settle = resolve;
      timer = root.setTimeout(() => {
        if (token !== generation) return;
        timer = null;
        settle = null;
        active = false;
        if (state === 'destroyed') {
          current = null;
          selectionKey = '';
          paintLevel(null);
          paintItem(null);
        }
        resolve({ cancelled: false, state });
      }, reduced() ? 40 : 1250);
    });
  }

  root.LudusForgeV309 = Object.freeze({ start, finish, cancel, select });
})(typeof window !== 'undefined' ? window : globalThis);
