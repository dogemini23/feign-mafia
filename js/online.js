/* 페인(Feign) · 온라인 P2P 로비 (PeerJS lazy-load)
 * 중요: 이 파일을 로드하는 것만으로는 외부 네트워크 요청이 전혀 일어나지 않는다.
 * 사용자가 '방 만들기' 또는 '코드로 참가'를 눌러 createHost()/join()을 호출할 때만
 * PeerJS 스크립트를 동적으로 불러온다. (오프라인/자동 검증 콘솔 에러 0건 격리)
 *
 * 호스트가 authoritative Engine을 소유하고, 각 참가자에게 getViewFor(playerId)로
 * 정제된 시야만 보낸다. 부족한 인원은 UI에서 AI 봇으로 채운다.
 */
(function (root) {
  'use strict';

  const PEER_VERSION = '1.5.4';
  const PEER_SRC = `https://unpkg.com/peerjs@${PEER_VERSION}/dist/peerjs.min.js`;
  const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const PREFIX = 'feign-mafia-v1-';
  let peerLoadPromise = null;

  function loadPeer() {
    if (root.Peer) return Promise.resolve(root.Peer);
    if (peerLoadPromise) return peerLoadPromise;
    peerLoadPromise = new Promise((resolve, reject) => {
      const s = root.document.createElement('script');
      s.src = PEER_SRC;
      s.async = true;
      s.dataset.feignOnline = 'peerjs';
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        try { s.remove(); } catch (e) {}
        peerLoadPromise = null;
        reject(new Error('온라인 모듈을 불러오는 데 시간이 너무 오래 걸립니다. 인터넷 연결을 확인해 주세요.'));
      }, 12000);
      s.onload = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (root.Peer) resolve(root.Peer);
        else { peerLoadPromise = null; reject(new Error('온라인 모듈을 초기화하지 못했습니다.')); }
      };
      s.onerror = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { s.remove(); } catch (e) {}
        peerLoadPromise = null;
        reject(new Error('온라인 모듈을 불러오지 못했습니다. 오프라인에서는 혼자 하기를 이용해 주세요.'));
      };
      (root.document.head || root.document.body || root.document.documentElement).appendChild(s);
    });
    return peerLoadPromise;
  }

  function generateCode() {
    let out = '';
    for (let i = 0; i < 4; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    return out;
  }

  function normalizeCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  }

  function peerIdFor(code) {
    return PREFIX + normalizeCode(code);
  }

  function buildInviteUrl(code) {
    const base = (root.location && root.location.origin && root.location.origin !== 'null')
      ? root.location.origin + root.location.pathname
      : (root.location ? root.location.href.split('?')[0].split('#')[0] : '');
    return `${base}?room=${normalizeCode(code)}`;
  }

  function cleanName(name, fallback) {
    const s = String(name || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 16);
    return s || fallback;
  }

  function friendlyError(err) {
    const type = err && (err.type || err.message) ? (err.type || err.message) : '';
    if (String(type).includes('unavailable-id')) return new Error('이미 사용 중인 방 코드입니다. 잠시 뒤 다시 시도해 주세요.');
    if (String(type).includes('peer-unavailable')) return new Error('그 코드의 방을 찾을 수 없습니다. 코드를 확인해 주세요.');
    if (String(type).includes('network') || String(type).includes('server')) return new Error('온라인 중계 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
    if (String(type).includes('browser-incompatible')) return new Error('이 브라우저에서는 P2P 연결을 지원하지 않습니다.');
    return err instanceof Error ? err : new Error('온라인 연결에 실패했습니다.');
  }

  /* ---------------- 호스트 ---------------- */
  function createHost(roomCode, hostName, callbacks = {}) {
    const code = normalizeCode(roomCode) || generateCode();
    return loadPeer().then(Peer => new Promise((resolve, reject) => {
      let settled = false;
      const peer = new Peer(peerIdFor(code), { debug: 0 });
      const guests = new Map(); // guestId -> {guestId, name, peerId, conn}
      let seq = 0;
      let allowJoin = true;
      let destroyed = false;

      const transport = {
        role: 'host',
        code,
        hostName: cleanName(hostName, '여관 주인'),
        peerId: peerIdFor(code),
        getGuests() { return Array.from(guests.values()).map(g => ({ guestId: g.guestId, name: g.name, peerId: g.peerId })); },
        guestCount() { return guests.size; },
        setAllowJoin(flag) { allowJoin = !!flag; },
        broadcast(type, payload) {
          const msg = Object.assign({ type }, payload || {});
          for (const g of guests.values()) send(g.conn, msg);
        },
        sendTo(guestId, type, payload) {
          const g = guests.get(guestId);
          if (g) send(g.conn, Object.assign({ type }, payload || {}));
        },
        kick(guestId, reason) {
          const g = guests.get(guestId);
          if (!g) return;
          send(g.conn, { type: 'kicked', reason: reason || '방에서 나갔습니다.' });
          setTimeout(() => { try { g.conn.close(); } catch (e) {} }, 120);
          guests.delete(guestId);
          if (callbacks.onGuestLeave) callbacks.onGuestLeave({ guestId, name: g.name });
        },
        close() {
          if (destroyed) return;
          destroyed = true;
          for (const g of guests.values()) { try { send(g.conn, { type: 'room_closed' }); g.conn.close(); } catch (e) {} }
          guests.clear();
          try { peer.destroy(); } catch (e) {}
        }
      };

      function send(conn, msg) {
        if (!conn || !conn.open) return false;
        try { conn.send(msg); return true; } catch (e) { return false; }
      }

      function wire(conn) {
        let guestId = null;
        conn.on('data', raw => {
          let msg = raw;
          if (typeof msg === 'string') { try { msg = JSON.parse(msg); } catch (e) { return; } }
          if (!msg || typeof msg.type !== 'string') return;
          if (msg.type === 'hello') {
            if (guestId) return;
            if (!allowJoin) { send(conn, { type: 'rejected', reason: '이미 게임이 시작된 방입니다.' }); setTimeout(() => conn.close(), 150); return; }
            if (guests.size >= 11) { send(conn, { type: 'rejected', reason: '방 인원이 가득 찼습니다.' }); setTimeout(() => conn.close(), 150); return; }
            guestId = 'g' + (++seq);
            const name = cleanName(msg.name, '손님 ' + seq);
            guests.set(guestId, { guestId, name, peerId: conn.peer, conn });
            send(conn, { type: 'welcome', guestId, roomCode: code, hostName: transport.hostName });
            if (callbacks.onGuestJoin) callbacks.onGuestJoin({ guestId, name });
            return;
          }
          if (!guestId) return; // hello 전에는 어떤 명령도 받지 않는다
          if (msg.type === 'lobby') {
            if (callbacks.onGuestMessage) callbacks.onGuestMessage(guestId, msg);
          } else if (msg.type === 'action') {
            if (callbacks.onAction) callbacks.onAction(guestId, msg);
          } else if (msg.type === 'chat') {
            if (callbacks.onChat) callbacks.onChat(guestId, msg);
          } else if (msg.type === 'vote') {
            if (callbacks.onVote) callbacks.onVote(guestId, msg);
          } else if (msg.type === 'advance') {
            if (callbacks.onAdvance) callbacks.onAdvance(guestId, msg);
          } else if (msg.type === 'leave') {
            leave();
          }
        });
        const leave = () => {
          if (!guestId) return;
          const info = guests.get(guestId);
          guests.delete(guestId);
          if (info && callbacks.onGuestLeave) callbacks.onGuestLeave({ guestId, name: info.name });
          guestId = null;
        };
        conn.on('close', leave);
        conn.on('error', () => { /* 연결 오류는 close 이벤트로 정리된다 */ });
      }

      peer.on('open', () => {
        if (settled) return;
        settled = true;
        resolve(transport);
      });
      peer.on('connection', conn => wire(conn));
      peer.on('error', err => {
        if (!settled) {
          settled = true;
          try { peer.destroy(); } catch (e) {}
          reject(friendlyError(err));
        } else if (callbacks.onHostError) {
          callbacks.onHostError(friendlyError(err));
        }
      });
      peer.on('disconnected', () => {
        if (destroyed) return;
        try { peer.reconnect(); } catch (e) {}
      });
    }));
  }

  /* ---------------- 게스트 ---------------- */
  function join(roomCode, guestName, callbacks = {}) {
    const code = normalizeCode(roomCode);
    if (code.length !== 4) return Promise.reject(new Error('방 코드는 영문·숫자 4자리입니다.'));
    return loadPeer().then(Peer => new Promise((resolve, reject) => {
      let settled = false;
      const peer = new Peer(undefined, { debug: 0 });
      let conn = null;
      let joined = false;
      const name = cleanName(guestName, '여행자');
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('방에 연결하지 못했습니다. 코드와 인터넷 연결을 확인해 주세요.'));
      }, 12000);

      const transport = {
        role: 'guest',
        code,
        name,
        guestId: null,
        hostName: null,
        send(type, payload) {
          if (!conn || !conn.open) return false;
          try { conn.send(Object.assign({ type }, payload || {})); return true; } catch (e) { return false; }
        },
        leave() {
          if (conn && conn.open) { try { conn.send({ type: 'leave' }); } catch (e) {} }
          cleanup();
        }
      };

      function cleanup() {
        clearTimeout(timer);
        try { if (conn) conn.close(); } catch (e) {}
        try { peer.destroy(); } catch (e) {}
      }

      peer.on('open', () => {
        conn = peer.connect(peerIdFor(code), { reliable: true, metadata: { feign: true } });
        if (!conn) { clearTimeout(timer); settled = true; reject(new Error('방 연결을 만들지 못했습니다.')); return; }
        conn.on('open', () => {
          try { conn.send({ type: 'hello', name }); } catch (e) {}
        });
        conn.on('data', raw => {
          let msg = raw;
          if (typeof msg === 'string') { try { msg = JSON.parse(msg); } catch (e) { return; } }
          if (!msg || typeof msg.type !== 'string') return;
          if (msg.type === 'welcome' && !joined) {
            joined = true;
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            transport.guestId = msg.guestId;
            transport.hostName = msg.hostName || '여관 주인';
            resolve(transport);
            return;
          }
          if (msg.type === 'rejected' || msg.type === 'kicked' || msg.type === 'room_closed') {
            if (!joined) {
              if (!settled) { settled = true; clearTimeout(timer); cleanup(); reject(new Error(msg.reason || '방에 들어가지 못했습니다.')); }
              return;
            }
            if (callbacks.onMessage) callbacks.onMessage(msg);
            if (msg.type === 'room_closed' || msg.type === 'kicked') { try { cleanup(); } catch (e) {} }
            return;
          }
          if (joined && callbacks.onMessage) callbacks.onMessage(msg);
        });
        conn.on('close', () => {
          if (!joined) {
            if (!settled) { settled = true; clearTimeout(timer); reject(new Error('방 주인과 연결이 끊어졌습니다.')); }
            return;
          }
          if (callbacks.onDisconnect) callbacks.onDisconnect();
        });
        conn.on('error', err => {
          if (!settled) { settled = true; clearTimeout(timer); cleanup(); reject(friendlyError(err)); }
          else if (callbacks.onError) callbacks.onError(friendlyError(err));
        });
      });

      peer.on('error', err => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(friendlyError(err));
        } else if (callbacks.onError) {
          callbacks.onError(friendlyError(err));
        }
      });
    }));
  }

  root.FeignOnline = {
    PEER_SRC, loadPeer, generateCode, normalizeCode, peerIdFor, buildInviteUrl, createHost, join
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
