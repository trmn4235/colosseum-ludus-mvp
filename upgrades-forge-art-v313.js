/* V313: approved Imperial Forge artwork, kept separate from live equipment. */
(function (root) {
  'use strict';

  function anvil() {
    return '<svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><image href="assets/forge-v313/imperial-anvil.webp" width="640" height="280" preserveAspectRatio="xMidYMid meet" /></svg>';
  }

  function hammer() {
    return '<svg class="forge-tool-face" viewBox="0 0 160 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><image href="assets/forge-v313/imperial-hammer.webp" width="160" height="270" preserveAspectRatio="xMidYMid meet" /></svg>';
  }

  root.LudusForgeArtV313 = Object.freeze({ anvil, hammer });
})(typeof window !== 'undefined' ? window : globalThis);
