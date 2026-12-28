/* 페인(Feign) 14역할 도감 · 데이터와 전용 SVG 아이콘
 * 브라우저 전역(FEIGN_ROLES)과 Node require 모두 지원하는 UMD 모듈.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FeignRoles = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COMMON_IDS = ['cop', 'watcher', 'investigator', 'trapper', 'snitch', 'instigator'];
  const FIXED_CITIZEN_IDS = ['doctor', 'madman'];
  const FIXED_IMPOSTOR_IDS = ['cleaner', 'framer'];
  const NEUTRAL_IDS = ['survivor', 'serialKiller', 'bomber', 'thief'];
  const ALL_IDS = [...FIXED_CITIZEN_IDS, ...COMMON_IDS, ...FIXED_IMPOSTOR_IDS, ...NEUTRAL_IDS];
  const FAKE_ROLE_IDS = ['doctor', 'cop', 'watcher', 'investigator'];

  const ICONS = {
    doctor: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#3f5b4c"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#8aa58a" stroke-opacity=".45" stroke-width="1"/>
  <path d="M22 27c0-5 4-8 10-8s10 3 10 8v19c0 3-2.5 5-5.5 5h-9c-3 0-5.5-2-5.5-5V27z" fill="#ead6ad" stroke="#7a5a32" stroke-width="1.7"/>
  <path d="M26 19c0-3 2.5-5 6-5s6 2 6 5" fill="none" stroke="#c99a4a" stroke-width="2.6" stroke-linecap="round"/>
  <rect x="21" y="28" width="22" height="4.5" rx="2" fill="#9a6b37"/>
  <rect x="29.2" y="35" width="5.6" height="14" rx="1.2" fill="#a63c33"/>
  <rect x="25" y="39.2" width="14" height="5.6" rx="1.2" fill="#a63c33"/>
  <path d="M44 15c4 0 6 3 5 6-3 1-6-1-6-4" fill="#8fae6e" stroke="#d7e3b1" stroke-width="1"/>
  <path d="M14 46c3-6 7-8 11-7" fill="none" stroke="#9ec083" stroke-width="2" stroke-linecap="round"/>
  <path d="M15 42c-2-3 0-6 3-6 0 3-1 5-3 6zm7 4c3-2 6-1 7 1-3 1-5 1-7-1z" fill="#8fae6e"/>
  <circle cx="32" cy="52" r="1.3" fill="#e1bd7e"/>
</svg>`,
    madman: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#5b3e63"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#b797c2" stroke-opacity=".4" stroke-width="1"/>
  <path d="M17 19l7 8-2 7 7 16c2 3 5 3 8 0l7-16-3-7 8-8-10 3-4 6-5-6-13-3z" fill="#f1dfb9" stroke="#6d4e32" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M33 34l3 10-1 5c-2 2-4 2-6 0l-1-5 3-10z" fill="#4a3152" opacity=".85"/>
  <path d="M22 29c3-2.5 6.5-2.5 9 0-3 2-6 2-9 0z" fill="#3a2a3d"/>
  <circle cx="26.5" cy="28.4" r="1.3" fill="#f5c65c"/>
  <path d="M34 29c2.6-2 5.6-2 8 0-2.5 1.8-5.5 1.8-8 0z" fill="#3a2a3d"/>
  <circle cx="38" cy="28.4" r="1.1" fill="#f5c65c"/>
  <path d="M22 42c4 3.5 9 4 12 4s7-.5 9-3.5c-1 5-4.5 8-10.5 8S23 47 22 42z" fill="#a63c46"/>
  <path d="M15 17l5 5m0-5l-5 5" stroke="#f5c65c" stroke-width="2" stroke-linecap="round"/>
  <path d="M46 14c3 1 4 4 3 6-2 0-4-2-3-6z" fill="#d1a958"/>
  <circle cx="17.5" cy="19.5" r="2" fill="#e1bd7e"/>
  <circle cx="48" cy="20" r="2" fill="#e1bd7e"/>
</svg>`,
    cop: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#2d4662"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#8ba4bd" stroke-opacity=".4" stroke-width="1"/>
  <path d="M32 11l15 6v13c0 10-6.5 17-15 22-8.5-5-15-12-15-22V17l15-6z" fill="#3c5f81" stroke="#e3bd7c" stroke-width="2" stroke-linejoin="round"/>
  <path d="M25 31v-5c0-4.5 3-7.5 7-7.5s7 3 7 7.5v5" fill="none" stroke="#f1deb9" stroke-width="3.2" stroke-linecap="round"/>
  <rect x="21.5" y="30" width="21" height="17" rx="3.2" fill="#e6be72" stroke="#6f4c25" stroke-width="1.4"/>
  <circle cx="32" cy="37" r="2.7" fill="#4a3320"/>
  <path d="M32 38.5v4" stroke="#4a3320" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M20 52h24" stroke="#e1bd7e" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
  <circle cx="17" cy="25" r="1.4" fill="#e1bd7e"/>
  <circle cx="47" cy="25" r="1.4" fill="#e1bd7e"/>
</svg>`,
    watcher: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#274d52"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#8dbfbd" stroke-opacity=".4" stroke-width="1"/>
  <path d="M16 50V26c0-9 7-16 16-16s16 7 16 16v24" fill="#1d393d" stroke="#d9b471" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M21 49V27c0-6.5 4.5-12 11-12s11 5.5 11 12v22" fill="#2f5d63"/>
  <path d="M15 23c3 1 5 4 5 9v10c-4-4-6-11-5-19zm34 0c-3 1-5 4-5 9v10c4-4 6-11 5-19z" fill="#7b4a37"/>
  <path d="M20 35c7-8 17-8 24 0-7 8-17 8-24 0z" fill="#f2e2bf" stroke="#b98b4e" stroke-width="1.4"/>
  <circle cx="32" cy="35" r="5.2" fill="#3e8c88"/>
  <circle cx="32" cy="35" r="2.5" fill="#172b2e"/>
  <circle cx="33.6" cy="33.4" r="1.1" fill="#fff5dc"/>
  <path d="M21 49h22M18 52h28" stroke="#c99a4a" stroke-width="2" stroke-linecap="round"/>
  <path d="M44 14c2.5 1.5 4 4 4 6.5-2.2-.5-4-2.8-4-6.5z" fill="#f5c65c"/>
</svg>`,
    investigator: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#594535"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#c4a887" stroke-opacity=".4" stroke-width="1"/>
  <path d="M15 21l21-6 12 4 2 27-23 6-13-5 1-26z" fill="#ecd9b2" stroke="#7a5b35" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M20 25l10-2m-9 6l8-2m-8 7l6-1.5" stroke="#a58c66" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="35" cy="32" r="10.5" fill="#9fc1bc" fill-opacity=".8" stroke="#d6ac64" stroke-width="3"/>
  <circle cx="35" cy="32" r="6.4" fill="none" stroke="#f5e7c5" stroke-opacity=".6" stroke-width="1.2"/>
  <path d="M42.5 40l10 10" stroke="#6b4226" stroke-width="4.8" stroke-linecap="round"/>
  <path d="M43.5 41l8 8" stroke="#d4a55d" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M30 33c3-2.5 6-2.5 9 0" fill="none" stroke="#255554" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="34.5" cy="31" r="1.2" fill="#f6c95e"/>
  <circle cx="17" cy="48" r="2" fill="#e1bd7e" opacity=".8"/>
</svg>`,
    trapper: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#4a4d3a"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#bfc2a5" stroke-opacity=".35" stroke-width="1"/>
  <path d="M11 35c2-11 10-19 21-19s19 8 21 19c-5-2-8-5-10-9-2 6-5 10-11 12-6-2-9-6-11-12-2 4-5 7-10 9z" fill="#b8b4a1" stroke="#5f5b4d" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M11 35l3-8 4 4 4-8 4 6 6-6 5 6 5-6 4 8 5-4 3 8" fill="none" stroke="#e4d6b8" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M14 38c4 10 11 15 18 15s14-5 18-15c-4 2-7 5-9 9-2-5-5-8-9-10-4 2-7 5-9 10-2-4-5-7-9-9z" fill="#c7ae86" stroke="#5f5b4d" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M16 39l3 7 4-5 4 9 5-7 5 7 4-9 4 5 3-7" fill="none" stroke="#f0dfc0" stroke-width="2.1" stroke-linejoin="round"/>
  <circle cx="32" cy="35" r="4.2" fill="#d7b06e" stroke="#6e4d28" stroke-width="1.4"/>
  <circle cx="32" cy="35" r="1.4" fill="#6e4d28"/>
  <path d="M47 15c3 1.5 5 4 5 7" fill="none" stroke="#cfc3a7" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="52" cy="25" r="1.8" fill="#e1bd7e"/>
</svg>`,
    snitch: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#6a3038"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#dba6a0" stroke-opacity=".35" stroke-width="1"/>
  <rect x="14" y="25" width="34" height="24" rx="3" fill="#ecd9b3" stroke="#7a5732" stroke-width="1.6"/>
  <path d="M15 27l16 12 16-12M15 47l11-11m22 11L37 36" fill="none" stroke="#a78a60" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="32" cy="38" r="6" fill="#9c3438" stroke="#5e2028" stroke-width="1.2"/>
  <circle cx="32" cy="38" r="2.2" fill="#e3bd7c"/>
  <path d="M42 12c8 5 11 15 7 24-1.5-4-2.5-7-5-10 1 4 1 7-1 11-1-6-2-9-4-12" fill="#f2e2bf" stroke="#b88b51" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M43 14l-3 15" stroke="#c99a4a" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M16 16l3 3m0-3l-3 3" stroke="#f5c65c" stroke-width="1.8" stroke-linecap="round"/>
</svg>`,
    instigator: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#7a4a27"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#e5c18e" stroke-opacity=".4" stroke-width="1"/>
  <path d="M17 17c8-3 22-3 30 0v30c-8 3-22 3-30 0V17z" fill="#ecd9b3" stroke="#6e4b28" stroke-width="1.7"/>
  <path d="M17 17c-3 1-5 3-5 5v25c0 2 2 4 5 5V17zm30 0c3 1 5 3 5 5v25c0 2-2 4-5 5V17z" fill="#b98548" stroke="#6e4b28" stroke-width="1.5"/>
  <path d="M25 26v14m9-14v14" stroke="#9c3438" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M20 34c7 2 17 2 24 0" fill="none" stroke="#b48a5a" stroke-width="1.2"/>
  <circle cx="43" cy="43" r="7" fill="#9c3438" stroke="#5e2028" stroke-width="1.2"/>
  <path d="M43 39v8m-3.5-4h7" stroke="#edc886" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M14 12l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z" fill="#e1bd7e" opacity=".9"/>
</svg>`,
    cleaner: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#3e4a58"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#a9b7c4" stroke-opacity=".35" stroke-width="1"/>
  <path d="M44 13L28 39" stroke="#c99a4a" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M27 35c5-1 10 2 12 7l-3 6c-4-2-8-4-12-3-3 1-6 3-8 6 0-7 2-13 11-16z" fill="#d9b06d" stroke="#6a4c27" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M20 45l7-5m-5 9l8-6m-4 10l6-7" stroke="#8d6a3d" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M43 15l5-2" stroke="#ede0c4" stroke-width="2" stroke-linecap="round"/>
  <circle cx="21" cy="23" r="4.2" fill="none" stroke="#c4dbe0" stroke-width="1.5" opacity=".8"/>
  <circle cx="27" cy="17" r="2.2" fill="none" stroke="#c4dbe0" stroke-width="1.3" opacity=".7"/>
  <circle cx="15" cy="31" r="2.6" fill="none" stroke="#c4dbe0" stroke-width="1.3" opacity=".65"/>
  <path d="M15 17c5 4 9 9 11 16" fill="none" stroke="#e8d6b6" stroke-width="1.3" stroke-dasharray="2 3" opacity=".75"/>
  <path d="M47 33c3-4 3-8 1-11-2 3-2 7-1 11z" fill="#e1bd7e"/>
</svg>`,
    framer: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#4d3352"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#c5a7c9" stroke-opacity=".35" stroke-width="1"/>
  <rect x="13" y="14" width="38" height="36" rx="4" fill="#6d4d2e" stroke="#e1bd7e" stroke-width="2"/>
  <rect x="18" y="19" width="28" height="26" rx="2" fill="#e9d6b2" stroke="#b4874d" stroke-width="1.2"/>
  <path d="M24 43c1-8 5-12 10-12s9 4 10 12" fill="#4d3352"/>
  <path d="M24 29c0-5 3.5-8 8-8s8 3 8 8c0 5-3.5 8-8 8s-8-3-8-8z" fill="#f4e6c8" stroke="#6b4b30" stroke-width="1.2"/>
  <path d="M25 27c2-3 5-4 8-4s6 1 7 3c-4-1-8-1-15 1z" fill="#3c2a3d"/>
  <path d="M28 29c1.5-1.2 3-1.2 4.5 0-1.5 1-3 1-4.5 0zm7 0c1.2-1 2.5-1 3.5 0-1 .8-2.2.8-3.5 0z" fill="#3c2a3d"/>
  <path d="M30 36c2 1 4 1 6 0" fill="none" stroke="#9c3438" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M45 10l4 4m0-4l-4 4" stroke="#f5c65c" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M15 53l3-3m28 3l3-3" stroke="#e1bd7e" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
</svg>`,
    survivor: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#59633f"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#c7d19d" stroke-opacity=".4" stroke-width="1"/>
  <path d="M26 20c0-7 12-7 12 0" fill="none" stroke="#c99a4a" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M21 24h22l-2 4H23l-2-4z" fill="#c99a4a" stroke="#694a27" stroke-width="1.3" stroke-linejoin="round"/>
  <path d="M24 28h16v17c0 4-3.5 7-8 7s-8-3-8-7V28z" fill="#e8c57f" fill-opacity=".55" stroke="#e4bd7a" stroke-width="2"/>
  <path d="M27 47V30m10 17V30" stroke="#6b4b2a" stroke-width="1.5"/>
  <path d="M32 29c4 6 6 9 3 13-1 1.5-4 2-6 0-3-4 0-8 3-13z" fill="#f5c65c" stroke="#a8632a" stroke-width="1.1"/>
  <path d="M32 37c1.5 2 2 3 1 5-1 .7-2 .5-2.6-.2-1.2-1.7.2-3.5 1.6-4.8z" fill="#fff1c7"/>
  <path d="M18 32l-4-1m35 1l4-1m-31 7l-4 1m27-1l4 1" stroke="#e8c57f" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
  <circle cx="32" cy="54" r="1.5" fill="#f5c65c"/>
</svg>`,
    serialKiller: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#3c2731"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#caa2aa" stroke-opacity=".35" stroke-width="1"/>
  <path d="M48 14c-9-1-18 4-25 12-4 5-7 11-8 17 7-3 13-7 18-13 5-6 7-12 5-15-2-2-5 0-7 3-4 6-6 14-4 21 1 4 4 6 6 8" fill="none" stroke="#f2e2c2" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 47l-4 5" stroke="#c99a4a" stroke-width="4" stroke-linecap="round"/>
  <path d="M17 41l7 8" stroke="#e1bd7e" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M13 54l8-3-5 8-3-5z" fill="#9c3438" stroke="#5f2028" stroke-width="1"/>
  <path d="M40 45c2.5 5 2 9-2 12-2.4-4-1.8-8 2-12z" fill="#9c3438"/>
  <path d="M40 48c1 3 .8 5-.8 7" stroke="#d68989" stroke-width="1" stroke-linecap="round" opacity=".8"/>
  <path d="M14 20c5 5 13 5 18 5" fill="none" stroke="#e1bd7e" stroke-width="1.3" opacity=".5" stroke-dasharray="2 3"/>
  <circle cx="47" cy="49" r="1.6" fill="#e1bd7e" opacity=".8"/>
</svg>`,
    bomber: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#57382c"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#dbb79e" stroke-opacity=".35" stroke-width="1"/>
  <circle cx="29" cy="37" r="14.5" fill="#3c3434" stroke="#1f1a1a" stroke-width="1.5"/>
  <path d="M17.5 35c5-3 17-3 23 0" fill="none" stroke="#c99a4a" stroke-width="2.4" opacity=".8"/>
  <path d="M20 46c5 3 13 3 18 0" fill="none" stroke="#c99a4a" stroke-width="1.6" opacity=".5"/>
  <circle cx="23" cy="31" r="3.2" fill="#f4e4c3" opacity=".2"/>
  <path d="M39 26c1-6 5-8 9-7 3 1 4 4 3 7" fill="none" stroke="#d9b06d" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M49 24l4-1m-3 4l3 2m-5-7l2-3" stroke="#f5c65c" stroke-width="2" stroke-linecap="round"/>
  <path d="M50 22c2.5 1 4 3.5 3.5 6-3-.5-4.5-2.8-3.5-6z" fill="#e98b34"/>
  <path d="M51 23c1.2 1 1.7 2.2 1.5 3.5-1.5-.7-2.1-2-1.5-3.5z" fill="#fff0a8"/>
  <circle cx="56" cy="15" r="1.3" fill="#f5c65c"/>
  <circle cx="14" cy="26" r="1.2" fill="#e1bd7e" opacity=".8"/>
  <circle cx="45" cy="41" r="1.2" fill="#f5c65c" opacity=".7"/>
</svg>`,
    thief: `
<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="30" fill="#33404b"/>
  <circle cx="32" cy="32" r="30" fill="none" stroke="#e1bd7e" stroke-width="2.2"/>
  <circle cx="32" cy="32" r="25.5" fill="none" stroke="#a9b9c7" stroke-opacity=".35" stroke-width="1"/>
  <path d="M13 51c2-18 8-30 19-30s17 12 19 30c-6-4-11-5-19-5s-13 1-19 5z" fill="#24313c" stroke="#8ea4b5" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M22 35c0-7 4-12 10-12s10 5 10 12c0 6-4 10-10 10s-10-4-10-10z" fill="#f0e2c4" stroke="#6c4d32" stroke-width="1.3"/>
  <path d="M22 34c5-3 15-3 20 0-1-7-5-11-10-11s-9 4-10 11z" fill="#1c2730"/>
  <path d="M25.5 35c2-2 4.5-2 7 0-2.5 1.5-5 1.5-7 0zm10 0c2-1.8 4-1.8 6 0-2 1.3-4 1.3-6 0z" fill="#263038"/>
  <circle cx="29.5" cy="34.4" r="1.1" fill="#f5c65c"/>
  <circle cx="38.5" cy="34.4" r="1" fill="#f5c65c"/>
  <path d="M29 41c2 1 4 1 6 0" fill="none" stroke="#8d5c43" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M21 47c7-3 15-3 22 0" fill="none" stroke="#a77443" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="32" cy="48.5" r="3" fill="#e1bd7e" stroke="#6b4a25" stroke-width="1.2"/>
  <path d="M31 48.5h2m-1-1v2" stroke="#6b4a25" stroke-width="1"/>
  <path d="M43 16c4 2 6 6 6 10-3-2-5-5-6-10z" fill="#8ea4b5" opacity=".8"/>
  <path d="M45 21l5 6-4 2" fill="none" stroke="#e1bd7e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`
  };

  const ROLES = {
    doctor: {
      id: 'doctor', name: '의사', en: 'Doctor', type: 'fixed-citizen', typeLabel: '고정 시민',
      short: '밤마다 한 사람을 치료해 살해에서 되살립니다.',
      description: '밤마다 한 명을 골라, 그 사람이 밤사이 살해당하면 되살립니다.',
      flavor: '등불 아래 약초 향이 번지면, 마을의 상처는 아물기 시작한다.',
      actionLabel: '치료할 집', targetMode: 'any', order: 1, team: 'citizen', color: '#3f5b4c', icon: ICONS.doctor,
      guide: '치료 대상이 사기꾼의 습격이나 연쇄살인마에게 노려지면 목숨을 구합니다. 폭탄의 폭발은 막지 못합니다.'
    },
    madman: {
      id: 'madman', name: '광인', en: 'Madman', type: 'fixed-citizen', typeLabel: '고정 시민',
      short: '스스로를 다른 시민 역할이라 믿지만, 모든 행동이 무효입니다.',
      description: '본인은 다른 시민 직업인 줄 알지만, 모든 행동이 아무 효과가 없습니다.',
      flavor: '거울 속의 얼굴은 진짜를 속이고, 마을은 그 거짓을 진심으로 믿는다.',
      actionLabel: '믿는 대로 행동하기', targetMode: 'other', order: 12, team: 'citizen', color: '#5b3e63', icon: ICONS.madman,
      guide: '게임이 시작되면 의사·경찰·감시자·조사관 중 하나의 가짜 역할 카드를 받습니다. 매일 밤 그럴듯한 거짓 결과를 받지만 마을에는 아무 일도 일어나지 않습니다. 정체는 게임 종료 때 공개됩니다.'
    },
    cop: {
      id: 'cop', name: '경찰', en: 'Cop', type: 'common', typeLabel: '공용',
      short: '대상이 밤에 집 밖으로 나가지 못하게 막아 능력을 차단합니다.',
      description: '대상이 밤에 집 밖으로 나가지 못하게 막아 능력 사용을 차단해요.',
      flavor: '쇠사슬이 아니라 자물쇠 하나로 그날 밤의 발걸음을 묶는다.',
      actionLabel: '감금할 집', targetMode: 'other', order: 2, team: 'common', color: '#2d4662', icon: ICONS.cop, visit: true,
      guide: '대상의 그날 밤 능력과 사기꾼 습격 참여를 막습니다. 감금된 사람도 밤의 습격 대상이 될 수 있습니다. 경찰의 체포는 함정보다 먼저 해결됩니다.'
    },
    watcher: {
      id: 'watcher', name: '감시자', en: 'Watcher', type: 'common', typeLabel: '공용',
      short: '밤사이 대상의 집에 찾아온 사람이 몇 명인지 확인합니다.',
      description: '대상의 집에 밤사이 몇 명이 찾아왔는지 확인해요.',
      flavor: '창가의 촛불 하나가 누가 문을 두드렸는지 조용히 세어 둔다.',
      actionLabel: '살펴볼 집', targetMode: 'other', order: 7, team: 'common', color: '#274d52', icon: ICONS.watcher, visit: true,
      guide: '대상의 집에 찾아온 다른 방문자의 수만 확인합니다. 경찰·함정꾼·의사·조사관·밀고자·도둑·습격자 등이 모두 ‘방문’에 포함되며, 덫에 걸린 방문자도 찾아온 것으로 셉니다.'
    },
    investigator: {
      id: 'investigator', name: '조사관', en: 'Investigator', type: 'common', typeLabel: '공용',
      short: '대상의 집을 수색해 실제 역할 후보 2~3개를 확인합니다.',
      description: '대상의 집을 수색해 그 사람이 가질 수 있는 역할 후보를 확인해요.',
      flavor: '먼지 쌓인 서랍과 발자국 사이에서 진실의 조각을 주워 모은다.',
      actionLabel: '수색할 집', targetMode: 'other', order: 7, team: 'common', color: '#594535', icon: ICONS.investigator, visit: true,
      guide: '실제 역할이 반드시 포함된 역할 후보 2~3개를 확인합니다. 후보가 여럿이면 확정할 수 없고, 도둑에게 역할을 빼앗긴 사람은 빈 집으로 나옵니다.'
    },
    trapper: {
      id: 'trapper', name: '함정꾼', en: 'Trapper', type: 'common', typeLabel: '공용',
      short: '대상의 집 앞에 덫을 놓아 그 집을 찾아온 사람의 능력을 막습니다.',
      description: '대상 집 앞에 덫을 놓아 방문한 사람의 능력을 막아요.',
      flavor: '덫은 소리 없이 기다리고, 발걸음이 닿는 순간 철컥 울린다.',
      actionLabel: '덫을 놓을 집', targetMode: 'other', order: 3, team: 'common', color: '#4a4d3a', icon: ICONS.trapper,
      guide: '그날 밤 그 집에 찾아온 다른 방문자의 능력을 막고 누가 걸렸는지 알려 줍니다. 덫은 한 밤 동안만 유지되며, 경찰의 체포는 막지 못합니다. 마을을 떠나는 활동(감시·수색·치료·설치·습격·밀고·역할 훔치기 등)에 걸립니다.'
    },
    snitch: {
      id: 'snitch', name: '밀고자', en: 'Snitch', type: 'common', typeLabel: '공용',
      short: '1회 한정으로 대상의 실제 역할을 확인합니다.',
      description: '1회 한정으로 대상의 실제 역할을 확인해요. 출시 직후에는 전체 공개였지만 11월 패치로 본인만 보는 방식으로 바뀌었습니다.',
      flavor: '밀봉된 편지 한 통이 가장 조용한 입으로 진실을 전한다.',
      actionLabel: '밀고할 집', targetMode: 'other', order: 7, team: 'common', color: '#6a3038', icon: ICONS.snitch, visit: true,
      guide: '한 게임에 한 번만 사용합니다. 기본 설정에서는 본인만 실제 역할을 확인하며, 방 설정에서 ‘마을 전체 공개’로 바꾸면 아침에 모두에게 공개됩니다. 차단되면 횟수를 소모하지 않습니다.'
    },
    instigator: {
      id: 'instigator', name: '선동가', en: 'Instigator', type: 'common', typeLabel: '공용',
      short: '1회 한정으로 다음 낮 투표 시작 시 대상에게 기본 2표를 얹습니다.',
      description: '1회 한정으로 낮 투표 시작 시 대상에게 기본 2표를 얹어 둬요.',
      flavor: '광장에 속삭임 하나가 퍼지면, 사람들의 손은 이미 그쪽을 가리킨다.',
      actionLabel: '선동할 집', targetMode: 'other', order: 8, team: 'common', color: '#7a4a27', icon: ICONS.instigator,
      guide: '한 게임에 한 번만 사용합니다. 지정한 사람에게 다음 낮 투표에서 기본 2표가 자동으로 붙습니다. 다른 사람의 투표보다도 먼저 깔려 있는 ‘기본 표’입니다. 차단되면 횟수를 소모하지 않습니다.'
    },
    cleaner: {
      id: 'cleaner', name: '청소부', en: 'Cleaner', type: 'fixed-impostor', typeLabel: '고정 사기꾼',
      short: '밤에 죽은 대상의 역할을 아침에 숨깁니다.',
      description: '밤에 죽은 대상의 역할을 아침에 숨겨요.',
      flavor: '핏자국을 닦아 내듯, 이름과 얼굴 사이의 기억도 문질러 지운다.',
      actionLabel: '흔적을 지울 집', targetMode: 'other', order: 4, team: 'impostor', color: '#3e4a58', icon: ICONS.cleaner,
      guide: '그날 밤 죽은 대상의 역할을 아침 공개에서 ‘숨겨짐’으로 가립니다. 낮 투표로 추방된 사람의 역할은 숨기지 못합니다. 모함꾼과 겹치면 청소부의 숨김이 우선합니다.'
    },
    framer: {
      id: 'framer', name: '모함꾼', en: 'Framer', type: 'fixed-impostor', typeLabel: '고정 사기꾼',
      short: '대상이 죽거나 추방될 때 사기꾼 역할로 위장해 보이게 합니다.',
      description: '대상이 죽거나 추방될 때 사기꾼 역할 중 하나로 위장해 보이게 해요.',
      flavor: '금빛 액자 속 얼굴은 처음부터 그 자리에 없던 사람이었다.',
      actionLabel: '모함할 집', targetMode: 'other', order: 4, team: 'impostor', color: '#4d3352', icon: ICONS.framer,
      guide: '지정한 대상이 그날 밤에 죽거나 이어지는 낮 투표에서 추방되면, 사기꾼 역할 중 하나로 위장한 모습으로 공개됩니다. 청소부가 흔적을 숨겼다면 숨김이 우선합니다.'
    },
    survivor: {
      id: 'survivor', name: '생존자', en: 'Survivor', type: 'neutral', typeLabel: '중립',
      short: '밤마다 자신을 보호하며(총 3회) 끝까지 살아남으면 승리합니다.',
      description: '밤마다 자신을 보호(3회)하며 끝까지 살아남으면 승리해요.',
      flavor: '영웅이 되지 않아도 좋다. 오늘 밤의 등불이 꺼지지 않으면 그만이다.',
      actionLabel: '자신 보호', targetMode: 'self', order: 6, team: 'survivor', color: '#59633f', icon: ICONS.survivor,
      guide: '자신을 지키는 능력을 총 3회 사용할 수 있습니다. 살아 있는 상태에서 다른 진영이 승리하면 공동 승리하고, 마을에 홀로 남아도 승리합니다. 폭발은 막지 못합니다.'
    },
    serialKiller: {
      id: 'serialKiller', name: '연쇄살인마', en: 'Serial Killer', type: 'neutral', typeLabel: '중립',
      short: '다른 플레이어를 모두 제거하고 혼자 남으면 승리합니다.',
      description: '다른 플레이어를 모두 제거하고 혼자 남으면 승리해요.',
      flavor: '달이 기울 때마다 마을의 그림자가 한 명씩 줄어든다.',
      actionLabel: '노릴 집', targetMode: 'other', order: 5, team: 'serialKiller', color: '#3c2731', icon: ICONS.serialKiller, visit: true,
      guide: '밤마다 한 사람을 살해합니다. 마을에 혼자 남으면 승리합니다. 의사의 치료나 생존자의 보호에 막힐 수 있습니다.'
    },
    bomber: {
      id: 'bomber', name: '폭파범', en: 'Bomber', type: 'neutral', typeLabel: '중립',
      short: '밤마다 다이너마이트를 설치하고, 원하는 밤에 모두 기폭합니다.',
      description: '밤마다 집에 다이너마이트를 설치해 원하는 밤에 터뜨려 모두를 제거해요.',
      flavor: '화약 냄새는 아무도 모르게 식은 재 속에 잠들어 있다.',
      actionLabel: '다이너마이트', targetMode: 'other', order: 5, team: 'bomber', color: '#57382c', icon: ICONS.bomber,
      guide: '매 밤 다른 사람의 집에 다이너마이트를 설치하거나, 지금까지 설치한 모든 다이너마이트를 한꺼번에 기폭합니다. 폭발은 치료·보호를 무시하며, 폭파범 자신은 폭발에 휩쓸리지 않습니다. 기폭 후에는 더 이상 설치하지 못합니다.'
    },
    thief: {
      id: 'thief', name: '도둑', en: 'Thief', type: 'neutral', typeLabel: '중립',
      short: '밤에 다른 사람의 역할을 훔쳐 빼앗고, 다음 밤부터 그 역할을 씁니다.',
      description: '밤에 다른 사람의 역할을 훔쳐 빼앗는 역할이에요.',
      flavor: '문은 잠겨 있어도 이름표는 주머니 속으로 쏙 들어간다.',
      actionLabel: '훔칠 집', targetMode: 'other', order: 3, team: 'thief', color: '#33404b', icon: ICONS.thief, visit: true,
      guide: '대상의 실제 역할과 진영을 빼앗아, 다음 밤부터 그 역할을 사용합니다. 훔치기 전에는 무소속으로 최후의 생존자만 승리하지만, 훔친 뒤에는 그 역할의 승리 조건을 따릅니다. 광인의 역할을 훔치면 광인의 가짜 역할과 무효 행동도 그대로 물려받습니다. 차단되면 역할을 훔치지 못한 채 도둑으로 남습니다.'
    }
  };

  const ROLE_LIST = ALL_IDS.map(id => ROLES[id]);

  const PRESETS = {
    intro8: {
      id: 'intro8', name: '입문 8인', count: 8, tagline: '처음 오신 분께',
      description: '기본 역할만으로 짧고 또렷하게. 밀고자와 함정꾼까지 네 가지 공용 역할을 모두 시민 진영에 둡니다.',
      roles: ['doctor', 'madman', 'cop', 'watcher', 'trapper', 'snitch', 'cleaner', 'framer'],
      commonSides: { cop: 'citizen', watcher: 'citizen', investigator: 'citizen', trapper: 'citizen', snitch: 'citizen', instigator: 'citizen' }
    },
    default10: {
      id: 'default10', name: '기본 10인', count: 10, tagline: '가장 균형 잡힌 밤',
      description: '조사관과 생존자, 연쇄살인마가 합류한 표준 구성. 처음 시작할 때 기본으로 선택됩니다.',
      roles: ['doctor', 'madman', 'cop', 'watcher', 'investigator', 'trapper', 'cleaner', 'framer', 'survivor', 'serialKiller'],
      commonSides: { cop: 'citizen', watcher: 'citizen', investigator: 'citizen', trapper: 'citizen', snitch: 'citizen', instigator: 'citizen' }
    },
    chaos12: {
      id: 'chaos12', name: '혼돈 12인', count: 12, tagline: '열네 얼굴의 소용돌이',
      description: '폭파범과 도둑까지 찾아온 대혼돈. 함정꾼이 사기꾼 진영에 배치되어 진영을 믿을 수 없습니다.',
      roles: ['doctor', 'madman', 'cop', 'watcher', 'investigator', 'trapper', 'cleaner', 'framer', 'survivor', 'serialKiller', 'bomber', 'thief'],
      commonSides: { cop: 'citizen', watcher: 'citizen', investigator: 'citizen', trapper: 'impostor', snitch: 'citizen', instigator: 'citizen' }
    }
  };

  const NAMES = ['리나', '오스왈드', '그레타', '한스', '미라', '토비아스', '엘사', '루카스', '핍', '마틸다', '요나스', '클라라'];
  const ROOF_COLORS = ['#9d4d38', '#5c6e4a', '#3f5671', '#76506b', '#b47b3a', '#3f6b68', '#8a3f45', '#6d513d', '#55718e', '#7a6a3b', '#4c6a4f', '#814a3c'];

  function defaultCommonSides() {
    return { cop: 'citizen', watcher: 'citizen', investigator: 'citizen', trapper: 'citizen', snitch: 'citizen', instigator: 'citizen' };
  }

  function getRole(id) {
    return ROLES[id] || null;
  }

  function commonRoles() {
    return COMMON_IDS.map(id => ROLES[id]);
  }

  function isCommon(id) {
    return COMMON_IDS.includes(id);
  }

  function sideForRole(id, commonSides) {
    const role = ROLES[id];
    if (!role) return 'roleless';
    if (role.type === 'common') {
      const s = commonSides && commonSides[id];
      return s === 'impostor' ? 'impostor' : 'citizen';
    }
    return role.team;
  }

  function factionLabel(id, commonSides) {
    const role = ROLES[id];
    if (!role) return '무소속';
    if (role.type === 'common') {
      const side = sideForRole(id, commonSides);
      return side === 'impostor' ? '공용 · 사기꾼 진영' : '공용 · 시민 진영';
    }
    if (role.type === 'fixed-citizen') return '고정 시민';
    if (role.type === 'fixed-impostor') return '고정 사기꾼';
    return '중립';
  }

  function badgeTone(id, commonSides) {
    const side = sideForRole(id, commonSides);
    if (side === 'impostor') return 'impostor';
    if (side === 'citizen') return 'citizen';
    if (side === 'survivor') return 'survivor';
    return 'neutral';
  }

  function normalizePreset(presetId, overrides) {
    const preset = PRESETS[presetId] || PRESETS.default10;
    const p = JSON.parse(JSON.stringify(preset));
    if (overrides) {
      if (Array.isArray(overrides.roles)) p.roles = overrides.roles.slice();
      if (overrides.commonSides) p.commonSides = Object.assign(p.commonSides, overrides.commonSides);
      if (typeof overrides.count === 'number') p.count = overrides.count;
    }
    p.roles = p.roles.filter((id, i, arr) => ROLES[id] && arr.indexOf(id) === i);
    return p;
  }

  function validateRoster(roster, expectedCount) {
    const errors = [];
    if (!Array.isArray(roster)) return { ok: false, errors: ['역할 목록이 없습니다.'] };
    const seen = new Set();
    for (const id of roster) {
      if (!ROLES[id]) errors.push(`알 수 없는 역할: ${id}`);
      else if (seen.has(id)) errors.push(`중복된 역할: ${ROLES[id].name}`);
      seen.add(id);
    }
    if (typeof expectedCount === 'number' && roster.length !== expectedCount) {
      errors.push(`선택한 역할 ${roster.length}개가 플레이어 ${expectedCount}명과 맞지 않습니다.`);
    }
    if (roster.length < 1) errors.push('역할을 하나 이상 선택해 주세요.');
    return { ok: errors.length === 0, errors };
  }

  /* 인원 수가 바뀌었을 때 현재 구성을 최대한 유지하며 역할 수를 맞춘다. */
  function adjustRosterForCount(roles, count) {
    const out = roles.filter((id, i, arr) => ROLES[id] && arr.indexOf(id) === i);
    if (out.length > count) return out.slice(0, count);
    for (const id of ALL_IDS) {
      if (out.length >= count) break;
      if (!out.includes(id)) out.push(id);
    }
    return out;
  }

  return {
    ROLES, ROLE_LIST, ALL_IDS, COMMON_IDS, FIXED_CITIZEN_IDS, FIXED_IMPOSTOR_IDS, NEUTRAL_IDS, FAKE_ROLE_IDS,
    PRESETS, NAMES, ROOF_COLORS, ICONS,
    defaultCommonSides, getRole, commonRoles, isCommon, sideForRole, factionLabel, badgeTone,
    normalizePreset, validateRoster, adjustRosterForCount
  };
});
