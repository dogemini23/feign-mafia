/* 페인(Feign) 14역할 밤 행동 해소 엔진
 *
 * 밤 해소 우선순위(문서화된 결정론적 순서)
 *  1. 경찰(감금)      — 합의 순서(좌석 순)로 처리. 서로를 감금하면 먼저 처리된 경찰이 이긴다.
 *  2. 함정꾼(덫)      — 감금되지 않은 함정꾼이 덫 설치. 아래 3~8단계의 '방문' 행동을 막는다.
 *                        경찰의 체포(1단계)는 이미 완료된 것으로 보아 덫에 걸리지 않는다.
 *  3. 도둑(훔치기)    — 대상의 실제 역할·진영·역할 상태(폭탄, 생존 횟수, 사용 여부, 광인 가짜 역할)를
 *                        빼앗는다. 이번 밤에는 새 역할을 쓰지 못하고 다음 밤부터 사용한다.
 *                        대상은 역할 없는 무소속('빈손')이 된다.
 *  4. 청소부 / 모함꾼 — 청소부는 그날 밤 사망자의 역할을 숨기고, 모함꾼은 그날 밤 사망자와
 *                        이어지는 낮 추방자의 역할을 사기꾼 역할로 위장한다. 겹치면 숨김이 우선.
 *  5. 살해 / 폭발     — 사기꾼 공동 습격(유효 표 다수결, 동률은 먼저 난 표), 연쇄살인마 살해,
 *                        폭파범 다이너마이트 설치 또는 일괄 기폭.
 *  6. 방어            — 의사의 치료(자신 가능)와 생존자의 자기 보호(총 3회). 일반 살해 공격을 상쇄.
 *                        폭발은 치료·보호를 무시한다.
 *  7. 정보            — 감시자(방문자 수), 조사관(역할 후보 2~3개), 밀고자(1회, 실제 역할).
 *  8. 선동가(1회)     — 다음 낮 투표 시작 시 대상에게 기본 +2표. (방문 행동이 아닌 은밀한 선동)
 *  9. 광인            — 시작 시 받은 가짜 시민 역할의 그럴듯한 결과만 받는다. 세계 효과 0, 방문 0.
 *
 * '방문'으로 세는 행동: 경찰(감금), 함정꾼(덫 설치), 도둑, 감시자, 조사관, 밀고자, 의사(타인 치료),
 * 사기꾼 공동 습격, 연쇄살인마, 폭파범(설치). (청소부·모함꾼·선동가·생존자 보호·
 * 자신 치료는 은밀/집 안 행동이라 방문이 아니다.)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./roles.js'));
  else root.FeignEngine = factory(root.FeignRoles);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Roles) {
  'use strict';

  const FAKE_ROLES = Roles.FAKE_ROLE_IDS;

  function mulberry32(a) {
    a = (a >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function RxNames() {
    return Roles.NAMES.slice();
  }

  const WIN_LABELS = {
    citizen: '시민 진영 승리',
    impostor: '사기꾼 진영 승리',
    serialKiller: '연쇄살인마 승리',
    bomber: '폭파범 승리',
    thief: '도둑 승리',
    survivor: '생존자 승리',
    none: '승자 없음'
  };

  class Engine {
    constructor(options = {}) {
      this.seed = (options.seed !== undefined && options.seed !== null) ? (Number(options.seed) >>> 0) : ((Date.now() ^ 0x5f3759df) >>> 0);
      this.rng = mulberry32(this.seed);
      this.settings = Object.assign({ snitchReveal: 'private' }, options.settings || {});
      if (this.settings.snitchReveal !== 'public') this.settings.snitchReveal = 'private';
      this.commonSides = Object.assign(Roles.defaultCommonSides(), options.commonSides || {});
      for (const id of Roles.COMMON_IDS) {
        this.commonSides[id] = this.commonSides[id] === 'impostor' ? 'impostor' : 'citizen';
      }
      this.names = Array.isArray(options.names) && options.names.length ? options.names.slice() : RxNames();
      this.players = [];
      this.initialRoster = [];
      this.initialTeams = {};

      this.night = 0;
      this.day = 0;
      this.phase = 'setup';
      this.winner = null;
      this.winInfo = null;
      this.history = [];
      this.chat = [];
      this._chatSeq = 0;
      this.pendingBonus = {};
      this.voteBonus = {};
      this.nightResult = null;
      this.voteResult = null;
      this.ai = null;
      this.actionsLog = [];
      this.voteLog = [];

      let roster;
      if (Array.isArray(options.roster)) {
        roster = options.roster.slice();
        if (options.shuffleRoles) roster = shuffle(roster, this.rng);
      } else {
        roster = Engine.buildRoster(options.count || 10, options);
        if (options.shuffleRoles !== false) roster = shuffle(roster, this.rng);
      }
      this._assignRoster(roster, options.names);
      this.beginNight();
    }

    static buildRoster(count, options = {}) {
      const presetId = options.presetId || 'default10';
      const preset = Roles.PRESETS[presetId] || Roles.PRESETS.default10;
      let roster = preset.roles.slice();
      if (roster.length !== count) roster = Roles.adjustRosterForCount(roster, count);
      return roster;
    }

    static createFromSetup(setup = {}) {
      let roster = Array.isArray(setup.roles) ? setup.roles.slice() : Engine.buildRoster(setup.count || 10, setup);
      const count = typeof setup.count === 'number' ? setup.count : roster.length;
      if (roster.length !== count) {
        throw new Error(`선택한 역할 ${roster.length}개가 플레이어 ${count}명과 맞지 않습니다.`);
      }
      const check = Roles.validateRoster(roster, count);
      if (!check.ok) throw new Error(check.errors.join(' '));
      return new Engine({
        roster,
        shuffleRoles: setup.shuffle !== false,
        commonSides: setup.commonSides,
        settings: setup.settings,
        seed: setup.seed,
        names: setup.names
      });
    }

    _assignRoster(roster, names) {
      roster.forEach((id, i) => {
        if (!Roles.getRole(id)) throw new Error('알 수 없는 역할: ' + id);
        const seat = i + 1;
        const name = (Array.isArray(names) && names[i]) ? String(names[i]) : (this.names[i] || RxNames()[i % 12] || `주민 ${seat}`);
        const team = Roles.sideForRole(id, this.commonSides);
        const p = {
          id: 'p' + seat,
          seat,
          name,
          alive: true,
          roleId: id,
          initialRoleId: id,
          team,
          initialTeam: team,
          commonSide: Roles.isCommon(id) ? this.commonSides[id] : null,
          fakeRoleId: null,
          bombs: [],
          detonated: false,
          survivorProtectsLeft: id === 'survivor' ? 3 : 0,
          snitchUsed: false,
          instigatorUsed: false,
          framedNight: 0,
          framedBy: null,
          cleanedNight: 0,
          cleanedBy: null,
          roleStolenFrom: null,
          roleStolenBy: null,
          roleStolenNight: null,
          roleStolenRoleId: null,
          canActFromNight: 0,
          deathNight: null,
          deathDay: null,
          deathReason: null,
          revealAtDeath: null
        };
        if (id === 'madman') {
          p.fakeRoleId = FAKE_ROLES[Math.floor(this.rng() * FAKE_ROLES.length)] || 'doctor';
        }
        this.players.push(p);
        this.initialRoster.push(id);
        this.initialTeams[p.id] = team;
      });
    }

    getPlayer(id) { return this.players.find(p => p.id === id) || null; }
    alivePlayers() { return this.players.filter(p => p.alive); }
    bySeat(seat) { return this.players.find(p => p.seat === seat) || null; }
    nameOf(id) { const p = this.getPlayer(id); return p ? p.name : '알 수 없음'; }
    labelOf(id) { const p = this.getPlayer(id); return p ? `${p.seat}번 ${p.name}` : '알 수 없음'; }
    roleName(id) { const r = Roles.getRole(id); return r ? r.name : '빈손'; }

    apparentRoleId(p) {
      if (!p) return null;
      if (p.roleId === 'madman') return p.fakeRoleId || 'doctor';
      return p.roleId;
    }

    /* ---------- 밤 ---------- */
    beginNight() {
      if (this.phase === 'over') return;
      this.night += 1;
      this.day = this.night;
      this.phase = 'night';
      this.nightResult = null;
      this.voteResult = null;
      this.voteBonus = {};
      this.actionsLog = [];
      this.history.push({ type: 'night_start', night: this.night, day: this.day });
    }

    resolveNight(actionsInput = {}) {
      if (this.phase !== 'night') throw new Error('지금은 밤이 아닙니다.');
      const night = this.night;
      const players = this.players;
      const byId = id => this.getPlayer(id);
      const actions = actionsInput || {};
      const actionOf = id => (actions[id] && typeof actions[id] === 'object') ? actions[id] : {};

      const startRole = {};
      const startTeam = {};
      for (const p of players) { startRole[p.id] = p.roleId; startTeam[p.id] = p.team; }

      const privateResults = {};
      for (const p of players) privateResults[p.id] = { roleResult: null, notices: [] };
      const setRoleResult = (id, r) => { if (privateResults[id]) privateResults[id].roleResult = r; };
      const addNotice = (id, n) => { if (privateResults[id]) privateResults[id].notices.push(n); };

      const jailed = new Set();
      const jailerOf = {};
      let jailedByCop = [];
      const didAct = new Set();
      const visitorsByHouse = {}; // houseId -> Set(visitorId)
      const addVisitor = (houseId, visitorId) => {
        if (!visitorsByHouse[houseId]) visitorsByHouse[houseId] = new Set();
        visitorsByHouse[houseId].add(visitorId);
      };

      const trapHouses = new Map(); // houseId -> [trapperId]
      const trapCatches = new Map(); // trapperId -> Set(visitorId)
      const blockedActions = {}; // actorId -> { role: 'trap'|'jail', kill: ... }

      const validTarget = (actor, targetId, mode = 'other') => {
        if (!targetId) return null;
        const t = byId(String(targetId));
        if (!t || !t.alive) return null;
        if (mode === 'other' && t.id === actor.id) return null;
        return t;
      };

      const attemptVisit = (actor, target, kind) => {
        // target !== actor 인 '방문'만 호출한다.
        addVisitor(target.id, actor.id);
        if (trapHouses.has(target.id)) {
          if (!blockedActions[actor.id]) blockedActions[actor.id] = {};
          blockedActions[actor.id][kind] = 'trap';
          for (const trapperId of trapHouses.get(target.id)) {
            if (trapCatches.has(trapperId)) trapCatches.get(trapperId).add(actor.id);
          }
          return { blocked: true, houseId: target.id };
        }
        return { blocked: false };
      };

      /* 1. 경찰 — 좌석 순. 이미 감금된 경찰은 체포하지 못한다. 덫의 영향을 받지 않는다. */
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'cop') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'cop', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        jailed.add(target.id);
        jailerOf[target.id] = p.id;
        jailedByCop.push(target.id);
        setRoleResult(p.id, { type: 'cop', status: 'jailed', targetId: target.id });
        didAct.add(p.id);
        addVisitor(target.id, p.id);
      }
      for (const id of new Set(jailedByCop)) {
        addNotice(id, { type: 'jail-blocked', message: '경찰에게 붙잡혀 밤새 집 밖으로 나가지 못했습니다.' });
      }

      /* 2. 함정꾼 — 감금되지 않은 함정꾼이 덫 설치. 설치는 방문으로 집계되지만 자기 덫에는 걸리지 않는다. */
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'trapper' || p.roleId !== 'trapper') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'trapper', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        if (!trapHouses.has(target.id)) trapHouses.set(target.id, []);
        trapHouses.get(target.id).push(p.id);
        trapCatches.set(p.id, new Set());
        setRoleResult(p.id, { type: 'trapper', status: 'placed', targetId: target.id, caught: [] });
        addVisitor(target.id, p.id);
        didAct.add(p.id);
      }

      /* 3. 도둑 */
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'thief' || p.roleId !== 'thief') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'thief', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        if (!target.roleId) {
          setRoleResult(p.id, { type: 'thief', status: 'empty', targetId: target.id });
          continue;
        }
        const visit = attemptVisit(p, target, 'role');
        if (visit.blocked) {
          setRoleResult(p.id, { type: 'thief', status: 'blocked', reason: 'trap', targetId: target.id });
          continue;
        }
        const stolenRoleId = target.roleId;
        const stolenTeam = target.team;

        p.roleId = stolenRoleId;
        p.team = stolenTeam;
        p.roleStolenFrom = target.id;
        p.roleStolenNight = night;
        p.roleStolenRoleId = stolenRoleId;
        p.canActFromNight = night + 1;
        p.fakeRoleId = stolenRoleId === 'madman' ? target.fakeRoleId : null;
        p.bombs = stolenRoleId === 'bomber' ? (target.bombs || []).slice() : [];
        p.detonated = stolenRoleId === 'bomber' ? !!target.detonated : false;
        p.survivorProtectsLeft = stolenRoleId === 'survivor' ? target.survivorProtectsLeft : 0;
        p.snitchUsed = stolenRoleId === 'snitch' ? !!target.snitchUsed : false;
        p.instigatorUsed = stolenRoleId === 'instigator' ? !!target.instigatorUsed : false;

        target.roleId = null;
        target.team = 'roleless';
        target.fakeRoleId = null;
        target.bombs = [];
        target.detonated = false;
        target.survivorProtectsLeft = 0;
        target.snitchUsed = false;
        target.instigatorUsed = false;
        target.roleStolenBy = p.id;
        target.roleStolenNight = night;
        target.roleStolenRoleId = stolenRoleId;

        setRoleResult(p.id, {
          type: 'thief', status: 'stolen', targetId: target.id, roleId: stolenRoleId,
          roleName: this.roleName(stolenRoleId), canUseFromNight: night + 1
        });
        addNotice(target.id, {
          type: 'role-stolen', by: p.id,
          message: '도둑에게 당신의 역할을 빼앗겼습니다. 이제 어떤 능력도 쓸 수 없습니다.'
        });
        didAct.add(p.id);
      }

      /* 4. 청소부 / 모함꾼 */
      for (const p of players) {
        if (!p.alive) continue;
        const role = startRole[p.id];
        if (role !== 'cleaner' && role !== 'framer') continue;
        if (p.roleId !== role) continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: role, status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        if (role === 'cleaner') {
          target.cleanedNight = night;
          target.cleanedBy = p.id;
          setRoleResult(p.id, { type: 'cleaner', status: 'marked', targetId: target.id });
        } else {
          target.framedNight = night;
          target.framedBy = p.id;
          setRoleResult(p.id, { type: 'framer', status: 'marked', targetId: target.id });
        }
        didAct.add(p.id);
      }

      /* 5. 살해 / 폭발 */
      const attacks = [];
      const bombDeaths = [];
      const explosions = [];

      // 5a. 사기꾼 공동 습격 — 유효표 다수결, 동률은 먼저 난 표(좌석 순).
      const killVotesByTarget = new Map();
      const killTargetOrder = [];
      for (const p of players) {
        if (!p.alive || p.roleId == null) continue;
        if (startTeam[p.id] !== 'impostor' || p.team !== 'impostor') continue;
        const a = actionOf(p.id);
        if (!a.kill) continue;
        const target = validTarget(p, a.kill, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) continue;
        const visit = attemptVisit(p, target, 'kill');
        if (visit.blocked) {
          addNotice(p.id, { type: 'kill-blocked', message: '함정에 걸려 이번 밤의 습격이 막혔습니다.' });
          continue;
        }
        if (!killVotesByTarget.has(target.id)) { killVotesByTarget.set(target.id, []); killTargetOrder.push(target.id); }
        killVotesByTarget.get(target.id).push(p.id);
      }
      let killChosen = null;
      let killBest = 0;
      for (const tid of killTargetOrder) {
        const n = killVotesByTarget.get(tid).length;
        if (n > killBest) { killBest = n; killChosen = tid; }
      }
      if (killChosen) {
        const voters = killVotesByTarget.get(killChosen);
        attacks.push({ source: 'impostor', target: killChosen, actors: voters });
        for (const p of players) {
          if (p.alive && p.team === 'impostor' && p.roleId != null) {
            addNotice(p.id, { type: 'kill-order', targetId: killChosen, message: `사기꾼 공동 습격 대상: ${this.labelOf(killChosen)}` });
          }
        }
      }

      // 5b. 연쇄살인마
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'serialKiller' || p.roleId !== 'serialKiller') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'serialKiller', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        const visit = attemptVisit(p, target, 'role');
        if (visit.blocked) {
          setRoleResult(p.id, { type: 'serialKiller', status: 'blocked', reason: 'trap', targetId: target.id });
          continue;
        }
        attacks.push({ source: 'serialKiller', target: target.id, actors: [p.id] });
        setRoleResult(p.id, { type: 'serialKiller', status: 'attacked', targetId: target.id });
        didAct.add(p.id);
      }

      // 5c. 폭파범
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'bomber' || p.roleId !== 'bomber') continue;
        const a = actionOf(p.id);
        let subtype = a.subtype || a.action || null;
        if (!subtype && a.target) subtype = 'plant';
        if (subtype === 'detonate') {
          if (p.detonated) { setRoleResult(p.id, { type: 'bomber', status: 'spent' }); continue; }
          if (jailed.has(p.id)) {
            setRoleResult(p.id, { type: 'bomber', status: 'blocked', reason: 'jail' });
            continue;
          }
          const targets = (p.bombs || []).filter(id => byId(id) && byId(id).alive && id !== p.id);
          if (!targets.length) {
            setRoleResult(p.id, { type: 'bomber', status: 'no-bombs' });
            continue;
          }
          p.detonated = true;
          p.bombs = [];
          for (const tid of targets) bombDeaths.push({ targetId: tid, by: p.id });
          explosions.push({ by: p.id, targetIds: targets.slice() });
          setRoleResult(p.id, { type: 'bomber', status: 'detonated', targetIds: targets.slice() });
          didAct.add(p.id);
        } else if (subtype === 'plant') {
          const target = validTarget(p, a.target, 'other');
          if (!target) continue;
          if (jailed.has(p.id)) {
            setRoleResult(p.id, { type: 'bomber', status: 'blocked', reason: 'jail', targetId: target.id });
            continue;
          }
          if (p.detonated) { setRoleResult(p.id, { type: 'bomber', status: 'spent' }); continue; }
          if (p.bombs.includes(target.id)) {
            setRoleResult(p.id, { type: 'bomber', status: 'already', targetId: target.id });
            continue;
          }
          const visit = attemptVisit(p, target, 'role');
          if (visit.blocked) {
            setRoleResult(p.id, { type: 'bomber', status: 'blocked', reason: 'trap', targetId: target.id });
            continue;
          }
          p.bombs.push(target.id);
          setRoleResult(p.id, { type: 'bomber', status: 'planted', targetId: target.id, bombCount: p.bombs.length });
          didAct.add(p.id);
        }
        // subtype 없음/대기 — 아무것도 하지 않는다.
      }

      /* 6. 의사 & 생존자 */
      const healed = new Set();
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'doctor' || p.roleId !== 'doctor') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'any');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'doctor', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        if (target.id !== p.id) {
          const visit = attemptVisit(p, target, 'role');
          if (visit.blocked) {
            setRoleResult(p.id, { type: 'doctor', status: 'blocked', reason: 'trap', targetId: target.id });
            continue;
          }
        }
        healed.add(target.id);
        setRoleResult(p.id, { type: 'doctor', status: 'healed', targetId: target.id });
        didAct.add(p.id);
      }

      const protectedSet = new Set();
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'survivor' || p.roleId !== 'survivor') continue;
        const a = actionOf(p.id);
        let subtype = a.subtype || a.action || null;
        if (!subtype && a.target === p.id) subtype = 'protect';
        if (subtype !== 'protect' && subtype !== 'shield') continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'survivor', status: 'blocked', reason: 'jail', remaining: p.survivorProtectsLeft });
          continue;
        }
        if (p.survivorProtectsLeft <= 0) {
          setRoleResult(p.id, { type: 'survivor', status: 'no-charges', remaining: 0 });
          continue;
        }
        p.survivorProtectsLeft -= 1;
        protectedSet.add(p.id);
        setRoleResult(p.id, { type: 'survivor', status: 'protected', remaining: p.survivorProtectsLeft });
        didAct.add(p.id);
      }

      // 공격 상쇄
      const savedAttacks = [];
      const deathMap = new Map(); // id -> { reasons:[], sources:[] }
      for (const atk of attacks) {
        const t = byId(atk.target);
        if (!t || !t.alive) continue;
        if (healed.has(t.id) || protectedSet.has(t.id)) {
          savedAttacks.push({
            targetId: t.id, source: atk.source, actors: atk.actors || [],
            byDoctor: healed.has(t.id), bySurvivor: protectedSet.has(t.id)
          });
          continue;
        }
        if (!deathMap.has(t.id)) deathMap.set(t.id, { reasons: [], sources: [] });
        deathMap.get(t.id).reasons.push(atk.source);
        deathMap.get(t.id).sources.push(atk);
      }
      // 폭발은 치료·보호를 무시한다.
      for (const bomb of bombDeaths) {
        const t = byId(bomb.targetId);
        if (!t || !t.alive) continue;
        if (!deathMap.has(t.id)) deathMap.set(t.id, { reasons: [], sources: [] });
        deathMap.get(t.id).reasons.push('bomb');
        deathMap.get(t.id).sources.push({ source: 'bomb', by: bomb.by });
      }

      // 의사/생존자 결과에 성공 여부 반영
      for (const p of players) {
        const rr = privateResults[p.id].roleResult;
        if (!rr) continue;
        if (rr.type === 'doctor' && rr.status === 'healed') {
          rr.saved = savedAttacks.some(s => s.targetId === rr.targetId && s.byDoctor);
        } else if (rr.type === 'survivor' && rr.status === 'protected') {
          rr.saved = savedAttacks.some(s => s.targetId === p.id && s.bySurvivor);
        }
      }

      /* 7. 정보 — 감시자(두 번 패스), 조사관, 밀고자 */
      const watchers = [];
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'watcher' || p.roleId !== 'watcher') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        watchers.push({ p, target });
      }
      // 1차 패스: 감시자들의 방문을 모두 기록(서로를 세기 위해)
      for (const w of watchers) {
        if (jailed.has(w.p.id)) continue;
        w.visit = attemptVisit(w.p, w.target, 'role');
      }
      // 2차 패스: 결과
      for (const w of watchers) {
        const p = w.p;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'watcher', status: 'blocked', reason: 'jail', targetId: w.target.id });
          continue;
        }
        if (w.visit && w.visit.blocked) {
          setRoleResult(p.id, { type: 'watcher', status: 'blocked', reason: 'trap', targetId: w.target.id });
          continue;
        }
        const set = visitorsByHouse[w.target.id] || new Set();
        let count = 0;
        for (const v of set) if (v !== p.id) count++;
        setRoleResult(p.id, { type: 'watcher', status: 'watched', targetId: w.target.id, count });
        didAct.add(p.id);
      }

      // 조사관
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'investigator' || p.roleId !== 'investigator') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'investigator', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        const visit = attemptVisit(p, target, 'role');
        if (visit.blocked) {
          setRoleResult(p.id, { type: 'investigator', status: 'blocked', reason: 'trap', targetId: target.id });
          continue;
        }
        if (!target.roleId) {
          setRoleResult(p.id, { type: 'investigator', status: 'roleless', targetId: target.id, candidates: [] });
          didAct.add(p.id);
          continue;
        }
        const actual = target.roleId;
        const pool = [];
        for (const id of Roles.ALL_IDS) {
          if (this.initialRoster.includes(id)) pool.push(id);
        }
        // 도둑이 빼앗은 역할처럼 현재 존재하는 역할도 후보 풀에 포함
        for (const q of players) if (q.alive && q.roleId && !pool.includes(q.roleId)) pool.push(q.roleId);
        if (!pool.includes(actual)) pool.push(actual);
        const decoys = pool.filter(id => id !== actual);
        const want = pool.length >= 3 ? 3 : Math.max(1, pool.length);
        const picked = shuffle(decoys, this.rng).slice(0, Math.max(0, want - 1));
        const candidates = shuffle([actual, ...picked], this.rng);
        setRoleResult(p.id, { type: 'investigator', status: 'searched', targetId: target.id, candidates });
        didAct.add(p.id);
      }

      // 밀고자
      const snitchReveals = [];
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'snitch' || p.roleId !== 'snitch') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (p.snitchUsed) {
          setRoleResult(p.id, { type: 'snitch', status: 'used', targetId: target.id });
          continue;
        }
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'snitch', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        const visit = attemptVisit(p, target, 'role');
        if (visit.blocked) {
          setRoleResult(p.id, { type: 'snitch', status: 'blocked', reason: 'trap', targetId: target.id });
          continue;
        }
        p.snitchUsed = true;
        if (!target.roleId) {
          setRoleResult(p.id, { type: 'snitch', status: 'roleless', targetId: target.id, roleId: null });
          if (this.settings.snitchReveal === 'public') {
            snitchReveals.push({ actorId: p.id, targetId: target.id, roleId: null, label: '빈손' });
          }
        } else {
          const actual = target.roleId;
          setRoleResult(p.id, {
            type: 'snitch', status: 'revealed', targetId: target.id, roleId: actual,
            roleName: this.roleName(actual), public: this.settings.snitchReveal === 'public'
          });
          if (this.settings.snitchReveal === 'public') {
            snitchReveals.push({ actorId: p.id, targetId: target.id, roleId: actual, label: this.roleName(actual) });
          }
        }
        didAct.add(p.id);
      }

      /* 8. 선동가 — 은밀 행동, 다음 투표 기본 +2표 */
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'instigator' || p.roleId !== 'instigator') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'other');
        if (!target) continue;
        if (p.instigatorUsed) {
          setRoleResult(p.id, { type: 'instigator', status: 'used', targetId: target.id });
          continue;
        }
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'instigator', status: 'blocked', reason: 'jail', targetId: target.id });
          continue;
        }
        p.instigatorUsed = true;
        this.pendingBonus[target.id] = (this.pendingBonus[target.id] || 0) + 2;
        setRoleResult(p.id, { type: 'instigator', status: 'incited', targetId: target.id, bonus: 2 });
        didAct.add(p.id);
      }

      /* 9. 광인 — 가짜 결과만, 세계 효과 0 */
      for (const p of players) {
        if (!p.alive || startRole[p.id] !== 'madman' || p.roleId !== 'madman') continue;
        const a = actionOf(p.id);
        const target = validTarget(p, a.target, 'any');
        if (!target) continue;
        if (jailed.has(p.id)) {
          setRoleResult(p.id, { type: 'madman', status: 'blocked', reason: 'jail' });
          continue;
        }
        const fakeRole = p.fakeRoleId || 'doctor';
        privateResults[p.id].roleResult = this._fakeMadmanResult(p, target, fakeRole);
      }

      // 함정 발동 결과 반영
      for (const [trapperId, caught] of trapCatches.entries()) {
        const pr = privateResults[trapperId];
        if (pr && pr.roleResult && pr.roleResult.type === 'trapper') {
          pr.roleResult.caught = Array.from(caught);
        }
      }

      // 사망 처리 및 역할 공개
      const deathIds = players.filter(p => deathMap.has(p.id)).map(p => p.id);
      const deaths = [];
      for (const id of deathIds) {
        const p = byId(id);
        const dm = deathMap.get(id);
        p.alive = false;
        p.deathNight = night;
        p.deathDay = null;
        p.deathReason = dm.reasons.join('+');
        const reveal = this._revealForDeath(p, { context: 'night', night });
        p.revealAtDeath = reveal;
        deaths.push({
          id: p.id, seat: p.seat, name: p.name,
          reasons: dm.reasons.slice(), roleReveal: reveal
        });
      }

      const publicDawn = {
        night,
        day: night,
        deaths,
        snitchReveals,
        explosions: explosions.map(e => ({ by: e.by, targetIds: e.targetIds.slice() })),
        peaceful: deaths.length === 0
      };

      const result = Object.assign({}, publicDawn, {
        savedAttacks: savedAttacks.map(s => ({ targetId: s.targetId, source: s.source, actors: s.actors.slice(), byDoctor: s.byDoctor, bySurvivor: s.bySurvivor })),
        privateResults,
        trapped: (() => {
          const out = [];
          for (const [actorId, b] of Object.entries(blockedActions)) if (b.role === 'trap') out.push({ actorId, houseId: null });
          return out;
        })(),
        actedIds: Array.from(didAct)
      });

      this.nightResult = result;
      this.actionsLog.push(clone(actions));
      this.phase = 'dawn';
      this.history.push({
        type: 'dawn', night, day: night,
        deaths: deaths.map(d => ({ id: d.id, seat: d.seat, name: d.name, reasons: d.reasons.slice(), roleReveal: clone(d.roleReveal) })),
        snitchReveals: clone(snitchReveals),
        explosions: clone(publicDawn.explosions)
      });

      const win = this._checkAndFinish('dawn');
      result.win = win;
      return result;
    }

    _fakeMadmanResult(p, target, fakeRole) {
      const base = { fake: true, status: 'fake' };
      if (fakeRole === 'doctor') {
        return Object.assign(base, {
          type: 'doctor', status: 'healed', targetId: target.id, saved: false,
          message: `${this.labelOf(target.id)}님의 상처를 돌보았습니다. 오늘 밤은 조용하네요.`
        });
      }
      if (fakeRole === 'cop') {
        return Object.assign(base, {
          type: 'cop', status: 'jailed', targetId: target.id,
          message: `${this.labelOf(target.id)}님을 밤새 감금했습니다.`
        });
      }
      if (fakeRole === 'watcher') {
        const count = Math.floor(this.rng() * 3); // 0, 1, 2
        return Object.assign(base, {
          type: 'watcher', status: 'watched', targetId: target.id, count,
          message: `${this.labelOf(target.id)}의 집에 어젯밤 ${count}명이 다녀갔습니다.`
        });
      }
      // investigator
      const pool = Roles.ALL_IDS.slice();
      const picked = shuffle(pool, this.rng).slice(0, 3);
      return Object.assign(base, {
        type: 'investigator', status: 'searched', targetId: target.id, candidates: picked,
        message: `${this.labelOf(target.id)}의 집을 수색했습니다.`
      });
    }

    _disguiseRoleFor(p) {
      let candidates = Roles.ALL_IDS.filter(id =>
        Roles.sideForRole(id, this.commonSides) === 'impostor' && this.initialRoster.includes(id)
      );
      if (!candidates.includes('cleaner')) candidates.push('cleaner');
      if (!candidates.includes('framer')) candidates.push('framer');
      let alt = candidates.filter(id => id !== p.roleId);
      if (!alt.length) alt = candidates;
      // 결정론적인 위장 역할
      const h = hashString(`${p.id}:${this.night}:${p.roleStolenRoleId || p.roleId || ''}`);
      return alt[h % alt.length];
    }

    _revealForDeath(p, opts = {}) {
      const context = opts.context || 'night';
      const activeNight = opts.night !== undefined ? opts.night : this.night;
      if (context === 'night' && p.cleanedNight === activeNight) {
        return { type: 'hidden', label: '？？？', hidden: true };
      }
      if (p.framedNight === activeNight) {
        const rid = this._disguiseRoleFor(p);
        return { type: 'disguised', roleId: rid, label: this.roleName(rid) };
      }
      if (!p.roleId) return { type: 'actual', roleId: null, label: '빈손' };
      return { type: 'actual', roleId: p.roleId, label: this.roleName(p.roleId) };
    }

    _publicReveal(reveal) {
      if (!reveal) return null;
      if (reveal.type === 'hidden') return { label: '？？？', hidden: true };
      if (reveal.type === 'disguised') return { label: reveal.label, roleId: reveal.roleId, hidden: false };
      return { label: reveal.label || '？？？', roleId: reveal.roleId === undefined ? null : reveal.roleId, hidden: false };
    }

    /* ---------- 낮 / 투표 ---------- */
    enterDay() {
      if (this.phase === 'over') return;
      this.phase = 'day';
      if (!this.day) this.day = this.night;
      this.history.push({ type: 'day_start', day: this.day });
      this.addChat(null, `${this.day}번째 낮이 밝았습니다. 광장에 모여 이야기를 나누세요.`, { kind: 'system' });
    }

    addChat(authorId, text, opts = {}) {
      const clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 240);
      if (!clean) return null;
      let author = null;
      if (authorId) {
        author = this.getPlayer(authorId);
        if (!author) return null;
      }
      const msg = {
        id: 'c' + (++this._chatSeq),
        day: this.day || this.night || 1,
        authorId: author ? author.id : null,
        authorName: author ? author.name : '마을 종탑',
        seat: author ? author.seat : null,
        text: clean,
        kind: opts.kind || (author ? 'human' : 'system')
      };
      this.chat.push(msg);
      return msg;
    }

    beginVote() {
      if (this.phase === 'over') return {};
      this.voteBonus = {};
      for (const [id, b] of Object.entries(this.pendingBonus || {})) {
        const p = this.getPlayer(id);
        if (p && p.alive && b > 0) this.voteBonus[id] = (this.voteBonus[id] || 0) + b;
      }
      this.pendingBonus = {};
      this.phase = 'vote';
      this.voteResult = null;
      this.history.push({ type: 'vote_start', day: this.day || this.night, voteBonus: clone(this.voteBonus) });
      return clone(this.voteBonus);
    }

    resolveVote(votesInput = {}) {
      if (this.phase !== 'vote') throw new Error('지금은 투표 시간이 아닙니다.');
      const votes = votesInput || {};
      const day = this.day || this.night;
      const alive = this.alivePlayers();
      const tally = {};
      for (const p of alive) tally[p.id] = this.voteBonus[p.id] || 0;

      const cast = [];
      const skipped = [];
      for (const p of alive) {
        const v = votes[p.id];
        if (v === undefined || v === null || v === '') continue;
        if (v === 'skip' || v === 'abstain') { skipped.push(p.id); continue; }
        const t = this.getPlayer(String(v));
        if (!t || !t.alive) continue;
        cast.push({ voterId: p.id, targetId: t.id });
        tally[t.id] = (tally[t.id] || 0) + 1;
      }

      let top = 0;
      for (const p of alive) top = Math.max(top, tally[p.id] || 0);
      const topIds = top > 0 ? alive.filter(p => (tally[p.id] || 0) === top).map(p => p.id) : [];
      let expelledId = null;
      let reason = 'no-votes';
      if (top === 0) reason = 'no-votes';
      else if (skipped.length >= top) reason = 'skip';
      else if (topIds.length > 1) reason = 'tie';
      else { expelledId = topIds[0]; reason = 'expelled'; }

      let expelled = null;
      if (expelledId) {
        const p = this.getPlayer(expelledId);
        p.alive = false;
        p.deathDay = day;
        p.deathNight = null;
        p.deathReason = 'voted';
        const reveal = this._revealForDeath(p, { context: 'voted', night: this.night, day });
        p.revealAtDeath = reveal;
        expelled = { id: p.id, seat: p.seat, name: p.name, roleReveal: reveal };
      }

      const result = {
        day,
        voteBonus: clone(this.voteBonus),
        votes: cast,
        skipped,
        skipCount: skipped.length,
        tally,
        top,
        topIds,
        expelled,
        reason
      };
      this.voteResult = result;
      this.phase = 'voteResult';
      this.voteLog.push(clone(result));
      this.history.push({
        type: 'vote_result', day,
        voteBonus: clone(result.voteBonus),
        votes: clone(cast),
        skipped: skipped.slice(),
        tally: clone(tally),
        expelled: expelled ? clone(expelled) : null,
        reason
      });
      const win = this._checkAndFinish('vote');
      result.win = win;
      return result;
    }

    /* ---------- 승리 조건 ---------- */
    evaluateWin() {
      const alive = this.alivePlayers();
      const byRole = id => alive.filter(p => p.roleId === id);
      const byTeam = t => alive.filter(p => p.team === t);
      const aliveImpostors = byTeam('impostor');
      const aliveCitizens = byTeam('citizen');
      const aliveSK = byRole('serialKiller');
      const aliveBombers = byRole('bomber');
      const aliveSurvivors = alive.filter(p => p.roleId === 'survivor');
      const aliveThieves = byRole('thief');
      const aliveRoleless = alive.filter(p => !p.roleId);
      const counts = {
        total: alive.length,
        citizen: aliveCitizens.length,
        impostor: aliveImpostors.length,
        serialKiller: aliveSK.length,
        bomber: aliveBombers.length,
        survivor: aliveSurvivors.length,
        thief: aliveThieves.length,
        roleless: aliveRoleless.length
      };

      const finish = (winner, primary, coWinners = [], reason = '') => {
        const primaryWinners = primary.map(p => p.id);
        const co = coWinners.filter(id => !primaryWinners.includes(id));
        return {
          winner,
          label: WIN_LABELS[winner] || '승리',
          primaryWinners,
          coWinners: co,
          winners: Array.from(new Set([...primaryWinners, ...co])),
          counts,
          reason
        };
      };

      if (!alive.length) return finish('none', [], [], '밤의 소용돌이 속에서 마을에는 아무도 남지 않았습니다.');

      // 1) 연쇄살인마: 혼자 남았을 때
      if (aliveSK.length === 1 && alive.length === 1) {
        return finish('serialKiller', aliveSK, [], '마을에 연쇄살인마 혼자 남았습니다.');
      }

      // 2) 폭파범: 폭발로 혼자 살아남거나, 시민·사기꾼·연쇄살인마 등 마지막 위협이 제거됐을 때
      //    (생존자·역할 잃은 사람·훔치기 전 도둑은 위협으로 보지 않는다)
      if (aliveBombers.length === 1) {
        const bomber = aliveBombers[0];
        const noThreat = alive.every(p => p.id === bomber.id || p.roleId === 'survivor' || p.roleId === 'thief' || !p.roleId);
        if (noThreat) {
          const co = alive.filter(p => p.roleId === 'survivor').map(p => p.id);
          return finish('bomber', [bomber], co, '폭파범 앞에 다른 위협이 남아 있지 않습니다.');
        }
      }

      // 3) 시민: 모든 사기꾼·연쇄살인마·폭파범 제거 (생존 시민이 최소 한 명)
      if (aliveImpostors.length === 0 && aliveSK.length === 0 && aliveBombers.length === 0 && aliveCitizens.length > 0) {
        const primary = this.players.filter(p => p.team === 'citizen');
        const co = alive.filter(p => p.roleId === 'survivor').map(p => p.id);
        return finish('citizen', primary, co, '마을을 위협하던 사기꾼과 살인마, 폭탄이 모두 사라졌습니다.');
      }

      // 4) 사기꾼: 생존 사기꾼 수가 다른 진영 이상이고, 위협 중립(연쇄살인마·폭파범)이 없을 때
      if (aliveImpostors.length > 0 && aliveSK.length === 0 && aliveBombers.length === 0) {
        const others = alive.length - aliveImpostors.length;
        if (aliveImpostors.length >= others) {
          const primary = this.players.filter(p => p.team === 'impostor');
          const co = alive.filter(p => p.roleId === 'survivor').map(p => p.id);
          return finish('impostor', primary, co, '생존한 사기꾼 수가 다른 진영과 같거나 많아졌습니다.');
        }
      }

      // 5) 남은 진영이 중립뿐일 때의 마무리
      if (aliveImpostors.length === 0 && aliveSK.length === 0 && aliveBombers.length === 0 && aliveCitizens.length === 0) {
        if (aliveSurvivors.length > 0) {
          return finish('survivor', aliveSurvivors, [], '생존자만 남아 끝까지 살아남았습니다.');
        }
        if (aliveThieves.length > 0) {
          const co = alive.filter(p => p.roleId === 'survivor').map(p => p.id);
          return finish('thief', aliveThieves, co, '도둑이 마을의 마지막 무소속으로 남았습니다.');
        }
        if (aliveRoleless.length > 0) {
          return finish('none', [], [], '역할을 잃은 사람들만 마을에 남았습니다.');
        }
      }
      return null;
    }

    _checkAndFinish(trigger) {
      if (this.winner) return this.winInfo;
      const win = this.evaluateWin();
      if (!win) return null;
      this.winInfo = Object.assign({}, win, { trigger, night: this.night, day: this.day, at: new Date().toISOString() });
      this.winner = win.winner;
      this.phase = 'over';
      this.history.push({ type: 'game_over', winner: win.winner, label: win.label, winners: win.winners.slice(), primaryWinners: win.primaryWinners.slice(), coWinners: win.coWinners.slice(), trigger, night: this.night, day: this.day });
      return this.winInfo;
    }

    /* ---------- 시야/직렬화 ---------- */
    getViewFor(viewerId) {
      const viewer = this.getPlayer(viewerId);
      const apparent = viewer ? this.apparentRoleId(viewer) : null;
      const you = viewer ? {
        id: viewer.id, seat: viewer.seat, name: viewer.name, alive: viewer.alive,
        roleId: apparent,
        roleName: apparent ? this.roleName(apparent) : '빈손',
        team: viewer.team,
        roleChangedFromThief: !!viewer.roleStolenFrom,
        roleStolenFrom: viewer.roleStolenFrom,
        roleStolenNight: viewer.roleStolenNight,
        roleStolenRoleId: viewer.roleStolenRoleId,
        isImpostor: viewer.team === 'impostor',
        flags: {
          survivorProtectsLeft: viewer.survivorProtectsLeft || 0,
          snitchUsed: !!viewer.snitchUsed,
          instigatorUsed: !!viewer.instigatorUsed,
          bombs: Array.isArray(viewer.bombs) ? viewer.bombs.filter(id => { const t = this.getPlayer(id); return t && t.alive; }) : [],
          detonated: !!viewer.detonated
        }
      } : null;

      const playersPublic = this.players.map(p => ({
        id: p.id, seat: p.seat, name: p.name, alive: p.alive, isYou: p.id === viewerId,
        deathNight: p.deathNight, deathDay: p.deathDay,
        deathCause: p.alive ? null : (String(p.deathReason || '').includes('bomb') ? 'bomb' : (p.deathReason === 'voted' ? 'voted' : 'night')),
        reveal: p.alive ? null : this._publicReveal(p.revealAtDeath)
      }));

      let lastDawn = null;
      if (this.nightResult && ['dawn', 'day', 'vote', 'voteResult', 'over'].includes(this.phase)) {
        lastDawn = {
          night: this.nightResult.night, day: this.nightResult.day,
          deaths: this.nightResult.deaths.map(d => ({
            id: d.id, seat: d.seat, name: d.name,
            cause: d.reasons.includes('bomb') ? 'bomb' : 'night',
            roleReveal: this._publicReveal(d.roleReveal)
          })),
          snitchReveals: (this.nightResult.snitchReveals || []).map(r => ({ actorId: r.actorId, targetId: r.targetId, roleId: r.roleId, label: r.label })),
          explosions: (this.nightResult.explosions || []).map(e => ({ by: e.by, targetIds: e.targetIds.slice() })),
          peaceful: this.nightResult.peaceful
        };
      }

      let privateResults = null;
      if (this.nightResult && ['dawn', 'day', 'vote', 'voteResult', 'over'].includes(this.phase)) {
        const pr = this.nightResult.privateResults[viewerId];
        privateResults = pr ? clone(pr) : { roleResult: null, notices: [] };
      }

      let voteResult = null;
      if (this.voteResult && ['voteResult', 'over'].includes(this.phase)) {
        voteResult = {
          day: this.voteResult.day,
          voteBonus: clone(this.voteResult.voteBonus),
          votes: clone(this.voteResult.votes),
          skipped: this.voteResult.skipped.slice(),
          skipCount: this.voteResult.skipCount,
          tally: clone(this.voteResult.tally),
          top: this.voteResult.top,
          topIds: this.voteResult.topIds.slice(),
          reason: this.voteResult.reason,
          expelled: this.voteResult.expelled ? {
            id: this.voteResult.expelled.id, seat: this.voteResult.expelled.seat, name: this.voteResult.expelled.name,
            roleReveal: this._publicReveal(this.voteResult.expelled.roleReveal)
          } : null
        };
      }

      const commonSides = {};
      for (const id of Roles.COMMON_IDS) commonSides[id] = this.commonSides[id];

      return {
        phase: this.phase,
        night: this.night,
        day: this.day,
        settings: { snitchReveal: this.settings.snitchReveal },
        commonSides,
        initialRoster: this.initialRoster.slice(),
        players: playersPublic,
        you,
        privateResults,
        lastDawn,
        chat: this.chat.map(m => Object.assign({}, m)),
        voteBonus: (this.phase === 'vote' || this.phase === 'voteResult' || this.phase === 'over') ? clone(this.voteBonus) : {},
        voteResult,
        win: this.winInfo ? {
          winner: this.winInfo.winner, label: this.winInfo.label,
          winners: this.winInfo.winners.slice(), primaryWinners: this.winInfo.primaryWinners.slice(),
          coWinners: this.winInfo.coWinners.slice(), reason: this.winInfo.reason,
          trigger: this.winInfo.trigger, night: this.winInfo.night, day: this.winInfo.day
        } : null
      };
    }

    getRecap() {
      const win = this.winInfo || { winners: [], primaryWinners: [], coWinners: [], winner: this.winner, label: WIN_LABELS[this.winner] || '', reason: '' };
      return {
        winner: this.winner,
        label: win.label || WIN_LABELS[this.winner] || '',
        reason: win.reason || '',
        winInfo: clone(win),
        night: this.night,
        day: this.day,
        settings: { snitchReveal: this.settings.snitchReveal },
        commonSides: clone(this.commonSides),
        initialRoster: this.initialRoster.slice(),
        players: this.players.map(p => ({
          id: p.id, seat: p.seat, name: p.name, aliveAtEnd: p.alive,
          roleId: p.roleId, roleName: p.roleId ? this.roleName(p.roleId) : '빈손',
          initialRoleId: p.initialRoleId, initialRoleName: this.roleName(p.initialRoleId),
          team: p.team, initialTeam: p.initialTeam,
          fakeRoleId: p.roleId === 'madman' ? p.fakeRoleId : null,
          fakeRoleName: p.roleId === 'madman' && p.fakeRoleId ? this.roleName(p.fakeRoleId) : null,
          roleStolenFrom: p.roleStolenFrom, roleStolenBy: p.roleStolenBy, roleStolenNight: p.roleStolenNight,
          roleStolenRoleId: p.roleStolenRoleId,
          bombs: p.bombs.slice(), detonated: p.detonated,
          survivorProtectsLeft: p.survivorProtectsLeft,
          snitchUsed: p.snitchUsed, instigatorUsed: p.instigatorUsed,
          deathNight: p.deathNight, deathDay: p.deathDay, deathReason: p.deathReason,
          revealAtDeath: p.revealAtDeath ? clone(p.revealAtDeath) : null,
          framedNight: p.framedNight || null, framedBy: p.framedBy || null,
          cleanedNight: p.cleanedNight || null, cleanedBy: p.cleanedBy || null,
          win: win.winners.includes(p.id),
          primaryWin: win.primaryWinners.includes(p.id),
          coWin: win.coWinners.includes(p.id)
        })),
        history: clone(this.history),
        chat: this.chat.map(m => Object.assign({}, m))
      };
    }

    getPayloadFor(viewerId) {
      return {
        view: this.getViewFor(viewerId),
        recap: this.phase === 'over' ? this.getRecap() : null
      };
    }
  }

  return {
    Engine, WIN_LABELS, mulberry32, hashString, shuffle, clone
  };
});
