/* V312: original, lightweight forged-iron workshop props. No image requests. */
(function (root) {
  'use strict';
  let serial = 0;

  function anvil() {
    const p = 'forge-anvil-v312-' + (++serial);
    return `<svg viewBox="0 0 640 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${p}-face" x1="0" y1="0" x2=".25" y2="1">
          <stop stop-color="#7f919b"/><stop offset=".09" stop-color="#42535e"/><stop offset=".3" stop-color="#28343d"/><stop offset=".66" stop-color="#46535b"/><stop offset="1" stop-color="#171f26"/>
        </linearGradient>
        <linearGradient id="${p}-top" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#9baab0"/><stop offset=".34" stop-color="#d0d7d8"/><stop offset=".45" stop-color="#71858f"/><stop offset="1" stop-color="#3c505d"/>
        </linearGradient>
        <linearGradient id="${p}-horn" x1="0" y1="0" x2=".2" y2="1">
          <stop stop-color="#a2b1b6"/><stop offset=".24" stop-color="#6b7f89"/><stop offset=".56" stop-color="#334653"/><stop offset="1" stop-color="#101d27"/>
        </linearGradient>
        <linearGradient id="${p}-side" x1="0" y1="0" x2="1" y2=".4">
          <stop stop-color="#0e1a23"/><stop offset=".52" stop-color="#34434d"/><stop offset="1" stop-color="#1a242c"/>
        </linearGradient>
        <linearGradient id="${p}-foot" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#6a7880"/><stop offset=".1" stop-color="#3a4852"/><stop offset=".6" stop-color="#25313b"/><stop offset="1" stop-color="#0d1821"/>
        </linearGradient>
        <radialGradient id="${p}-wear" cx=".4" cy=".2" r=".8">
          <stop stop-color="#b7c1bd" stop-opacity=".18"/><stop offset=".7" stop-color="#7b827b" stop-opacity=".03"/><stop offset="1" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${p}-body"><path d="M171 63H572L569 92 444 142Q423 153 425 179L434 216 487 238 479 257H202L188 238 242 216 252 169Q253 150 230 135L176 104Z"/></clipPath>
      </defs>
      <ellipse cx="336" cy="266" rx="207" ry="10" fill="#02080e" opacity=".55"/>
      <path d="M178 57 571 56 569 92 444 142Q423 153 425 179L434 216 487 238 479 257H202L188 238 242 216 252 169Q253 150 230 135L176 104Z" fill="url(#${p}-face)" stroke="#182730" stroke-width="2"/>
      <path d="M539 65 572 56 569 92 444 142Q423 153 425 179L434 216 465 230 429 224Q400 208 397 172 394 146 422 130Z" fill="url(#${p}-side)" opacity=".95"/>
      <path d="M27 57Q91 48 177 49L199 60 198 111Q119 112 27 57Z" fill="url(#${p}-horn)" stroke="#435965" stroke-width="1"/>
      <path d="M29 56Q101 48 174 49L185 61Q112 71 29 56Z" fill="#b4c2c6" opacity=".32"/>
      <path d="M173 34 548 34 577 52 576 74 179 77 163 66 163 47Z" fill="url(#${p}-top)" stroke="#5d737d" stroke-width="1.5"/>
      <path d="M174 34H548L571 49H170Z" fill="#96a7ad"/>
      <path d="M168 50 571 50 575 56 175 59Z" fill="#d5dfdf" opacity=".65"/>
      <path d="M177 61H573L571 75H179Z" fill="#364b59"/>
      <path d="M180 76H565" stroke="#a8bac0" stroke-opacity=".48" stroke-width="1.6"/>
      <path d="M515 37h22l10 6h-23Z" fill="#182b38"/><path d="m515 37 9 6h23" fill="none" stroke="#ced7d8" stroke-opacity=".55"/>
      <ellipse cx="494" cy="41" rx="5.5" ry="2.2" fill="#213642"/>
      <path d="M244 215 272 207 397 207 433 216 486 238 470 249H211L189 238Z" fill="url(#${p}-foot)" stroke="#51616b" stroke-opacity=".5"/>
      <path d="M189 238 213 247H470L487 238 483 262H199Z" fill="url(#${p}-foot)" stroke="#101d27" stroke-width="2"/>
      <path d="M213 247H470M204 260H479" stroke="#77858b" stroke-opacity=".38"/>
      <path d="M243 216Q260 223 282 224H389Q412 224 434 216" fill="none" stroke="#85928f" stroke-opacity=".32" stroke-width="2"/>
      <g clip-path="url(#${p}-body)">
        <path d="M171 63H572V261H171Z" fill="url(#${p}-wear)"/>
        <g fill="none" stroke="#bac2bc" stroke-opacity=".13" stroke-linecap="round">
          <path d="m201 93 24 7m43-12 15 3m27 14 21 1m29-15 18 3m-112 41 13 4m53-8 18 6m-32 30 12-3m34 14 18 1m-95 14 12-2m-7 20 20 4m34-12 15 1m-18 25 20 3m42-66 14-4m9-33 15-4m-186 97 18 3m50 7 12-1"/>
          <path d="m219 115 3 7m70 10-2 11m91 40 2 12m-112-17-1 8m65-72 1 7"/>
        </g>
        <g fill="#0b1720" opacity=".28">
          <ellipse cx="285" cy="112" rx="7" ry="2"/><ellipse cx="352" cy="145" rx="4" ry="2"/><ellipse cx="297" cy="188" rx="8" ry="2.5"/><ellipse cx="381" cy="106" rx="8" ry="2"/><ellipse cx="369" cy="206" rx="5" ry="1.5"/><ellipse cx="235" cy="97" rx="5" ry="1.5"/>
        </g>
      </g>
      <g fill="none" stroke="#e1e7e6" stroke-opacity=".28" stroke-width=".8">
        <path d="m204 40 43 4m31-5 26 5m36-7 47 7m-145 9 34-5m120-7 31 3m29 3 29-3m-105 8 29-4"/>
      </g>
      <path d="M185 80 182 99Q216 121 234 133M254 175l-7 32" fill="none" stroke="#99adb5" stroke-opacity=".2" stroke-width="2"/>
    </svg>`;
  }

  function hammer() {
    const p = 'forge-hammer-v312-' + (++serial);
    return `<svg class="forge-tool-face" viewBox="0 0 160 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${p}-steel" x1="0" y1="0" x2=".25" y2="1">
          <stop stop-color="#b8c5c9"/><stop offset=".15" stop-color="#7d909b"/><stop offset=".22" stop-color="#465d6b"/><stop offset=".62" stop-color="#263a48"/><stop offset=".88" stop-color="#596f7b"/><stop offset="1" stop-color="#142633"/>
        </linearGradient>
        <linearGradient id="${p}-cap" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#b4c1c5"/><stop offset=".25" stop-color="#788d98"/><stop offset=".6" stop-color="#425a6a"/><stop offset="1" stop-color="#263e4e"/>
        </linearGradient>
        <linearGradient id="${p}-grip" x1="0" y1="0" x2="1" y2="0">
          <stop stop-color="#09151e"/><stop offset=".3" stop-color="#37464c"/><stop offset=".55" stop-color="#526168"/><stop offset=".72" stop-color="#2f4048"/><stop offset="1" stop-color="#0c1c28"/>
        </linearGradient>
      </defs>
      <path d="M67 66 88 62 122 251Q121 261 111 264L99 262Z" fill="url(#${p}-grip)" stroke="#52636a" stroke-width="1.4"/>
      <path d="m78 103 11-1 25 149-9 3Z" fill="#6c7b80" opacity=".15"/>
      <path d="m79 140 22-4 21 115q-1 11-11 13l-12-2Z" fill="#172832" stroke="#465861" stroke-width="1"/>
      <g fill="none" stroke-linecap="round">
        <path d="m81 145 21-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4m-20 14 22-4" stroke="#62717a" stroke-opacity=".72" stroke-width="2.8"/>
        <path d="m83 149 20-4m-18 24 20-4m-17 24 20-4m-17 24 20-4m-17 24 20-4m-17 24 20-4" stroke="#0b1923" stroke-width="1.6"/>
      </g>
      <path d="m99 251 21-4 2 9-10 8-12-3Z" fill="url(#${p}-cap)" stroke="#81919a" stroke-width="1"/>
      <path d="m64 79 25-4 5 29-25 5Z" fill="url(#${p}-cap)" stroke="#9babaf" stroke-opacity=".5"/>
      <path d="M24 32 121 36 143 49 139 88 126 99 30 92 14 78 15 44Z" fill="url(#${p}-steel)" stroke="#8398a3" stroke-width="1.2"/>
      <path d="m24 32 97 4 22 13-99-2-29-3Z" fill="#a7b7bd"/>
      <path d="m15 44 27 3-2 42-10 3-16-14Z" fill="url(#${p}-cap)" stroke="#adbdc4" stroke-width="1.2"/>
      <path d="m121 36 22 13-4 39-13 11-1-47Z" fill="#344b5c" stroke="#6e8795" stroke-width="1"/>
      <path d="m45 49 79 3 1 42-82-6Z" fill="url(#${p}-steel)"/>
      <path d="m44 48 80 3M20 44l-2 31 14 12M45 88l77 6" fill="none" stroke="#d5dfe0" stroke-opacity=".56" stroke-width="1.4"/>
      <path d="m52 56 19 3m14-4 13 2m-45 19 12 3m22 5 18-1m-27-18 6 2m31-1 6 2m-45 15 8 1" fill="none" stroke="#c5d0d1" stroke-opacity=".25" stroke-width="1"/>
      <path d="m53 66 7 1m33 7 10 1m-31 7 6 1m-49-23-1 13" fill="none" stroke="#102532" stroke-opacity=".65" stroke-width="1.7"/>
    </svg>`;
  }

  root.LudusForgeArtV312 = Object.freeze({ anvil, hammer });
})(typeof window !== 'undefined' ? window : globalThis);
