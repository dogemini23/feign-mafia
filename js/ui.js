/* 페인(Feign) · UI 컨트롤러 (Vanilla JS)
 * 솔로 vs AI · 온라인 P2P(호스트 authoritative) 공용
 */
(function () {
  'use strict';

  const R = window.FeignRoles;
  const E = window.FeignEngine;
  const AI = window.FeignAI;
  const Sound = window.FeignAudio;
  const VillageCtor = window.FeignVillage;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hasBatchim(word) {
    const s = String(word || '');
    const ch = s.charCodeAt(s.length - 1);
    return ch >= 0xAC00 && ch <= 0xD7A3 && ((ch - 0xAC00) % 28) !== 0;
  }
  function josaWord(word, withBatchim, withoutBatchim) {
    const s = String(word || '');
    const ch = s.charCodeAt(s.length - 1);
    if (ch >= 0xAC00 && ch <= 0xD7A3) return s + (hasBatchim(s) ? withBatchim : withoutBatchim);
    return s + withoutBatchim;
  }
  const eul = w => josaWord(w, '을', '를');
  const iGa = w => josaWord(w, '이', '가');
  const eun = w => josaWord(w, '은', '는');
  function shuffleLocal(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function ordinal(n) {
    const names = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째', '열한째', '열두째', '열셋째', '열넷째', '열다섯째'];
    return names[n - 1] || `${n}번째`;
  }
  function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }

  const STORAGE_SETUP = 'feign-setup-v1';
  const STORAGE_NAME = 'feign-player-name';

  const APP = {
    screen: 'title',
    setup: null,
    lastSetup: null,
    session: null,
    village: null,
    modal: null,
    online: null,
    chatTimers: [],
    replyTimer: null
  };

  const G = {
    selectedId: null,
    memoSelectedId: null,
    activeSlot: 'role',
    targets: { role: null, kill: null },
    bomberMode: 'plant',
    survivorMode: 'protect',
    voteChoice: null,
    memo: {},
    memoKey: null,
    chatDraft: '',
    draftByGame: {},
    busy: false,
    dawnOpen: false,
    voteModalOpen: false,
    voteSubmitted: false
  };

  /* ============================================================
     기본 유틸 · 설정 저장
     ============================================================ */
  function freshSetup(presetId = 'default10') {
    const p = R.PRESETS[presetId] || R.PRESETS.default10;
    return {
      count: p.count,
      roles: p.roles.slice(),
      commonSides: Object.assign(R.defaultCommonSides(), clone(p.commonSides)),
      settings: { snitchReveal: 'private' }
    };
  }

  function normalizeSetup(raw) {
    const base = freshSetup('default10');
    if (!raw || typeof raw !== 'object') return base;
    const out = {
      count: Math.max(8, Math.min(12, Number(raw.count) || 10)),
      roles: Array.isArray(raw.roles) ? raw.roles.filter(id => R.getRole(id)) : base.roles.slice(),
      commonSides: Object.assign(R.defaultCommonSides(), raw.commonSides || {}),
      settings: { snitchReveal: raw.settings && raw.settings.snitchReveal === 'public' ? 'public' : 'private' }
    };
    out.roles = out.roles.filter((id, i, arr) => arr.indexOf(id) === i);
    for (const id of R.COMMON_IDS) out.commonSides[id] = out.commonSides[id] === 'impostor' ? 'impostor' : 'citizen';
    return out;
  }

  function loadSetupFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_SETUP);
      if (raw) {
        const out = normalizeSetup(JSON.parse(raw));
        if (out.roles.length !== out.count) out.roles = R.adjustRosterForCount(out.roles, out.count);
        return out;
      }
    } catch (e) { /* ignore */ }
    return freshSetup('default10');
  }

  function saveSetup() {
    try { localStorage.setItem(STORAGE_SETUP, JSON.stringify(APP.setup)); } catch (e) { /* ignore */ }
  }

  function presetMatches(setup, preset) {
    if (setup.count !== preset.count) return false;
    if (setup.roles.length !== preset.roles.length) return false;
    for (const id of preset.roles) if (!setup.roles.includes(id)) return false;
    for (const id of R.COMMON_IDS) {
      const want = preset.commonSides[id] === 'impostor' ? 'impostor' : 'citizen';
      if ((setup.commonSides[id] === 'impostor' ? 'impostor' : 'citizen') !== want) return false;
    }
    return true;
  }

  function matchingPresetId(setup) {
    for (const key of Object.keys(R.PRESETS)) if (presetMatches(setup, R.PRESETS[key])) return key;
    return null;
  }

  /* ============================================================
     공통 UI: 사운드, 토스트, 화면, 모달
     ============================================================ */
  const SPEAKER_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><g class="sound-waves" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M15.3 9c1.2 1.7 1.2 4.3 0 6"/><path d="M18 6.5c2.5 3.1 2.5 7.9 0 11"/></g><path class="muted-slash" d="M15 9l5 6m0-6l-5 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`;

  function decorateSoundButtons() {
    $$('.sound-toggle').forEach(btn => {
      if (!btn.querySelector('svg') && btn.textContent.trim() === '') btn.innerHTML = SPEAKER_SVG;
      const muted = Sound.isMuted();
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('title', muted ? '소리 켜기' : '소리 끄기');
      btn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
      if (btn.textContent.trim() === '소리') btn.textContent = muted ? '소리 꺼짐' : '소리';
    });
  }

  function toggleSound() {
    const muted = Sound.toggleMute();
    decorateSoundButtons();
    if (!muted) { Sound.unlock(); Sound.setAmbience(currentAmbience()); Sound.play('select'); }
    toast(muted ? '소리가 꺼졌습니다.' : '소리가 켜졌습니다.');
  }

  function currentAmbience() {
    if (!APP.session) return APP.screen === 'gameover' ? 'none' : 'night';
    const view = getView();
    if (APP.screen !== 'game' || !view) return 'none';
    const p = view.phase;
    if (p === 'night' || p === 'dawn' || p === 'voteResult') return 'night';
    if (p === 'day' || p === 'vote') return 'day';
    return 'none';
  }

  function applyAmbience(kind) {
    if (typeof Sound.setAmbience === 'function') Sound.setAmbience(kind);
  }

  function toast(msg, ms = 2400) {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
  }

  function clearToasts() { const root = $('#toast-root'); if (root) root.innerHTML = ''; }

  function showScreen(name) {
    if (name === 'gameover' || name === 'title') clearToasts();
    APP.screen = name;
    $('#app').dataset.screen = name;
    const map = { title: 'title-screen', setup: 'setup-screen', reveal: 'reveal-screen', game: 'game-screen', gameover: 'gameover-screen' };
    Object.entries(map).forEach(([k, id]) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', k !== name);
    });
    if (name === 'title' || name === 'setup' || name === 'reveal') {
      const t = name === 'title' ? 'night' : 'night';
      $('#app').dataset.time = t;
    }
    decorateSoundButtons();
  }

  function showModal(html, opts = {}) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop><div class="modal-panel ${opts.className || ''}" role="dialog" aria-modal="true">${html}</div></div>`;
    APP.modal = { dismissible: opts.dismissible !== false, kind: opts.kind || 'generic', onClose: opts.onClose || null };
    const focusEl = root.querySelector('button, [href], input, select');
    if (focusEl && opts.focus !== false) { try { focusEl.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeModal(force = false) {
    if (!APP.modal) return;
    if (!force && !APP.modal.dismissible) return;
    const m = APP.modal;
    APP.modal = null;
    $('#modal-root').innerHTML = '';
    if (m.onClose) { try { m.onClose(); } catch (e) {} }
  }

  function closeBtnHtml() { return `<button class="modal-close" type="button" data-modal-action="close" aria-label="닫기">×</button>`; }

  /* ============================================================
     타이틀 · 초기화
     ============================================================ */
  function initTitle() {
    const scene = $('#title-scene');
    if (scene && !scene.innerHTML.trim()) scene.innerHTML = VillageCtor.buildTitleScene();
    const params = new URLSearchParams(location.search);
    if (params.get('room')) {
      // 초대 링크로 들어온 경우: 외부 스크립트를 자동으로 불러오지 않고, 참가 버튼만 강조한다.
      const btn = $('#btn-open-online');
      if (btn) btn.classList.add('invite-pulse');
    }
  }

  /* ============================================================
     방 설정 · 14역할 도감
     ============================================================ */
  function codexTypeInfo(role, commonSides) {
    if (role.type === 'common') {
      const side = commonSides[role.id] === 'impostor' ? 'impostor' : 'citizen';
      return { tone: side, label: `공용 · ${side === 'impostor' ? '사기꾼 진영' : '시민 진영'}` };
    }
    if (role.type === 'fixed-citizen') return { tone: 'citizen', label: '고정 시민' };
    if (role.type === 'fixed-impostor') return { tone: 'impostor', label: '고정 사기꾼' };
    return { tone: role.id === 'survivor' ? 'survivor' : 'neutral', label: '중립' };
  }

  function codexCardHtml(role, setup) {
    const active = setup.roles.includes(role.id);
    const ti = codexTypeInfo(role, setup.commonSides);
    return `<article class="codex-card ${active ? '' : 'inactive'}" data-role-id="${role.id}">
      <button class="codex-main" type="button" data-action="toggle-role" data-role-id="${role.id}" aria-pressed="${active ? 'true' : 'false'}" aria-label="${esc(role.name)} 역할 ${active ? '빼기' : '넣기'}">
        <span class="codex-card-top">
          <span class="role-icon">${role.icon}</span>
          <span class="codex-card-titles"><strong>${esc(role.name)}</strong><small>${esc(role.en)}</small></span>
        </span>
        <span class="type-pill ${ti.tone}">${esc(ti.label)}</span>
        <span class="codex-short">${esc(role.short)}</span>
      </button>
      <div class="codex-foot">
        <span class="codex-side-note">${role.type === 'common' ? (active ? '밤 능력 공용' : '미포함') : role.typeLabel}</span>
        <button class="codex-info" type="button" data-action="codex-info" data-role-id="${role.id}">자세히</button>
        <span class="include-mark">${active ? '✓ 포함' : '제외됨'}</span>
      </div>
    </article>`;
  }

  function renderSetup() {
    const setup = APP.setup;
    const panel = $('#setup-panel');
    const grid = $('#codex-grid');
    if (!panel || !grid) return;
    const st = panel.scrollTop;
    const valid = R.validateRoster(setup.roles, setup.count);
    const activePreset = matchingPresetId(setup);
    const countDiff = setup.count - setup.roles.length;

    panel.innerHTML = `
      <div class="panel-section">
        <div class="panel-section-head"><h3><span class="num">1</span>마을 인원</h3><span class="panel-note">8 ~ 12명</span></div>
        <div class="count-row">
          <div class="stepper" aria-label="플레이어 수">
            <button type="button" data-action="count-down" aria-label="인원 줄이기" ${setup.count <= 8 ? 'disabled' : ''}>−</button>
            <div class="stepper-value"><span id="count-value">${setup.count}</span><small>명</small></div>
            <button type="button" data-action="count-up" aria-label="인원 늘리기" ${setup.count >= 12 ? 'disabled' : ''}>+</button>
          </div>
          <div class="count-hint">방에 모일 주민 수<br>부족하면 AI가 채웁니다</div>
        </div>
        <div class="panel-desc">역할 카드를 넣고 빼면 선택 수가 인원수와 맞는지 아래에서 확인할 수 있습니다.</div>
        <div class="preset-row">
          ${Object.values(R.PRESETS).map(p => `<button type="button" class="preset-chip ${activePreset === p.id ? 'active' : ''}" data-action="preset" data-preset="${p.id}"><strong>${esc(p.name)}</strong><small>${esc(p.tagline)}</small></button>`).join('')}
        </div>
      </div>

      <div class="panel-section">
        <div class="panel-section-head"><h3><span class="num">2</span>공용 역할 배치</h3><span class="panel-note">시민 / 사기꾼</span></div>
        <p class="panel-desc">공용 6종은 어느 진영으로도 배치할 수 있습니다. 진영이 바뀌어도 밤 능력은 그대로입니다.</p>
        <div class="common-list">
          ${R.commonRoles().map(role => {
            const inc = setup.roles.includes(role.id);
            const side = setup.commonSides[role.id] === 'impostor' ? 'impostor' : 'citizen';
            return `<div class="common-row ${inc ? '' : 'excluded'}" data-common-id="${role.id}">
              <span class="mini-icon">${role.icon}</span>
              <span class="common-name"><strong>${esc(role.name)}</strong><small>${esc(role.en)}</small></span>
              <button type="button" class="include-toggle" data-action="toggle-role" data-role-id="${role.id}" aria-pressed="${inc ? 'true' : 'false'}" aria-label="${esc(role.name)} 포함 여부"><span class="tick">✓</span>${inc ? '포함' : '제외'}</button>
              <span class="side-seg" role="group" aria-label="${esc(role.name)} 진영">
                <button type="button" data-action="common-side" data-role-id="${role.id}" data-side="citizen" class="${side === 'citizen' ? 'active' : ''}">시민</button>
                <button type="button" data-action="common-side" data-role-id="${role.id}" data-side="impostor" class="${side === 'impostor' ? 'active' : ''}">사기꾼</button>
              </span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="panel-section">
        <div class="panel-section-head"><h3><span class="num">3</span>밀고자 공개 방식</h3></div>
        <div class="setting-seg" role="group" aria-label="밀고자 공개 방식">
          <button type="button" data-action="snitch-reveal" data-value="private" class="${setup.settings.snitchReveal === 'private' ? 'active' : ''}"><strong>본인만 확인</strong><small>2021년 11월 패치 · 기본값</small></button>
          <button type="button" data-action="snitch-reveal" data-value="public" class="${setup.settings.snitchReveal === 'public' ? 'active' : ''}"><strong>마을 전체 공개</strong><small>출시 직후 방식 · 아침에 모두에게</small></button>
        </div>
      </div>

      <div class="setup-footer">
        <p id="setup-error" class="setup-error">${valid.ok ? '' : esc(valid.errors[0])}</p>
        <button type="button" class="btn btn-primary btn-block" id="btn-setup-start" data-action="start-setup" ${valid.ok ? '' : 'disabled'}>${valid.ok ? `이 설정으로 모험 시작 · ${setup.count}명` : `역할 ${setup.roles.length} / ${setup.count}명 — 인원을 맞춰 주세요`}</button>
        <div class="setup-footer-row">
          <button type="button" class="btn btn-soft btn-small" data-action="auto-fit">인원수에 맞추기${countDiff !== 0 ? ` (${countDiff > 0 ? '+' + countDiff : countDiff})` : ''}</button>
          <button type="button" class="btn btn-text" data-action="reset-setup">기본 10인으로 되돌리기</button>
        </div>
      </div>`;
    panel.scrollTop = st;

    grid.innerHTML = R.ROLE_LIST.map(role => codexCardHtml(role, setup)).join('');
    const countEl = $('#codex-count');
    if (countEl) {
      countEl.textContent = `역할 ${setup.roles.length} / ${setup.count}명`;
      countEl.classList.toggle('bad', !valid.ok);
    }
    const back = $('#setup-back-btn');
    if (back) back.setAttribute('aria-label', '타이틀로 뒤로');
  }

  function afterSetupChange() {
    APP.setup = normalizeSetup(APP.setup);
    saveSetup();
    renderSetup();
  }

  function toggleSetupRole(roleId) {
    if (!R.getRole(roleId)) return;
    const roles = APP.setup.roles.slice();
    const i = roles.indexOf(roleId);
    if (i >= 0) roles.splice(i, 1); else roles.push(roleId);
    APP.setup.roles = roles;
    afterSetupChange();
    if (APP.setup.roles.includes(roleId)) Sound.play('select'); else Sound.play('paper');
  }

  function applyPreset(presetId) {
    const p = R.PRESETS[presetId];
    if (!p) return;
    APP.setup = { count: p.count, roles: p.roles.slice(), commonSides: Object.assign(R.defaultCommonSides(), clone(p.commonSides)), settings: Object.assign({ snitchReveal: 'private' }, APP.setup.settings) };
    saveSetup(); renderSetup(); Sound.play('paper');
  }

  function handleSetupPanelClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'count-down' || action === 'count-up') {
      let c = APP.setup.count + (action === 'count-up' ? 1 : -1);
      c = Math.max(8, Math.min(12, c));
      if (c === APP.setup.count) return;
      APP.setup.count = c;
      APP.setup.roles = R.adjustRosterForCount(APP.setup.roles, c);
      afterSetupChange(); Sound.play('select');
    } else if (action === 'preset') {
      applyPreset(btn.dataset.preset);
    } else if (action === 'toggle-role') {
      toggleSetupRole(btn.dataset.roleId);
    } else if (action === 'common-side') {
      const id = btn.dataset.roleId;
      if (!R.isCommon(id)) return;
      APP.setup.commonSides[id] = btn.dataset.side === 'impostor' ? 'impostor' : 'citizen';
      afterSetupChange(); Sound.play('select');
    } else if (action === 'snitch-reveal') {
      APP.setup.settings.snitchReveal = btn.dataset.value === 'public' ? 'public' : 'private';
      afterSetupChange(); Sound.play('select');
    } else if (action === 'auto-fit') {
      APP.setup.roles = R.adjustRosterForCount(APP.setup.roles, APP.setup.count);
      afterSetupChange(); Sound.play('paper');
    } else if (action === 'reset-setup') {
      APP.setup = freshSetup('default10');
      afterSetupChange(); Sound.play('paper');
    } else if (action === 'start-setup') {
      startFromSetup(APP.setup);
    }
  }

  function openCodexModal() {
    const cards = R.ROLE_LIST.map(role => {
      const ti = codexTypeInfo(role, R.defaultCommonSides());
      return `<button type="button" class="codex-modal-card" data-modal-action="open-role" data-role-id="${role.id}">
        <span class="role-icon">${role.icon}</span>
        <span><strong>${esc(role.name)} <span class="type-pill ${ti.tone}" style="margin-left:4px">${esc(ti.label)}</span></strong><small>${esc(role.short)}</small></span>
      </button>`;
    }).join('');
    showModal(`${closeBtnHtml()}
      <p class="modal-eyebrow">14 ROLES · 2021.10.23 EARLY ACCESS</p>
      <h2 class="modal-title">열네 얼굴의 도감</h2>
      <p class="modal-desc">페인의 초기 14역할입니다. 공용 6종은 방 설정에 따라 시민 진영과 사기꾼 진영 어디에나 배치할 수 있습니다. 카드를 눌러 자세한 능력과 상호작용을 확인하세요.</p>
      <div class="codex-modal-grid">${cards}</div>`, { kind: 'codex', className: 'codex-modal' });
  }

  function roleDetailHtml(role, opts = {}) {
    const sides = opts.commonSides || APP.setup.commonSides || R.defaultCommonSides();
    const ti = codexTypeInfo(role, sides);
    const active = opts.setup ? opts.setup.roles.includes(role.id) : true;
    const actions = [];
    if (opts.fromSetup) {
      actions.push(`<button type="button" class="btn ${active ? 'btn-wine' : 'btn-primary'}" data-modal-action="toggle-role" data-role-id="${role.id}">${active ? '역할 풀에서 빼기' : '역할 풀에 넣기'}</button>`);
      actions.push(`<button type="button" class="btn btn-soft" data-modal-action="close">닫기</button>`);
    } else if (opts.fromTitle) {
      actions.push(`<button type="button" class="btn btn-parchment" data-modal-action="codex-back">← 도감으로</button>`);
      actions.push(`<button type="button" class="btn btn-soft" data-modal-action="close">닫기</button>`);
    } else {
      actions.push(`<button type="button" class="btn btn-soft" data-modal-action="close">닫기</button>`);
    }
    return `${opts.fromSetup || opts.fromTitle ? closeBtnHtml() : ''}
      <p class="modal-eyebrow">ROLE DOSSIER</p>
      <div class="role-detail">
        <div class="role-icon big">${role.icon}</div>
        <div>
          <h3>${esc(role.name)}</h3>
          <div class="role-detail-en">${esc(role.en)} · ${role.type === 'common' ? '공용 역할' : role.typeLabel}</div>
          <span class="type-pill ${ti.tone}">${esc(ti.label)}</span>
          <p class="role-detail-desc">${esc(role.description)}</p>
          <p class="role-detail-flavor">“${esc(role.flavor)}”</p>
          <div class="role-detail-guide"><strong>밤의 규칙과 상호작용</strong>${esc(role.guide)}</div>
        </div>
      </div>
      <div class="detail-actions">${actions.join('')}</div>`;
  }

  function openRoleDetailModal(roleId, opts = {}) {
    const role = R.getRole(roleId);
    if (!role) return;
    showModal(roleDetailHtml(role, opts), { kind: 'role-detail', className: 'role-modal' });
  }

  /* ============================================================
     게임 시작 · 역할 공개
     ============================================================ */
  function makeNames(count, humanName) {
    const human = String(humanName || '승모').trim().slice(0, 8) || '승모';
    const bots = R.NAMES.filter(n => n !== human).slice();
    const out = [human];
    let i = 0;
    while (out.length < count) { out.push(bots[i % bots.length] || `주민 ${out.length + 1}`); i++; }
    return out;
  }

  function startFromSetup(setup) {
    const check = R.validateRoster(setup.roles, setup.count);
    if (!check.ok) { toast(check.errors[0] || '역할 설정을 확인해 주세요.'); return; }
    const seed = ((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    APP.lastSetup = clone(setup);
    let engine;
    try {
      engine = E.Engine.createFromSetup({
        count: setup.count,
        roles: setup.roles,
        commonSides: setup.commonSides,
        settings: setup.settings,
        names: makeNames(setup.count, '승모'),
        seed,
        shuffle: true
      });
    } catch (err) { toast(err.message || '게임을 시작하지 못했습니다.'); return; }
    Sound.unlock();
    APP.session = {
      mode: 'solo', engine, humanId: 'p1', humanIds: ['p1'], isHost: true,
      memoKey: `feign-memo-${Date.now()}-${Math.floor(Math.random() * 99999)}`,
      spokenIds: new Set(), busy: false, submitted: false, online: null
    };
    G.memo = {};
    G.draftByGame = {};
    G.chatDraft = '';
    clearTimers();
    showGameSession();
  }

  function showGameSession() {
    clearTimers();
    closeModal(true);
    G.busy = false; G.voteChoice = null; G.voteSubmitted = false; G.dawnOpen = false; G.voteModalOpen = false;
    const view = getView();
    if (!view) return;
    G.memoKey = APP.session.memoKey;
    G.memo = loadMemo(G.memoKey);
    Sound.play('paper');
    showScreen('reveal');
    renderReveal();
    applyAmbience('night');
  }

  function getSession() { return APP.session; }

  function getView() {
    const s = APP.session;
    if (!s) return null;
    if (s.engine) return s.engine.getViewFor(s.humanId);
    return s.view || null;
  }

  function getRecap() {
    const s = APP.session;
    if (!s) return null;
    if (s.engine) return s.engine.getRecap();
    return s.recap || null;
  }

  /* 승리 판정이 아침/개표 직후에 났을 때도 결과 화면을 먼저 보여 주기 위한 표시용 위상 */
  function displayPhaseView(raw, phase) {
    if (!raw) return raw;
    if (raw.phase === 'over' && phase !== 'over') {
      if (phase === 'dawn' && raw.lastDawn && !raw.voteResult) return Object.assign({}, raw, { phase: 'dawn' });
      if (phase === 'voteResult' && raw.voteResult) return Object.assign({}, raw, { phase: 'voteResult' });
    }
    return raw;
  }

  function viewerTeamTone(view) {
    const team = view && view.you ? view.you.team : 'roleless';
    if (team === 'citizen') return 'citizen';
    if (team === 'impostor') return 'impostor';
    if (team === 'survivor') return 'survivor';
    return 'neutral';
  }

  function viewerTypeLabel(role, team) {
    if (!role) return '무소속';
    if (role.type === 'common') return team === 'impostor' ? '공용 · 사기꾼 진영' : '공용 · 시민 진영';
    if (role.type === 'fixed-citizen') return '고정 시민';
    if (role.type === 'fixed-impostor') return '고정 사기꾼';
    return team === 'survivor' ? '중립 · 생존자' : '중립';
  }

  function rolelessIcon() {
    return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#3e4248"/><circle cx="32" cy="32" r="30" fill="none" stroke="#cbb386" stroke-width="2.2"/><path d="M21 25c7-5 15-5 22 0v16c-7 5-15 5-22 0z" fill="#e4d3b5" stroke="#6d5a45" stroke-width="1.6"/><path d="M21 25l11 9 11-9M21 41l8-8m14 8l-8-8" fill="none" stroke="#9a856d" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  }

  function renderReveal() {
    const view = getView();
    const container = $('#reveal-container');
    if (!view || !container) return;
    const you = view.you;
    const role = R.getRole(you.roleId);
    const icon = role ? role.icon : rolelessIcon();
    const name = role ? role.name : '빈손';
    const en = role ? role.en : 'EMPTY HANDED';
    const tone = viewerTeamTone(view);
    const typeLabel = role ? viewerTypeLabel(role, you.team) : '무소속';
    const description = role ? role.description : '당신의 역할은 누군가에게 빼앗겼습니다. 이제 아무 능력도 쓸 수 없지만, 마을의 이야기는 계속됩니다.';
    const flavor = role ? role.flavor : '';
    const guide = role ? role.guide : '역할을 잃은 사람은 밤 행동이 없습니다. 투표에는 참여할 수 있습니다.';
    const floating = `
      <div class="reveal-floating-cards" aria-hidden="true">
        <span style="left:5%;top:18%;--r:-14deg"></span><span style="left:12%;bottom:10%;--r:9deg"></span>
        <span style="right:6%;top:16%;--r:13deg"></span><span style="right:12%;bottom:9%;--r:-8deg"></span>
        <span style="left:26%;top:8%;--r:5deg;opacity:.45"></span><span style="right:25%;bottom:5%;--r:-5deg;opacity:.4"></span>
      </div>`;
    container.innerHTML = `${floating}
      <div class="reveal-intro">
        <p class="reveal-kicker">첫째 밤이 내리기 전 · 당신의 역할</p>
        <h1 class="reveal-title">${you.seat}번 · ${esc(you.name)}님</h1>
        <p class="reveal-desc">운명의 카드를 뒤집어, 이번 밤 마을에서 맡을 얼굴을 확인하세요.</p>
        <div class="card-stage">
          <div id="role-reveal-card" class="role-reveal-card">
            <div class="card-face card-back" id="card-back" role="button" tabindex="0" aria-label="역할 카드 뒤집기">
              <div class="card-back-ornament"></div>
              <div class="card-back-medallion">
                <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="#e3bd7c" stroke-width="1.4" stroke-dasharray="3 5"/><path d="M34 40l15 23-4 20 15-9 15 9-4-20 15-23-17 6-9 14-9-14z" fill="#f1dfba" stroke="#8c6538" stroke-width="2" stroke-linejoin="round"/><path d="M46 54c4-3 8-3 12 0-4 2.4-8 2.4-12 0zm16 0c4-2.7 8-2.7 11 0-3.6 2-7.2 2-11 0z" fill="#3b2a3e"/><path d="M52 66c5 3 11 3 16 0" fill="none" stroke="#9c3438" stroke-width="2.2" stroke-linecap="round"/><path d="M22 22l4 4m0-4l-4 4M98 96l4 4m0-4l-4 4" stroke="#e3bd7c" stroke-width="1.6" stroke-linecap="round"/></svg>
              </div>
              <div class="card-back-title">FEIGN</div>
              <div class="card-back-sub">열네 얼굴의 밤</div>
            </div>
            <div class="card-face card-front">
              <span class="card-corner tl">✦</span><span class="card-corner tr">✦</span><span class="card-corner bl">✦</span><span class="card-corner br">✦</span>
              <div class="reveal-card-kicker">당신에게 주어진 얼굴</div>
              <div class="reveal-card-icon">${icon}</div>
              <h2 class="reveal-card-name">${esc(name)}</h2>
              <div class="reveal-card-en">${esc(en)}</div>
              <div class="reveal-card-badges">
                <span class="type-pill ${tone}">${esc(typeLabel)}</span>
                ${role && role.type === 'common' ? `<span class="type-pill neutral">공용 역할</span>` : ''}
              </div>
              <p class="reveal-card-desc">${esc(description)}</p>
              ${flavor ? `<div class="reveal-card-divider">✦</div><p class="reveal-card-flavor">“${esc(flavor)}”</p>` : ''}
              <div class="reveal-card-guide"><strong>밤의 규칙 · </strong>${esc(guide)}</div>
              <div class="reveal-card-footer">${you.seat}번 ${esc(you.name)} · ${esc(view.settings.snitchReveal === 'public' ? '밀고자 전체 공개' : '밀고자 본인 확인')} · ${view.players.length}인 마을</div>
            </div>
          </div>
          <div class="reveal-actions">
            <button type="button" id="btn-reveal-open" class="btn btn-primary">운명의 카드를 열다</button>
            <button type="button" id="btn-reveal-continue" class="btn btn-primary hidden">마을로 나가기</button>
            <span class="reveal-privacy">이 카드는 다른 주민에게 보이지 않습니다.</span>
          </div>
        </div>
      </div>`;

    const openBtn = $('#btn-reveal-open');
    const cardBack = $('#card-back');
    if (openBtn) openBtn.addEventListener('click', revealRoleCard);
    if (cardBack) {
      cardBack.addEventListener('click', revealRoleCard);
      cardBack.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); revealRoleCard(); } });
    }
    const cont = $('#btn-reveal-continue');
    if (cont) cont.addEventListener('click', enterGameFromReveal);
  }

  function revealRoleCard() {
    const card = $('#role-reveal-card');
    if (!card || card.classList.contains('flipped')) return;
    card.classList.add('flipped');
    Sound.play('chime');
    const openBtn = $('#btn-reveal-open');
    const cont = $('#btn-reveal-continue');
    if (openBtn) openBtn.classList.add('hidden');
    if (cont) cont.classList.remove('hidden');
  }

  function enterGameFromReveal() {
    const view = getView();
    if (!view) return;
    Sound.unlock();
    showScreen('game');
    clearTimers();
    if (APP.session.mode === 'online-guest') {
      // 게스트는 호스트가 밤 상태를 보내 줄 때까지 기다리지 않고 바로 그린다.
      APP.session.revealDone = true;
      if (APP.session.transport) APP.session.transport.send('advance', { kind: 'reveal-done' });
    }
    if (view.phase === 'night') initNightUI(view);
    renderGameFull();
    Sound.play('dusk');
    applyAmbience('night');
    if (APP.session.mode !== 'solo' && APP.session.mode !== 'online-host') return;
  }

  /* ============================================================
     수첩(메모) 저장
     ============================================================ */
  function loadMemo(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) { const p = JSON.parse(raw); if (p && typeof p === 'object') return p; }
    } catch (e) { /* ignore */ }
    return {};
  }
  function saveMemo() {
    if (!G.memoKey) return;
    try { localStorage.setItem(G.memoKey, JSON.stringify(G.memo)); } catch (e) { /* ignore */ }
  }
  function memoOf(id) {
    if (!G.memo[id]) G.memo[id] = { tag: null, candidate: '', note: '' };
    return G.memo[id];
  }

  /* ============================================================
     게임 화면 렌더링
     ============================================================ */
  function clearTimers() {
    for (const t of APP.chatTimers) clearTimeout(t);
    APP.chatTimers = [];
    if (APP.replyTimer) { clearTimeout(APP.replyTimer); APP.replyTimer = null; }
  }

  function ensureVillage() {
    if (!APP.village) {
      APP.village = new VillageCtor($('#village-stage'), { onSelect: handleHouseSelect });
    }
    return APP.village;
  }

  function timeForPhase(phase) {
    if (phase === 'night') return 'night';
    if (phase === 'dawn') return 'dawn';
    return 'day';
  }

  function phaseLabel(view) {
    const p = view.phase;
    if (p === 'night') return `${ordinal(view.night)} 밤`;
    if (p === 'dawn') return `${ordinal(view.night)} 날 아침`;
    if (p === 'day') return `${ordinal(view.day)} 낮`;
    if (p === 'vote') return `${ordinal(view.day)} 낮 · 투표`;
    if (p === 'voteResult') return `${ordinal(view.day)} 낮 · 개표`;
    if (p === 'over') return '마을의 기록';
    return '';
  }

  function topbarStatusText(view) {
    if (!view.you.alive) return `${ordinal(view.day || view.night)} ${view.phase === 'night' ? '밤' : '낮'} · 관전 중`;
    if (view.phase === 'night') return `${view.you.roleName}의 밤 · 집을 골라 능력을 쓰세요`;
    if (view.phase === 'dawn') return '종이 울리고 아침이 밝았습니다';
    if (view.phase === 'day') return '광장의 토론 · 주민을 눌러 수첩에 기록하세요';
    if (view.phase === 'vote') return '추방 투표 · 표를 던질 주민을 고르세요';
    if (view.phase === 'voteResult') return '광장의 표가 갈렸습니다';
    if (view.phase === 'over') return '마을의 기록';
    return '';
  }

  function renderHeader(view) {
    const label = phaseLabel(view);
    const pl = $('#phase-label');
    if (pl) pl.textContent = label;
    const st = $('#topbar-status');
    if (st) st.textContent = topbarStatusText(view);
    document.getElementById('app').dataset.time = timeForPhase(view.phase);
  }

  function updateSelectedForView(view) {
    if (!view) return;
    if (view.phase === 'night') {
      const roleId = view.you.roleId;
      if (roleId === 'bomber' && G.bomberMode === 'detonate') {
        G.selectedId = view.you.isImpostor ? (G.targets.kill || null) : null;
      } else {
        G.selectedId = G.targets[G.activeSlot] || null;
      }
    } else if (view.phase === 'day') {
      G.selectedId = G.memoSelectedId || null;
    } else if (view.phase === 'vote') {
      G.selectedId = G.voteChoice && G.voteChoice !== 'skip' ? G.voteChoice : null;
    } else {
      G.selectedId = null;
    }
  }

  function selectableIdsFor(view) {
    const alive = view.players.filter(p => p.alive).map(p => p.id);
    if (!view.you.alive) return [];
    if (view.phase === 'night') {
      const roleId = view.you.roleId;
      const role = R.getRole(roleId);
      const f = view.you.flags || {};
      if (roleId === 'survivor') return [];
      if (roleId === 'bomber' && (G.bomberMode === 'detonate' || f.detonated)) return [];
      const usedUp = (roleId === 'snitch' && f.snitchUsed) || (roleId === 'instigator' && f.instigatorUsed);
      const canRole = !!role && !usedUp && !(roleId === 'bomber' && f.detonated);
      if (!canRole && !view.you.isImpostor) return [];
      return alive;
    }
    if (view.phase === 'day') return alive;
    if (view.phase === 'vote') return alive.filter(id => id !== view.you.id);
    return [];
  }

  const MARKER_LABEL = {
    doctor: '치료', cop: '감금', watcher: '감시', investigator: '수색', trapper: '덫', snitch: '밀고',
    instigator: '선동', cleaner: '청소', framer: '모함', survivor: '보호', serialKiller: '노림', bomber: '설치', thief: '훔침'
  };

  function nightMarkersFor(view) {
    if (!view || view.phase !== 'night' || !view.you.alive) return [];
    const ms = [];
    const roleId = view.you.roleId;
    const role = R.getRole(roleId);
    const f = view.you.flags || {};
    if (roleId === 'bomber' && (f.bombs || []).length) {
      for (const id of f.bombs) ms.push({ playerId: id, roleId: 'bomber', label: '다이너마이트', tone: 'red' });
    }
    if (roleId === 'survivor') {
      if (G.survivorMode === 'protect' && (f.survivorProtectsLeft || 0) > 0) {
        ms.push({ playerId: view.you.id, roleId: 'survivor', label: '보호', tone: 'blue' });
      }
    } else if (roleId === 'bomber') {
      if (G.bomberMode === 'plant' && !f.detonated) {
        const used = f.bombs || [];
        if (G.targets.role && !used.includes(G.targets.role)) ms.push({ playerId: G.targets.role, roleId: 'bomber', label: '설치 예정', tone: 'amber' });
        else if (G.targets.role) ms.push({ playerId: G.targets.role, roleId: 'bomber', label: '이미 설치됨', tone: 'amber' });
      }
    } else if (role) {
      const usedUp = (roleId === 'snitch' && f.snitchUsed) || (roleId === 'instigator' && f.instigatorUsed);
      if (!usedUp && G.targets.role) {
        ms.push({ playerId: G.targets.role, roleId: role.id, label: MARKER_LABEL[role.id] || role.actionLabel, tone: role.id === 'serialKiller' ? 'red' : 'amber' });
      }
    }
    if (view.you.isImpostor && G.targets.kill) {
      ms.push({ playerId: G.targets.kill, roleId: 'serialKiller', label: '습격', tone: 'red' });
    }
    return ms;
  }

  function voteBadgesFor(view) {
    const badges = [];
    if (view.phase === 'vote') {
      for (const [id, bonus] of Object.entries(view.voteBonus || {})) {
        if (bonus > 0) badges.push({ playerId: id, count: 0, bonus });
      }
    } else if (view.phase === 'voteResult' && view.voteResult) {
      for (const [id, total] of Object.entries(view.voteResult.tally || {})) {
        const bonus = (view.voteResult.voteBonus && view.voteResult.voteBonus[id]) || 0;
        badges.push({ playerId: id, count: Math.max(0, total - bonus), bonus });
      }
    }
    return badges;
  }

  function captionInfo(view) {
    const p = view.phase;
    const capIcon = (kind) => {
      if (kind === 'moon') return `<svg viewBox="0 0 24 24"><path d="M16.5 15.5A7 7 0 019 5.2 7.2 7.2 0 1018 14a7 7 0 00-1.5 1.5z" fill="currentColor"/></svg>`;
      if (kind === 'sun') return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3L6.9 6.9M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></g></svg>`;
      if (kind === 'bell') return `<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 1112 0v5.5l1.5 1.6h-15L6 16.5z" fill="currentColor"/><path d="M10 20a2.2 2.2 0 004 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
      return `<svg viewBox="0 0 24 24"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10h8M8 14h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    };
    if (p === 'night') {
      if (!view.you.alive) return { icon: capIcon('moon'), html: `<strong>${ordinal(view.night)} 밤</strong> — 당신은 쓰러졌습니다. 마을의 이야기를 지켜보세요.`, hint: '관전 중' };
      const role = R.getRole(view.you.roleId);
      if (!role) return { icon: capIcon('moon'), html: `<strong>${ordinal(view.night)} 밤</strong> — 역할을 잃은 당신은 조용히 밤을 지새웁니다.`, hint: '밤을 보내세요' };
      let html = `<strong>${ordinal(view.night)} 밤</strong> — <em>${esc(role.actionLabel)}</em> 대상을 집에서 고르세요.`;
      let hint = '집을 눌러 대상 선택 · 오른쪽 장부에서 확정';
      if (role.id === 'survivor') { html = `<strong>${ordinal(view.night)} 밤</strong> — 조용히 숨을 죽이고 자신을 지킬지 정하세요.`; hint = '생존자의 밤 · 오른쪽 장부에서 결정'; }
      if (role.id === 'bomber') { html = `<strong>${ordinal(view.night)} 밤</strong> — 다이너마이트를 설치하거나, 설치된 모든 집을 기폭하세요.`; hint = '오른쪽 장부에서 설치/기폭 선택'; }
      if (view.you.isImpostor) hint = '능력 대상과 공동 습격 대상을 고르세요';
      return { icon: capIcon('moon'), html, hint };
    }
    if (p === 'dawn') return { icon: capIcon('bell'), html: `<strong>${ordinal(view.night)} 날 아침</strong> — 종이 울리고 밤의 베일이 걷힙니다.`, hint: '아침 기록 확인' };
    if (p === 'day') return { icon: capIcon('sun'), html: `<strong>${ordinal(view.day)} 낮</strong> — 광장에서 이야기를 나누고, 집을 눌러 수첩에 의심과 신뢰를 기록하세요.`, hint: '주민을 눌러 수첩에 기록' };
    if (p === 'vote') return { icon: capIcon('paper'), html: `<strong>${ordinal(view.day)} 낮 · 투표</strong> — 표가 갈리면 아무도 추방되지 않습니다. 신중하게 표를 던지세요.`, hint: '집이나 투표 용지에서 선택' };
    if (p === 'voteResult') return { icon: capIcon('bell'), html: `<strong>${ordinal(view.day)} 낮 · 개표</strong> — 광장의 표가 운명을 갈랐습니다.`, hint: '개표 결과' };
    return { icon: capIcon('sun'), html: '', hint: '' };
  }

  function renderCaption(view) {
    const el = $('#village-caption');
    if (!el) return;
    const c = captionInfo(view);
    el.innerHTML = `<div class="caption-ribbon"><span class="cap-icon">${c.icon}</span><span class="cap-text">${c.html}</span></div><div class="caption-hint">${esc(c.hint)}</div>`;
  }

  function renderMobileRoster(view) {
    const el = $('#mobile-roster');
    if (!el) return;
    const selectable = new Set(selectableIdsFor(view));
    const canSelect = (view.phase === 'night' || view.phase === 'day' || view.phase === 'vote');
    el.innerHTML = view.players.map(p => {
      const sel = G.selectedId === p.id || (view.phase === 'vote' && G.voteChoice === p.id);
      const dis = !canSelect || !selectable.has(p.id) || !p.alive;
      return `<button type="button" class="roster-chip ${sel ? 'selected' : ''} ${p.alive ? '' : 'dead'}" data-roster-id="${p.id}" ${dis ? 'disabled' : ''}><span class="num">${p.seat}</span>${esc(p.name)}${p.isYou ? ' · 나' : ''}</button>`;
    }).join('');
  }

  function renderGameFull(opts = {}) {
    const view = opts.viewOverride || getView();
    if (!view) return;
    if (view.phase === 'over') { showGameOver(); return; }
    closeModal(true);
    G.dawnOpen = false; G.voteModalOpen = false;
    updateSelectedForView(view);
    renderHeader(view);
    const v = ensureVillage();
    const time = timeForPhase(view.phase);
    v.render(view, {
      time,
      selectedId: G.selectedId,
      selectableIds: selectableIdsFor(view),
      markers: nightMarkersFor(view)
    });
    v.setVoteBadges({ badges: voteBadgesFor(view) });
    renderCaption(view);
    renderMobileRoster(view);
    renderSide(view);
    applyAmbience(currentAmbience());
  }

  /* ============================================================
     사이드 패널
     ============================================================ */
  function sideHeaderHtml(view) {
    const you = view.you;
    const role = R.getRole(you.roleId);
    const icon = role ? role.icon : rolelessIcon();
    const tone = viewerTeamTone(view);
    const typeLabel = role ? viewerTypeLabel(role, you.team) : '무소속';
    const f = you.flags || {};
    let chip = you.alive ? '생존' : '관전';
    if (!you.alive) chip = '관전';
    else if (you.roleId === 'survivor') chip = `보호 ${f.survivorProtectsLeft || 0}/3`;
    else if (you.roleId === 'bomber') chip = `폭탄 ${(f.bombs || []).length}개`;
    else if (you.roleStolenFrom) chip = '훔친 역할';
    else if (you.isImpostor) chip = '사기꾼 진영';
    else if (you.roleId === 'snitch' && f.snitchUsed) chip = '밀고 완료';
    else if (you.roleId === 'instigator' && f.instigatorUsed) chip = '선동 완료';
    return `<div class="side-head">
      <span class="role-icon">${icon}</span>
      <div class="side-role-titles">
        <span class="side-role-kicker">${you.roleChangedFromThief ? '훔쳐 낸 얼굴' : '당신의 얼굴'}</span>
        <span class="side-role-name">${esc(you.roleName)} <span class="type-pill ${tone}">${esc(typeLabel)}</span></span>
        <span class="you-line">${you.seat}번 · ${esc(you.name)} · ${you.alive ? '생존' : '사망'}${view.you.roleChangedFromThief ? ' · 다음 밤부터 사용' : ''}</span>
      </div>
      <span class="head-chip">${esc(chip)}</span>
    </div>`;
  }

  function renderSide(view) {
    const panel = $('#side-panel');
    if (!panel || !view) return;
    // 채팅 입력 중이면 초안 보존
    const draftEl = $('#chat-input');
    if (draftEl && view.phase === 'day') G.chatDraft = draftEl.value;
    const head = sideHeaderHtml(view);
    let body = '';
    if (view.phase === 'night') body = nightSideHtml(view);
    else if (view.phase === 'day') body = daySideHtml(view);
    else if (view.phase === 'vote') body = voteSideHtml(view);
    else if (view.phase === 'dawn') body = spectatorSideHtml(view, '아침의 기록을 확인하는 중입니다.');
    else if (view.phase === 'voteResult') body = voteResultSideHtml(view);
    else body = spectatorSideHtml(view, '마을의 이야기가 끝났습니다.');
    panel.innerHTML = head + `<div class="side-body ${view.phase === 'day' ? 'day-body' : view.phase === 'vote' ? 'vote-body' : ''}">${body}</div>`;
    if (view.phase === 'day') {
      const feed = panel.querySelector('.chat-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
    }
  }

  function spectatorSideHtml(view, msg) {
    return `<div class="status-card"><h4>${view.you.alive ? '잠시 기다려 주세요' : '당신은 관전 중입니다'}</h4><p>${esc(msg)}</p></div>
      <div class="role-reminder"><strong>메모</strong> — 당신의 역할은 ${esc(view.you.roleName)}입니다. ${view.you.alive ? '' : '마을의 남은 이야기는 다른 주민들이 이어 갑니다.'}</div>`;
  }

  function nightSideHtml(view) {
    const you = view.you;
    if (!you.alive) {
      return `<div class="status-card"><h4>밤이 깊었습니다</h4><p>당신은 이미 쓰러졌습니다. 다른 주민들이 밤을 보내는 동안 조용히 기다려 주세요.</p></div>`;
    }
    const roleId = you.roleId;
    const role = R.getRole(roleId);
    const f = you.flags || {};
    if (!role) {
      return `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>빈손으로 맞는 밤</h3><p>당신의 역할은 누군가에게 빼앗겼습니다. 이번 밤에는 할 수 있는 일이 없습니다. 낮이 오면 토론과 투표에는 참여할 수 있습니다.</p></div></div>
        <div class="action-footer"><button type="button" class="btn btn-primary" data-action="confirm-night" ${G.busy ? 'disabled' : ''}>밤을 보내다</button><div class="action-note">아침이 밝으면 마을 광장으로 나갑니다.</div></div>`;
    }
    const humanId = you.id;
    const targets = G.targets;
    const labelOfTarget = (id) => { const p = view.players.find(q => q.id === id); return p ? `${p.seat}번 ${p.name}` : ''; };
    const slotHtml = (slot, label, hint, disabled) => `
      <button type="button" class="slot-btn ${G.activeSlot === slot ? 'active' : ''}" data-action="slot" data-slot="${slot}" ${disabled ? 'disabled' : ''}>
        <span class="slot-label">${esc(label)}</span>
        <span class="slot-value ${targets[slot] ? '' : 'empty'}">${targets[slot] ? esc(labelOfTarget(targets[slot])) : (disabled ? '사용 불가' : '대상 선택')}</span>
      </button>`;

    let html = '';
    let actionLabel = role.actionLabel;
    let canUseRole = true;
    let needsRoleTarget = true;
    let roleHint = '';

    const roleLines = {
      doctor: '한 명을 치료합니다. 그 사람이 밤의 살해를 당하면 되살아납니다. 자신도 치료할 수 있습니다. 폭발은 막지 못합니다.',
      madman: '',
      cop: '대상이 이번 밤 집 밖으로 나가지 못하게 막습니다. 능력 사용과 사기꾼 습격 참여가 막힙니다.',
      watcher: '대상의 집에 밤사이 찾아온 다른 사람이 몇 명인지 확인합니다. 자신은 세지 않습니다.',
      investigator: '대상의 집을 수색해 실제 역할이 포함된 후보 2~3개를 확인합니다.',
      trapper: '대상의 집 앞에 덫을 놓습니다. 그 집에 온 다른 방문자의 능력을 막고, 누가 걸렸는지 알려 줍니다.',
      snitch: '한 게임에 한 번, 대상의 실제 역할을 확인합니다. ' + (view.settings.snitchReveal === 'public' ? '이 방은 마을 전체 공개 설정입니다.' : '이 방은 본인만 확인 설정입니다.'),
      instigator: '한 게임에 한 번, 다음 낮 투표가 시작될 때 대상에게 기본 2표를 얹습니다.',
      cleaner: '그날 밤 대상이 죽으면 아침에 역할 공개를 숨깁니다. 낮 추방은 숨기지 못합니다.',
      framer: '대상이 그날 밤에 죽거나 이어지는 낮 투표에서 추방되면 사기꾼 역할로 위장 공개됩니다.',
      serialKiller: '대상 한 명을 살해합니다. 마을에 혼자 남으면 승리합니다. 의사·생존자에게 막힐 수 있습니다.',
      thief: '대상의 실제 역할을 빼앗아 다음 밤부터 사용합니다. 차단되면 이번 밤은 실패합니다.'
    };
    const nightTitle = {
      doctor: '상처를 돌볼 집을 고르세요', cop: '발걸음을 묶을 집을 고르세요', watcher: '불빛을 살필 집을 고르세요',
      investigator: '수색할 집을 고르세요', trapper: '덫을 숨길 집을 고르세요', snitch: '밀고할 집을 고르세요',
      instigator: '속삭임을 심을 집을 고르세요', cleaner: '흔적을 지울 집을 고르세요', framer: '누명을 씌울 집을 고르세요',
      serialKiller: '그림자를 드리울 집을 고르세요', thief: '주머니를 털 집을 고르세요', bomber: '화약을 다룰 집을 고르세요',
      survivor: '오늘 밤의 몸가짐을 정하세요'
    };

    if (roleId === 'survivor') {
      needsRoleTarget = false;
      roleHint = '자신을 보호하면 이번 밤 일반 살해를 한 번 막습니다. 보호는 총 3회이며, 쓰지 않은 횟수는 남습니다. 폭발은 막지 못합니다.';
      html += `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>${nightTitle[roleId]}</h3><p>${roleHint}</p></div></div>
        <div class="action-block">
          <div class="action-block-head"><strong>자신 보호</strong><span class="req">남은 횟수 ${f.survivorProtectsLeft || 0} / 3</span></div>
          <div class="shield-row"><div class="shield-pips">${[0,1,2].map(i => `<span class="shield-pip ${i < (f.survivorProtectsLeft || 0) ? 'on' : ''}"></span>`).join('')}</div></div>
          <div class="bomber-modes" style="margin-top:9px">
            <button type="button" class="mode-btn ${G.survivorMode === 'protect' ? 'active' : ''}" data-action="survivor-mode" data-mode="protect" ${(f.survivorProtectsLeft || 0) <= 0 ? 'disabled' : ''}><strong>몸을 숨긴다</strong><small>보호 1회 사용</small></button>
            <button type="button" class="mode-btn ${G.survivorMode === 'skip' ? 'active' : ''}" data-action="survivor-mode" data-mode="skip"><strong>숨만 쉰다</strong><small>횟수를 아낌</small></button>
          </div>
          <div class="action-hint">${(f.survivorProtectsLeft || 0) <= 0 ? '남은 보호 횟수가 없습니다. 이번 밤에는 아무것도 할 수 없습니다.' : '보호는 이번 밤에만 유효합니다.'}</div>
        </div>`;
    } else if (roleId === 'bomber') {
      const bombs = f.bombs || [];
      const spent = !!f.detonated;
      needsRoleTarget = G.bomberMode === 'plant' && !spent;
      roleHint = '다이너마이트를 설치한 집은 같은 밤에 기폭할 수 없습니다. 기폭하면 설치된 모든 집이 한꺼번에 터지며, 치료와 보호를 무시합니다. 폭파범 자신은 휩쓸리지 않습니다.';
      html += `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>${nightTitle[roleId]}</h3><p>${roleHint}</p></div></div>`;
      if (spent) {
        html += `<div class="status-card"><h4>이미 기폭했습니다</h4><p>모든 화약이 타 버렸습니다. 더 이상 다이너마이트를 설치하거나 기폭할 수 없습니다.</p></div>`;
        canUseRole = false;
      } else {
        html += `<div class="action-block">
          <div class="action-block-head"><strong>다이너마이트</strong><span class="req">설치 ${bombs.length}개</span></div>
          <div class="bomber-modes">
            <button type="button" class="mode-btn ${G.bomberMode === 'plant' ? 'active' : ''}" data-action="bomber-mode" data-mode="plant"><strong>설치하기</strong><small>대상의 집에 화약을</small></button>
            <button type="button" class="mode-btn danger ${G.bomberMode === 'detonate' ? 'active' : ''}" data-action="bomber-mode" data-mode="detonate" ${bombs.length ? '' : 'disabled'}><strong>모두 기폭</strong><small>${bombs.length ? `설치된 ${bombs.length}곳을 한꺼번에` : '설치된 화약 없음'}</small></button>
          </div>
          ${bombs.length ? `<div class="bomb-list">${bombs.map(id => `<span class="bomb-chip">${esc(labelOfTarget(id))}</span>`).join('')}</div>` : ''}
          ${G.bomberMode === 'plant' ? `<div style="margin-top:9px">${slotHtml('role', '설치할 집', '', false)}</div>` : `<div class="action-hint">${bombs.length ? `기폭하면 ${bombs.map(id => iGa(labelOfTarget(id))).join(', ')} 폭발에 휩쓸립니다.` : '먼저 설치할 집을 골라 주세요.'}</div>`}
        </div>`;
      }
      actionLabel = spent ? '밤을 보내다' : (G.bomberMode === 'detonate' ? '모두 기폭합니다' : '다이너마이트를 설치합니다');
    } else {
      // 표준 대상형 역할
      if (roleId === 'snitch' && f.snitchUsed) { canUseRole = false; needsRoleTarget = false; html += `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>밀고 기회를 다 썼습니다</h3><p>이미 실제 역할을 확인했습니다. 남은 밤에는 다른 주민의 움직임을 지켜보세요.</p></div></div>`; }
      else if (roleId === 'instigator' && f.instigatorUsed) { canUseRole = false; needsRoleTarget = false; html += `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>선동은 한 번뿐입니다</h3><p>이미 광장의 속삭임을 심었습니다. 오늘 밤은 조용히 다음 낮을 준비하세요.</p></div></div>`; }
      else {
        const hint = roleLines[roleId] || role.guide;
        if (roleId === 'madman') {
          // 광인에게는 가짜 역할의 일반 안내가 자연스럽게 보여야 한다 (role는 가짜 역할 메타).
          roleHint = '대상의 집을 고르면 당신이 믿는 직업의 방식대로 밤을 보냅니다.';
        } else roleHint = hint;
        const selfAllowed = role.targetMode === 'any';
        html += `<div class="night-lead"><span class="lead-mark">✦</span><div><h3>${esc(nightTitle[roleId] || role.actionLabel + ' 대상을 고르세요')}</h3><p>${esc(roleHint)}</p></div></div>
          <div class="action-block">
            <div class="action-block-head"><strong>${esc(actionLabel)}</strong><span class="req">${selfAllowed ? '자신 포함' : '다른 주민'}</span></div>
            ${slotHtml('role', actionLabel, roleHint, false)}
            ${roleId === 'doctor' ? `<div class="action-hint">자신의 집을 눌러 자신을 치료할 수도 있습니다.</div>` : ''}
            ${roleId === 'thief' ? `<div class="action-hint">성공하면 오른쪽 위 얼굴이 대상의 역할로 바뀝니다. 새 능력은 다음 밤부터.</div>` : ''}
            ${roleId === 'snitch' ? `<div class="action-hint">${view.settings.snitchReveal === 'public' ? '아침에 모두에게 실제 역할이 공개됩니다.' : '결과는 당신만 볼 수 있습니다.'} 차단되면 횟수를 잃지 않습니다.</div>` : ''}
            ${roleId === 'instigator' ? `<div class="action-hint">다음 낮 투표 시작 시 기본 +2표가 탈취 대상에게 붙습니다.</div>` : ''}
          </div>`;
      }
    }

    // 사기꾼 진영 공동 습격 슬롯
    if (you.isImpostor && canUseRole !== undefined) {
      html += `<div class="action-block kill-block">
        <div class="action-block-head"><strong>사기꾼의 공동 습격</strong><span class="req">매 밤 필수</span></div>
        ${slotHtml('kill', '공동 습격 대상', '', false)}
        <div class="action-hint">팀원과 같은 대상을 고르면 습격이 성립합니다. 여러 명이 같은 집을 찾아가면 감시자에게 그 수가 보일 수 있습니다.</div>
      </div>`;
    }

    let confirmLabel = '능력을 사용합니다';
    if (!canUseRole && !you.isImpostor) confirmLabel = '밤을 보내다';
    else if (!canUseRole && you.isImpostor) confirmLabel = '공동 습격을 정합니다';
    else if (roleId === 'survivor') confirmLabel = G.survivorMode === 'protect' ? '자신을 보호합니다' : '숨만 쉬며 밤을 보냅니다';
    else if (roleId === 'bomber') confirmLabel = f.detonated ? '밤을 보내다' : (G.bomberMode === 'detonate' ? '모두 기폭합니다' : '다이너마이트를 설치합니다');
    else if (roleId === 'snitch' && f.snitchUsed) confirmLabel = '밤을 보내다';
    else if (roleId === 'instigator' && f.instigatorUsed) confirmLabel = '밤을 보내다';
    else if (roleId === 'doctor') confirmLabel = '치료합니다';
    else if (roleId === 'cop') confirmLabel = '감금합니다';
    else if (roleId === 'watcher') confirmLabel = '살펴봅니다';
    else if (roleId === 'investigator') confirmLabel = '수색합니다';
    else if (roleId === 'trapper') confirmLabel = '덫을 놓습니다';
    else if (roleId === 'snitch') confirmLabel = '밀고합니다';
    else if (roleId === 'instigator') confirmLabel = '선동합니다';
    else if (roleId === 'cleaner') confirmLabel = '흔적을 지웁니다';
    else if (roleId === 'framer') confirmLabel = '모함합니다';
    else if (roleId === 'serialKiller') confirmLabel = '노립니다';
    else if (roleId === 'thief') confirmLabel = '역할을 훔칩니다';
    if (you.isImpostor && canUseRole) confirmLabel += ' · 습격';

    const showSkip = canUseRole || (roleId === 'bomber' && !f.detonated);
    const busy = G.busy || !!APP.session.busy;
    html += `<div class="action-footer">
      <button type="button" class="btn ${roleId === 'bomber' && G.bomberMode === 'detonate' && !f.detonated ? 'btn-wine' : 'btn-primary'}" data-action="confirm-night" ${busy ? 'disabled' : ''}>${esc(confirmLabel)}</button>
      ${showSkip ? `<button type="button" class="btn-text" data-action="skip-night" ${busy ? 'disabled' : ''}>이번 밤은 아무것도 하지 않습니다</button>` : ''}
      <div class="action-note">밤이 끝나면 아침의 기록이 마을 광장에 울려 퍼집니다.</div>
    </div>`;
    return html;
  }

  /* ---------- 낮: 채팅 + 메모 ---------- */
  const QUICK_CHATS = [
    { id: 'sus', label: '{대상}번 의심스러워요', needsTarget: true, build: t => `${t.seat}번 ${iGa(t.name)} 의심스러워요.` },
    { id: 'invest', label: '어젯밤 {대상}번 조사…', needsTarget: true, build: t => `어젯밤 ${eul(`${t.seat}번 ${t.name}`)} 조사했는데, 아직 확실하지 않아요.` },
    { id: 'claim', label: '직업 공개해요', needsTarget: false, build: (t, v) => `저는 ${josaWord(v.you.roleName, '이에요', '예요')}. 믿어 주세요.` },
    { id: 'ask', label: '직업 공개해 주세요', needsTarget: false, build: () => '모두 직업을 공개해 주세요.' },
    { id: 'skip', label: '투표 건너뛰기', needsTarget: false, build: () => '뚜렷한 증거가 없으니 투표를 건너뛰겠습니다.' }
  ];

  function chatMessagesHtml(view) {
    const msgs = view.chat || [];
    if (!msgs.length) return `<div class="chat-system">아직 아무 말도 오가지 않았습니다. 먼저 입을 열어 보세요.</div>`;
    return msgs.map(m => {
      if (m.kind === 'system' || !m.authorId) return `<div class="chat-msg system"><span class="chat-system">${esc(m.text)}</span></div>`;
      const isYou = m.authorId === view.you.id;
      const cls = isYou ? 'you' : 'bot';
      return `<div class="chat-msg ${cls}" data-chat-id="${esc(m.id)}">
        <span class="chat-avatar">${m.seat || '·'}</span>
        <div class="chat-bubble-wrap">
          <div class="chat-meta"><strong>${esc(m.authorName)}</strong>${m.seat ? `<span>${m.seat}번</span>` : ''}${isYou ? '<span>· 나</span>' : ''}</div>
          <div class="chat-bubble">${esc(m.text)}</div>
        </div>
      </div>`;
    }).join('');
  }

  function memoBlockHtml(view) {
    const rows = view.players.map(p => {
      const m = memoOf(p.id);
      const tag = m.tag || null;
      const sel = G.memoSelectedId === p.id || G.selectedId === p.id;
      const opts = ['<option value="">역할 후보</option>'].concat(R.ROLE_LIST.map(r => `<option value="${r.id}" ${m.candidate === r.id ? 'selected' : ''}>${esc(r.name)}</option>`)).join('');
      return `<div class="memo-row ${sel ? 'selected' : ''} ${p.alive ? '' : 'dead'}" data-memo-player="${p.id}">
        <div class="memo-who" data-action="memo-who" data-player="${p.id}" role="button" tabindex="0"><span class="memo-seat">${p.seat}</span><span class="memo-name">${esc(p.name)}${p.isYou ? ' · 나' : ''}</span></div>
        <div class="memo-tags">
          <button type="button" class="tag-btn sus ${tag === 'sus' ? 'active' : ''}" data-action="memo-tag" data-player="${p.id}" data-tag="sus" aria-pressed="${tag === 'sus'}">의심</button>
          <button type="button" class="tag-btn trust ${tag === 'trust' ? 'active' : ''}" data-action="memo-tag" data-player="${p.id}" data-tag="trust" aria-pressed="${tag === 'trust'}">신뢰</button>
        </div>
        <div class="memo-detail">
          <select class="memo-candidate" data-memo-select="${p.id}" aria-label="${esc(p.name)} 역할 후보">${opts}</select>
          <input class="memo-note-input" data-memo-note="${p.id}" value="${esc(m.note || '')}" placeholder="한 줄 메모" maxlength="40" aria-label="${esc(p.name)} 메모">
        </div>
      </div>`;
    }).join('');
    return `<div class="memo-block">
      <div class="block-head"><h3>추리 수첩</h3><div class="memo-legend"><span class="legend-chip"><i class="legend-dot sus"></i>의심</span><span class="legend-chip"><i class="legend-dot trust"></i>신뢰</span><span class="legend-chip"><i class="legend-dot role"></i>역할 후보</span></div></div>
      <div class="memo-list">${rows}</div>
    </div>`;
  }

  function daySideHtml(view) {
    const you = view.you;
    const quick = QUICK_CHATS.map(q => `<button type="button" class="quick-chip" data-action="quick" data-quick="${q.id}">${esc(q.label)}</button>`).join('');
    const alive = view.players.filter(p => p.alive).length;
    let footer;
    if (!you.alive) {
      footer = `<div class="day-footer"><button type="button" class="btn btn-primary" data-action="to-vote">관전하며 투표로 넘어가기</button></div>`;
    } else {
      footer = `<div class="day-footer"><button type="button" class="btn btn-soft" data-action="extra-talk" title="주민들의 이야기를 조금 더 듣습니다">이야기 더 듣기</button><button type="button" class="btn btn-primary" data-action="to-vote">투표로 넘어가기</button></div>`;
    }
    return `<div class="day-chat-block">
        <div class="block-head"><h3>광장의 이야기</h3><span class="block-hint">생존 ${alive}명 · ${ordinal(view.day)} 낮</span></div>
        <div class="chat-feed" id="chat-feed">${chatMessagesHtml(view)}</div>
        <div class="quick-row">${quick}</div>
        <div class="chat-input-row">
          <input id="chat-input" type="text" maxlength="120" placeholder="${you.alive ? '광장에 한마디…' : '관전 중에는 발언할 수 없습니다.'}" value="${esc(G.chatDraft)}" ${you.alive ? '' : 'disabled'} autocomplete="off">
          <button type="button" class="btn btn-primary" data-action="send-chat" ${you.alive ? '' : 'disabled'}>발언</button>
        </div>
      </div>
      <div class="parchment-divider">✦</div>
      ${memoBlockHtml(view)}
      ${footer}`;
  }

  /* ---------- 투표 ---------- */
  function voteSideHtml(view) {
    const you = view.you;
    const alive = view.players.filter(p => p.alive);
    const bonusEntries = Object.entries(view.voteBonus || {}).filter(([, b]) => b > 0);
    const bonusBanner = bonusEntries.length ? bonusEntries.map(([id, b]) => {
      const p = view.players.find(q => q.id === id);
      return p ? `<div class="vote-bonus-banner"><span class="seal">+${b}</span><span>선동의 기본 ${b}표가 <strong>${p.seat}번 ${esc(p.name)}</strong>에게 붙어 있습니다.</span></div>` : '';
    }).join('') : '';
    const self = you.id;
    const canVote = you.alive && !APP.session.voteSubmitted;
    const rows = alive.filter(p => p.id !== self).map(p => {
      const bonus = (view.voteBonus && view.voteBonus[p.id]) || 0;
      return `<button type="button" class="ballot-row ${G.voteChoice === p.id ? 'selected' : ''}" data-action="ballot" data-value="${p.id}" ${canVote ? '' : 'disabled'}>
        <span class="radio-dot"></span><span class="ballot-seat">${p.seat}</span><span class="ballot-name">${esc(p.name)}${p.isYou ? ' · 나' : ''}</span>${bonus > 0 ? `<span class="ballot-badge">기본 +${bonus}</span>` : ''}
      </button>`;
    }).join('');
    const skipRow = `<button type="button" class="ballot-row skip-row ${G.voteChoice === 'skip' ? 'selected' : ''}" data-action="ballot" data-value="skip" ${canVote ? '' : 'disabled'}><span class="radio-dot"></span><span class="ballot-seat">–</span><span class="ballot-name">투표를 건너뛴다</span></button>`;
    let castLabel = '표를 던지기';
    if (APP.session.voteSubmitted) castLabel = APP.session.mode === 'online-guest' ? '표를 전달했습니다' : '개표 중…';
    else if (!you.alive) castLabel = '관전 중입니다';
    const waitingNote = APP.session.voteSubmitted ? (APP.session.mode === 'online-guest' ? '호스트가 다른 주민의 표를 기다리고 있습니다.' : '다른 주민의 표를 기다리고 있습니다.') : '가장 많은 표를 받은 한 명이 추방됩니다. 동률이거나 건너뛰기가 더 많으면 아무도 추방되지 않습니다.';
    return `<div class="vote-card">
        <div class="vote-title-row"><h3>${ordinal(view.day)} 낮 · 추방 투표</h3><span class="vote-countdown">생존 ${alive.length}명</span></div>
        <p class="vote-sub">${you.alive ? '마을을 떠날 주민 한 명을 고르거나 건너뛰세요.' : '당신은 관전 중입니다. 남은 주민들의 표를 지켜보세요.'}</p>
        ${bonusBanner}
        <div class="ballot-list">${rows}${you.alive ? skipRow : ''}</div>
        <div class="vote-actions">
          <button type="button" class="btn btn-wine" id="btn-cast-vote" data-action="cast-vote" ${!canVote || G.busy ? 'disabled' : ''}>${esc(castLabel)}</button>
          <div class="vote-waiting">${esc(waitingNote)}</div>
        </div>
      </div>
      <div class="parchment-divider">✦</div>
      ${memoBlockHtml(view)}`;
  }

  function voteResultSideHtml(view) {
    const vr = view.voteResult;
    let msg = '표가 갈려 아무도 추방되지 않았습니다.';
    if (vr) {
      if (vr.reason === 'expelled' && vr.expelled) msg = `${vr.expelled.seat}번 ${iGa(vr.expelled.name)} 마을에서 추방되었습니다.`;
      else if (vr.reason === 'skip') msg = '마을은 침묵을 택해 아무도 추방하지 않았습니다.';
      else if (vr.reason === 'no-votes') msg = '아무도 표를 던지지 않았습니다.';
    }
    return `<div class="status-card"><h4>개표가 끝났습니다</h4><p>${esc(msg)}</p></div>
      ${memoBlockHtml(view)}`;
  }

  /* ============================================================
     선택·슬롯·모드 이벤트
     ============================================================ */
  function initNightUI(view) {
    G.targets = { role: null, kill: null };
    G.voteChoice = null; G.voteSubmitted = false;
    G.selectedId = null; G.memoSelectedId = null; G.busy = false;
    const you = view.you;
    const flags = you.flags || {};
    const role = R.getRole(you.roleId);
    if (you.roleId === 'survivor') G.survivorMode = (flags.survivorProtectsLeft || 0) > 0 ? 'protect' : 'skip';
    if (you.roleId === 'bomber') {
      const bombs = flags.bombs || [];
      const othersNotBombed = view.players.filter(p => p.alive && p.id !== you.id && !bombs.includes(p.id));
      G.bomberMode = (bombs.length > 0 && othersNotBombed.length === 0) || flags.detonated ? 'detonate' : 'plant';
    }
    const usedUp = (you.roleId === 'snitch' && flags.snitchUsed) || (you.roleId === 'instigator' && flags.instigatorUsed);
    const canRole = !!role && you.roleId !== 'survivor' && !usedUp && !(you.roleId === 'bomber' && flags.detonated);
    G.activeSlot = (you.isImpostor && !canRole) ? 'kill' : 'role';
  }

  function handleHouseSelect(id) {
    const view = getView();
    if (!view) return;
    if (view.phase === 'night') {
      if (!view.you.alive || G.busy || APP.session.busy) return;
      const roleId = view.you.roleId;
      const role = R.getRole(roleId);
      const flags = view.you.flags || {};
      const p = view.players.find(q => q.id === id);
      if (!p || !p.alive) return;
      if (G.activeSlot === 'kill') {
        if (id === view.you.id) { toast('자신은 공동 습격 대상으로 고를 수 없습니다.'); return; }
        G.targets.kill = id;
      } else {
        if (!role) return;
        if (roleId === 'survivor') return;
        if (roleId === 'bomber' && (G.bomberMode === 'detonate' || flags.detonated)) return;
        const usedUp = (roleId === 'snitch' && flags.snitchUsed) || (roleId === 'instigator' && flags.instigatorUsed);
        if (usedUp) return;
        if (id === view.you.id && role.targetMode === 'other') { toast('자신은 대상으로 고를 수 없습니다.'); return; }
        if (roleId === 'bomber' && (flags.bombs || []).includes(id)) { toast('이미 다이너마이트가 설치된 집입니다.'); G.targets.role = id; }
        else G.targets.role = id;
      }
      Sound.play('select');
      syncSelectionUI();
    } else if (view.phase === 'day') {
      const p = view.players.find(q => q.id === id);
      if (!p) return;
      G.memoSelectedId = id; G.selectedId = id;
      Sound.play('select');
      syncDayMemoSelection(id);
    } else if (view.phase === 'vote') {
      if (!view.you.alive || APP.session.voteSubmitted || G.busy) return;
      if (id === view.you.id) { toast('자신에게는 투표할 수 없습니다.'); return; }
      G.voteChoice = id;
      Sound.play('select');
      syncSelectionUI();
    }
  }

  function syncSelectionUI() {
    const view = getView();
    if (!view) return;
    updateSelectedForView(view);
    if (APP.village) {
      APP.village.setSelected(G.selectedId);
      APP.village.setMarkers(nightMarkersFor(view));
      APP.village.setSelectable(view.phase !== 'dawn' && view.phase !== 'voteResult', selectableIdsFor(view));
    }
    renderMobileRoster(view);
    renderSide(view);
  }

  function syncDayMemoSelection(id) {
    const view = getView();
    if (!view) return;
    if (APP.village) APP.village.setSelected(id);
    renderMobileRoster(view);
    $$('.memo-row', $('#side-panel')).forEach(row => row.classList.toggle('selected', row.dataset.memoPlayer === id));
    const row = $(`.memo-row[data-memo-player="${id}"]`, $('#side-panel'));
    if (row && row.scrollIntoView) { try { row.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }

  function handleSlotClick(slot) {
    const view = getView();
    if (!view || view.phase !== 'night' || G.busy) return;
    if (slot === 'role') {
      const roleId = view.you.roleId;
      const role = R.getRole(roleId);
      const flags = view.you.flags || {};
      if (!role || roleId === 'survivor' || (roleId === 'bomber' && (G.bomberMode === 'detonate' || flags.detonated))) return;
    }
    G.activeSlot = slot;
    Sound.play('select');
    syncSelectionUI();
  }

  function setBomberMode(mode) {
    const view = getView();
    if (!view || view.phase !== 'night') return;
    const f = view.you.flags || {};
    if (f.detonated) return;
    if (mode === 'detonate') {
      if (!(f.bombs || []).length) { toast('아직 설치된 다이너마이트가 없습니다.'); return; }
      G.bomberMode = 'detonate'; G.activeSlot = 'role';
    } else {
      G.bomberMode = 'plant'; G.activeSlot = 'role';
    }
    Sound.play('select');
    syncSelectionUI();
  }

  function setSurvivorMode(mode) {
    const view = getView();
    if (!view) return;
    G.survivorMode = mode === 'skip' ? 'skip' : 'protect';
    Sound.play('select');
    syncSelectionUI();
  }

  /* ============================================================
     밤 확정 · 해소
     ============================================================ */
  function targetLabel(view, id) {
    const p = view.players.find(q => q.id === id);
    return p ? `${p.seat}번 ${p.name}` : '알 수 없음';
  }

  function needsRoleTargetFor(view) {
    const you = view.you;
    const roleId = you.roleId;
    const role = R.getRole(roleId);
    const f = you.flags || {};
    if (!role) return false;
    if (roleId === 'survivor') return false;
    if (roleId === 'snitch' && f.snitchUsed) return false;
    if (roleId === 'instigator' && f.instigatorUsed) return false;
    if (roleId === 'bomber') return !f.detonated && G.bomberMode === 'plant';
    return true;
  }

  function validateNight(view) {
    const you = view.you;
    const errors = [];
    if (needsRoleTargetFor(view)) {
      const tid = G.targets.role;
      const t = tid ? view.players.find(p => p.id === tid) : null;
      const role = R.getRole(you.roleId);
      if (!t || !t.alive) errors.push(`${role.actionLabel || '능력'} 대상을 골라 주세요.`);
      else if (t.id === you.id && role.targetMode === 'other') errors.push('자신은 대상으로 고를 수 없습니다.');
      else if (role.id === 'bomber' && G.bomberMode === 'plant' && (you.flags.bombs || []).includes(t.id)) errors.push('이미 다이너마이트가 설치된 집입니다. 다른 집을 고르세요.');
    }
    if (you.isImpostor && you.alive) {
      if (!G.targets.kill || !view.players.some(p => p.id === G.targets.kill && p.alive) || G.targets.kill === you.id) {
        errors.push('사기꾼의 공동 습격 대상을 골라 주세요.');
      }
    }
    if (you.roleId === 'bomber' && G.bomberMode === 'detonate' && !(you.flags.bombs || []).length) errors.push('기폭할 다이너마이트가 없습니다.');
    return errors;
  }

  function buildHumanAction(view) {
    const you = view.you;
    const roleId = you.roleId;
    const role = R.getRole(roleId);
    const f = you.flags || {};
    const a = {};
    if (roleId === 'survivor') {
      a.subtype = G.survivorMode === 'protect' ? 'protect' : 'skip';
      if (G.survivorMode === 'protect') a.target = you.id;
    } else if (roleId === 'bomber') {
      if (f.detonated) { /* none */ }
      else if (G.bomberMode === 'detonate') a.subtype = 'detonate';
      else if (G.targets.role) { a.subtype = 'plant'; a.target = G.targets.role; }
    } else if (role && needsRoleTargetFor(view)) {
      a.target = G.targets.role;
    }
    if (you.isImpostor && you.alive && G.targets.kill) a.kill = G.targets.kill;
    return a;
  }

  function nightSuccessMsg(view, action) {
    const you = view.you;
    const roleId = you.roleId;
    if (roleId === 'survivor') return G.survivorMode === 'protect' ? '자신을 보호하며 밤을 지새웁니다.' : '숨을 죽이며 밤을 보냅니다.';
    if (roleId === 'bomber' && G.bomberMode === 'detonate') return '화약에 불을 붙입니다.';
    if (action && action.target) return `${targetLabel(view, action.target)} 쪽으로 발걸음을 옮깁니다.`;
    if (action && action.kill) return `${eul(targetLabel(view, action.kill))} 노립니다.`;
    return '밤이 깊어갑니다.';
  }

  function showTransition(title, sub, time) {
    const el = $('#transition-overlay');
    if (!el) return;
    el.innerHTML = `<div class="transition-inner"><div class="transition-moon" ${time === 'day' ? 'style="background:radial-gradient(circle at 36% 34%,#fff3cf,#f0c986 68%,#c79858);box-shadow:0 0 60px rgba(246,210,137,.5)"' : ''}></div><h3 class="transition-title">${esc(title)}</h3><p class="transition-sub">${esc(sub)}</p><div class="transition-dots"><i></i><i></i><i></i></div></div>`;
    el.classList.remove('hidden');
  }
  function hideTransition() { const el = $('#transition-overlay'); if (el) el.classList.add('hidden'); }

  function confirmNight() {
    const view = getView();
    if (!view || view.phase !== 'night' || G.busy || APP.session.busy) return;
    if (APP.session.submitted) return;
    const errors = validateNight(view);
    if (errors.length) { toast(errors[0]); return; }
    const action = buildHumanAction(view);
    if (APP.session.mode === 'online-guest') {
      APP.session.transport.send('action', { action });
      APP.session.submitted = true; G.busy = true;
      showTransition('행동을 전달했습니다', '다른 주민들의 밤 행동을 기다리는 중입니다…', 'night');
      renderSide(view);
      return;
    }
    submitNightAction(action);
  }

  function skipNight() {
    const view = getView();
    if (!view || view.phase !== 'night' || G.busy || APP.session.busy) return;
    const action = {};
    // 사기꾼이 '아무것도 하지 않음'을 누르면 공동 습격도 거른다 (다른 AI 동료가 있으면 그들은 별도로 표를 낼 수 있음)
    if (APP.session.mode === 'online-guest') {
      APP.session.transport.send('action', { action });
      APP.session.submitted = true; G.busy = true;
      showTransition('행동을 전달했습니다', '다른 주민들의 밤 행동을 기다리는 중입니다…', 'night');
      renderSide(view);
      return;
    }
    submitNightAction(action);
  }

  function submitNightAction(action) {
    const view = getView();
    if (!view) return;
    G.busy = true;
    const you = view.you;
    const roleId = you.roleId;
    let travelTarget = null;
    if (action.target) travelTarget = action.target;
    else if (action.kill) travelTarget = action.kill;
    else if (roleId === 'survivor') travelTarget = you.id;
    if (APP.session.mode === 'online-host') {
      // 온라인 호스트: 내 행동을 모아 두고, 모든 인간이 제출하면 해소한다.
      APP.session.submitHumanAction(you.id, action);
      return;
    }
    // 솔로
    Sound.play('knock');
    if (APP.village && travelTarget) {
      APP.village.travel(you.id, travelTarget, roleId, { duration: 1.1 });
    }
    showTransition('밤이 깊어갑니다', nightSuccessMsg(view, action), 'night');
    // setTimeout: 시각 연출 동안 입력 잠금
    APP.chatTimers.push(setTimeout(() => {
      if (!APP.session || !APP.session.engine) return;
      const s = APP.session;
      if (s.mode !== 'solo' || s.engine.phase !== 'night') return;
      let allActions;
      try {
        allActions = AI.fillNightActions(s.engine, { [s.humanId]: action }, [s.humanId]);
        const result = s.engine.resolveNight(allActions);
      } catch (err) { console.error(err); hideTransition(); G.busy = false; toast('밤을 해소하지 못했습니다.'); return; }
      hideTransition();
      G.busy = false;
      onNightResolved();
    }, 1100));
  }

  function onNightResolved() {
    const s = APP.session;
    if (!s) return;
    const rawView = getView();
    if (!rawView) return;
    const view = displayPhaseView(rawView, 'dawn');
    // 시각 효과: 폭발/사망/치료
    G.targets = { role: null, kill: null }; G.selectedId = null;
    G.dawnOpen = true;
    renderGameFull({ viewOverride: view }); // phase dawn, modal 미열림 상태에서 마을을 아침으로
    if (view.players && APP.village) {
      const d = view.lastDawn;
      if (d && d.explosions && d.explosions.length) {
        Sound.play('explode');
        for (const ex of d.explosions) for (const id of ex.targetIds) APP.village.pulseHouse(id, 'explode');
        APP.chatTimers.push(setTimeout(() => Sound.play('bell'), 700));
      } else {
        Sound.play('bell');
      }
      const pr = view.privateResults;
      if (pr && pr.roleResult && pr.roleResult.saved) {
        const tid = pr.roleResult.type === 'survivor' ? view.you.id : pr.roleResult.targetId;
        APP.village.pulseHouse(tid, 'saved');
      }
    }
    showDawnModal(view);
  }

  function revealPillHtml(reveal, commonSides, size = '') {
    if (!reveal) return '';
    const role = reveal.roleId ? R.getRole(reveal.roleId) : null;
    let tone = '';
    if (reveal.hidden) tone = 'hidden-role';
    else if (role) {
      const side = R.sideForRole(role.id, commonSides);
      if (side === 'impostor') tone = 'impostor-role';
      else if (side === 'citizen') tone = 'citizen-role';
    }
    return `<span class="reveal-pill ${tone} ${size}">${role ? `<span style="width:16px;height:16px;display:inline-flex;border-radius:50%;overflow:hidden">${role.icon}</span>` : ''}${esc(reveal.label || '？？？')}</span>`;
  }

  function formatPrivateResult(view, pr) {
    const lines = [];
    const you = view.you;
    const roleIcon = (roleId) => { const r = R.getRole(roleId); return r ? `<span class="pr-icon">${r.icon}</span>` : `<span class="pr-icon">${rolelessIcon()}</span>`; };
    const add = (cls, roleId, html) => lines.push(`<div class="private-result-line ${cls}">${roleIcon(roleId)}<div>${html}</div></div>`);
    const label = (id) => targetLabel(view, id);
    const rr = pr && pr.roleResult;
    if (rr) {
      switch (rr.type) {
        case 'cop':
          if (rr.status === 'jailed') add('', 'cop', `<strong>${esc(eul(label(rr.targetId)))}</strong> 밤새 감금했습니다. 그 사람은 이번 밤 움직이지 못했을 것입니다.`);
          else if (rr.status === 'blocked') add('blocked', 'cop', rr.reason === 'jail' ? '경찰에게 먼저 붙잡혀 아무도 감금하지 못했습니다.' : '함정에 걸려 감금하지 못했습니다.');
          break;
        case 'watcher':
          if (rr.status === 'watched') add('', 'watcher', `<strong>${esc(label(rr.targetId))}</strong>의 집에 밤사이 <strong>${rr.count}명</strong>이 찾아왔습니다.`);
          else if (rr.status === 'blocked') add('blocked', 'watcher', rr.reason === 'jail' ? '감금당해 살펴보지 못했습니다.' : '덫에 걸려 살펴보지 못했습니다.');
          break;
        case 'investigator':
          if (rr.status === 'searched') add('', 'investigator', `<strong>${esc(label(rr.targetId))}</strong>의 집을 수색했습니다. 역할 후보는 ${rr.candidates.map(c => `<span class="candidate-chip">${esc(R.getRole(c) ? R.getRole(c).name : c)}</span>`).join(' ')} 중 하나입니다.`);
          else if (rr.status === 'roleless') add('', 'investigator', `<strong>${esc(label(rr.targetId))}</strong>의 집은 텅 비어 있었습니다. 역할의 흔적이 없습니다.`);
          else if (rr.status === 'blocked') add('blocked', 'investigator', rr.reason === 'jail' ? '감금당해 수색하지 못했습니다.' : '덫에 걸려 수색하지 못했습니다.');
          break;
        case 'snitch':
          if (rr.status === 'revealed') add('good', 'snitch', `<strong>${esc(label(rr.targetId))}</strong>의 실제 역할은 ${rr.roleId ? `<span class="candidate-chip">${esc(rr.roleName || R.getRole(rr.roleId).name)}</span>` : '빈손'}입니다.${rr.public ? ' 아침에 마을 전체에 공개되었습니다.' : ' 이 정보는 당신만 알고 있습니다.'}`);
          else if (rr.status === 'roleless') add('', 'snitch', `<strong>${esc(label(rr.targetId))}</strong>은(는) 이미 역할이 없는 빈손입니다.`);
          else if (rr.status === 'used') add('quiet', 'snitch', '밀고 기회를 이미 사용했습니다.');
          else if (rr.status === 'blocked') add('blocked', 'snitch', rr.reason === 'jail' ? '감금당해 밀고하지 못했습니다.' : '덫에 걸려 밀고하지 못했습니다.');
          break;
        case 'doctor':
          if (rr.status === 'healed') add(rr.saved ? 'good' : '', 'doctor', rr.saved ? `<strong>${esc(eul(label(rr.targetId)))}</strong> 치료했습니다. 덮쳐진 살해를 막아 목숨을 구했습니다.` : `<strong>${esc(label(rr.targetId))}</strong>의 상처를 돌봤습니다. 이번 밤 그를 노린 공격은 없었습니다.`);
          else if (rr.status === 'blocked') add('blocked', 'doctor', rr.reason === 'jail' ? '감금당해 치료하지 못했습니다.' : '함정에 걸려 치료하지 못했습니다.');
          break;
        case 'trapper':
          if (rr.status === 'placed') {
            if (rr.caught && rr.caught.length) add('', 'trapper', `<strong>${esc(label(rr.targetId))}</strong>의 집 앞에 덫을 놓았습니다. 덫에 걸린 사람: <strong>${rr.caught.map(id => esc(label(id))).join(', ')}</strong>.`);
            else add('', 'trapper', `<strong>${esc(label(rr.targetId))}</strong>의 집 앞에 덫을 놓았습니다. 걸린 사람은 없습니다.`);
          } else if (rr.status === 'blocked') add('blocked', 'trapper', rr.reason === 'jail' ? '감금당해 덫을 놓지 못했습니다.' : '덫을 놓지 못했습니다.');
          break;
        case 'instigator':
          if (rr.status === 'incited') add('good', 'instigator', `<strong>${esc(label(rr.targetId))}</strong>에게 선동을 심었습니다. 이어지는 낮 투표가 시작될 때 기본 <strong>+2표</strong>가 붙습니다.`);
          else if (rr.status === 'used') add('quiet', 'instigator', '선동 기회를 이미 사용했습니다.');
          else if (rr.status === 'blocked') add('blocked', 'instigator', rr.reason === 'jail' ? '감금당해 선동하지 못했습니다.' : '선동하지 못했습니다.');
          break;
        case 'survivor':
          if (rr.status === 'protected') add(rr.saved ? 'good' : '', 'survivor', rr.saved ? `자신을 보호해 덮쳐진 살해를 막아냈습니다. 남은 보호 ${rr.remaining}회.` : `자신을 보호하며 밤을 보냈습니다. 남은 보호 ${rr.remaining}회.`);
          else if (rr.status === 'no-charges') add('', 'survivor', '보호 횟수를 모두 썼습니다. 이번 밤은 몸을 지킬 수 없었습니다.');
          else if (rr.status === 'blocked') add('blocked', 'survivor', '감금당해 몸을 보호하지 못했습니다. 남은 보호 횟수는 그대로입니다.');
          break;
        case 'serialKiller':
          if (rr.status === 'attacked') add('', 'serialKiller', `<strong>${esc(eul(label(rr.targetId)))}</strong> 노렸습니다. 아침에 그 사람이 무사하다면 누군가 막아낸 것입니다.`);
          else if (rr.status === 'blocked') add('blocked', 'serialKiller', rr.reason === 'jail' ? '감금당해 아무도 해치지 못했습니다.' : '함정에 걸려 아무도 해치지 못했습니다.');
          break;
        case 'bomber':
          if (rr.status === 'planted') add('', 'bomber', `<strong>${esc(label(rr.targetId))}</strong>의 집에 다이너마이트를 설치했습니다. (설치 ${rr.bombCount}곳)`);
          else if (rr.status === 'detonated') add('good', 'bomber', `다이너마이트를 기폭했습니다: <strong>${rr.targetIds.map(id => esc(label(id))).join(', ')}</strong>. 폭발은 치료와 보호를 무시합니다.`);
          else if (rr.status === 'blocked') add('blocked', 'bomber', rr.reason === 'jail' ? '감금당해 화약을 다루지 못했습니다.' : '함정에 걸려 설치하지 못했습니다.');
          else if (rr.status === 'spent') add('quiet', 'bomber', '이미 모든 다이너마이트를 기폭했습니다.');
          else if (rr.status === 'no-bombs') add('quiet', 'bomber', '기폭할 다이너마이트가 없었습니다.');
          else if (rr.status === 'already') add('quiet', 'bomber', `이미 ${esc(label(rr.targetId))}의 집에 다이너마이트가 설치되어 있었습니다.`);
          break;
        case 'cleaner':
          if (rr.status === 'marked') add('', 'cleaner', `<strong>${esc(iGa(label(rr.targetId)))}</strong> 이번 밤에 죽으면 아침에 역할이 숨겨집니다.`);
          else if (rr.status === 'blocked') add('blocked', 'cleaner', rr.reason === 'jail' ? '감금당해 흔적을 지울 준비를 하지 못했습니다.' : '흔적을 지우지 못했습니다.');
          break;
        case 'framer':
          if (rr.status === 'marked') add('', 'framer', `<strong>${esc(iGa(label(rr.targetId)))}</strong> 이번 밤에 죽거나 이어지는 낮 투표에서 추방되면 사기꾼 역할로 위장 공개됩니다.`);
          else if (rr.status === 'blocked') add('blocked', 'framer', rr.reason === 'jail' ? '감금당해 누명을 준비하지 못했습니다.' : '누명을 준비하지 못했습니다.');
          break;
        case 'thief':
          if (rr.status === 'stolen') add('good', 'thief', `<strong>${esc(label(rr.targetId))}</strong>의 역할 <span class="candidate-chip">${esc(rr.roleName || R.getRole(rr.roleId).name)}</span>을(를) 훔쳤습니다. 다음 밤부터 그 역할을 사용할 수 있습니다.`);
          else if (rr.status === 'blocked') add('blocked', 'thief', rr.reason === 'jail' ? '감금당해 역할을 훔치지 못했습니다.' : '함정에 걸려 역할을 훔치지 못했습니다.');
          else if (rr.status === 'empty') add('quiet', 'thief', `<strong>${esc(label(rr.targetId))}</strong>은(는) 이미 역할이 없는 빈손이었습니다.`);
          break;
        case 'madman':
          if (rr.status === 'blocked') add('blocked', 'madman', '감금당해 아무것도 하지 못했습니다.');
          break;
        default:
          break;
      }
    }
    // 공지
    for (const n of (pr && pr.notices) || []) {
      if (n.type === 'jail-blocked') add('blocked', 'cop', '경찰에게 붙잡혀 밤새 집 밖으로 나가지 못했습니다.');
      else if (n.type === 'kill-blocked') add('blocked', 'serialKiller', '함정에 걸려 이번 밤의 공동 습격이 막혔습니다.');
      else if (n.type === 'role-stolen') add('blocked', 'thief', '도둑에게 당신의 역할을 빼앗겼습니다. 이제 어떤 능력도 쓸 수 없습니다.');
      else if (n.type === 'kill-order') add('', 'serialKiller', `사기꾼 공동 습격 대상은 <strong>${esc(label(n.targetId))}</strong>입니다.`);
    }
    if (!lines.length) {
      add('quiet', you.roleId || 'roleless', '어젯밤에는 당신에게 특별한 일이 일어나지 않았습니다.');
    }
    return lines.join('');
  }

  function buildDawnModal(view) {
    const d = view.lastDawn;
    const pr = view.privateResults;
    const you = view.you;
    const nightLabel = `${ordinal(d ? d.night : view.night)} 날 아침`;
    let deathsHtml = '';
    if (d && d.deaths.length) {
      deathsHtml = d.deaths.map(dd => {
        const p = view.players.find(q => q.id === dd.id);
        const cause = dd.cause === 'bomb' ? '폭발에 휩쓸렸습니다.' : '밤사이 쓰러졌습니다.';
        const roleNote = dd.roleReveal && dd.roleReveal.hidden ? '역할이 숨겨졌습니다.' : (dd.roleReveal ? `공개된 역할: ${dd.roleReveal.label}` : '');
        return `<div class="death-row">
          <span class="death-avatar">${dd.seat}</span>
          <div class="death-info"><strong>${dd.seat}번 · ${esc(dd.name)}</strong><small>${cause} ${roleNote}</small></div>
          ${revealPillHtml(dd.roleReveal, view.commonSides)}
        </div>`;
      }).join('');
    } else {
      deathsHtml = `<div class="peaceful-box"><span class="peaceful-icon">☀</span><div>아무도 쓰러지지 않았습니다. 등불은 조용히 꺼져 가고, 마을에는 평화로운 아침이 찾아왔습니다.</div></div>`;
    }
    const explosionBanner = d && d.explosions && d.explosions.length ? `<div class="explosion-banner">💥 굉음이 마을을 뒤흔들었습니다. 다이너마이트가 폭발했습니다.</div>` : '';
    const snitchHtml = d && d.snitchReveals && d.snitchReveals.length ? d.snitchReveals.map(r => `<div class="snitch-public">밀고자의 외침 — ${targetLabel(view, r.targetId)}의 실제 역할은 <strong>${esc(r.label)}</strong>입니다.</div>`).join('') : '';
    const win = view.win;
    let footer;
    if (win) footer = `<button type="button" id="btn-dawn-continue" class="btn btn-primary" data-modal-action="dawn-continue">최후의 기록 보기</button>`;
    else if (!you.alive) footer = `<button type="button" id="btn-dawn-continue" class="btn btn-primary" data-modal-action="dawn-continue">마을의 결말 지켜보기</button>`;
    else footer = `<button type="button" id="btn-dawn-continue" class="btn btn-primary" data-modal-action="dawn-continue">광장으로 나가기</button>`;
    const deadBanner = !you.alive ? `<div class="dawn-dead-banner">🕯 당신은 이 밤에 쓰러졌습니다. 남은 이야기는 다른 주민들이 이어 갑니다.</div>` : '';
    return `<div class="dawn-head">
        <span class="dawn-bell"><svg viewBox="0 0 32 32"><path d="M7 22V14a9 9 0 0118 0v8l2.4 2.6H4.6L7 22z" fill="#5d3d24"/><path d="M12 27a4 4 0 008 0" fill="none" stroke="#5d3d24" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="4.8" r="2" fill="#8d5b31"/></svg></span>
        <div><p class="modal-eyebrow">${esc(nightLabel)}의 기록</p><h2>${d && d.deaths.length ? '밤의 베일이 걷혔습니다' : '평화로운 아침이 밝았습니다'}</h2><p>${d && d.deaths.length ? '마을 광장에 슬픈 소식이 전해졌습니다. 누가 이 밤을 보내지 못했는지 확인하세요.' : '아무도 해를 입지 않은 채 첫 햇살이 오두막 지붕에 내려앉았습니다.'}</p></div>
      </div>
      ${explosionBanner}
      <div class="dawn-section"><h4>마을에 공개된 소식</h4><div class="death-list">${deathsHtml}</div>${snitchHtml}</div>
      <div class="dawn-section"><h4>당신에게만 보이는 밤의 기록 <small>${esc(you.roleName)} · ${you.seat}번 ${esc(you.name)}</small></h4>
        <div class="private-result-list">${formatPrivateResult(view, pr)}</div>
      </div>
      ${deadBanner}
      <div class="modal-footer">${footer}</div>`;
  }

  function showDawnModal(view) {
    showModal(buildDawnModal(view), { dismissible: false, kind: 'dawn', className: 'dawn-modal', focus: false });
  }

  function handleDawnContinue() {
    const s = APP.session;
    const view = getView();
    if (!s || !view) return;
    if (view.win) {
      if (s.mode === 'online-guest') {
        s.transport.send('advance', { kind: 'over' });
        closeModal(true); showGameOver(); return;
      }
      closeModal(true);
      showGameOver();
      return;
    }
    if (!view.you.alive) {
      // 사망 후 결말까지 자동 진행 (관전)
      if (s.mode === 'solo' || s.mode === 'online-host') {
        closeModal(true);
        fastForwardToEnd();
      } else {
        s.transport.send('advance', { kind: 'fast-forward' });
      }
      return;
    }
    if (s.mode === 'online-guest') {
      s.transport.send('advance', { kind: 'to-day' });
      return;
    }
    closeModal(true);
    enterDayPhase();
  }

  function fastForwardToEnd() {
    const s = APP.session;
    if (!s || !s.engine) return;
    closeModal(true);
    showTransition('이야기의 끝을 지켜봅니다', '마을의 남은 밤과 낮이 빠르게 흘러갑니다…', 'night');
    hideTransition();
    try {
      AI.simulateToEnd(s.engine, { humanIds: s.humanIds });
    } catch (err) { console.error(err); toast('결말을 진행하지 못했습니다.'); return; }
    if (s.mode === 'online-host' && s.broadcastState) s.broadcastState();
    showGameOver();
  }

  /* ============================================================
     낮 · 채팅 · 투표
     ============================================================ */
  function enterDayPhase() {
    const s = APP.session;
    if (!s || !s.engine) return;
    closeModal(true);
    if (s.engine.phase === 'dawn') s.engine.enterDay();
    G.targets = { role: null, kill: null }; G.selectedId = null; G.memoSelectedId = null; G.voteChoice = null; G.voteSubmitted = false; G.busy = false; G.chatDraft = '';
    s.busy = false;
    renderGameFull();
    if (s.mode === 'online-host') { s.onEnterDayNetwork && s.onEnterDayNetwork(); return; }
    if (s.mode === 'online-guest') return;
    scheduleDayDiscussion();
  }

  function scheduleDayDiscussion() {
    const s = APP.session;
    if (!s || !s.engine || s.mode !== 'solo') return;
    if (APP.session.discussionDay === s.engine.day) return;
    APP.session.discussionDay = s.engine.day;
    APP.chatTimers.push(setTimeout(() => {
      if (!APP.session || APP.session !== s || s.engine.phase !== 'day') return;
      const msgs = AI.generateDayDiscussion(s.engine, { humanIds: [s.humanId] });
      const view = getView();
      if (view && view.phase === 'day') {
        renderSide(view);
        // 마지막 발언을 집 위 말풍선으로 보여준다.
        revealNewChatBubbles(view);
      }
    }, 420));
  }

  function revealNewChatBubbles(view) {
    const s = APP.session;
    if (!s) return;
    const msgs = view.chat || [];
    const fresh = [];
    for (const m of msgs) {
      if (!m.authorId) continue;
      if (!s.spokenIds.has(m.id)) { s.spokenIds.add(m.id); fresh.push(m); }
    }
    if (!fresh.length || !APP.village) return;
    const pick = fresh[fresh.length - 1];
    if (fresh.length === 1) APP.village.showSpeech(pick.authorId, pick.text);
    else {
      fresh.slice(-2).forEach((m, i) => {
        APP.chatTimers.push(setTimeout(() => { if (APP.village && getView() && getView().phase === 'day') APP.village.showSpeech(m.authorId, m.text); }, i * 550));
      });
    }
  }

  function appendExtraAITalk() {
    const s = APP.session;
    if (!s || !s.engine || s.engine.phase !== 'day') return;
    if (s.mode !== 'solo' && s.mode !== 'online-host') return;
    const aliveBots = s.engine.alivePlayers().filter(p => !s.humanIds.includes(p.id));
    if (!aliveBots.length) { toast('이야기를 더 들을 주민이 없습니다.'); return; }
    const pick = aliveBots[Math.floor(Math.random() * aliveBots.length)];
    const view = getView();
    const other = s.engine.alivePlayers().filter(p => p.id !== pick.id);
    const t = other[Math.floor(Math.random() * other.length)] || pick;
    const lines = [
      `${targetLabel(view, t.id)}의 말이 조금 걸리네요. 어젯밤에 어디 있었는지 더 들어야겠어요.`,
      `아직 확신은 없지만, 오늘 표는 신중하게 던집시다.`,
      `누군가 직업을 숨기고 있는 것 같아요. 서로 조금 더 이야기해 봐요.`,
      `${iGa(targetLabel(view, t.id))} 너무 조용한데, 혹시 밤에 바빴던 건 아닐까요?`
    ];
    const text = lines[Math.floor(Math.random() * lines.length)];
    const msg = s.engine.addChat(pick.id, text, { kind: 'bot' });
    if (msg) {
      const v = getView();
      renderSide(v);
      if (APP.village) APP.village.showSpeech(pick.id, text);
    }
  }

  function sendHumanChat(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!clean) return;
    const s = APP.session;
    const view = getView();
    if (!s || !view || view.phase !== 'day') return;
    if (!view.you.alive) { toast('관전 중에는 발언할 수 없습니다.'); return; }
    G.chatDraft = '';
    const input = $('#chat-input'); if (input) input.value = '';

    if (s.mode === 'online-guest') {
      s.transport.send('chat', { text: clean });
      return;
    }
    const msg = s.engine.addChat(s.humanId, clean, { kind: 'human' });
    if (!msg) return;
    if (s.spokenIds) s.spokenIds.add(msg.id);
    const v1 = getView();
    renderSide(v1);
    if (APP.village) APP.village.showSpeech(s.humanId, clean);
    if (s.mode === 'online-host') { s.onChatNetwork && s.onChatNetwork(); return; }
    // 잠시 뒤 AI 주민 한 명이 반응
    if (APP.replyTimer) clearTimeout(APP.replyTimer);
    APP.replyTimer = setTimeout(() => {
      if (!APP.session || APP.session !== s || s.engine.phase !== 'day') return;
      const reply = AI.handleHumanMessage(s.engine, s.humanId, clean, { humanIds: [s.humanId] });
      if (reply) {
        if (s.spokenIds) s.spokenIds.add(reply.id);
        const v2 = getView();
        if (v2 && v2.phase === 'day') {
          renderSide(v2);
          if (APP.village) APP.village.showSpeech(reply.authorId, reply.text);
        }
      }
    }, 620);
  }

  function handleQuickChat(quickId) {
    const view = getView();
    if (!view || view.phase !== 'day') return;
    const q = QUICK_CHATS.find(x => x.id === quickId);
    if (!q) return;
    let target = null;
    if (q.needsTarget) {
      const tid = G.memoSelectedId || G.selectedId;
      target = tid ? view.players.find(p => p.id === tid && p.alive) : null;
      if (!target) { toast('먼저 집이나 추리 수첩에서 말할 주민을 선택해 주세요.'); return; }
    }
    const text = q.build(target, view);
    sendHumanChat(text);
  }

  function beginVotePhase() {
    const s = APP.session;
    const view = getView();
    if (!s || !view || view.phase !== 'day') return;
    if (s.mode === 'online-guest') { s.transport.send('advance', { kind: 'to-vote' }); return; }
    closeModal(true);
    if (!s.engine) return;
    s.engine.beginVote();
    if (s.mode === 'online-host') {
      s.onVoteStartNetwork && s.onVoteStartNetwork();
    }
    G.voteChoice = null; G.voteSubmitted = false; G.selectedId = null; G.memoSelectedId = null; G.busy = false; s.busy = false;
    renderGameFull();
    Sound.play('paper');
  }

  function setBallotChoice(value) {
    const view = getView();
    if (!view || view.phase !== 'vote') return;
    if (!view.you.alive || APP.session.voteSubmitted) return;
    if (value !== 'skip') {
      if (value === view.you.id) { toast('자신에게는 투표할 수 없습니다.'); return; }
      const p = view.players.find(q => q.id === value && q.alive);
      if (!p) return;
    }
    G.voteChoice = value;
    Sound.play('select');
    syncSelectionUI();
  }

  function castVote() {
    const s = APP.session;
    const view = getView();
    if (!s || !view || view.phase !== 'vote' || G.busy) return;
    if (!view.you.alive || s.voteSubmitted) return;
    if (!G.voteChoice) { toast('추방할 주민을 고르거나 건너뛰기를 선택해 주세요.'); return; }
    if (s.mode === 'online-guest') {
      s.voteSubmitted = true; G.busy = true;
      s.transport.send('vote', { choice: G.voteChoice });
      Sound.play('hammer');
      const v = getView(); renderSide(v);
      toast('표를 전달했습니다. 호스트의 개표를 기다립니다.', 1800);
      return;
    }
    if (s.mode === 'online-host') {
      s.voteSubmitted = true; G.busy = true;
      s.submitHumanVote(s.humanId, G.voteChoice);
      Sound.play('hammer');
      const v = getView(); renderSide(v);
      return;
    }
    // 솔로
    G.busy = true; s.busy = true;
    Sound.play('hammer');
    const votes = AI.chooseVotes(s.engine, [s.humanId]);
    votes[s.humanId] = G.voteChoice;
    // 표가 겹치지 않게 AI 표 덮어쓰기 방지 (chooseVotes는 인간을 제외하지만 안전하게)
    const finalVotes = Object.assign({}, votes, { [s.humanId]: G.voteChoice });
    try { s.engine.resolveVote(finalVotes); } catch (err) { console.error(err); toast('투표를 개표하지 못했습니다.'); G.busy = false; s.busy = false; return; }
    G.busy = false; s.busy = false;
    onVoteResolved();
  }

  function tallySorted(view, vr) {
    return Object.entries(vr.tally || {}).map(([id, count]) => {
      const p = view.players.find(q => q.id === id);
      return { id, count, bonus: (vr.voteBonus && vr.voteBonus[id]) || 0, p };
    }).sort((a, b) => b.count - a.count || ((a.p && a.p.seat) || 99) - ((b.p && b.p.seat) || 99));
  }

  function buildVoteModal(view) {
    const vr = view.voteResult;
    const rows = tallySorted(view, vr);
    const top = vr.top || 0;
    const tallyHtml = rows.length ? rows.map(row => {
      const pct = row.count > 0 && top > 0 ? Math.max(4, Math.round((row.count / top) * 100)) : 0;
      const name = row.p ? `${row.p.seat}번 ${row.p.name}` : row.id;
      return `<div class="tally-row"><span class="tally-seat">${row.p ? row.p.seat : '?'}</span><span class="tally-name">${esc(name)}${row.bonus ? ` <span class="ballot-badge">기본 +${row.bonus}</span>` : ''}</span><span class="tally-count">${row.count}표</span><div class="tally-bar-wrap"><div class="tally-bar" style="width:${pct}%"></div></div></div>`;
    }).join('') : `<div class="tally-empty">아무도 표를 던지지 않았습니다.</div>`;
    const voteChips = vr.votes.map(v => `<span class="vote-chip">${targetLabel(view, v.voterId)} → ${targetLabel(view, v.targetId)}</span>`).join('')
      + vr.skipped.map(id => `<span class="vote-chip">${targetLabel(view, id)} → 건너뛰기</span>`).join('');
    let outcomeHtml = '';
    if (vr.reason === 'expelled' && vr.expelled) {
      outcomeHtml = `<div class="expelled-box">
        <span class="death-avatar">${vr.expelled.seat}</span>
        <div style="flex:1"><strong>${vr.expelled.seat}번 · ${esc(vr.expelled.name)}, 마을에서 추방되었습니다.</strong><small>광장의 표가 그의 이름을 불렀습니다.</small></div>
        ${revealPillHtml(vr.expelled.roleReveal, view.commonSides)}
      </div>`;
    } else {
      let reasonText = '표가 갈려 아무도 추방되지 않았습니다.';
      let title = '광장은 아무도 내보내지 않았습니다.';
      if (vr.reason === 'skip') { title = '마을은 침묵을 택했습니다.'; reasonText = `건너뛰기 ${vr.skipCount}표가 가장 많은 표(${top}표)보다 많거나 같아 추방이 무효가 되었습니다.`; }
      else if (vr.reason === 'no-votes') { title = '아무도 표를 던지지 않았습니다.'; reasonText = '표가 없어 오늘의 추방은 무효가 되었습니다.'; }
      else if (vr.reason === 'tie') { title = '표가 정확히 갈렸습니다.'; reasonText = `가장 많은 ${top}표를 받은 주민이 여럿이라 아무도 추방되지 않았습니다.`; }
      outcomeHtml = `<div class="expelled-box neutral-outcome"><span class="peaceful-icon">⚖</span><div><strong>${esc(title)}</strong><small>${esc(reasonText)}</small></div></div>`;
    }
    const footerLabel = view.win ? '최후의 기록 보기' : '밤이 내립니다';
    return `<div class="dawn-head">
        <span class="dawn-bell" style="background:radial-gradient(circle at 35% 30%,#f4ddb0,#c79958 70%,#9a7040)"><svg viewBox="0 0 32 32"><path d="M6 25h20M9 25l3-17h8l3 17M13 8V5h6v3" fill="none" stroke="#5a3b22" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 12l4 2-4 2z" fill="#5a3b22"/></svg></span>
        <div><p class="modal-eyebrow">${ordinal(vr.day)} 낮 · 추방 투표 개표</p><h2>광장의 표가 갈렸습니다</h2><p>가장 많은 표를 받은 한 명이 추방됩니다. 동률이거나 건너뛰기가 더 많으면 아무도 추방되지 않습니다.</p></div>
      </div>
      <div class="dawn-section"><h4>득표 현황 ${Object.keys(vr.voteBonus || {}).length ? '<small>선동의 기본 표가 합산되었습니다</small>' : ''}</h4><div class="vote-result-tally">${tallyHtml}</div><div class="vote-votes-list">${voteChips || '<span class="vote-chip">기록된 표 없음</span>'}</div></div>
      <div class="dawn-section"><h4>광장의 결정</h4>${outcomeHtml}</div>
      <div class="modal-footer"><button type="button" id="btn-vote-continue" class="btn ${view.win ? 'btn-primary' : 'btn-wine'}" data-modal-action="vote-continue">${esc(footerLabel)}</button></div>`;
  }

  function onVoteResolved() {
    const rawView = getView();
    if (!rawView) return;
    const view = displayPhaseView(rawView, 'voteResult');
    G.voteModalOpen = true;
    renderGameFull({ viewOverride: view }); // modal 닫힌 상태로 phase voteResult + 마을 배지 그림
    const vr = view.voteResult;
    if (APP.village) {
      if (vr && vr.expelled && vr.expelled.id) APP.village.pulseHouse(vr.expelled.id, 'trapped');
      APP.village.setVoteBadges({ badges: voteBadgesFor(view) });
    }
    Sound.play(vr && vr.expelled ? 'drum' : 'hammer');
    showModal(buildVoteModal(view), { dismissible: false, kind: 'vote', className: 'dawn-modal vote-modal', focus: false });
  }

  function handleVoteContinue() {
    const s = APP.session;
    const view = getView();
    if (!s || !view) return;
    if (view.win) {
      if (s.mode === 'online-guest') {
        s.transport.send('advance', { kind: 'over' });
        closeModal(true); showGameOver(); return;
      }
      closeModal(true); showGameOver(); return;
    }
    if (s.mode === 'online-guest') { s.transport.send('advance', { kind: 'next-night' }); return; }
    if (s.mode === 'online-host') {
      if (s.onNextNightNetwork) s.onNextNightNetwork();
      return;
    }
    closeModal(true);
    startNextNight();
  }

  function startNextNight() {
    const s = APP.session;
    if (!s || !s.engine || s.engine.phase === 'over') return;
    closeModal(true);
    s.engine.beginNight();
    s.submitted = false; s.busy = false;
    G.voteChoice = null; G.voteSubmitted = false; G.busy = false; G.chatDraft = '';
    const view = getView();
    if (view) initNightUI(view);
    renderGameFull();
    Sound.play('dusk');
    toast(`${ordinal(s.engine.night)} 밤이 내렸습니다.`, 1700);
  }

  /* ============================================================
     게임 종료 · 복기
     ============================================================ */
  function showGameOver() {
    const view = getView();
    const recap = getRecap();
    if (!view || !recap) return;
    closeModal(true);
    hideTransition();
    clearTimers();
    clearToasts();
    APP.session.busy = false;
    renderGameOver(view, recap);
    showScreen('gameover');
    const gs = $('#gameover-screen'); if (gs) gs.scrollTop = 0;
    applyAmbience('none');
    const humanWon = (recap.winInfo && recap.winInfo.winners || []).includes(APP.session.humanId);
    Sound.play(humanWon ? 'win' : 'lose');
  }

  function roleTagForPlayer(p, teamLabel) {
    const tags = [];
    if (p.coWin) tags.push('<span class="go-tag win-tag">공동 승리</span>');
    else if (p.win) tags.push('<span class="go-tag win-tag">승리</span>');
    if (!p.aliveAtEnd) tags.push(p.deathDay ? `<span class="go-tag dead">${p.deathDay}일째 낮 추방</span>` : `<span class="go-tag dead">${p.deathNight || '?'}일째 밤 사망</span>`);
    else tags.push('<span class="go-tag">끝까지 생존</span>');
    if (p.initialRoleId === 'madman') tags.push(`<span class="go-tag special">광인 · 가짜 역할 ${esc(p.fakeRoleName || '?')}</span>`);
    if (p.roleStolenFrom) tags.push(`<span class="go-tag special">도둑 → ${p.roleStolenFrom}번에게서 훔침</span>`);
    if (p.roleStolenBy && !p.roleId) tags.push(`<span class="go-tag special">역할을 도둑에게 빼앗김</span>`);
    if (p.framedNight) tags.push('<span class="go-tag special">모함꾼이 위장을 준비함</span>');
    if (p.cleanedNight) tags.push('<span class="go-tag special">청소부가 흔적을 숨김</span>');
    if (p.revealAtDeath && p.revealAtDeath.type === 'hidden') tags.push('<span class="go-tag">아침 공개: ？？？</span>');
    if (p.revealAtDeath && p.revealAtDeath.type === 'disguised') tags.push(`<span class="go-tag">공개 당시: ${esc(p.revealAtDeath.label)} (위장)</span>`);
    return tags.join('');
  }

  function timelineHtml(recap, view) {
    const items = [];
    for (const ev of recap.history || []) {
      if (ev.type === 'dawn') {
        let body = '';
        if (!ev.deaths.length) body = '아무도 쓰러지지 않은 평화로운 밤이었습니다.';
        else body = ev.deaths.map(d => {
          const who = `${d.seat}번 <strong>${esc(d.name)}</strong>`;
          const rev = d.roleReveal ? (d.roleReveal.type === 'hidden' ? '역할은 ？？？로 숨겨짐' : `역할 공개: ${esc(d.roleReveal.label)}`) : '';
          return `${who} — ${rev}`;
        }).join('<br>');
        if (ev.snitchReveals && ev.snitchReveals.length) body += '<br>' + ev.snitchReveals.map(r => `밀고자의 외침: ${r.label}`).join(', ');
        if (ev.explosions && ev.explosions.length) body += '<br>💥 다이너마이트가 폭발했습니다.';
        items.push(`<div class="timeline-item"><div class="timeline-title">${ordinal(ev.night)} 날 아침</div><div class="timeline-body">${body}</div></div>`);
      } else if (ev.type === 'vote_result') {
        let body = '';
        if (ev.voteBonus && Object.keys(ev.voteBonus).length) body += '선동의 기본 표: ' + Object.entries(ev.voteBonus).map(([id, b]) => `${esc(id)} +${b}`).join(', ') + '<br>';
        if (ev.expelled) {
          const rev = ev.expelled.roleReveal;
          body += `<strong>${ev.expelled.seat}번 ${esc(ev.expelled.name)}</strong> 추방 — ${rev.type === 'disguised' ? `공개 역할: ${esc(rev.label)}` : rev.type === 'hidden' ? '역할 숨김' : `역할: ${esc(rev.label)}`}`;
        } else {
          body += ev.reason === 'tie' ? '표가 갈려 추방 없음' : ev.reason === 'skip' ? '건너뛰기 우세로 추방 없음' : '표가 없어 추방 없음';
        }
        items.push(`<div class="timeline-item"><div class="timeline-title">${ordinal(ev.day)} 낮 투표</div><div class="timeline-body">${body}</div></div>`);
      }
    }
    if (!items.length) return `<div class="timeline-empty">기록된 사건이 없습니다.</div>`;
    return items.join('');
  }

  function renderGameOver(view, recap) {
    const humanId = APP.session.humanId;
    const human = recap.players.find(p => p.id === humanId);
    const humanWon = (recap.winInfo && recap.winInfo.winners || []).includes(humanId);
    const humanIsCo = (recap.winInfo && recap.winInfo.coWinners || []).includes(humanId) && !(recap.winInfo.primaryWinners || []).includes(humanId);
    const heroTitle = recap.label || '마을의 기록';
    const winnerIcon = recap.winner === 'impostor' ? 'impostor' : recap.winner === 'citizen' ? 'citizen' : recap.winner === 'survivor' ? 'survivor' : 'neutral';
    const playerCards = recap.players.map(p => {
      const roleForIcon = p.roleId || p.initialRoleId || 'thief';
      const role = R.getRole(roleForIcon);
      const activeNow = p.roleId ? role : null;
      const initRole = R.getRole(p.initialRoleId);
      const teamLabel = p.team;
      const changed = p.initialRoleId !== p.roleId;
      const roleLine = p.roleId
        ? `<strong>${esc(p.roleName)}</strong>${p.roleStolenFrom ? `<span> · ${p.roleStolenFrom}번에게서 훔친 역할</span>` : ''}${p.initialRoleId === 'madman' ? `<span> · 실제 역할은 광인</span>` : ''}`
        : `<strong>빈손</strong><span> · 원래 ${esc(p.initialRoleName)}${p.roleStolenBy ? ` (도둑에게 빼앗김)` : ''}</span>`;
      return `<div class="go-player ${p.win ? 'winner' : ''} ${p.id === humanId ? 'you' : ''}">
        <span class="role-icon" style="${p.roleId ? '' : 'opacity:.62;filter:grayscale(.55)'}">${role ? role.icon : rolelessIcon()}</span>
        <div class="go-player-main">
          <div class="go-player-name"><span class="seat-mini">${p.seat}</span>${esc(p.name)}${p.id === humanId ? ' · 나' : ''}${p.win ? `<span class="win-mark ${p.coWin ? 'co' : ''}">${p.coWin ? '공동 승리' : '승리'}</span>` : ''}</div>
          <div class="go-player-role">${roleLine}</div>
          <div class="go-player-tags">${roleTagForPlayer(p, teamLabel)}</div>
        </div>
      </div>`;
    }).join('');
    const humanRole = R.getRole(human.roleId || human.initialRoleId);
    const humanResultText = human.aliveAtEnd ? '마지막까지 살아남았습니다' : (human.deathDay ? `${human.deathDay}일째 낮 추방` : `${human.deathNight || '?'}일째 밤 사망`);
    const container = $('#gameover-container');
    container.innerHTML = `
      <div class="go-top">
        <div class="brand-mini">
          <span class="brand-crest small" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#1d2b3d" stroke="#e0b873" stroke-width="2"/><path d="M13 19l7 10-2 8 6-4 6 4-2-8 7-10-8 2-3 6-3-6z" fill="#f1dfba" stroke="#8b5f34" stroke-width="1.2" stroke-linejoin="round"/></svg></span>
          <span class="brand-text"><strong>페인</strong><small>FEIGN</small></span>
        </div>
        <button type="button" class="btn btn-quiet-light btn-small sound-toggle">소리</button>
      </div>
      <section class="go-hero">
        <div>
          <p class="go-kicker">마을의 기록 · ${recap.night}번째 밤</p>
          <h1 class="go-title">${esc(heroTitle)}</h1>
          <p class="go-reason">${esc(recap.reason || '')}</p>
        </div>
        <div class="go-you">
          <span class="go-you-badge ${humanWon ? 'win' : 'lose'}">${humanWon ? (humanIsCo ? '공동 승리' : '승리') : '패배'}</span>
          <div class="go-you-role">당신은 <strong>${esc(humanRole ? humanRole.name : '빈손')}</strong>${human.initialRoleId === 'madman' ? ` (가짜 역할 ${esc(human.fakeRoleName || '?')})` : ''}<br>${esc(humanResultText)}</div>
        </div>
      </section>
      <div class="go-layout">
        <section class="go-panel">
          <div class="go-panel-head"><h3>주민 명부 · 진실</h3><small>${recap.players.length}명 · 승리 ${recap.winInfo.winners.length}명</small></div>
          <div class="go-roster">${playerCards}</div>
        </section>
        <section class="go-panel">
          <div class="go-panel-head"><h3>밤과 낮의 연대기</h3><small>${recap.night}번의 밤</small></div>
          <div class="go-timeline">${timelineHtml(recap, view)}</div>
        </section>
      </div>
      <div class="go-footer">
        <button type="button" id="btn-play-again" class="btn btn-primary">같은 설정으로 다시 하기</button>
        <button type="button" id="btn-go-setup" class="btn btn-parchment">방 설정으로</button>
        <button type="button" id="btn-go-title" class="btn btn-night-ghost">타이틀로</button>
      </div>`;
    decorateSoundButtons();
    $('#btn-play-again').addEventListener('click', () => {
      if (APP.session && APP.session.mode !== 'solo') { toast('온라인 재대전은 방을 새로 만들어 주세요.'); return; }
      const setup = APP.lastSetup ? clone(APP.lastSetup) : freshSetup('default10');
      startFromSetup(setup);
    });
    $('#btn-go-setup').addEventListener('click', () => {
      cleanupSession();
      showScreen('setup'); renderSetup(); applyAmbience('night');
    });
    $('#btn-go-title').addEventListener('click', () => {
      cleanupSession();
      showScreen('title'); applyAmbience('night');
    });
  }

  function cleanupSession() {
    clearTimers();
    closeModal(true);
    hideTransition();
    if (APP.session && APP.session.mode && APP.session.mode.startsWith('online') && APP.session.transport) {
      try { if (APP.session.mode === 'online-guest') APP.session.transport.leave(); else APP.session.transport.close(); } catch (e) {}
    }
    APP.session = null;
    G.busy = false; G.targets = { role: null, kill: null }; G.selectedId = null; G.memoSelectedId = null; G.voteChoice = null; G.dawnOpen = false; G.voteModalOpen = false;
  }

  /* ============================================================
     이벤트 위임
     ============================================================ */
  function onSideClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    const view = getView();
    if (!view && action !== 'memo-tag' && action !== 'memo-who') return;
    if (action === 'slot') { handleSlotClick(target.dataset.slot); return; }
    if (action === 'bomber-mode') { setBomberMode(target.dataset.mode); return; }
    if (action === 'survivor-mode') { setSurvivorMode(target.dataset.mode); return; }
    if (action === 'confirm-night') { confirmNight(); return; }
    if (action === 'skip-night') { skipNight(); return; }
    if (action === 'quick') { handleQuickChat(target.dataset.quick); return; }
    if (action === 'send-chat') { const input = $('#chat-input'); if (input) sendHumanChat(input.value); return; }
    if (action === 'to-vote') { beginVotePhase(); return; }
    if (action === 'extra-talk') { appendExtraAITalk(); return; }
    if (action === 'ballot') { setBallotChoice(target.dataset.value); return; }
    if (action === 'cast-vote') { castVote(); return; }
    if (action === 'memo-who') {
      const id = target.dataset.player;
      G.memoSelectedId = id; G.selectedId = id;
      if (view && view.phase === 'night') {
        if (view.you.alive && !G.busy) handleHouseSelect(id);
      } else if (view && view.phase === 'vote') {
        if (view.you.alive && !APP.session.voteSubmitted) setBallotChoice(id);
      } else if (view && view.phase === 'day') {
        syncDayMemoSelection(id); Sound.play('select');
      }
      return;
    }
    if (action === 'memo-tag') {
      const id = target.dataset.player; const tag = target.dataset.tag;
      const m = memoOf(id);
      m.tag = m.tag === tag ? null : tag;
      saveMemo();
      const row = target.closest('.memo-row');
      if (row) {
        $$('.tag-btn', row).forEach(b => {
          const on = b.dataset.tag === m.tag;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      Sound.play('select');
      return;
    }
  }

  function onSideChange(e) {
    const sel = e.target.closest('[data-memo-select]');
    if (sel) {
      const id = sel.dataset.memoSelect; memoOf(id).candidate = sel.value; saveMemo(); return;
    }
  }

  function onSideInput(e) {
    if (e.target && e.target.id === 'chat-input') { G.chatDraft = e.target.value; return; }
    const note = e.target.closest('[data-memo-note]');
    if (note) { memoOf(note.dataset.memoNote).note = note.value.slice(0, 40); saveMemo(); }
  }

  function onSideKeydown(e) {
    if (e.target && e.target.id === 'chat-input' && e.key === 'Enter') {
      e.preventDefault(); sendHumanChat(e.target.value); return;
    }
    const who = e.target.closest('[data-action="memo-who"]');
    if (who && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); who.click(); }
  }

  function onModalClick(e) {
    const backdrop = e.target.closest('[data-modal-backdrop]');
    const actionEl = e.target.closest('[data-modal-action]');
    if (!actionEl) {
      if (backdrop === e.target && APP.modal && APP.modal.dismissible) closeModal();
      return;
    }
    const action = actionEl.dataset.modalAction;
    if (action === 'close') { closeModal(); return; }
    if (action === 'open-role') { openRoleDetailModal(actionEl.dataset.roleId, { fromTitle: true }); return; }
    if (action === 'codex-back') { openCodexModal(); return; }
    if (action === 'toggle-role') {
      const roleId = actionEl.dataset.roleId;
      if (APP.modal && APP.modal.kind === 'role-detail') {
        closeModal(true);
        toggleSetupRole(roleId);
        if (APP.screen === 'setup') renderSetup();
      }
      return;
    }
    if (action === 'dawn-continue') { handleDawnContinue(); return; }
    if (action === 'vote-continue') { handleVoteContinue(); return; }
    if (action === 'leave-to-title') { cleanupSession(); showScreen('title'); applyAmbience('night'); return; }
    if (action === 'leave-cancel') { closeModal(); return; }
    if (action === 'online-copy') { copyInviteLink(); return; }
    if (action === 'online-tab') { setOnlineTab(actionEl.dataset.tab); return; }
    if (action === 'online-create') { onlineCreate(); return; }
    if (action === 'online-join') { onlineJoin(); return; }
    if (action === 'online-start') { startOnlineHostGame(); return; }
    if (action === 'online-leave') { leaveOnlineLobby(); return; }
    if (action === 'online-close') { leaveOnlineLobby(); return; }
  }

  function bindGlobalEvents() {
    document.addEventListener('pointerdown', () => {
      if (!Sound.unlocked) { Sound.unlock(); Sound.setAmbience(currentAmbience()); }
    }, { capture: true, once: true });
    document.addEventListener('keydown', () => {
      if (!Sound.unlocked) { Sound.unlock(); Sound.setAmbience(currentAmbience()); }
    }, { capture: true, once: true });

    document.addEventListener('click', e => {
      const snd = e.target.closest('.sound-toggle');
      if (snd) { e.preventDefault(); toggleSound(); return; }
    });

    // 타이틀
    $('#btn-quick-start').addEventListener('click', () => {
      Sound.unlock();
      startFromSetup(freshSetup('default10'));
    });
    $('#btn-open-setup').addEventListener('click', () => {
      APP.setup = loadSetupFromStorage();
      showScreen('setup'); renderSetup(); applyAmbience('night'); Sound.play('paper');
    });
    $('#title-codex-btn').addEventListener('click', () => { openCodexModal(); Sound.play('paper'); });
    $('#btn-open-online').addEventListener('click', () => { openOnlineModal(); Sound.play('paper'); });
    $('#setup-back-btn').addEventListener('click', () => { showScreen('title'); applyAmbience('night'); Sound.play('paper'); });
    $('#setup-panel').addEventListener('click', handleSetupPanelClick);
    $('#codex-grid').addEventListener('click', e => {
      const info = e.target.closest('[data-action="codex-info"]');
      if (info) { e.stopPropagation(); openRoleDetailModal(info.dataset.roleId, { fromSetup: true, setup: APP.setup, commonSides: APP.setup.commonSides }); Sound.play('paper'); return; }
      const btn = e.target.closest('[data-action="toggle-role"]');
      if (btn) toggleSetupRole(btn.dataset.roleId);
    });

    // 게임
    $('#side-panel').addEventListener('click', onSideClick);
    $('#side-panel').addEventListener('change', onSideChange);
    $('#side-panel').addEventListener('input', onSideInput);
    $('#side-panel').addEventListener('keydown', onSideKeydown);
    $('#mobile-roster').addEventListener('click', e => {
      const chip = e.target.closest('[data-roster-id]');
      if (chip && !chip.disabled) handleHouseSelect(chip.dataset.rosterId);
    });
    $('#modal-root').addEventListener('click', onModalClick);
    $('#btn-game-codex').addEventListener('click', () => { openCodexModal(); Sound.play('paper'); });
    $('#btn-game-exit').addEventListener('click', () => {
      if (!APP.session) { showScreen('title'); return; }
      showModal(`<p class="modal-eyebrow">잠시 멈춤</p><h2 class="modal-title">마을을 떠나시겠습니까?</h2><p class="modal-desc">${APP.session.mode === 'solo' ? '지금 나가면 이번 판의 진행 상황은 사라집니다.' : '온라인 방에서 나가면 다른 주민들이 남게 됩니다.'}</p>
        <div class="detail-actions"><button type="button" class="btn btn-wine" data-modal-action="leave-to-title">타이틀로 나가기</button><button type="button" class="btn btn-primary" data-modal-action="leave-cancel">계속하기</button></div>`, { kind: 'leave-confirm' });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && APP.modal && APP.modal.dismissible) closeModal();
    });
  }

  /* ============================================================
     온라인 로비 (js/online.js lazy PeerJS)
     ============================================================ */
  let onlineUi = { tab: 'create', busy: false, error: '', host: null, guest: null, guests: [], phase: 'form', inviteUrl: '' };

  function openOnlineModal() {
    const params = new URLSearchParams(location.search);
    const room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    onlineUi = { tab: room ? 'join' : 'create', busy: false, error: '', host: null, guest: null, guests: [], phase: 'form', inviteUrl: '', prefilledCode: room };
    renderOnlineModal();
  }

  function renderOnlineModal() {
    if (!APP.modal || APP.modal.kind !== 'online') {
      // modal 루트에 표시
    }
    const setup = APP.setup && R.validateRoster(APP.setup.roles, APP.setup.count).ok ? APP.setup : freshSetup('default10');
    const savedName = (() => { try { return localStorage.getItem(STORAGE_NAME) || '승모'; } catch (e) { return '승모'; } })();
    let body = '';
    if (onlineUi.busy && onlineUi.phase === 'connecting') {
      body = `<p class="modal-eyebrow">온라인 로비 · P2P</p><h2 class="modal-title">방을 준비하는 중…</h2><p class="modal-desc"><span class="online-spinner"></span>온라인 모듈을 불러오고 연결을 만들고 있습니다. 잠시만 기다려 주세요.</p><p class="online-error">${esc(onlineUi.error || '')}</p><div class="online-lobby-actions"><button type="button" class="btn btn-soft" data-modal-action="online-cancel">취소</button></div>`;
    } else if (onlineUi.phase === 'host-lobby') {
      const host = onlineUi.host;
      const guestCount = onlineUi.guests.length;
      const count = Math.max(setup.count, guestCount + 1);
      const slots = [];
      slots.push(`<div class="online-player-row"><span class="op-seat">1</span><strong>${esc(host.hostName)}</strong><span class="op-tag">방장</span></div>`);
      onlineUi.guests.forEach((g, i) => slots.push(`<div class="online-player-row"><span class="op-seat">${i + 2}</span>${esc(g.name)}<span class="op-tag">참가</span></div>`));
      for (let i = guestCount + 1; i < count; i++) slots.push(`<div class="online-player-row" style="opacity:.62"><span class="op-seat">${i + 1}</span>AI 주민이 채웁니다<span class="op-tag">AI</span></div>`);
      body = `<p class="modal-eyebrow">온라인 로비 · 호스트</p><h2 class="modal-title">초대할 주민을 기다리는 중</h2>
        <div class="online-lobby-head">
          <div class="room-code-box"><small>방 코드</small><strong id="room-code-display">${esc(host.code)}</strong></div>
          <button type="button" class="btn btn-soft btn-small" data-modal-action="online-copy">초대 링크 복사</button>
        </div>
        <div class="online-note">${esc(host.code)} — 부족한 인원은 AI 주민이 채웁니다. 시작 인원 ${count}명 · ${esc(R.PRESETS[matchingPresetId(setup) || ''] ? R.PRESETS[matchingPresetId(setup)].name : '사용자 설정')} · 밀고자 ${setup.settings.snitchReveal === 'public' ? '전체 공개' : '본인 확인'}</div>
        <div class="online-player-list">${slots.join('')}</div>
        <p class="online-error">${esc(onlineUi.error || '')}</p>
        <div class="online-lobby-actions">
          <button type="button" class="btn btn-primary" data-modal-action="online-start">게임 시작 (${count}명)</button>
          <button type="button" class="btn btn-soft" data-modal-action="online-leave">방 닫기</button>
        </div>`;
    } else if (onlineUi.phase === 'guest-lobby') {
      const g = onlineUi.guest;
      const rows = (onlineUi.guests || []).map((x, i) => `<div class="online-player-row"><span class="op-seat">${i + 1}</span>${esc(x.name)}${x.isHost ? '<span class="op-tag">방장</span>' : '<span class="op-tag">참가</span>'}</div>`).join('');
      body = `<p class="modal-eyebrow">온라인 로비 · 참가자</p><h2 class="modal-title">호스트의 시작을 기다리는 중</h2>
        <div class="room-code-box"><small>방 코드</small><strong>${esc(g.code)}</strong></div>
        <div class="online-note">호스트 <strong>${esc(g.hostName || '여관 주인')}</strong>님이 게임을 시작하면 역할 카드가 열립니다.</div>
        <div class="online-player-list">${rows || `<div class="online-player-row">연결 중…</div>`}</div>
        <p class="online-error">${esc(onlineUi.error || '')}</p>
        <div class="online-lobby-actions"><button type="button" class="btn btn-soft" data-modal-action="online-leave">나가기</button></div>`;
    } else {
      const tab = onlineUi.tab;
      const createPane = `<div class="online-form">
          <div class="online-field"><label for="online-host-name">방장 이름</label><input id="online-host-name" type="text" maxlength="12" value="${esc(savedName)}" placeholder="여관 주인"></div>
          <div class="online-note">방 코드와 <code>?room=XXXX</code> 초대 링크가 만들어집니다. 부족한 인원은 AI 주민으로 채워 바로 시작할 수 있습니다. 설정: ${esc(setup.count)}명 · ${esc(matchingPresetId(setup) ? R.PRESETS[matchingPresetId(setup)].name : '사용자 설정')} · 밀고자 ${setup.settings.snitchReveal === 'public' ? '전체 공개' : '본인 확인'}</div>
          <button type="button" class="btn btn-primary" data-modal-action="online-create" ${onlineUi.busy ? 'disabled' : ''}>방 만들기</button>
        </div>`;
      const joinPane = `<div class="online-form">
          <div class="online-field"><label for="online-join-code">방 코드 (4자리)</label><input id="online-join-code" class="code-input" type="text" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(onlineUi.prefilledCode || '')}" placeholder="ABCD"></div>
          <div class="online-field"><label for="online-guest-name">참가자 이름</label><input id="online-guest-name" type="text" maxlength="12" value="${esc(savedName)}" placeholder="여행자"></div>
          <button type="button" class="btn btn-primary" data-modal-action="online-join" ${onlineUi.busy ? 'disabled' : ''}>코드로 참가하기</button>
        </div>`;
      body = `<p class="modal-eyebrow">온라인 로비 · P2P</p><h2 class="modal-title">친구와 같은 마을에 모이기</h2>
        <p class="modal-desc">호스트의 브라우저가 마을의 규칙을 판정하고, 참가자는 호스트가 건네는 개인 시야만 받습니다. 온라인 버튼을 눌러야만 P2P 모듈을 불러옵니다.</p>
        <div class="online-tabs" role="tablist"><button type="button" class="online-tab ${tab === 'create' ? 'active' : ''}" data-modal-action="online-tab" data-tab="create">방 만들기</button><button type="button" class="online-tab ${tab === 'join' ? 'active' : ''}" data-modal-action="online-tab" data-tab="join">코드로 참가</button></div>
        ${tab === 'create' ? createPane : joinPane}
        <p class="online-error">${esc(onlineUi.error || '')}</p>
        <div class="online-lobby-actions"><button type="button" class="btn btn-soft" data-modal-action="online-close">닫기</button></div>`;
    }
    showModal(`${onlineUi.phase === 'form' ? closeBtnHtml() : ''}${body}`, { kind: 'online', dismissible: onlineUi.phase === 'form', className: 'online-panel', focus: false, onClose: () => { /* 사용자가 배경을 눌러 닫을 때 방 정리 */ if (onlineUi.host) { try { onlineUi.host.close(); } catch (e) {} } if (onlineUi.guest) { try { onlineUi.guest.leave(); } catch (e) {} } onlineUi.host = null; onlineUi.guest = null; } });
    const tabs = $$('.online-tab', $('#modal-root'));
    tabs.forEach(b => b.addEventListener('click', () => { onlineUi.tab = b.dataset.tab; onlineUi.error = ''; renderOnlineModal(); }));
    const codeIn = $('#online-join-code'); if (codeIn) codeIn.addEventListener('input', () => { codeIn.value = R_ONLINE.normalizeCode(codeIn.value); });
  }

  const R_ONLINE = window.FeignOnline || { normalizeCode: s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) };

  function setOnlineTab(tab) { onlineUi.tab = tab === 'join' ? 'join' : 'create'; onlineUi.error = ''; renderOnlineModal(); }

  function rememberName(name) { try { localStorage.setItem(STORAGE_NAME, String(name || '').trim().slice(0, 12) || '승모'); } catch (e) {} }

  function onlineCreate() {
    if (!window.FeignOnline) { onlineUi.error = '온라인 모듈을 찾을 수 없습니다.'; renderOnlineModal(); return; }
    const name = ($('#online-host-name') && $('#online-host-name').value.trim()) || '승모';
    rememberName(name);
    const setup = APP.setup && R.validateRoster(APP.setup.roles, APP.setup.count).ok ? clone(APP.setup) : freshSetup('default10');
    const code = window.FeignOnline.generateCode();
    onlineUi.busy = true; onlineUi.error = ''; onlineUi.phase = 'connecting'; renderOnlineModal();
    window.FeignOnline.createHost(code, name, {
      onGuestJoin(info) {
        onlineUi.guests.push(info);
        if (onlineUi.phase === 'host-lobby') { renderOnlineModal(); broadcastLobby(); }
      },
      onGuestLeave(info) {
        onlineUi.guests = onlineUi.guests.filter(g => g.guestId !== info.guestId);
        if (APP.session && APP.session.mode === 'online-host') {
          handleOnlineGuestLeaveDuringGame(info);
        } else if (onlineUi.phase === 'host-lobby') { renderOnlineModal(); broadcastLobby(); }
      },
      onAction(guestId, msg) { if (APP.session && APP.session.handleGuestAction) APP.session.handleGuestAction(guestId, msg); },
      onChat(guestId, msg) { if (APP.session && APP.session.handleGuestChat) APP.session.handleGuestChat(guestId, msg); },
      onVote(guestId, msg) { if (APP.session && APP.session.handleGuestVote) APP.session.handleGuestVote(guestId, msg); },
      onAdvance(guestId, msg) { if (APP.session && APP.session.handleGuestAdvance) APP.session.handleGuestAdvance(guestId, msg); },
      onHostError(err) { toast(err.message || '온라인 연결 오류'); }
    }).then(transport => {
      onlineUi.busy = false; onlineUi.host = transport; onlineUi.phase = 'host-lobby'; onlineUi.guests = []; onlineUi.setup = setup;
      transport.setup = setup;
      renderOnlineModal();
    }).catch(err => {
      onlineUi.busy = false; onlineUi.phase = 'form'; onlineUi.error = err.message || '방을 만들지 못했습니다.'; renderOnlineModal();
    });
  }

  function onlineJoin() {
    if (!window.FeignOnline) { onlineUi.error = '온라인 모듈을 찾을 수 없습니다.'; renderOnlineModal(); return; }
    const code = window.FeignOnline.normalizeCode(($('#online-join-code') && $('#online-join-code').value) || '');
    const name = ($('#online-guest-name') && $('#online-guest-name').value.trim()) || '여행자';
    if (code.length !== 4) { onlineUi.error = '방 코드는 영문·숫자 4자리입니다.'; renderOnlineModal(); return; }
    rememberName(name);
    onlineUi.busy = true; onlineUi.error = ''; onlineUi.phase = 'connecting'; renderOnlineModal();
    window.FeignOnline.join(code, name, {
      onMessage(msg) { handleGuestMessage(msg); },
      onDisconnect() { toast('호스트와의 연결이 끊어졌습니다.'); onlineUi.busy = false; },
      onError(err) { toast(err.message || '온라인 오류'); }
    }).then(transport => {
      onlineUi.busy = false; onlineUi.guest = transport; onlineUi.phase = 'guest-lobby'; onlineUi.guests = [{ name: transport.hostName || '여관 주인', isHost: true }, { name, isHost: false }];
      renderOnlineModal();
    }).catch(err => {
      onlineUi.busy = false; onlineUi.phase = 'form'; onlineUi.error = err.message || '방에 참가하지 못했습니다.'; renderOnlineModal();
    });
  }

  function copyInviteLink() {
    const code = onlineUi.host ? onlineUi.host.code : '';
    if (!code) return;
    const url = window.FeignOnline ? window.FeignOnline.buildInviteUrl(code) : `${location.origin}${location.pathname}?room=${code}`;
    onlineUi.inviteUrl = url;
    const done = () => { toast(`초대 링크를 복사했습니다 · 방 코드 ${code}`); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => fallbackCopy(url, done));
    } else fallbackCopy(url, done);
  }
  function fallbackCopy(text, cb) {
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); cb();
    } catch (e) { toast('초대 링크: ' + text, 4500); }
  }

  function broadcastLobby() {
    if (!onlineUi.host) return;
    const setup = onlineUi.host.setup || freshSetup('default10');
    const players = [{ name: onlineUi.host.hostName, isHost: true }].concat(onlineUi.guests.map(g => ({ name: g.name, isHost: false })));
    onlineUi.host.broadcast('lobby', { players, count: setup.count, preset: matchingPresetId(setup) });
  }

  function leaveOnlineLobby() {
    if (onlineUi.host) { try { onlineUi.host.close(); } catch (e) {} }
    if (onlineUi.guest) { try { onlineUi.guest.leave(); } catch (e) {} }
    onlineUi.host = null; onlineUi.guest = null; onlineUi.phase = 'form'; onlineUi.busy = false; onlineUi.error = ''; onlineUi.guests = [];
    cleanupSession();
    closeModal(true);
    showScreen('title'); applyAmbience('night');
  }

  /* ---------- 호스트 시작 및 상태 동기화 ---------- */
  function startOnlineHostGame() {
    const host = onlineUi.host;
    if (!host) return;
    const setup = clone(host.setup || freshSetup('default10'));
    const guests = onlineUi.guests.slice();
    let count = Math.max(setup.count, guests.length + 1);
    count = Math.min(12, count);
    setup.count = count;
    setup.roles = R.adjustRosterForCount(setup.roles, count);
    const names = [host.hostName].concat(guests.map(g => g.name));
    while (names.length < count) {
      const candidate = R.NAMES.find(n => !names.includes(n)) || `AI 주민 ${names.length + 1}`;
      names.push(candidate);
    }
    const seed = ((Date.now() & 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    let engine;
    try {
      engine = E.Engine.createFromSetup({ count, roles: setup.roles, commonSides: setup.commonSides, settings: setup.settings, names, seed, shuffle: true });
    } catch (err) { onlineUi.error = err.message; renderOnlineModal(); return; }
    host.setAllowJoin(false);
    const guestMap = {}; const guestToPlayer = {};
    guests.forEach((g, i) => { const pid = 'p' + (i + 2); guestMap[g.guestId] = pid; guestToPlayer[pid] = g.guestId; });
    const humanIds = ['p1'].concat(guests.map((_, i) => 'p' + (i + 2)));
    APP.session = createOnlineHostSession(engine, host, humanIds, guestMap, guestToPlayer, setup, guests);
    APP.lastSetup = clone(setup);
    onlineUi.phase = 'form';
    // 모달을 닫으면서 onClose가 호스트 연결을 끊지 않도록 session이 소유권을 가져간다.
    onlineUi.host = null;
    closeModal(true);
    // 각 참가자에게 자기 시야만 전송
    for (const pid of humanIds) {
      const payload = { playerId: pid, setup: { count, settings: setup.settings, snitchReveal: setup.settings.snitchReveal }, room: { code: host.code, hostName: host.hostName } };
      if (pid === 'p1') { host.view = engine.getViewFor(pid); }
      else { host.sendTo(guestToPlayer[pid], 'start', Object.assign({}, payload, { view: engine.getViewFor(pid), recap: null })); }
    }
    showGameSession();
  }

  function createOnlineHostSession(engine, host, humanIds, guestMap, guestToPlayer, setup, guests) {
    const s = {
      mode: 'online-host', engine, humanId: 'p1', humanIds, isHost: true,
      transport: host, guestMap, guestToPlayer,
      memoKey: `feign-memo-online-${Date.now()}`, spokenIds: new Set(), busy: false, submitted: false,
      humanNightActions: {}, humanVotes: {}, pendingNightMeta: null, pendingVoteMeta: null
    };
    s.broadcastState = () => {
      if (!s.engine) return;
      for (const pid of s.humanIds) {
        const view = s.engine.getViewFor(pid);
        const recap = s.engine.phase === 'over' ? s.engine.getRecap() : null;
        let overPhase = null;
        if (s.engine.phase === 'over' && view.win) overPhase = view.voteResult ? 'voteResult' : (view.lastDawn ? 'dawn' : null);
        if (pid === 'p1') { s.latestHostRecap = recap; continue; }
        const gid = s.guestToPlayer[pid];
        if (gid) host.sendTo(gid, 'state', { view, recap, overPhase });
      }
    };
    s.expectedHumanIds = () => s.humanIds.filter(pid => { const p = s.engine.getPlayer(pid); return p && p.alive; });
    s.checkAllNightActions = () => {
      const expected = s.expectedHumanIds();
      if (!expected.every(pid => Object.prototype.hasOwnProperty.call(s.humanNightActions, pid))) return;
      // 모두 제출: AI + 인간 행동 병합 해소
      try {
        const all = AI.fillNightActions(s.engine, s.humanNightActions, s.humanIds);
        s.engine.resolveNight(all);
      } catch (err) { console.error(err); toast('밤을 해소하지 못했습니다.'); return; }
      s.humanNightActions = {};
      s.broadcastState();
      if (s.mode === 'online-host') {
        G.busy = false; s.busy = false; APP.session.submitted = false;
        hideTransition(); onNightResolvedNetworkHost();
      }
    };
    s.submitHumanAction = (pid, action) => {
      if (s.engine.phase !== 'night') return;
      s.humanNightActions[pid] = action || {};
      const expected = s.expectedHumanIds();
      if (pid === s.humanId) {
        // 호스트 본인도 제출 완료. 다른 참가자 대기
        if (expected.some(x => x !== s.humanId && !Object.prototype.hasOwnProperty.call(s.humanNightActions, x))) {
          showTransition('다른 주민을 기다리는 중', '참가자들의 밤 행동이 도착하면 마을의 밤이 흘러갑니다…', 'night');
          setTimeout(() => { if (s.engine.phase === 'night') { G.busy = true; const v = getView(); renderSide(v); } }, 10);
        }
      }
      s.checkAllNightActions();
    };
    s.handleGuestAction = (gid, msg) => {
      const pid = s.guestMap[gid]; if (!pid || !s.engine || s.engine.phase !== 'night') return;
      const action = sanitizeGuestAction(s.engine, pid, msg && msg.action);
      s.submitHumanAction(pid, action);
    };
    s.handleGuestChat = (gid, msg) => {
      const pid = s.guestMap[gid]; if (!pid || !s.engine || s.engine.phase !== 'day') return;
      const p = s.engine.getPlayer(pid); if (!p || !p.alive) return;
      const text = String(msg && msg.text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!text) return;
      s.engine.addChat(pid, text, { kind: 'human' });
      AI.handleHumanMessage(s.engine, pid, text, { humanIds: s.humanIds });
      s.broadcastState();
      const v = getView(); if (v && v.phase === 'day') { renderSide(v); revealNewChatBubbles(v); }
    };
    s.handleGuestAdvance = (gid, msg) => {
      const pid = s.guestMap[gid]; if (!pid || !s.engine) return;
      const kind = msg && msg.kind;
      hostAdvanceFromGuest(s, kind);
    };
    s.handleGuestVote = (gid, msg) => {
      const pid = s.guestMap[gid]; if (!pid || !s.engine || s.engine.phase !== 'vote') return;
      const p = s.engine.getPlayer(pid); if (!p || !p.alive) return;
      let choice = msg && msg.choice;
      if (choice !== 'skip') { const t = s.engine.getPlayer(choice); if (!t || !t.alive || t.id === pid) return; }
      s.submitHumanVote(pid, choice);
    };
    s.submitHumanVote = (pid, choice) => {
      if (s.engine.phase !== 'vote') return;
      s.humanVotes[pid] = choice;
      const expected = s.expectedHumanIds();
      if (expected.every(x => Object.prototype.hasOwnProperty.call(s.humanVotes, x))) {
        const votes = AI.chooseVotes(s.engine, s.humanIds);
        for (const [k, v] of Object.entries(s.humanVotes)) votes[k] = v;
        try { s.engine.resolveVote(votes); } catch (err) { console.error(err); return; }
        s.humanVotes = {};
        s.broadcastState();
        G.busy = false; s.busy = false;
        onVoteResolvedNetworkHost();
      } else if (pid === s.humanId) {
        setTimeout(() => { if (s.engine.phase === 'vote') { G.busy = true; const v = getView(); renderSide(v); } }, 10);
      }
    };
    s.handleGuestRevealDone = () => {};
    s.onEnterDayNetwork = () => { s.broadcastState(); scheduleHostDiscussion(s); };
    s.onVoteStartNetwork = () => { s.broadcastState(); };
    s.onNextNightNetwork = () => {
      closeModal(true);
      s.engine.beginNight();
      s.humanVotes = {}; s.humanNightActions = {}; s.busy = false;
      G.voteChoice = null; G.voteSubmitted = false; G.busy = false; G.chatDraft = '';
      s.broadcastState();
      const view = getView(); if (view) initNightUI(view);
      renderGameFull(); Sound.play('dusk');
    };
    s.onChatNetwork = () => { s.broadcastState(); };
    return s;
  }

  function sanitizeGuestAction(engine, pid, action) {
    const a = action && typeof action === 'object' ? action : {};
    const out = {};
    if (typeof a.target === 'string') out.target = a.target;
    if (typeof a.kill === 'string') out.kill = a.kill;
    if (typeof a.subtype === 'string' && ['protect', 'skip', 'plant', 'detonate', 'none'].includes(a.subtype)) out.subtype = a.subtype;
    // 엔진이 어차피 규칙으로 무효화하지만, 자기 대상·유효하지 않은 ID는 미리 거른다.
    for (const k of ['target', 'kill']) {
      if (out[k]) { const t = engine.getPlayer(out[k]); if (!t || !t.alive) delete out[k]; }
    }
    return out;
  }

  function onNightResolvedNetworkHost() {
    const rawView = getView(); if (!rawView) return;
    const view = displayPhaseView(rawView, 'dawn');
    G.targets = { role: null, kill: null }; G.selectedId = null;
    renderGameFull({ viewOverride: view });
    if (view.players && APP.village) {
      const d = view.lastDawn;
      if (d && d.explosions && d.explosions.length) { Sound.play('explode'); APP.chatTimers.push(setTimeout(() => Sound.play('bell'), 700)); }
      else Sound.play('bell');
    }
    showDawnModal(view);
  }

  function onVoteResolvedNetworkHost() {
    const rawView = getView(); if (!rawView) return;
    const view = displayPhaseView(rawView, 'voteResult');
    renderGameFull({ viewOverride: view });
    const vr = view.voteResult;
    Sound.play(vr && vr.expelled ? 'drum' : 'hammer');
    showModal(buildVoteModal(view), { dismissible: false, kind: 'vote', className: 'dawn-modal vote-modal', focus: false });
  }

  function scheduleHostDiscussion(s) {
    if (s.discussionDay === s.engine.day) return;
    s.discussionDay = s.engine.day;
    setTimeout(() => {
      if (!s.engine || s.engine.phase !== 'day') return;
      AI.generateDayDiscussion(s.engine, { humanIds: s.humanIds });
      s.broadcastState();
      const v = getView(); if (v && v.phase === 'day') renderSide(v);
    }, 420);
  }

  function hostAdvanceFromGuest(s, kind) {
    if (!s || !s.engine) return;
    const p = s.engine.phase;
    if (kind === 'to-day' && p === 'dawn') {
      if (!s.engine.getPlayer('p1').alive && false) return;
      closeModal(true); enterDayPhaseNetworkHost(s);
    } else if (kind === 'next-night' && p === 'voteResult') {
      s.onNextNightNetwork();
    } else if (kind === 'to-vote' && p === 'day') {
      beginVotePhaseNetworkHost(s);
    } else if (kind === 'over' && p === 'over') {
      closeModal(true);
      if (APP.session && APP.session.mode === 'online-host' && APP.screen === 'game') showGameOver();
    } else if (kind === 'fast-forward' && (p === 'dawn')) {
      // 호스트가 대신 시뮬레이션 후 모두에게 결과 전송
      AI.simulateToEnd(s.engine, { humanIds: s.humanIds });
      s.broadcastState();
      if (s.engine.phase === 'over') { closeModal(true); showGameOver(); }
    }
  }
  function enterDayPhaseNetworkHost(s) {
    if (s.engine.phase === 'dawn') s.engine.enterDay();
    G.targets = { role: null, kill: null }; G.selectedId = null; G.memoSelectedId = null; G.voteChoice = null; G.voteSubmitted = false; G.busy = false; s.busy = false; G.chatDraft = '';
    renderGameFull();
    s.broadcastState();
    scheduleHostDiscussion(s);
  }
  function beginVotePhaseNetworkHost(s) {
    if (s.engine.phase !== 'day') return;
    s.engine.beginVote();
    G.voteChoice = null; G.voteSubmitted = false; G.selectedId = null; G.busy = false; s.busy = false;
    renderGameFull();
    s.broadcastState(); Sound.play('paper');
  }

  function handleOnlineGuestLeaveDuringGame(info) {
    const s = APP.session;
    if (!s || s.mode !== 'online-host') return;
    const pid = s.guestMap[info.guestId];
    if (!pid) return;
    const idx = s.humanIds.indexOf(pid); if (idx >= 0) s.humanIds.splice(idx, 1);
    delete s.guestMap[info.guestId]; delete s.guestToPlayer[pid];
    toast(`${info.name}님이 떠났습니다. 이제 AI가 대신합니다.`, 2800);
    if (s.engine && s.engine.phase === 'night') s.checkAllNightActions && s.checkAllNightActions();
    if (s.engine && s.engine.phase === 'vote') {
      // 남은 참가자 표로 개표
      const expected = s.humanIds.filter(id => { const p = s.engine.getPlayer(id); return p && p.alive; });
      if (expected.every(id => Object.prototype.hasOwnProperty.call(s.humanVotes, id))) {
        const votes = AI.chooseVotes(s.engine, s.humanIds);
        for (const [k, v] of Object.entries(s.humanVotes)) votes[k] = v;
        s.engine.resolveVote(votes); s.humanVotes = {};
        s.broadcastState(); onVoteResolvedNetworkHost();
      }
    }
  }

  /* ---------- 게스트 수신 ---------- */
  function handleGuestMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'lobby') {
      onlineUi.guests = msg.players || [];
      if (onlineUi.phase === 'guest-lobby') renderOnlineModal();
      return;
    }
    if (msg.type === 'rejected') { onlineUi.busy = false; onlineUi.phase = 'form'; onlineUi.error = msg.reason || '방에 들어가지 못했습니다.'; renderOnlineModal(); return; }
    if (msg.type === 'room_closed' || msg.type === 'kicked') {
      toast(msg.reason || '방이 닫혔습니다.');
      cleanupSession(); closeModal(true); showScreen('title'); applyAmbience('night'); return;
    }
    if (msg.type === 'start') {
      APP.session = {
        mode: 'online-guest', engine: null, humanId: msg.playerId, humanIds: [], isHost: false,
        transport: onlineUi.guest, view: msg.view, recap: null, setup: msg.setup, room: msg.room,
        memoKey: `feign-memo-online-${Date.now()}`, spokenIds: new Set(), busy: false, submitted: false, voteSubmitted: false, revealDone: false
      };
      onlineUi.phase = 'form';
      onlineUi.guest = null; // 전송 객체는 session이 소유
      G.memo = {};
      showGameSession();
      return;
    }
    if (msg.type === 'state') {
      const s = APP.session;
      if (!s || s.mode !== 'online-guest') return;
      const prevPhase = s.view ? (s.view.phase === 'over' ? (s.overPhase || 'over') : s.view.phase) : null;
      s.view = msg.view; s.recap = msg.recap || (msg.view && msg.view.phase === 'over' ? s.recap : null); s.overPhase = msg.overPhase || null;
      s.submitted = false; s.busy = false;
      G.busy = false;
      handleGuestState(prevPhase, msg.view, msg.overPhase || null);
      return;
    }
    if (msg.type === 'error') { toast(msg.message || '호스트가 요청을 거절했습니다.'); return; }
  }

  function handleGuestState(prevPhase, view, overPhase) {
    const s = APP.session;
    if (!s || !view) return;
    if (view.phase === 'over') {
      if (overPhase === 'dawn' && view.lastDawn) {
        const ov = Object.assign({}, view, { phase: 'dawn' });
        hideTransition(); G.dawnOpen = true;
        renderGameFull({ viewOverride: ov });
        Sound.play(view.lastDawn.explosions && view.lastDawn.explosions.length ? 'explode' : 'bell');
        showDawnModal(ov);
        return;
      }
      if (overPhase === 'voteResult' && view.voteResult) {
        const ov = Object.assign({}, view, { phase: 'voteResult' });
        renderGameFull({ viewOverride: ov });
        Sound.play(view.voteResult.expelled ? 'drum' : 'hammer');
        showModal(buildVoteModal(ov), { dismissible: false, kind: 'vote', className: 'dawn-modal vote-modal', focus: false });
        return;
      }
      hideTransition(); closeModal(true); showGameOver(); return;
    }
    if (APP.screen === 'reveal') {
      // 아직 역할 카드를 보고 있는 중: 새 상태를 저장만 하고 나가기 버튼에서 그린다.
      if (view.phase === 'night') initNightUI(view);
      return;
    }
    hideTransition();
    if (view.phase === 'night') {
      if (prevPhase !== 'night' || !G.targets || !G.targets.role && !G.targets.kill) {
        if (prevPhase !== 'night') { G.voteChoice = null; G.voteSubmitted = false; G.draft = ''; }
      }
      // 새 밤 시작이면 선택 초기화
      if (prevPhase !== 'night') initNightUI(view);
      s.submitted = false; s.busy = false;
      renderGameFull();
      Sound.play('dusk');
    } else if (view.phase === 'dawn') {
      G.dawnOpen = true;
      if (prevPhase === 'night' || prevPhase === 'reveal' || prevPhase === 'day') {
        renderGameFull();
        Sound.play('bell');
      }
      showDawnModal(view);
    } else if (view.phase === 'day') {
      closeModal(true);
      if (prevPhase !== 'day' && prevPhase !== 'vote') {
        G.targets = { role: null, kill: null }; G.selectedId = null; G.memoSelectedId = null; G.voteChoice = null;
      }
      if (prevPhase !== 'day') { renderGameFull(); Sound.play('bell'); }
      else {
        // 채팅 업데이트 등: 사이드만 다시 그리기
        const v = getView(); renderSide(v); revealNewChatBubbles(v);
      }
      s.busy = false; s.submitted = false;
    } else if (view.phase === 'vote') {
      if (prevPhase !== 'vote') {
        G.voteChoice = null; G.voteSubmitted = false; G.selectedId = null; s.voteSubmitted = false;
        renderGameFull(); Sound.play('paper');
      } else { renderSide(getView()); }
    } else if (view.phase === 'voteResult') {
      if (prevPhase !== 'voteResult') {
        renderGameFull(); Sound.play('drum');
        showModal(buildVoteModal(view), { dismissible: false, kind: 'vote', className: 'dawn-modal vote-modal', focus: false });
      }
    }
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    APP.setup = loadSetupFromStorage();
    initTitle();
    decorateSoundButtons();
    bindGlobalEvents();
    showScreen('title');
    applyAmbience('night');
    // ?room=XXXX 초대 링크: 로비 모달만 열어 두고, PeerJS는 '참가' 버튼을 눌렀을 때만 불러온다.
    const inviteRoom = new URLSearchParams(location.search).get('room');
    if (inviteRoom) { try { openOnlineModal(); } catch (e) {} }
    // 디버그·검증용 핸들 (읽기/테스트 편의)
    window.FeignApp = {
      APP, G,
      startWithSetup: (s) => startFromSetup(normalizeSetup(s)),
      getView, getRecap,
      revealRoleCard, enterGameFromReveal, handleHouseSelect, confirmNight, skipNight,
      sendHumanChat, handleQuickChat, beginVotePhase, setBallotChoice, castVote,
      handleDawnContinue, handleVoteContinue, startNextNight, fastForwardToEnd,
      renderSetup, showScreen, cleanupSession,
      // 검증·미리보기용: 좌석 순서를 고정한 역할 목록으로 게임을 시작한다.
      startDebugGame(roster, opts = {}) {
        const count = roster.length;
        const engine = new E.Engine({
          roster, seed: opts.seed || 20211023,
          commonSides: opts.commonSides || R.defaultCommonSides(),
          settings: opts.settings || { snitchReveal: 'private' },
          names: opts.names || makeNames(count, '승모'),
          shuffleRoles: !!opts.shuffle
        });
        APP.lastSetup = { count, roles: roster.slice(), commonSides: Object.assign(R.defaultCommonSides(), opts.commonSides || {}), settings: opts.settings || { snitchReveal: 'private' } };
        APP.session = { mode: 'solo', engine, humanId: 'p1', humanIds: ['p1'], isHost: true, memoKey: `feign-memo-${Date.now()}-${Math.floor(Math.random() * 99999)}`, spokenIds: new Set(), busy: false, submitted: false };
        G.memo = {}; G.draftByGame = {}; G.chatDraft = '';
        clearTimers();
        showGameSession();
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
