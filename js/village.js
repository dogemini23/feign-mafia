/* 페인(Feign) · 동화풍 중세 마을 일러스트 (SVG)
 * - 낮: 따뜻한 황혼빛 양피지·나무·돌담 광장과 8~12채의 오두막
 * - 밤: 깊은 남색·청록 안개, 호박빛 창문, 밤 행동 궤적/표식
 * - 타이틀 히어로 장면도 이 파일에서 생성한다.
 */
(function (root) {
  'use strict';

  let UID = 0;
  function nextUid() { UID += 1; return 'fv' + UID; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  const ACCENTS = ['#c98b3e', '#9c3438', '#3f6b68', '#d2a04a', '#6f4d7a', '#8c5d36', '#4d6d5a', '#a24d3f'];

  function starsMarkup(seed = 1, count = 46) {
    let out = '';
    let s = seed * 9301 + 49297;
    for (let i = 0; i < count; i++) {
      s = (s * 9301 + 49297) % 233280;
      const x = 20 + (s / 233280) * 1000;
      s = (s * 9301 + 49297) % 233280;
      const y = 18 + (s / 233280) * 220;
      s = (s * 9301 + 49297) % 233280;
      const r = 0.7 + (s / 233280) * 1.5;
      const delay = ((i * 0.37) % 4).toFixed(2);
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#f7e7bf" class="star" style="animation-delay:${delay}s"/>`;
    }
    return out;
  }

  function castleMarkup(fill, windowFill) {
    return `
    <g transform="translate(88,118) scale(.86)" opacity=".96">
      <path d="M0 148h214v-70l-16-12-16 12v-36l-22-16-22 16v54l-26-14-26 14v-78l-32-22-32 22v48l-14-10-16 12v62z" fill="${fill}"/>
      <path d="M52 68l-1-24 10-12 10 12-1 24z" fill="${fill}"/>
      <path d="M122 54l-2-30 14-18 14 18-2 30z" fill="${fill}"/>
      <path d="M46 34l15-22 15 22z" fill="${fill}"/>
      <path d="M98 24l14-24 14 24z" fill="${fill}"/>
      <path d="M158 44l13-20 13 20z" fill="${fill}"/>
      <g fill="${windowFill}"><rect x="66" y="82" width="5" height="8" rx="2"/><rect x="80" y="82" width="5" height="8" rx="2"/><rect x="126" y="66" width="6" height="9" rx="2"/><rect x="143" y="66" width="6" height="9" rx="2"/><rect x="178" y="90" width="5" height="8" rx="2"/><rect x="30" y="112" width="5" height="8" rx="2"/></g>
    </g>`;
  }

  function pineMarkup(x, y, s, fill, opacity = 1) {
    return `<g transform="translate(${x},${y}) scale(${s})" opacity="${opacity}"><path d="M0 0h8v26H0z" fill="${fill}" opacity=".8"/><path d="M4 -54L-15 -18h10L-20 8h14L-10 26h28L4 8h14L4 -18h10z" fill="${fill}"/></g>`;
  }

  function pinesRow(fill, opacity) {
    const pts = [[20, 398, 1.0], [55, 372, .8], [390, 340, .62], [420, 352, .72], [676, 332, .7], [710, 348, .85], [980, 380, .9], [1016, 396, 1.05], [640, 360, .55], [860, 344, .6], [900, 354, .7], [110, 386, .7]];
    return pts.map(p => pineMarkup(p[0], p[1], p[2], fill, opacity)).join('');
  }

  function plazaMarkup(fill, ring, stone) {
    return `
      <ellipse cx="520" cy="452" rx="262" ry="98" fill="${fill}"/>
      <ellipse cx="520" cy="448" rx="240" ry="86" fill="none" stroke="${ring}" stroke-width="3" stroke-dasharray="3 9" opacity=".55"/>
      <ellipse cx="520" cy="448" rx="210" ry="72" fill="none" stroke="${ring}" stroke-width="1.3" stroke-dasharray="1 8" opacity=".45"/>
      <g fill="${stone}" opacity=".5">
        <ellipse cx="345" cy="464" rx="13" ry="4"/><ellipse cx="388" cy="493" rx="17" ry="5"/><ellipse cx="462" cy="512" rx="14" ry="4"/>
        <ellipse cx="590" cy="511" rx="18" ry="5"/><ellipse cx="660" cy="486" rx="15" ry="4"/><ellipse cx="700" cy="458" rx="11" ry="3.5"/>
        <ellipse cx="530" cy="529" rx="12" ry="4"/><ellipse cx="332" cy="441" rx="10" ry="3"/><ellipse cx="712" cy="438" rx="12" ry="4"/>
      </g>
      <path d="M302 452c26-54 106-88 218-88s192 34 218 88" fill="none" stroke="${ring}" stroke-width="2.5" opacity=".55"/>
      <path d="M322 475c40 36 112 57 198 57s158-21 198-57" fill="none" stroke="${ring}" stroke-width="1.6" opacity=".38" stroke-dasharray="14 10"/>`;
  }

  /* 중앙 투표 집회석 — 깃발 두 기둥, 연단, 등불 */
  function assemblyMarkup(uid) {
    return `
    <g class="assembly" transform="translate(0,0)">
      <!-- 단상 그림자 -->
      <ellipse cx="520" cy="476" rx="108" ry="20" fill="#1b1516" opacity=".3"/>
      <!-- 뒤쪽 현수막 기둥 -->
      <g class="banner-pole left">
        <circle cx="468" cy="326" r="4" fill="#c99a4a"/><rect x="465.5" y="326" width="5" height="142" rx="2" fill="#5e4028"/>
        <path d="M468 338h-44v74l22 10 22-10z" fill="#7c2f33" stroke="#d9b06d" stroke-width="1.6"/>
        <path d="M468 338h-44v10h44z" fill="#5c2025"/>
        <g transform="translate(446,374)" fill="none" stroke="#e0b979" stroke-width="1.6"><circle r="10"/><path d="M-6-2c3-4 9-4 12 0M-6 3c3 4 9 4 12 0M0-5v10"/></g>
        <path d="M427 411l19 8 19-8" fill="none" stroke="#d9b06d" stroke-width="1.3" opacity=".8"/>
      </g>
      <g class="banner-pole right">
        <circle cx="572" cy="326" r="4" fill="#c99a4a"/><rect x="569.5" y="326" width="5" height="142" rx="2" fill="#5e4028"/>
        <path d="M572 338h44v74l-22 10-22-10z" fill="#2f5a5c" stroke="#d9b06d" stroke-width="1.6"/>
        <path d="M572 338h44v10h-44z" fill="#1f4345"/>
        <g transform="translate(594,374)" fill="none" stroke="#e0b979" stroke-width="1.6"><path d="M-9-8l9 16 9-16M-6 0h12"/></g>
        <path d="M613 411l-19 8-19-8" fill="none" stroke="#d9b06d" stroke-width="1.3" opacity=".8"/>
      </g>
      <!-- 목제 단상 -->
      <path d="M438 457l17-24h130l17 24z" fill="#805836" stroke="#52351f" stroke-width="2"/>
      <path d="M447 445h146M444 451h152" stroke="#9e7348" stroke-width="1.2" opacity=".7"/>
      <path d="M438 457h164v17H438z" fill="#5e3e27" stroke="#402918" stroke-width="2"/>
      <path d="M458 457v17m31-17v17m31-17v17m31-17v17m33-17v17" stroke="#472f1c" stroke-width="1.6" opacity=".8"/>
      <path d="M448 474h144" stroke="#c99a4a" stroke-width="1.6" opacity=".45"/>
      <!-- 연단 -->
      <path d="M505 447V404c0-8 6-12 15-12s15 4 15 12v43z" fill="#8b6039" stroke="#4c321d" stroke-width="2"/>
      <path d="M500 403l20-15 20 15v8h-40z" fill="#6c482b" stroke="#4c321d" stroke-width="1.8"/>
      <path d="M520 407l8 8-8 12-8-12z" fill="#d2a456" stroke="#6a4a26" stroke-width="1.2"/>
      <path d="M520 416l3 4-3 5-3-5z" fill="#6c482b"/>
      <rect x="512" y="431" width="16" height="3" rx="1.5" fill="#c99a4a"/>
      <!-- 좌우 등불 기둥 -->
      <g class="lamp-post left">
        <rect x="356" y="412" width="5" height="62" rx="2" fill="#4d3524"/>
        <path d="M340 412h37M345 418l14-15 14 15" fill="none" stroke="#5c3e2a" stroke-width="4" stroke-linecap="round"/>
        <path d="M346 420h25l-4 19h-17z" fill="#f6c76b" class="lantern-glass" stroke="#5b3b22" stroke-width="2"/>
        <path d="M358.5 423c3.5 4 4.5 8 0 12-4.5-4-3.5-8 0-12z" fill="#fff3c9" class="flame"/>
        <rect x="344" y="438" width="29" height="4" rx="1.5" fill="#5a3c24"/>
      </g>
      <g class="lamp-post right">
        <rect x="638" y="412" width="5" height="62" rx="2" fill="#4d3524"/>
        <path d="M622 412h37M627 418l14-15 14 15" fill="none" stroke="#5c3e2a" stroke-width="4" stroke-linecap="round"/>
        <path d="M628 420h25l-4 19h-17z" fill="#f6c76b" class="lantern-glass" stroke="#5b3b22" stroke-width="2"/>
        <path d="M640.5 423c3.5 4 4.5 8 0 12-4.5-4-3.5-8 0-12z" fill="#fff3c9" class="flame"/>
        <rect x="626" y="438" width="29" height="4" rx="1.5" fill="#5a3c24"/>
      </g>
      <!-- 게시판 쪽지 -->
      <g transform="translate(381,476)">
        <rect x="-22" y="-31" width="44" height="38" rx="2.5" fill="#6f4c2d" stroke="#4a301c" stroke-width="2"/>
        <rect x="-17" y="-26" width="15" height="12" rx="1" fill="#f0ddb5"/><rect x="1" y="-25" width="15" height="16" rx="1" fill="#e9d0a2" transform="rotate(3 8 -17)"/>
        <path d="M-14 -21h9M-14 -17h6M5 -21h8M4 -16h7" stroke="#9b7f5b" stroke-width="1.2"/>
        <circle cx="8" cy="-23" r="2.2" fill="#9c3438"/>
      </g>
    </g>`;
  }

  function backgroundMarkup(uid) {
    return `
    <!-- ===== 낮/황혼 레이어 ===== -->
    <g class="bg-layer day-layer">
      <rect x="0" y="-85" width="1040" height="850" fill="url(#${uid}-skyDay)"/>
      <circle cx="842" cy="118" r="130" fill="url(#${uid}-sunGlow)"/>
      <circle cx="842" cy="118" r="42" fill="#fff1cd" opacity=".95"/>
      <g fill="#fff3da" opacity=".55">
        <ellipse cx="165" cy="110" rx="68" ry="17"/><ellipse cx="214" cy="98" rx="48" ry="15"/><ellipse cx="116" cy="98" rx="36" ry="11"/>
        <ellipse cx="700" cy="76" rx="58" ry="13"/><ellipse cx="748" cy="68" rx="38" ry="10"/>
        <ellipse cx="920" cy="164" rx="54" ry="12" opacity=".6"/>
      </g>
      <g class="day-birds" fill="none" stroke="#5a4036" stroke-width="2" stroke-linecap="round" opacity=".7">
        <path d="M604 128c7-7 13-7 19 0 6-7 12-7 19 0"/>
        <path d="M660 104c5-5 10-5 14 0 4-5 9-5 14 0"/>
        <path d="M548 150c4-4 8-4 11 0 3-4 7-4 11 0"/>
      </g>
      <!-- 먼 산 -->
      <path d="M0 298C110 222 220 218 330 268 450 198 590 210 710 258 815 212 940 218 1040 268V390H0z" fill="#bb8e6c"/>
      <path d="M0 320C150 272 300 286 470 310 640 282 830 292 1040 318V420H0z" fill="#a17d5c"/>
      ${castleMarkup('#8a6a67', '#f2c979')}
      ${pinesRow('#7b6a58', .8)}
      <!-- 마을 땅 -->
      <path d="M0 340C170 306 360 322 520 336 690 318 860 312 1040 342V680H0z" fill="url(#${uid}-groundDay)"/>
      <rect x="0" y="676" width="1040" height="210" fill="#7d5f43"/>
      <!-- 흙길 -->
      <path d="M472 680C430 610 300 572 250 520c56 20 148 24 200 12 38-10 42-26 70-26s32 16 70 26c52 12 144 8 200-12-50 52-180 90-222 160z" fill="#dcb984" opacity=".55"/>
      ${plazaMarkup('#b18e66', '#f1d8a7', '#8a6d52')}
      <g fill="#7c8a55" opacity=".8">
        <path d="M46 594c8-10 16-10 22 0 6-8 13-8 18 0-12 4-28 4-40 0z"/><path d="M948 584c8-10 16-10 22 0 6-8 13-8 18 0-12 4-28 4-40 0z"/>
        <path d="M292 612c6-8 12-8 17 0 5-6 10-6 14 0-9 3-22 3-31 0z"/>
      </g>
      <g fill="#d7a6a0" opacity=".8"><circle cx="86" cy="588" r="2.2"/><circle cx="100" cy="596" r="1.7"/><circle cx="962" cy="604" r="2.1"/><circle cx="974" cy="594" r="1.5"/></g>
    </g>

    <!-- ===== 밤 레이어 ===== -->
    <g class="bg-layer night-layer">
      <rect x="0" y="-85" width="1040" height="850" fill="url(#${uid}-skyNight)"/>
      <g class="stars">${starsMarkup(7)}</g>
      <circle cx="852" cy="108" r="140" fill="url(#${uid}-moonGlow)"/>
      <circle cx="852" cy="108" r="42" fill="#f7e8bf"/>
      <circle cx="836" cy="98" r="7" fill="#dbc998" opacity=".48"/><circle cx="866" cy="120" r="5" fill="#dbc998" opacity=".4"/><circle cx="860" cy="86" r="3.4" fill="#dbc998" opacity=".38"/>
      <g fill="#9fb9c7" opacity=".16"><ellipse cx="160" cy="142" rx="130" ry="19"/><ellipse cx="300" cy="120" rx="88" ry="13"/><ellipse cx="690" cy="172" rx="110" ry="14"/></g>
      <path d="M0 298C110 222 220 218 330 268 450 198 590 210 710 258 815 212 940 218 1040 268V390H0z" fill="#1e3249"/>
      <path d="M0 320C150 272 300 286 470 310 640 282 830 292 1040 318V420H0z" fill="#182b3a"/>
      ${castleMarkup('#101f31', '#f5c25c')}
      ${pinesRow('#0d1d29', .95)}
      <path d="M0 340C170 306 360 322 520 336 690 318 860 312 1040 342V680H0z" fill="url(#${uid}-groundNight)"/>
      <rect x="0" y="676" width="1040" height="210" fill="#0d1a25"/>
      <path d="M472 680C430 610 300 572 250 520c56 20 148 24 200 12 38-10 42-26 70-26s32 16 70 26c52 12 144 8 200-12-50 52-180 90-222 160z" fill="#2f4a4c" opacity=".55"/>
      ${plazaMarkup('#29454a', '#8ab0aa', '#142d32')}
      <g class="fog-bands">
        <ellipse cx="260" cy="570" rx="360" ry="44" fill="#9bc0bd" opacity=".11"/>
        <ellipse cx="820" cy="520" rx="330" ry="38" fill="#88b1b4" opacity=".10"/>
        <ellipse cx="540" cy="640" rx="460" ry="42" fill="#9bc0bd" opacity=".10"/>
      </g>
      <g class="fireflies">
        <circle cx="350" cy="400" r="2.2" class="firefly" style="animation-delay:0s"/><circle cx="644" cy="376" r="1.8" class="firefly" style="animation-delay:-1.6s"/>
        <circle cx="408" cy="496" r="2" class="firefly" style="animation-delay:-3.1s"/><circle cx="624" cy="498" r="2.4" class="firefly" style="animation-delay:-4.4s"/>
        <circle cx="296" cy="446" r="1.7" class="firefly" style="animation-delay:-2.3s"/><circle cx="744" cy="430" r="1.9" class="firefly" style="animation-delay:-5.2s"/>
        <circle cx="520" cy="366" r="1.6" class="firefly" style="animation-delay:-3.8s"/>
      </g>
    </g>
    <rect class="dawn-veil" x="0" y="-85" width="1040" height="850"/>`;
  }

  function layoutForCount(n) {
    const count = clamp(n, 8, 12);
    const L = [];
    let back, front, wings;
    if (count === 8) {
      back = [210, 520, 830]; front = [210, 520, 830]; wings = [78, 962];
      return assign(back, wings, front, 292, 464, 628, 0.97, 0.9, 1.02);
    }
    if (count === 9) {
      back = [155, 395, 630, 865]; front = [210, 520, 830]; wings = [78, 962];
      return assign(back, wings, front, 292, 464, 630, 0.94, 0.9, 1.02);
    }
    if (count === 10) {
      back = [155, 395, 630, 865]; front = [165, 397, 630, 862]; wings = [76, 964];
      return assign(back, wings, front, 292, 464, 632, 0.96, 0.9, 1.0);
    }
    if (count === 11) {
      back = [155, 395, 630, 865]; front = [110, 310, 520, 730, 920]; wings = [72, 968];
      return assign(back, wings, front, 290, 462, 632, 0.93, 0.88, 0.97);
    }
    back = [108, 320, 520, 725, 932]; front = [108, 320, 520, 725, 932]; wings = [62, 978];
    return assign(back, wings, front, 286, 458, 634, 0.9, 0.86, 0.96);

    function assign(backX, wingX, frontX, by, wy, fy, bs, ws, fs) {
      for (const x of backX) L.push({ x, y: by, scale: bs });
      for (const x of wingX) L.push({ x, y: wy, scale: ws });
      for (const x of frontX) L.push({ x, y: fy, scale: fs });
      return L;
    }
  }

  function houseSvg(i, player, L, opts) {
    const roofColor = root.FeignRoles.ROOF_COLORS[i % root.FeignRoles.ROOF_COLORS.length];
    const accent = ACCENTS[i % ACCENTS.length];
    const wallShade = ['#e7d2ac', '#dec59c', '#d5bc94', '#ead8b8'][i % 4];
    const roofType = i % 3;
    const peakY = roofType === 1 ? -114 : (roofType === 2 ? -126 : -121);
    const chimX = i % 2 === 0 ? 29 : -29;
    const chimTop = peakY + 8;
    let roofPath, ridgePath, roofDetail;
    if (roofType === 0) {
      roofPath = 'M-63 -67 C-43 -83 -21 -103 0 -121 C21 -103 43 -83 63 -67 C39 -62 -39 -62 -63 -67 Z';
      ridgePath = 'M-56 -69 C-34 -86 -14 -102 0 -115 C14 -102 34 -86 56 -69';
      roofDetail = `<path d="M-38 -72C-22 -86 -8 -97 0 -103 M38 -72C22 -86 8 -97 0 -103 M-24 -72C-14 -82 -6 -89 0 -93 M24 -72C14 -82 6 -89 0 -93" fill="none" stroke="#fff2d4" stroke-opacity=".22" stroke-width="1.4" stroke-linecap="round"/>`;
    } else if (roofType === 1) {
      roofPath = 'M-66 -67 C-54 -90 -27 -111 0 -113 C27 -111 54 -90 66 -67 C40 -60 -40 -60 -66 -67 Z';
      ridgePath = 'M-58 -69 C-44 -86 -22 -101 0 -106 C22 -101 44 -86 58 -69';
      roofDetail = `<path d="M-48 -72c4-8 10-15 18-21M-26 -67c3-9 8-17 15-24M-2 -66c2-8 5-15 9-20M22 -68c-1-7-4-14-8-20M44 -73c-3-7-8-13-14-18" fill="none" stroke="#3e2b19" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>`;
    } else {
      roofPath = 'M-62 -67 C-42 -86 -4 -102 9 -125 C30 -99 46 -86 63 -67 C36 -61 -36 -61 -62 -67 Z';
      ridgePath = 'M-55 -69 C-36 -85 -5 -99 9 -117 C26 -96 42 -83 56 -69';
      roofDetail = `<path d="M-40 -71C-22 -84 -2 -97 7 -108 M36 -72C22 -84 8 -96 5 -105 M-20 -69C-10 -79 1 -90 7 -96 M24 -70C15 -80 9 -88 5 -93" fill="none" stroke="#fff2d4" stroke-opacity=".2" stroke-width="1.4" stroke-linecap="round"/>`;
    }
    const tileLine = `<path d="${ridgePath}" fill="none" stroke="#2c1e13" stroke-opacity=".28" stroke-width="2"/>`;
    const dormer = (i % 4 === 1)
      ? `<g transform="translate(0,-78)"><path d="M-15 0L0 -20 15 0z" fill="${roofColor}" stroke="#3c2a1b" stroke-width="1.4" stroke-linejoin="round"/><path d="M-15 0L0 -20 15 0" fill="#000" opacity=".08"/><circle cx="0" cy="-8" r="4" class="win-glass" stroke="#4b3322" stroke-width="1.6"/></g>`
      : '';
    const ivy = (i % 4 === 2)
      ? `<path d="M-45 -8C-39 -18 -47 -28 -39 -38C-34 -45 -40 -51 -35 -57" fill="none" stroke="#58734c" stroke-width="2.2" stroke-linecap="round"/><g fill="#6e8a58"><ellipse cx="-42" cy="-18" rx="4" ry="2.4" transform="rotate(30 -42 -18)"/><ellipse cx="-40" cy="-33" rx="4" ry="2.4" transform="rotate(-20 -40 -33)"/><ellipse cx="-37" cy="-48" rx="3.6" ry="2.2" transform="rotate(35 -37 -48)"/></g>`
      : '';
    const banner = `<g class="house-pennant"><line x1="${chimX}" y1="${chimTop + 1}" x2="${chimX}" y2="${chimTop - 19}" stroke="#4e3522" stroke-width="2" stroke-linecap="round"/><path d="M${chimX} ${chimTop - 19} l15 4.5 -15 5.5z" fill="${accent}" stroke="#3b2718" stroke-width=".9"/></g>`;
    const smoke = player.alive ? `<g class="smoke">
        <circle cx="${chimX + 1}" cy="${chimTop - 4}" r="4.2" class="puff p1"/>
        <circle cx="${chimX + 4}" cy="${chimTop - 11}" r="5.4" class="puff p2"/>
        <circle cx="${chimX + 1}" cy="${chimTop - 20}" r="6.6" class="puff p3"/>
      </g>` : '';
    const houseClass = ['cottage', player.alive ? '' : 'dead', opts.selectable ? 'selectable' : '', opts.selected ? 'selected' : '', player.isYou ? 'you' : ''].filter(Boolean).join(' ');
    const labelY = 8;
    const nameX = player.isYou ? -2 : 6;
    const youTag = player.isYou ? `<rect x="27" y="${labelY + 1}" width="20" height="13" rx="6.5" fill="#9c3438"/><text x="37" y="${labelY + 10.8}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#f8e8c7" font-family="Noto Sans CJK KR, sans-serif">나</text>` : '';
    return `
    <g class="${houseClass}" data-player-id="${esc(player.id)}" data-seat="${player.seat}" transform="translate(${L.x},${L.y}) scale(${L.scale})" role="button" aria-label="${player.seat}번 ${esc(player.name)}의 집${player.alive ? '' : ' (사망)'}" tabindex="${opts.selectable ? 0 : -1}">
      <ellipse cx="0" cy="4" rx="66" ry="15" fill="#0c1118" opacity=".3" class="house-shadow"/>
      <ellipse cx="0" cy="3" rx="67" ry="18" class="select-ring" fill="none" stroke="#ffd47a" stroke-width="3.2" stroke-dasharray="9 7" stroke-linecap="round"/>
      <g class="house-inner">
        <g class="house-markers" transform="translate(0,-142)"></g>
        <!-- 굴뚝 & 연기 -->
        <rect x="${chimX - 8}" y="${chimTop}" width="17" height="42" rx="2" fill="#7b5a45" stroke="#3e2a1d" stroke-width="1.6"/>
        <rect x="${chimX - 10}" y="${chimTop - 4}" width="21" height="7" rx="2.5" fill="#93705a" stroke="#3e2a1d" stroke-width="1.4"/>
        ${banner}${smoke}
        <!-- 집 몸체 -->
        <rect x="-48" y="-70" width="96" height="70" rx="3" fill="${wallShade}" stroke="#5b3d28" stroke-width="2.1"/>
        <path d="M-48 -42H48M-48 -68H48" stroke="#5b3d28" stroke-width="2.3" opacity=".78"/>
        <path d="M-42 -42l-6 7M42 -42l6 7" stroke="#5b3d28" stroke-width="2" opacity=".65"/>
        <!-- 돌 기단 -->
        <path d="M-48 0v-9c7-3 13 2 21 0s14-2 22 1 15 1 23-1 12 3 20 0 10 1 10 1V0z" fill="#928b7b" opacity=".92"/>
        <path d="M-39 -5c8-3 18 1 27-1M8 -5c9-2 20 2 29 0" stroke="#5f594e" stroke-width="1.1" opacity=".6" fill="none"/>
        <!-- 문 -->
        <path d="M-36 0V-25C-36 -39 -11 -39 -11 -25V0Z" fill="#6d4528" stroke="#3d291a" stroke-width="2"/>
        <path d="M-29 0V-25C-29 -34 -18 -34 -18 -25V0" fill="none" stroke="#4f321f" stroke-width="1.3" opacity=".8"/>
        <circle cx="-15.5" cy="-17" r="2" fill="#dcb469" stroke="#6e4c27" stroke-width=".8"/>
        <path d="M-39 2H-8" stroke="#a09381" stroke-width="3.2" stroke-linecap="round"/>
        <!-- 창문 -->
        <rect x="7" y="-54" width="31" height="28" rx="2.5" fill="#4c3423" stroke="#3c291b" stroke-width="1.6"/>
        <rect x="10.5" y="-50.5" width="24" height="21" rx="1" class="win-glass"/>
        <path d="M22.5 -50.5V-29.5M10.5 -40H34.5" stroke="#4c3423" stroke-width="2.2"/>
        <rect x="4" y="-27" width="37" height="4.5" rx="1.6" fill="#7d5735" stroke="#4d331f" stroke-width="1.2"/>
        <rect x="8" y="-23.5" width="29" height="6.5" rx="2" fill="#6a482b"/>
        <circle cx="14" cy="-24" r="2.6" fill="#cf6a5b"/><circle cx="22" cy="-24.5" r="2.4" fill="#efc05c"/><circle cx="30" cy="-24" r="2.6" fill="#d6a2c7"/>
        <!-- 다락 작은 창 -->
        ${roofType !== 1 ? `<circle cx="-26" cy="-58" r="5.6" fill="#4c3423"/><circle cx="-26" cy="-58" r="4" class="win-glass"/><path d="M-30 -58h8M-26 -62v8" stroke="#4c3423" stroke-width="1.3"/>` : ''}
        <!-- 처마 그림자 & 지붕 -->
        <path d="M-50 -68H50" stroke="#342417" stroke-width="3" opacity=".35"/>
        <path d="${roofPath}" fill="${roofColor}" stroke="#33251a" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="${roofPath}" fill="#000" opacity=".06" transform="translate(3,2)"/>
        ${roofDetail}${tileLine}${dormer}
        <!-- 작은 벽등 -->
        <circle cx="-4" cy="-31" r="2.3" class="house-lamp"/>
        <path d="M-6 -34h4" stroke="#3d2a1c" stroke-width="1.5" stroke-linecap="round"/>
        ${ivy}
      </g>
      <!-- 이름패 -->
      <g class="plaque">
        <rect x="-48" y="${labelY}" width="96" height="25" rx="12.5" fill="#f2e3c4" stroke="#9c7138" stroke-width="1.7"/>
        <rect x="-45.5" y="${labelY + 2.5}" width="91" height="20" rx="10" fill="none" stroke="#fff6df" stroke-width=".8" opacity=".7"/>
        <circle cx="-34" cy="${labelY + 12.5}" r="9" fill="#2c425b"/>
        <text x="-34" y="${labelY + 16.8}" text-anchor="middle" font-size="12" font-weight="700" fill="#f4e2bd" font-family="Noto Serif CJK KR, serif">${player.seat}</text>
        <text x="${nameX}" y="${labelY + 17.6}" text-anchor="middle" font-size="15" font-weight="700" fill="#2e2116" font-family="Noto Serif CJK KR, serif">${esc(player.name)}</text>
        ${youTag}
      </g>
      <g class="vote-badges" transform="translate(0,-170)"></g>
    </g>`;
  }

  class Village {
    constructor(rootEl, options = {}) {
      this.root = rootEl;
      this.uid = nextUid();
      this.onSelect = options.onSelect || null;
      this.svg = null;
      this.state = null;
      this.layout = [];
      this.selectedId = null;
      this.selectableIds = null;
      this.markers = [];
      this.time = 'day';
      this.selectable = false;
      this._bound = false;
      this._bindEvents();
    }

    _bindEvents() {
      if (this._bound) return;
      this._bound = true;
      const handle = (target) => {
        const g = target && target.closest ? target.closest('.cottage') : null;
        if (!g || !g.classList.contains('selectable')) return;
        const id = g.dataset.playerId;
        if (id && this.onSelect) this.onSelect(id);
      };
      this.root.addEventListener('click', e => handle(e.target));
      this.root.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handle(e.target); }
      });
    }

    render(view, opts = {}) {
      const uid = this.uid;
      const players = view.players || [];
      this.state = view;
      this.layout = layoutForCount(players.length);
      this.time = opts.time || 'day';
      this.selectedId = opts.selectedId || null;
      this.selectableIds = opts.selectableIds ? new Set(opts.selectableIds) : null;
      this.markers = opts.markers || [];
      this.root.dataset.time = this.time;

      const houses = players.map((p, i) => {
        const L = this.layout[i];
        const allowed = opts.selectableIds ? this.selectableIds.has(p.id) : (opts.selectable !== false && p.alive);
        return houseSvg(i, p, L, { selectable: allowed && p.alive, selected: p.id === this.selectedId });
      }).join('');

      this.root.innerHTML = `
      <svg class="village-svg" id="${uid}-svg" viewBox="0 -85 1040 850" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-label="마을 광장과 주민들의 집">
        <defs>
          <linearGradient id="${uid}-skyDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a4747f"/><stop offset="30%" stop-color="#d9986e"/><stop offset="58%" stop-color="#efbf82"/><stop offset="100%" stop-color="#f4d7a4"/>
          </linearGradient>
          <linearGradient id="${uid}-skyNight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#091426"/><stop offset="42%" stop-color="#132940"/><stop offset="76%" stop-color="#1e3c4d"/><stop offset="100%" stop-color="#2b5355"/>
          </linearGradient>
          <radialGradient id="${uid}-sunGlow"><stop offset="0%" stop-color="#ffeab5" stop-opacity=".85"/><stop offset="42%" stop-color="#f6c37a" stop-opacity=".38"/><stop offset="100%" stop-color="#f6c37a" stop-opacity="0"/></radialGradient>
          <radialGradient id="${uid}-moonGlow"><stop offset="0%" stop-color="#e8f1dd" stop-opacity=".55"/><stop offset="36%" stop-color="#9fc4c3" stop-opacity=".22"/><stop offset="100%" stop-color="#7aa7ae" stop-opacity="0"/></radialGradient>
          <linearGradient id="${uid}-groundDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c7a06d"/><stop offset="55%" stop-color="#ad875b"/><stop offset="100%" stop-color="#7d5f43"/>
          </linearGradient>
          <linearGradient id="${uid}-groundNight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#233c3f"/><stop offset="55%" stop-color="#172c35"/><stop offset="100%" stop-color="#0d1a25"/>
          </linearGradient>
          <linearGradient id="${uid}-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f6c27f" stop-opacity=".55"/><stop offset="50%" stop-color="#e98c7d" stop-opacity=".22"/><stop offset="100%" stop-color="#f7d9a5" stop-opacity=".05"/></linearGradient>
          <radialGradient id="${uid}-vignette" cx="50%" cy="46%" r="72%"><stop offset="58%" stop-color="#0f1019" stop-opacity="0"/><stop offset="100%" stop-color="#0c0d16" stop-opacity=".52"/></radialGradient>
          <filter id="${uid}-winGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        ${backgroundMarkup(uid)}
        ${assemblyMarkup(uid)}
        <g class="houses">${houses}</g>
        <rect class="scene-vignette" x="0" y="-85" width="1040" height="850" fill="url(#${uid}-vignette)" pointer-events="none"/>
      </svg>
      <div class="village-grain" aria-hidden="true"></div>`;

      this.svg = this.root.querySelector('svg');
      this._applyMarkers();
      this._applyVoteBadges();
      return this;
    }

    setTime(time) {
      this.time = time;
      if (this.root) this.root.dataset.time = time;
    }

    setSelectable(flag, ids) {
      this.selectable = !!flag;
      this.selectableIds = ids ? new Set(ids) : null;
      if (!this.svg) return;
      this.svg.querySelectorAll('.cottage').forEach(g => {
        const p = this.state && this.state.players.find(q => q.id === g.dataset.playerId);
        const allowed = !!flag && p && p.alive && (!this.selectableIds || this.selectableIds.has(p.id));
        g.classList.toggle('selectable', !!allowed);
        g.setAttribute('tabindex', allowed ? '0' : '-1');
      });
    }

    setSelected(id) {
      this.selectedId = id || null;
      if (!this.svg) return;
      this.svg.querySelectorAll('.cottage').forEach(g => {
        g.classList.toggle('selected', g.dataset.playerId === this.selectedId);
      });
    }

    setMarkers(markers) {
      this.markers = markers || [];
      this._applyMarkers();
    }

    _applyMarkers() {
      if (!this.svg) return;
      const R = root.FeignRoles;
      this.svg.querySelectorAll('.house-markers').forEach(el => { el.innerHTML = ''; });
      const grouped = {};
      for (const m of this.markers) {
        if (!m || !m.playerId) continue;
        (grouped[m.playerId] = grouped[m.playerId] || []).push(m);
      }
      const self = this;
      Object.keys(grouped).forEach(pid => {
        const g = self.svg.querySelector(`.cottage[data-player-id="${pid}"] .house-markers`);
        if (!g) return;
        const items = grouped[pid];
        const total = items.length;
        g.innerHTML = items.map((m, idx) => {
          const dx = (idx - (total - 1) / 2) * 42;
          const role = m.roleId ? R.getRole(m.roleId) : null;
          const tone = m.tone || 'amber';
          const icon = role ? `<svg x="-11" y="-11" width="22" height="22" viewBox="0 0 64 64">${role.icon}</svg>` : `<text y="5" text-anchor="middle" font-size="16" fill="#3a2513">${esc(m.glyph || '!')}</text>`;
          const label = m.label ? `<g transform="translate(0,19)"><rect x="-24" y="-9" width="48" height="17" rx="8.5" fill="rgba(28,22,26,.86)" stroke="rgba(225,189,126,.65)" stroke-width="1"/><text x="0" y="3.5" text-anchor="middle" font-size="10.5" fill="#f6e4c0" font-family="Noto Sans CJK KR, sans-serif">${esc(m.label)}</text></g>` : '';
          return `<g class="marker marker-${tone}" transform="translate(${dx},0)" style="animation-delay:${idx * 0.07}s"><circle r="17" fill="rgba(25,22,27,.86)" stroke="${tone === 'red' ? '#d9785c' : tone === 'blue' ? '#8fc0c2' : '#e7c27a'}" stroke-width="1.7"/>${icon}${label}</g>`;
        }).join('');
      });
    }

    setVoteBadges(overlay) {
      this.voteOverlay = overlay || null;
      this._applyVoteBadges();
    }

    _applyVoteBadges() {
      if (!this.svg) return;
      this.svg.querySelectorAll('.vote-badges').forEach(el => { el.innerHTML = ''; });
      const o = this.voteOverlay;
      if (!o) return;
      const list = o.badges || [];
      for (const b of list) {
        const g = this.svg.querySelector(`.cottage[data-player-id="${b.playerId}"] .vote-badges`);
        if (!g) continue;
        const bonus = b.bonus || 0;
        const count = b.count || 0;
        const total = count + bonus;
        g.innerHTML = `<g class="vote-badge"><circle r="17" fill="#f3e4c6" stroke="#8d5d31" stroke-width="2"/><circle cx="-13" cy="-13" r="4" fill="#b13d33"/><text y="5.5" text-anchor="middle" font-size="17" font-weight="700" fill="#3b2514" font-family="Noto Serif CJK KR, serif">${total}</text>${bonus > 0 ? `<g transform="translate(21,12)"><rect x="-17" y="-9" width="34" height="17" rx="8.5" fill="#9c3438" stroke="#f1d59e" stroke-width="1"/><text y="3.2" text-anchor="middle" font-size="10" font-weight="700" fill="#f9e6bd" font-family="Noto Sans CJK KR, sans-serif">기본 +${bonus}</text></g>` : ''}</g>`;
      }
    }

    pulseHouse(houseId, kind) {
      if (!this.svg) return;
      const g = this.svg.querySelector(`.cottage[data-player-id="${houseId}"]`);
      if (!g) return;
      g.classList.remove('fx-' + kind);
      // 리플로우 강제로 애니메이션 재시작
      void g.getBoundingClientRect();
      g.classList.add('fx-' + kind);
      setTimeout(() => g.classList.remove('fx-' + kind), 1400);
    }

    clearFx() {
      if (!this.svg) return;
      this.svg.querySelectorAll('.fx-explode,.fx-trapped,.fx-saved,.fx-stolen').forEach(g => g.classList.remove('fx-explode', 'fx-trapped', 'fx-saved', 'fx-stolen'));
    }

    travel(fromId, toId, roleId, opts = {}) {
      if (!this.svg || !this.state) return;
      const fromP = this.state.players.find(p => p.id === fromId);
      const toP = this.state.players.find(p => p.id === toId);
      if (!fromP || !toP) return;
      const fi = this.state.players.indexOf(fromP);
      const ti = this.state.players.indexOf(toP);
      const fl = this.layout[fi], tl = this.layout[ti];
      if (!fl || !tl) return;
      const x1 = fl.x, y1 = fl.y - 72;
      const x2 = tl.x, y2 = tl.y - 72;
      const role = roleId ? root.FeignRoles.getRole(roleId) : null;
      const icon = role ? `<svg x="-13" y="-13" width="26" height="26" viewBox="0 0 64 64">${role.icon}</svg>` : `<circle r="8" fill="#ffd47a"/>`;
      const midX = (x1 + x2) / 2;
      const midY = Math.min(y1, y2) - (fromId === toId ? 72 : 56);
      const path = fromId === toId
        ? `M ${x1} ${y1} C ${x1 + 48} ${y1 - 70}, ${x1 - 48} ${y1 - 70}, ${x2} ${y2}`
        : `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;
      const dur = opts.duration || 1.25;
      const ns = 'http://www.w3.org/2000/svg';
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'travel-wisp');
      g.innerHTML = `
        <circle r="28" fill="rgba(255,208,116,.16)" class="wisp-glow"/>
        <circle r="16" fill="rgba(22,22,30,.84)" stroke="#e7c27a" stroke-width="1.6"/>
        ${icon}
        <circle r="4" fill="#ffe4a4" opacity=".8" class="wisp-spark"/>
        <animateMotion dur="${dur}s" fill="freeze" path="${path}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".35 .05 .35 1"/>`;
      this.svg.appendChild(g);
      setTimeout(() => { try { g.remove(); } catch (e) {} }, dur * 1000 + 260);
    }

    showSpeech(playerId, text) {
      if (!this.svg || !this.state) return;
      const pi = this.state.players.findIndex(p => p.id === playerId);
      if (pi < 0) return;
      const L = this.layout[pi];
      if (!L) return;
      const clean = String(text || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const maxChars = 15;
      const lines = [];
      for (let i = 0; i < clean.length && lines.length < 3; i += maxChars) {
        lines.push(clean.slice(i, i + maxChars) + (i + maxChars < clean.length && lines.length === 2 ? '…' : ''));
      }
      const w = 188, lh = 18, h = 18 + lines.length * lh;
      const bx = clamp(L.x - w / 2, 10, 1040 - w - 10);
      const by = clamp(L.y - 138 - h, 56, 600);
      const ns = 'http://www.w3.org/2000/svg';
      this.svg.querySelectorAll('.speech-bubble').forEach(el => el.remove());
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'speech-bubble');
      g.setAttribute('transform', `translate(${bx},${by})`);
      const tailX = clamp(L.x - bx, 24, w - 24);
      g.innerHTML = `
        <rect x="0" y="0" width="${w}" height="${h}" rx="12" fill="#f6ead0" stroke="#8c6436" stroke-width="1.8"/>
        <path d="M${tailX - 9} ${h - 1} L${tailX} ${h + 12} L${tailX + 9} ${h - 1}Z" fill="#f6ead0" stroke="#8c6436" stroke-width="1.8"/>
        <rect x="${tailX - 8}" y="${h - 3}" width="16" height="4" fill="#f6ead0"/>
        ${lines.map((ln, i) => `<text x="14" y="${24 + i * lh}" font-size="13" fill="#34251a" font-family="Noto Sans CJK KR, sans-serif">${esc(ln)}</text>`).join('')}`;
      this.svg.appendChild(g);
      setTimeout(() => { try { g.remove(); } catch (e) {} }, 5200);
    }

    /* 현재 SVG 안의 집 좌표(내부 테스트용) */
    getHousePos(playerId) {
      if (!this.state) return null;
      const i = this.state.players.findIndex(p => p.id === playerId);
      return i >= 0 ? this.layout[i] : null;
    }
  }

  /* ================= 타이틀 히어로 장면 ================= */
  function buildTitleScene() {
    const uid = 'title';
    // 타이틀용 밤 마을 오두막 (창문 호박빛 고정)
    function titleHouse(x, y, s, i, flip = false) {
      const ro = root.FeignRoles.ROOF_COLORS[i % 12];
      const wall = ['#dec9a6', '#d4bf9a', '#e3cfae'][i % 3];
      const flipT = flip ? ` scale(-1,1)` : '';
      return `
      <g transform="translate(${x},${y}) scale(${s})${flipT}">
        <ellipse cx="0" cy="4" rx="75" ry="18" fill="#0a0c14" opacity=".4"/>
        <rect x="-36" y="-166" width="20" height="52" rx="2" fill="#70513e" stroke="#2e1f19" stroke-width="2"/>
        <rect x="-40" y="-170" width="28" height="9" rx="3" fill="#8f6c55" stroke="#2e1f19" stroke-width="1.6"/>
        <g class="title-smoke"><circle cx="-26" cy="-176" r="7" class="puff p1"/><circle cx="-21" cy="-196" r="10" class="puff p2"/><circle cx="-27" cy="-220" r="13" class="puff p3"/></g>
        <rect x="-58" y="-78" width="116" height="78" rx="3" fill="${wall}" stroke="#3a281d" stroke-width="2.5"/>
        <path d="M-58 -46H58M-58 -76H58" stroke="#3a281d" stroke-width="2.8" opacity=".8"/>
        <path d="M-58 -4h116v-12c-10-5-18 2-29 0s-17-4-29 0-18 4-29 0-19 4-29 2z" fill="#8d8574" opacity=".9"/>
        <path d="M-43 0V-27c0-18 30-18 30 0V0z" fill="#5d3a23" stroke="#2f1f15" stroke-width="2.5"/>
        <path d="M-34 0V-27c0-11 12-11 12 0V0" fill="none" stroke="#3e271a" stroke-width="1.8"/>
        <circle cx="-18" cy="-18" r="2.6" fill="#e0b46a"/>
        <rect x="10" y="-60" width="38" height="34" rx="3" fill="#3d2a1c"/>
        <rect x="14" y="-56" width="30" height="26" rx="1" fill="#ffd27a" class="title-window" filter="url(#${uid}-winBlur)"/>
        <rect x="14" y="-56" width="30" height="26" rx="1" fill="#ffd27a" opacity=".92"/>
        <path d="M29 -56V-30M14 -43H44" stroke="#3d2a1c" stroke-width="2.8"/>
        <path d="M-52 -80C-40 -104 -20 -130 0 -152C20 -130 40 -104 52 -80C32 -74 -32 -74 -52 -80Z" fill="${ro}" stroke="#241811" stroke-width="3"/>
        <path d="M-42 -84C-28 -104 -12 -124 0 -140C12 -124 28 -104 42 -84" fill="none" stroke="#ffe9c4" stroke-opacity=".2" stroke-width="2"/>
        <g class="title-lantern"><circle cx="-3" cy="-34" r="15" fill="#ffc961" opacity=".18"/><circle cx="-3" cy="-34" r="4" fill="#ffd27a"/></g>
      </g>`;
    }

    return `
    <svg class="title-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b1124"/><stop offset="34%" stop-color="#1a2340"/><stop offset="58%" stop-color="#3a3358"/><stop offset="78%" stop-color="#8a5365"/><stop offset="100%" stop-color="#d48d63"/>
        </linearGradient>
        <radialGradient id="${uid}-moonHalo"><stop offset="0%" stop-color="#f5e8c4" stop-opacity=".72"/><stop offset="34%" stop-color="#d5c6ad" stop-opacity=".28"/><stop offset="100%" stop-color="#9bb8c1" stop-opacity="0"/></radialGradient>
        <linearGradient id="${uid}-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#22313f"/><stop offset="45%" stop-color="#1a2533"/><stop offset="100%" stop-color="#0d131d"/></linearGradient>
        <radialGradient id="${uid}-plaza" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#7c6650"/><stop offset="100%" stop-color="#3d3436"/></radialGradient>
        <filter id="${uid}-winBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="${uid}-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>
        <linearGradient id="${uid}-scrim" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#0a0e1b" stop-opacity=".96"/><stop offset="44%" stop-color="#0b1020" stop-opacity=".82"/><stop offset="72%" stop-color="#10172a" stop-opacity=".22"/><stop offset="100%" stop-color="#0c1220" stop-opacity=".05"/></linearGradient>
        <linearGradient id="${uid}-fog" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#a6c0bc" stop-opacity="0"/><stop offset="50%" stop-color="#a6c0bc" stop-opacity=".16"/><stop offset="100%" stop-color="#a6c0bc" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#${uid}-sky)"/>
      <!-- 별 -->
      <g>${starsMarkup(19, 62).replace(/cx="([0-9.]+)"/g, (m, v) => `cx="${(parseFloat(v) * 1.38).toFixed(1)}"`).replace(/cy="([0-9.]+)"/g, (m, v) => `cy="${(parseFloat(v) * 1.25 + 10).toFixed(1)}"`)}</g>
      <!-- 달 -->
      <circle cx="1088" cy="220" r="280" fill="url(#${uid}-moonHalo)"/>
      <circle cx="1088" cy="220" r="94" fill="#f6e8c4"/>
      <circle cx="1056" cy="196" r="16" fill="#e2d1a4" opacity=".5"/><circle cx="1118" cy="242" r="11" fill="#e2d1a4" opacity=".45"/><circle cx="1104" cy="174" r="7" fill="#e2d1a4" opacity=".4"/>
      <g fill="#d5c9ba" opacity=".2" filter="url(#${uid}-soft)"><ellipse cx="860" cy="256" rx="190" ry="22"/><ellipse cx="1260" cy="342" rx="220" ry="24"/><ellipse cx="1030" cy="384" rx="160" ry="18"/></g>
      <!-- 먼 능선 -->
      <path d="M0 610C160 520 300 530 450 590 610 492 760 500 910 568 1060 494 1240 508 1440 590V900H0z" fill="#252c46"/>
      <path d="M0 654C220 578 420 590 640 652 850 574 1130 590 1440 650V900H0z" fill="#1a2437"/>
      <!-- 먼 성 -->
      <g transform="translate(420,430) scale(1.0)" fill="#171f35">
        <path d="M0 170h250v-80l-19-14-19 14v-42l-27-19-27 19v62l-30-16-30 16v-90l-37-25-37 25v56l-17-12-19 14v72z"/>
        <path d="M70 64l-1-28 12-14 12 14-1 28z"/><path d="M145 50l-2-36 16-21 16 21-2 36z"/>
        <path d="M64 24l18-26 18 26z"/><path d="M119 14l16-28 16 28z"/>
        <g fill="#f3c46d" opacity=".9"><rect x="84" y="86" width="5" height="9"/><rect x="100" y="86" width="5" height="9"/><rect x="153" y="74" width="6" height="10"/><rect x="171" y="74" width="6" height="10"/><rect x="206" y="104" width="5" height="9"/></g>
      </g>
      <!-- 소나무 숲 -->
      <g fill="#101a2a">
        <path d="M0 690L-2 626l26-44 26 44-2 64zM38 690l-2-58 22-38 22 38-2 58zM682 686l-4-84 34-60 34 60-4 84zM748 692l-4-72 30-52 30 52-4 72zM806 696l-3-62 26-44 26 44-3 62zM1330 698l-4-92 38-66 38 66-4 92zM1400 698l-4-72 28-48 28 48-4 72z"/>
      </g>
      <!-- 마을 지면 -->
      <path d="M0 648C240 604 520 624 760 668 980 634 1220 620 1440 660V900H0z" fill="url(#${uid}-ground)"/>
      <!-- 광장 -->
      <ellipse cx="1052" cy="716" rx="388" ry="110" fill="url(#${uid}-plaza)" opacity=".92"/>
      <ellipse cx="1052" cy="710" rx="360" ry="96" fill="none" stroke="#c8a06c" stroke-width="3" stroke-dasharray="4 12" opacity=".35"/>
      <ellipse cx="1052" cy="710" rx="292" ry="76" fill="none" stroke="#c8a06c" stroke-width="1.6" stroke-dasharray="2 10" opacity=".3"/>
      <!-- 길 -->
      <path d="M590 900C646 806 836 778 908 716c-76 12-160 8-206-8 66-2 130-26 174-52 60 34 150 48 232 28-80 54-260 86-312 216z" fill="#a17d5a" opacity=".42"/>
      <path d="M672 900C730 820 860 790 950 744" fill="none" stroke="#c8a06c" stroke-width="2" stroke-dasharray="2 10" opacity=".28"/>

      <!-- 먼 집들 -->
      ${titleHouse(924, 646, 1.5, 1, false)}
      ${titleHouse(1206, 632, 1.45, 2, true)}
      ${titleHouse(1354, 690, 1.85, 4, false)}
      <!-- 시계/종탑 -->
      <g transform="translate(1034,650) scale(1.6)">
        <rect x="-24" y="-118" width="48" height="118" fill="#bba98d" stroke="#291d19" stroke-width="2.4"/>
        <rect x="-17" y="-58" width="34" height="58" fill="#aa977c" stroke="#291d19" stroke-width="1.8"/>
        <path d="M-32 -116L0 -176 32 -116z" fill="#4f3d5e" stroke="#1c1516" stroke-width="2.6"/>
        <circle cx="0" cy="-92" r="15" fill="#f2d6a0" stroke="#3a2a20" stroke-width="2.5"/>
        <path d="M0 -103V-92l7 5" fill="none" stroke="#3a2a20" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="-8" y="-42" width="16" height="24" rx="8" fill="#ffd27a" class="title-window" filter="url(#${uid}-winBlur)"/>
        <rect x="-8" y="-42" width="16" height="24" rx="8" fill="#ffd27a" opacity=".92"/>
        <path d="M0 -166V-196" stroke="#30211b" stroke-width="2.4"/><path d="M0 -196l19 6-19 8z" fill="#9c3438"/>
      </g>
      <!-- 앞쪽 집들 -->
      ${titleHouse(1170, 834, 2.35, 0, false)}
      ${titleHouse(880, 838, 1.95, 3, true)}
      <!-- 등불 기둥 -->
      <g class="title-lamp" transform="translate(744,786)">
        <rect x="-3" y="-126" width="6" height="126" rx="2" fill="#2c211f"/>
        <path d="M-22 -126H22M-12 -126l12-18 12 18" fill="none" stroke="#2c211f" stroke-width="4"/>
        <circle cx="0" cy="-148" r="62" fill="#ffc961" opacity=".13" filter="url(#${uid}-soft)"/>
        <path d="M-13 -126h26l-5 24h-16z" fill="#ffd27a" opacity=".92" stroke="#241b19" stroke-width="2.2"/>
      </g>
      <!-- 지나가는 등불 든 여행자 -->
      <g transform="translate(660,824)">
        <ellipse cx="0" cy="72" rx="46" ry="10" fill="#070b12" opacity=".5"/>
        <path d="M-26 68C-32 28 -24 -8 -8 -24 6 -36 24 -26 30 4 34 28 28 52 24 68z" fill="#121a29" stroke="#070b12" stroke-width="2"/>
        <path d="M-12 -30C-12 -48 14 -48 14 -30 14 -16 -12 -16 -12 -30z" fill="#192131"/>
        <path d="M-22 -36C-4 -58 22 -50 20 -28 10 -38 -2 -38 -14 -28z" fill="#0c1320"/>
        <path d="M26 4l8 -46" stroke="#3b2e28" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(36,-46)"><circle r="24" fill="#ffc961" opacity=".2"/><rect x="-8" y="-11" width="16" height="20" rx="4" fill="#ffd27a" opacity=".95" stroke="#2a1f1b" stroke-width="2"/><path d="M-11 -11h22M0 -11v-7" stroke="#2a1f1b" stroke-width="2.2"/></g>
        <circle cx="39" cy="30" r="6" fill="#ffcf73" opacity=".9" class="title-cat"/>
        <path d="M39 24l-5-8 7 3 3-1 3 1 7-3-5 8z" fill="#ffcf73" opacity=".9"/>
      </g>
      <!-- 개울 안개 -->
      <g class="title-fog"><rect x="-100" y="702" width="900" height="100" fill="url(#${uid}-fog)"/><rect x="700" y="760" width="900" height="80" fill="url(#${uid}-fog)"/></g>
      <!-- 앞쪽 풀숲 -->
      <g fill="#0b111b"><path d="M0 900V836c40-24 86-24 128 2 22-18 62-20 92 0 32-20 74-18 106 4 34-20 78-20 116 4 42-22 94-22 134 2V900z"/><path d="M1050 900c44-30 100-34 150-14 40-22 90-22 130 2 34-16 72-16 110 8v4z"/></g>
      <g fill="#182430" opacity=".85"><path d="M122 900c10-28 32-34 54-26 8-22 34-24 48-4 20-14 44-8 52 14 16-8 34-4 44 16z"/></g>
      <!-- 좌측 텍스트 가독 스크림 -->
      <rect width="1440" height="900" fill="url(#${uid}-scrim)"/>
      <rect width="1440" height="900" fill="none"/>
      <!-- 비네트 -->
      <radialGradient id="${uid}-vig" cx="56%" cy="46%" r="76%"><stop offset="60%" stop-color="#05070f" stop-opacity="0"/><stop offset="100%" stop-color="#05070f" stop-opacity=".62"/></radialGradient>
      <rect width="1440" height="900" fill="url(#${uid}-vig)"/>
    </svg>`;
  }

  root.FeignVillage = Village;
  root.FeignVillage.buildTitleScene = buildTitleScene;
})(typeof globalThis !== 'undefined' ? globalThis : this);
