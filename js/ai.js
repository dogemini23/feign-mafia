/* 페인(Feign) · 마을 주민 AI
 * - 밤 행동 선택, 낮 토론(정보 공유·블러핑), 투표, 결말 자동 진행
 * 브라우저 전역(FeignAI)과 Node require 모두 지원.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./roles.js'), require('./engine.js'));
  else root.FeignAI = factory(root.FeignRoles, root.FeignEngine);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Roles, EngineModule) {
  'use strict';
  const { hashString } = EngineModule;

  function rnd() { return Math.random(); }
  function pick(arr) { return arr.length ? arr[Math.floor(rnd() * arr.length)] : null; }
  function shuffleLocal(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function ensureAI(engine) {
    if (!engine.ai) {
      engine.ai = {
        claims: {},
        investigated: {},
        claimedExplained: {},
        lastAccusation: null,
        discussionDay: null,
        spoke: {}
      };
    }
    return engine.ai;
  }

  function sideOfRole(engine, roleId) {
    if (!roleId) return 'roleless';
    return Roles.sideForRole(roleId, engine.commonSides);
  }

  function label(engine, id) {
    return engine.labelOf ? engine.labelOf(id) : (engine.nameOf(id));
  }

  function roleName(id) { return Roles.getRole(id) ? Roles.getRole(id).name : '빈손'; }

  /* 한국어 조사 맞춤법 (받침 유무) */
  function hasBatchim(word) {
    const s = String(word || '');
    const ch = s.charCodeAt(s.length - 1);
    return ch >= 0xAC00 && ch <= 0xD7A3 && ((ch - 0xAC00) % 28) !== 0;
  }
  function josa(word, withBatchim, withoutBatchim) {
    const s = String(word || '');
    const ch = s.charCodeAt(s.length - 1);
    if (ch >= 0xAC00 && ch <= 0xD7A3) return s + (hasBatchim(s) ? withBatchim : withoutBatchim);
    return s + withoutBatchim;
  }
  const eul = w => josa(w, '을', '를');
  const iGa = w => josa(w, '이', '가');
  const eun = w => josa(w, '은', '는');
  const ieot = w => josa(w, '이었어요', '였어요');

  /* 봇이 공개적으로 주장하는 직업. 사기꾼·중립은 시민 역할로 블러핑한다. */
  function ensureClaim(engine, ai, p) {
    if (ai.claims[p.id] !== undefined) return ai.claims[p.id];
    const apparent = p.roleId === 'madman' ? p.fakeRoleId : p.roleId;
    let claim = null;
    if (p.roleId === 'survivor') claim = 'survivor';
    else if (p.team === 'citizen' && ['doctor', 'cop', 'watcher', 'investigator', 'trapper', 'snitch', 'instigator'].includes(apparent)) claim = apparent;
    else if (p.team === 'citizen' && p.roleId === 'madman') claim = p.fakeRoleId;
    else if (p.roleId === 'thief') claim = 'citizen';
    else if (!p.roleId) claim = null;
    else {
      // 사기꾼 진영/중립 살인마 등은 그럴듯한 시민 직업을 주장
      const pool = ['watcher', 'investigator', 'doctor', 'cop', 'snitch'].filter(id => engine.initialRoster.includes(id) && sideOfRole(engine, id) === 'citizen');
      const fallback = ['doctor', 'cop', 'watcher', 'investigator'];
      const choices = pool.length ? pool : fallback;
      claim = choices[hashString(`${engine.seed}:${p.id}:claim`) % choices.length];
    }
    ai.claims[p.id] = claim;
    return claim;
  }

  function claimText(engine, claimId) {
    if (!claimId) return '평범한 시민';
    if (claimId === 'citizen') return '평범한 시민';
    if (claimId === 'survivor') return '생존자';
    return roleName(claimId);
  }

  /* ---------- 밤 행동 ---------- */
  function fillNightActions(engine, existingActions = {}, humanIds = []) {
    const ai = ensureAI(engine);
    const actions = JSON.parse(JSON.stringify(existingActions || {}));
    const humanSet = new Set(humanIds || []);
    const alive = engine.alivePlayers();
    if (!alive.length) return actions;

    const otherAlive = p => alive.filter(q => q.id !== p.id);
    const avoidRepeat = (p, key, list) => {
      if (!ai[key]) ai[key] = {};
      const used = ai[key][p.id] || [];
      const fresh = list.filter(q => !used.includes(q.id));
      const chosen = pick(fresh.length ? fresh : list);
      if (chosen) { used.push(chosen.id); ai[key][p.id] = used; }
      return chosen;
    };
    const roleOf = p => (p.roleId === 'madman' ? p.fakeRoleId : p.roleId);

    // 사기꾼 공동 습격 대상 결정 — 인간 사기꾼이 이미 지목했다면 그 대상을 따른다.
    const humanImps = alive.filter(p => humanSet.has(p.id) && p.roleId && p.team === 'impostor');
    let humanKill = null;
    for (const h of humanImps) {
      const a = actions[h.id];
      if (a && a.kill) {
        const t = engine.getPlayer(a.kill);
        if (t && t.alive && t.id !== h.id) { humanKill = t.id; break; }
      }
    }
    const aiImps = alive.filter(p => !humanSet.has(p.id) && p.roleId && p.team === 'impostor');
    let factionKillTarget = humanKill;
    if (!factionKillTarget && aiImps.length) {
      const leader = aiImps.slice().sort((a, b) => a.seat - b.seat)[0];
      const enemies = alive.filter(q => q.team !== 'impostor' && q.id !== leader.id);
      const pool = enemies.length ? enemies : otherAlive(leader);
      // 강력한 정보 역할을 주장한 사람을 우선 노린다.
      const scored = pool.map(q => {
        let s = rnd() * 1.2;
        const claim = ai.claims[q.id];
        if (claim && ['cop', 'watcher', 'investigator', 'snitch', 'doctor', 'trapper'].includes(claim)) s += 1.0;
        if (claim === 'survivor') s -= 0.4;
        return { id: q.id, s };
      }).sort((a, b) => b.s - a.s);
      factionKillTarget = scored.length ? scored[0].id : null;
    }

    for (const p of alive) {
      if (humanSet.has(p.id)) continue; // 인간 행동은 절대 덮어쓰지 않는다.
      const a = actions[p.id] || {};
      const role = p.roleId;
      const apparent = roleOf(p);
      const others = otherAlive(p);

      // 사기꾼 진영 공동 습격 표
      if (p.team === 'impostor' && p.roleId && factionKillTarget) {
        const t = engine.getPlayer(factionKillTarget);
        if (t && t.alive && t.id !== p.id) a.kill = factionKillTarget;
      }

      if (!role) { actions[p.id] = a; continue; }

      switch (apparent) {
        case 'doctor': {
          let target;
          if (rnd() < 0.28) target = p;
          else {
            const claimed = alive.filter(q => ai.claims[q.id] && ['cop', 'watcher', 'investigator', 'snitch'].includes(ai.claims[q.id]));
            target = rnd() < 0.55 && claimed.length ? pick(claimed) : pick(alive);
          }
          a.target = target.id;
          break;
        }
        case 'cop': {
          const t = avoidRepeat(p, 'copTargets', others);
          if (t) a.target = t.id;
          break;
        }
        case 'watcher': {
          const t = pick(others);
          if (t) a.target = t.id;
          break;
        }
        case 'investigator': {
          if (!ai.investigated[p.id]) ai.investigated[p.id] = [];
          const fresh = others.filter(q => !ai.investigated[p.id].includes(q.id) && q.roleId);
          const t = pick(fresh.length ? fresh : others);
          if (t) { a.target = t.id; ai.investigated[p.id].push(t.id); }
          break;
        }
        case 'trapper': {
          const t = avoidRepeat(p, 'trapTargets', others);
          if (t) a.target = t.id;
          break;
        }
        case 'snitch': {
          if (!p.snitchUsed && others.length && (engine.night >= 2 || rnd() < 0.55)) {
            const t = pick(others);
            if (t) a.target = t.id;
          }
          break;
        }
        case 'instigator': {
          if (!p.instigatorUsed && others.length && (engine.night >= 2 || rnd() < 0.6)) {
            const enemies = p.team === 'impostor' ? others.filter(q => q.team !== 'impostor') : others;
            const t = pick(enemies.length ? enemies : others);
            if (t) a.target = t.id;
          }
          break;
        }
        case 'thief': {
          const targets = others.filter(q => q.roleId);
          const t = pick(targets.length ? targets : others);
          if (t) a.target = t.id;
          break;
        }
        case 'cleaner': {
          // 가능하면 같은 밤 사기꾼이 노리는 대상을 청소한다.
          let t = factionKillTarget ? engine.getPlayer(factionKillTarget) : null;
          if (!t || t.id === p.id || !t.alive) t = pick(others);
          if (t) a.target = t.id;
          break;
        }
        case 'framer': {
          let candidates = others.filter(q => q.team !== 'impostor' && q.id !== factionKillTarget);
          if (!candidates.length) candidates = others.filter(q => q.team !== 'impostor');
          if (!candidates.length) candidates = others;
          const t = pick(candidates);
          if (t) a.target = t.id;
          break;
        }
        case 'serialKiller': {
          // 정보 역할을 주장한 사람을 조금 더 노린다.
          const scored = others.map(q => ({ id: q.id, s: rnd() + (ai.claims[q.id] && ['cop', 'snitch', 'investigator', 'watcher'].includes(ai.claims[q.id]) ? 1.2 : 0) }));
          scored.sort((x, y) => y.s - x.s);
          if (scored.length) a.target = scored[0].id;
          break;
        }
        case 'bomber': {
          if (p.detonated) { actions[p.id] = a; continue; }
          const bombedAlive = (p.bombs || []).filter(id => { const t = engine.getPlayer(id); return t && t.alive; });
          const othersNotBombed = others.filter(q => !(p.bombs || []).includes(q.id));
          const aliveCount = alive.length;
          const shouldDetonate = bombedAlive.length > 0 && (bombedAlive.length >= 3 || aliveCount <= 4 || engine.night >= 3 || othersNotBombed.length === 0);
          if (shouldDetonate) { a.subtype = 'detonate'; delete a.target; }
          else if (othersNotBombed.length) { a.subtype = 'plant'; a.target = pick(othersNotBombed).id; }
          else if (bombedAlive.length) { a.subtype = 'detonate'; delete a.target; }
          break;
        }
        case 'survivor': {
          if (p.survivorProtectsLeft > 0 && rnd() < 0.9) { a.subtype = 'protect'; a.target = p.id; }
          else { a.subtype = 'skip'; delete a.target; }
          break;
        }
        case 'madman': {
          const t = pick(others);
          if (t) a.target = t.id;
          break;
        }
        default:
          break;
      }
      actions[p.id] = a;
    }
    return actions;
  }

  /* ---------- 낮 토론 ---------- */
  function infoSentence(engine, ai, p) {
    const pr = engine.nightResult && engine.nightResult.privateResults ? engine.nightResult.privateResults[p.id] : null;
    const rr = pr && pr.roleResult;
    const apparent = p.roleId === 'madman' ? p.fakeRoleId : p.roleId;
    ensureClaim(engine, ai, p);

    if (rr) {
      switch (rr.type) {
        case 'cop':
          if (rr.status === 'jailed') return `어젯밤 ${eul(label(engine, rr.targetId))} 감금했어요. 그 사람은 밤새 집 밖으로 나오지 못했을 거예요.`;
          if (rr.status === 'blocked') return rr.reason === 'jail' ? '어젯밤에는 제가 감금당해서 아무것도 하지 못했어요.' : '감금하러 갔다가 함정에 걸리고 말았어요.';
          return null;
        case 'watcher':
          if (rr.status === 'watched') return `어젯밤 ${label(engine, rr.targetId)}의 집에 ${rr.count}명이 다녀갔어요.`;
          if (rr.status === 'blocked') return '살펴보러 갔다가 덫에 걸렸어요. 아무것도 보지 못했어요.';
          return null;
        case 'investigator':
          if (rr.status === 'searched' && rr.candidates && rr.candidates.length) {
            const names = rr.candidates.map(roleName).join(', ');
            return `어젯밤 ${eul(label(engine, rr.targetId))} 수색했어요. 역할 후보는 ${names} 중 하나였어요.`;
          }
          if (rr.status === 'roleless') return `어젯밤 ${label(engine, rr.targetId)}의 집은 텅 비어 있었어요. 역할의 흔적이 없었어요.`;
          if (rr.status === 'blocked') return '수색하러 갔다가 함정에 걸렸어요.';
          return null;
        case 'snitch':
          if (rr.status === 'revealed') return `밀고자로 ${label(engine, rr.targetId)}의 실제 역할을 확인했어요. ${ieot(roleName(rr.roleId))}.`;
          if (rr.status === 'roleless') return `밀고자로 확인해 보니 ${eun(label(engine, rr.targetId))} 이미 역할이 없는 사람이었어요.`;
          if (rr.status === 'blocked') return '밀고하러 갔다가 함정에 걸렸어요.';
          return null;
        case 'doctor':
          if (rr.status === 'healed') return rr.saved ? `어젯밤 ${eul(label(engine, rr.targetId))} 치료했어요. 누군가 노렸던 것 같아요.` : `어젯밤 ${label(engine, rr.targetId)}의 상처를 돌봤어요.`;
          if (rr.status === 'blocked') return '치료하러 갔다가 함정에 걸렸어요.';
          return null;
        case 'trapper':
          if (rr.status === 'placed') {
            if (rr.caught && rr.caught.length) return `어젯밤 ${label(engine, rr.targetId)} 집 앞 덫에 ${rr.caught.length}명이 걸렸어요.`;
            return `어젯밤 ${label(engine, rr.targetId)} 집 앞에 덫을 설치해 뒀어요.`;
          }
          if (rr.status === 'blocked') return '덫을 놓으려 했는데 경찰에게 붙잡혔어요.';
          return null;
        case 'instigator':
          if (rr.status === 'incited') return `어젯밤 ${label(engine, rr.targetId)}에게 선동을 걸었어요. 오늘 투표에서 기본 2표가 붙어요.`;
          if (rr.status === 'blocked') return '선동을 시도했는데 경찰에게 붙잡혔어요.';
          return null;
        case 'survivor':
          if (rr.status === 'protected') return rr.saved ? '어젯밤 누군가 저를 노렸지만 간신히 목숨을 건졌어요. 전 생존자예요.' : '전 생존자예요. 아무 편도 아니고 그냥 살아남고 싶어요.';
          if (rr.status === 'no-charges') return '이제 몸을 숨길 힘도 얼마 없네요. 전 생존자예요.';
          return null;
        case 'serialKiller':
          return `${label(engine, rr.targetId)}… 어젯밤에는 마을이 조용했네요.`;
        case 'bomber':
          if (rr.status === 'planted') return '어젯밤 마을 한쪽에서 이상한 소리를 들었어요. 누군가 무언가를 옮기던데요.';
          if (rr.status === 'detonated') return '아까 그 굉음… 대체 무슨 일이 일어난 걸까요?';
          return '마을 공기가 부산하네요. 누가 거짓말을 하고 있는지 잘 살펴봐야겠어요.';
        case 'thief':
          if (rr.status === 'stolen') return '어젯밤 누군가의 물건이 사라졌다는 소문이 있던데요.';
          return null;
        default:
          break;
      }
    }

    // 정보 결과가 없을 때의 블러핑/일반 발언
    if (p.team === 'impostor' || ['serialKiller', 'bomber'].includes(p.roleId) || p.roleId === 'thief') {
      const claim = ai.claims[p.id];
      const enemies = engine.alivePlayers().filter(q => q.id !== p.id && q.team !== p.team);
      const target = pick(enemies.length ? enemies : engine.alivePlayers().filter(q => q.id !== p.id));
      if (!target) return null;
      if (claim === 'watcher') return `어젯밤 ${label(engine, target.id)}의 집에 ${1 + Math.floor(rnd() * 2)}명이 다녀갔다고 들었어요.`;
      if (claim === 'investigator') {
        const pool = shuffleLocal(Roles.ALL_IDS.filter(id => sideOfRole(engine, id) !== 'impostor')).slice(0, 3);
        return `어젯밤 ${eul(label(engine, target.id))} 조사했는데 후보는 ${pool.map(roleName).join(', ')} 중 하나였어요.`;
      }
      if (claim === 'cop') return `어젯밤 ${eul(label(engine, target.id))} 감금해 뒀어요.`;
      if (claim === 'doctor') return `어젯밤 ${eul(label(engine, target.id))} 치료했어요.`;
      return `${iGa(label(engine, target.id))} 조금 수상한 기색이었어요. 오늘 잘 지켜봐야겠어요.`;
    }

    if (p.roleId === 'survivor') return '전 생존자예요. 아무 편도 아니에요. 서로 너무 몰아붙이지 않았으면 좋겠어요.';
    if (p.roleId === 'thief') return '저는 평범한 시민이에요. 어젯밤에는 아무 일도 없었어요.';
    if (!p.roleId) return '어젯밤에 무슨 일이 있었는지… 기억이 가물가물하네요.';
    const claim = ai.claims[p.id];
    if (claim && claim !== 'citizen' && claim !== 'survivor') return `저는 ${claimText(engine, claim)}예요. 아직은 별다른 정보가 없어요.`;
    return '아직 확실한 정보는 없어요. 각자 어젯밤에 있었던 일부터 말해 보죠.';
  }

  function generateDayDiscussion(engine, options = {}) {
    const humanSet = new Set(options.humanIds || (options.humanId ? [options.humanId] : []));
    const ai = ensureAI(engine);
    const dayKey = `${engine.day || engine.night}:${engine.night}`;
    if (ai.discussionDay === dayKey) return [];
    ai.discussionDay = dayKey;

    const alive = engine.alivePlayers();
    const bots = alive.filter(p => !humanSet.has(p.id));
    if (!bots.length) return [];
    for (const b of bots) ensureClaim(engine, ai, b);

    const day = engine.day || engine.night;
    const speakers = [];
    const infoCandidates = bots.filter(p => {
      const rr = engine.nightResult && engine.nightResult.privateResults[p.id] && engine.nightResult.privateResults[p.id].roleResult;
      return !!rr;
    });
    // 정보를 가진 봇 최대 2명 + 가벼운 발언 1~2명
    for (const b of shuffleLocal(infoCandidates).slice(0, 2)) speakers.push(b);
    const others = shuffleLocal(bots.filter(b => !speakers.includes(b)));
    const extraCount = Math.max(1, Math.min(2, bots.length - speakers.length));
    for (const b of others.slice(0, extraCount)) speakers.push(b);
    if (!speakers.length && bots.length) speakers.push(bots[0]);

    const out = [];
    for (const p of speakers) {
      let text = infoSentence(engine, ai, p);
      if (!text) continue;
      // 가끔 한 명이 용의자를 지목하는 한마디를 덧붙인다.
      if (speakers.indexOf(p) === speakers.length - 1 && rnd() < 0.55) {
        const targets = alive.filter(q => q.id !== p.id);
        if (targets.length) {
          const t = pick(targets);
          text += ` ${iGa(label(engine, t.id))} 조금 걸리네요.`;
        }
      }
      const msg = engine.addChat(p.id, text, { kind: 'bot' });
      if (msg) out.push(msg);
    }
    return out;
  }

  function handleHumanMessage(engine, authorId, text, options = {}) {
    const humanSet = new Set(options.humanIds || (options.humanId ? [options.humanId] : []));
    const ai = ensureAI(engine);
    const alive = engine.alivePlayers();
    const bots = alive.filter(p => !humanSet.has(p.id) && p.id !== authorId);
    if (!bots.length) return null;

    const clean = String(text || '');
    let accused = null;
    const m = clean.match(/(\d+)\s*번/);
    if (m) {
      const seat = parseInt(m[1], 10);
      const t = engine.bySeat(seat);
      if (t && t.alive && t.id !== authorId) accused = t;
    }
    if (accused) ai.lastAccusation = { day: engine.day || engine.night, by: authorId, targetId: accused.id, text: clean };

    let speaker;
    if (accused && !humanSet.has(accused.id) && rnd() < 0.55) speaker = accused;
    else speaker = pick(bots);
    if (!speaker) return null;
    ensureClaim(engine, ai, speaker);

    let reply;
    const claim = ai.claims[speaker.id];
    if (clean.includes('직업') || clean.includes('공개') || clean.includes('밝혀')) {
      reply = speaker.id === (accused && accused.id)
        ? `저는 ${claimText(engine, claim)}예요. 근거 없이 몰아가지 말아 주세요.`
        : `그럼 제가 먼저 말하죠. 저는 ${claimText(engine, claim)}예요.`;
    } else if (accused && speaker.id === accused.id) {
      reply = `${label(engine, authorId)}님, 저는 ${claimText(engine, claim)}예요. 그런 지적은 억울하네요.`;
    } else if (accused) {
      reply = rnd() < 0.5
        ? `저도 ${iGa(label(engine, accused.id))} 조금 걸려요.`
        : `${label(engine, accused.id)}의 변명을 먼저 들어 보는 게 좋겠어요.`;
    } else if (clean.includes('건너뛰') || clean.includes('투표')) {
      reply = '투표는 충분히 이야기한 뒤에 하는 게 좋겠어요.';
    } else if (clean.includes('밤') || clean.includes('정보') || clean.includes('조사') || clean.includes('감금')) {
      reply = '혹시 어젯밤에 본 게 있다면 더 자세히 말해 줄 수 있나요?';
    } else {
      reply = pick([
        '맞는 말이에요. 하지만 근거를 조금 더 들어 봐야겠어요.',
        '조심스럽게 말하자면, 누군가의 주장을 곧이곧대로 믿기는 어렵네요.',
        '좋아요. 그 이야기를 참고해서 오늘 투표를 정하죠.',
        '조금 더 지켜보죠. 성급히 몰아가면 사기꾼이 좋아할 테니까요.'
      ]);
    }
    return engine.addChat(speaker.id, reply, { kind: 'bot' });
  }

  /* ---------- 투표 ---------- */
  function computePublicHeat(engine, ai) {
    const heat = {};
    const known = new Set();
    if (engine.nightResult && engine.settings.snitchReveal === 'public') {
      for (const r of engine.nightResult.snitchReveals || []) {
        if (r.roleId && sideOfRole(engine, r.roleId) === 'impostor') known.add(r.targetId);
      }
    }
    const day = engine.day || engine.night;
    for (const p of engine.alivePlayers()) {
      const h = hashString(`heat:${engine.seed}:${day}:${p.id}`) / 4294967296;
      let s = h * 2.2;
      if (known.has(p.id)) s += 7;
      if (ai.lastAccusation && ai.lastAccusation.day === day && ai.lastAccusation.targetId === p.id) s += 1.4;
      const claim = ai.claims[p.id];
      if (claim && ['cop', 'watcher', 'investigator', 'snitch', 'doctor'].includes(claim)) s += 0.45;
      if (claim === 'survivor') s -= 0.5;
      heat[p.id] = s;
    }
    return { heat, known };
  }

  function chooseVotes(engine, humanIds = []) {
    const ai = ensureAI(engine);
    const humanSet = new Set(humanIds || []);
    const votes = {};
    const alive = engine.alivePlayers();
    const bots = alive.filter(p => !humanSet.has(p.id));
    if (!bots.length) return votes;
    for (const b of bots) ensureClaim(engine, ai, b);

    const { heat, known } = computePublicHeat(engine, ai);
    const teamOf = p => p.team;

    // 사기꾼 팀: 팀원이 아닌 사람 중 표를 몰아준다.
    const aiImps = bots.filter(p => p.roleId && teamOf(p) === 'impostor');
    let impTarget = null;
    if (aiImps.length) {
      const enemies = alive.filter(q => teamOf(q) !== 'impostor');
      if (enemies.length) {
        const scored = enemies.map(q => {
          let s = heat[q.id] * 0.5 + rnd() * 0.9;
          const claim = ai.claims[q.id];
          if (claim && ['cop', 'watcher', 'investigator', 'snitch', 'doctor', 'trapper'].includes(claim)) s += 2.4;
          if (known.has(q.id)) s -= 2; // 이미 드러난 동료는 굳이 밀지 않는다
          return { id: q.id, s };
        }).sort((a, b) => b.s - a.s);
        impTarget = scored[0].id;
      }
    }

    for (const p of bots) {
      if (!p.roleId) { votes[p.id] = 'skip'; continue; }
      const candidates = alive.filter(q => q.id !== p.id);
      if (!candidates.length) { votes[p.id] = 'skip'; continue; }

      if (teamOf(p) === 'impostor') {
        if (impTarget) votes[p.id] = impTarget;
        else votes[p.id] = 'skip';
        continue;
      }

      // 중립 살인마·폭파범·도둑(훔치기 전)은 표를 흐리거나 무작위로 던진다.
      if (['serialKiller', 'bomber'].includes(p.roleId) || p.roleId === 'thief') {
        if (rnd() < 0.12) { votes[p.id] = 'skip'; continue; }
        const scored = candidates.map(q => ({ id: q.id, s: heat[q.id] + rnd() * 2.2 })).sort((a, b) => b.s - a.s);
        votes[p.id] = scored[0].id;
        continue;
      }

      // 생존자는 눈에 띄지 않게 다수 의견에 편승하거나 기권한다.
      if (p.roleId === 'survivor') {
        if (rnd() < 0.22) { votes[p.id] = 'skip'; continue; }
        const scored = candidates.map(q => ({ id: q.id, s: heat[q.id] + rnd() * 1.1 })).sort((a, b) => b.s - a.s);
        votes[p.id] = scored[0].id;
        continue;
      }

      // 시민 진영(광인 포함): 알려진 정보 + 공개 열기 + 카운터 주장
      const myApparent = p.roleId === 'madman' ? p.fakeRoleId : p.roleId;
      const scored = candidates.map(q => {
        let s = heat[q.id] + rnd() * 0.9;
        // AI 주민의 '직감': 실제 사기꾼 진영 쪽에 아주 약한 가중치를 준다. (정보·카운터 주장·공개 열기가 우선)
        if (q.team === 'impostor') s += 0.8;
        if (q.team === 'serialKiller' || q.team === 'bomber') s += 0.2;
        if (known.has(q.id)) s += 5;
        // 내가 밀고자라서 실제 역할을 확인했다면
        const myRoleResult = engine.nightResult && engine.nightResult.privateResults[p.id] && engine.nightResult.privateResults[p.id].roleResult;
        if (myRoleResult && myRoleResult.type === 'snitch' && myRoleResult.status === 'revealed' && myRoleResult.targetId === q.id) {
          if (myRoleResult.roleId && sideOfRole(engine, myRoleResult.roleId) === 'impostor') s += 8;
          else s -= 3;
        }
        // 내 진짜(또는 광인이 믿는) 직업을 다른 사람이 주장하면 카운터 주장으로 의심
        const qClaim = ai.claims[q.id];
        if (qClaim && myApparent && qClaim === myApparent && !['madman'].includes(p.roleId) && p.team === 'citizen') s += 4.2;
        // 밀고자·조사관 결과로 무죄에 가까우면 약간 신뢰
        if (myRoleResult && myRoleResult.targetId === q.id) {
          if (myRoleResult.type === 'investigator' && myRoleResult.candidates && myRoleResult.candidates.length === 1) s -= 0.5;
          if (myRoleResult.type === 'snitch' && myRoleResult.status === 'revealed' && myRoleResult.roleId && sideOfRole(engine, myRoleResult.roleId) === 'citizen') s -= 3.5;
        }
        return { id: q.id, s };
      }).sort((a, b) => b.s - a.s);
      if (rnd() < 0.06) votes[p.id] = 'skip';
      else votes[p.id] = scored[0].id;
    }
    return votes;
  }

  /* ---------- 결말까지 자동 진행 (사망 후 '결말 보기' / 테스트용) ---------- */
  function simulateToEnd(engine, options = {}) {
    const humanIds = options.humanIds || (options.humanId ? [options.humanId] : []);
    let guard = 0;
    while (!engine.winner && guard++ < 80) {
      if (engine.phase === 'night') {
        const actions = fillNightActions(engine, {}, humanIds);
        engine.resolveNight(actions);
      } else if (engine.phase === 'dawn') {
        engine.enterDay();
        generateDayDiscussion(engine, { humanIds });
      } else if (engine.phase === 'day') {
        engine.beginVote();
        const votes = chooseVotes(engine, humanIds);
        engine.resolveVote(votes);
      } else if (engine.phase === 'voteResult' || engine.phase === 'vote') {
        if (engine.phase === 'voteResult') engine.beginNight();
        else {
          const votes = chooseVotes(engine, humanIds);
          engine.resolveVote(votes);
        }
      } else {
        break;
      }
    }
    return engine;
  }

  return {
    fillNightActions, generateDayDiscussion, handleHumanMessage, chooseVotes, simulateToEnd,
    ensureAI, ensureClaim
  };
});
