/*
 * Tài Xỉu – Vui Xuân · phiên bản 1.1
 * Game giải trí ngày Tết, chạy trong trình duyệt.
 *  - Mở trang không có tham số   -> Màn hình chính (máy tính), giữ toàn bộ trạng thái ván chơi.
 *  - Mở trang có ?room=<mã bàn>  -> Màn hình điện thoại của người chơi (mở bằng cách quét QR).
 * Kết nối giữa các máy: PeerJS (WebRTC). Mã QR: qrcode-generator.
 * v1.1: thêm Tạm dừng / Tiếp tục / Dừng hẳn; sửa màn "Chưa thấy bàn chơi" không hiện.
 * Không thu thập tên, email hay thông tin cá nhân. Âm thanh tự tạo bằng Web Audio.
 */
'use strict';
const TAI_IMG = 'assets/tai.png';
const XIU_IMG = 'assets/xiu.png';
const CFG = { MIN: 10000, MAX: 1000000, STEP: 10000, START: 100000, TURN: 15000, ROLL: 2200, SHOW: 3000, READY: 2500 };
const PEER_PREFIX = 'taixiu-tet-v1-';
const VERSION = '1.1';
const PAUSABLE = ['ready', 'bet', 'banker', 'rolling', 'result'];
const BY_TXT = { banker: 'Nhà cái', bettor: 'Con bạc', host: 'Màn hình chính' };

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const fmt = n => n.toLocaleString('vi-VN') + ' đ';
const fmtN = n => n.toLocaleString('vi-VN');
const SIDE_TXT = { tai: 'TÀI', xiu: 'XỈU' };
const SIDE_COLOR = { tai: '#C8102E', xiu: '#13938F' };
const ROLE_TXT = { banker: 'Nhà cái', bettor: 'Con bạc' };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const DIE_COLORS = ['#F07A1A', '#13938F', '#C8102E'];
const rnd6 = () => 1 + Math.floor(Math.random() * 6);
const randId = n => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const b = crypto.getRandomValues(new Uint8Array(n)); for (const x of b) s += a[x % a.length]; return s; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

function faceHTML(n) { return n ? `<div class="face">${[0,1,2,3,4,5,6,7,8].map(k => `<span>${PIPS[n].includes(k) ? '<i></i>' : ''}</span>`).join('')}</div>` : '<div class="face q">?</div>'; }
function diceHTML(dice, sm, rolling) {
  return `<div class="dice ${sm ? 'sm' : ''} ${rolling ? 'rolling' : ''}">${[0,1,2].map(i => `<div class="die ${sm ? 'sm' : ''}" style="--c:${DIE_COLORS[i]}">${faceHTML(rolling ? rnd6() : (dice ? dice[i] : 0))}</div>`).join('')}</div>`;
}
let rollTimer = null;
function startRollAnim() { stopRollAnim(); rollTimer = setInterval(() => { document.querySelectorAll('.rolling .die').forEach(d => { d.innerHTML = faceHTML(rnd6()); }); }, 90); }
function stopRollAnim() { if (rollTimer) clearInterval(rollTimer); rollTimer = null; }

const flower = (p, c, extra = '') => `<svg viewBox="-12 -12 24 24" width="100%" height="100%" aria-hidden="true"><g fill="${p}" ${extra}>${[0,72,144,216,288].map(a => `<ellipse cx="0" cy="-6" rx="4.4" ry="6" transform="rotate(${a})"/>`).join('')}</g><circle r="2.8" fill="${c}"/></svg>`;
const MAI = ['#FFD21F', '#E07800'], DAO = ['#F7A6C2', '#C93A69'];
const BIG_PTS = [[60,48,40],[122,60,32],[186,80,44],[205,140,34],[232,200,40],[262,66,30],[332,94,42],[372,22,34],[412,130,38],[448,160,28],[96,30,24],[30,62,20],[346,46,20],[170,112,18]];
const SMALL_PTS = [[72,124,30],[132,102,34],[196,62,32],[166,132,22],[40,142,20],[210,148,20]];
function branchHTML(style, big, col, anim) {
  const w = big ? 460 : 260, h = big ? 300 : 170;
  const paths = big
    ? '<path d="M-10 60 C80 40 160 90 260 70 S400 110 450 160" stroke-width="10"/><path d="M150 74 C170 120 200 150 232 205" stroke-width="6"/><path d="M300 84 C320 50 340 30 372 20" stroke-width="5"/>'
    : '<path d="M0 160 C60 130 120 115 210 60" stroke-width="7"/><path d="M120 116 C150 120 175 135 200 150" stroke-width="4"/>';
  const fl = (big ? BIG_PTS : SMALL_PTS).map(([x, y, s], i) => `<div class="fl" style="left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;transform:rotate(${(i * 37) % 72}deg)">${flower(col[0], col[1])}</div>`).join('');
  return `<div class="deco" style="width:${w}px;height:${h}px;${style}${anim ? ';transform-origin:0 60px;animation:sway 6s ease-in-out infinite' : ''}"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="#5B3A29" stroke-linecap="round" style="position:absolute;left:0;top:0">${paths}</svg>${fl}</div>`;
}
function petalsHTML(n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const size = 18 + (i * 7) % 18, left = (i * 53) % 100, dur = 5 + (i % 5) * 0.9, delay = -(i * 0.73);
    s += `<div style="left:${left}%;width:${size}px;height:${size}px;animation:fall ${dur}s linear ${delay}s infinite">${flower('#FFD21F', '#E07800', 'stroke="#F0A800" stroke-width=".6"')}</div>`;
  }
  return `<div class="petals" aria-hidden="true">${s}</div>`;
}
const OFFICER_SVG = `<svg width="128" height="182" viewBox="0 0 120 170" role="img" aria-label="Chú công an hoạt hình thổi còi">
<rect x="42" y="134" width="15" height="26" rx="4" fill="#2F5A2A"/><rect x="63" y="134" width="15" height="26" rx="4" fill="#2F5A2A"/>
<ellipse cx="48" cy="162" rx="11" ry="5" fill="#1F1F1F"/><ellipse cx="72" cy="162" rx="11" ry="5" fill="#1F1F1F"/>
<path d="M34 92 C34 82 44 78 60 78 C76 78 86 82 86 92 L88 138 L32 138 Z" fill="#4C7A34"/>
<path d="M52 78 L60 92 L68 78 Z" fill="#E8F2D8"/><path d="M58 84 L62 84 L63 100 L60 104 L57 100 Z" fill="#2F5A2A"/>
<rect x="32" y="124" width="56" height="7" fill="#2B2B2B"/><rect x="55" y="123" width="10" height="9" rx="2" fill="#F5B700"/>
<circle cx="47" cy="104" r="2.4" fill="#F5B700"/><circle cx="73" cy="104" r="2.4" fill="#F5B700"/>
<path d="M36 90 C28 102 26 116 30 128" stroke="#4C7A34" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="31" cy="130" r="7" fill="#FFD9B8"/>
<g style="transform-origin:86px 90px;animation:wave .5s ease-in-out infinite"><path d="M84 90 C96 80 102 66 104 54" stroke="#4C7A34" stroke-width="11" stroke-linecap="round" fill="none"/><circle cx="105" cy="48" r="8" fill="#FFD9B8"/></g>
<circle cx="34" cy="54" r="6" fill="#FFD9B8"/><circle cx="86" cy="54" r="6" fill="#FFD9B8"/><circle cx="60" cy="52" r="26" fill="#FFD9B8"/>
<ellipse cx="45" cy="62" rx="6" ry="4" fill="#F59A9A" opacity=".7"/><ellipse cx="75" cy="62" rx="6" ry="4" fill="#F59A9A" opacity=".7"/>
<path d="M45 52 L53 55 M75 52 L67 55" stroke="#3A1410" stroke-width="2.6" stroke-linecap="round"/><path d="M44 45 L54 48 M76 45 L66 48" stroke="#3A1410" stroke-width="2.4" stroke-linecap="round"/>
<g style="transform-origin:66px 68px;animation:toot .35s ease-in-out infinite"><rect x="58" y="63" width="18" height="10" rx="5" fill="#F5B700" stroke="#C98F00" stroke-width="1.5"/><circle cx="72" cy="68" r="2.2" fill="#C98F00"/></g>
<path d="M33 38 C33 22 46 16 60 16 C74 16 87 22 87 38 Z" fill="#4C7A34"/><rect x="34" y="33" width="52" height="8" fill="#2F5A2A"/><path d="M32 41 C44 47 76 47 88 41 L84 37 L36 37 Z" fill="#1F3A1A"/>
<circle cx="60" cy="27" r="6" fill="#F5B700"/><path d="M60 23 L61.3 26 L64.4 26.2 L62 28.2 L62.8 31.2 L60 29.5 L57.2 31.2 L58 28.2 L55.6 26.2 L58.7 26 Z" fill="#C8102E"/>
<path d="M84 64 L96 60 M84 70 L98 72 M82 76 L92 82" stroke="#C8102E" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const ICON = {
  pause: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>`,
  playi: c => `<svg width="26" height="26" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>`,
  stop: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${c}" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  crown: c => `<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18l-2-10-5 4-2-7-2 7-5-4z"/></svg>`,
  user: c => `<svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>`,
  lock: c => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  chev: c => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`,
  check: c => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>`,
  minus: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8E0B20" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
  plus: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8E0B20" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>`,
  dice: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#5A0715" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="#5A0715"/><circle cx="12" cy="12" r="1.3" fill="#5A0715"/><circle cx="16" cy="16" r="1.3" fill="#5A0715"/></svg>`,
  replay: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5A0715" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>`,
  sound: on => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A1410" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${on ? '<path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`
};

/* ---------- game rules (pure) ---------- */
function resultOf(d) {
  if (d[0] === d[1] && d[1] === d[2]) return 'triple';
  return d[0] + d[1] + d[2] >= 11 ? 'tai' : 'xiu';
}
// returns { r, winner: 'bettor'|'banker'|'none', amt }
function settle(bettorSide, bankerSide, bet, dice, balBettor, balBanker) {
  const r = resultOf(dice);
  if (r === 'triple') return { r, winner: 'banker', amt: Math.min(bet, balBettor) };
  if (bettorSide === bankerSide) return { r, winner: 'none', amt: 0 };
  if (bettorSide === r) return { r, winner: 'bettor', amt: Math.min(bet, balBanker) };
  return { r, winner: 'banker', amt: Math.min(bet, balBettor) };
}
function maxBet(bal) { return Math.min(CFG.MAX, Math.floor(bal / CFG.STEP) * CFG.STEP); }
function clampBet(a, bal) { a = Math.round((+a || 0) / CFG.STEP) * CFG.STEP; return Math.max(CFG.MIN, Math.min(a, maxBet(bal))); }

/* ---------- sound (computer only, generated) ---------- */
const Sound = {
  ctx: null, on: false,
  enable() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); this.on = true; } catch (e) { this.on = false; } },
  tone(freq, t0, dur, type = 'sine', vol = 0.2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05); return o;
  },
  play(name) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (name === 'tick') this.tone(1250, t, 0.08, 'square', 0.06);
    else if (name === 'ding') { this.tone(880, t, 0.5); this.tone(1320, t + 0.08, 0.5, 'sine', 0.12); }
    else if (name === 'chime') [1047, 1319, 1568, 2093, 2637].forEach((f, i) => { this.tone(f, t + i * 0.09, 0.9, 'sine', 0.16); this.tone(f * 2, t + i * 0.09, 0.4, 'triangle', 0.03); });
    else if (name === 'whistle') [0, 0.32].forEach(d => { const o = this.tone(2900, t + d, 0.26, 'sine', 0.22); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 32; lg.gain.value = 180; l.connect(lg).connect(o.frequency); l.start(t + d); l.stop(t + d + 0.3); });
    else if (name === 'rattle') {
      const len = CFG.ROLL / 1000, buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), data = buf.getChannelData(0);
      for (let k = 0; k < 26; k++) { const s = Math.floor(Math.random() * (data.length - 2000)); for (let j = 0; j < 1400; j++) data[s + j] += (Math.random() * 2 - 1) * Math.exp(-j / 220) * 0.5; }
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.8; g.gain.value = 0.9;
      src.buffer = buf; src.connect(f).connect(g).connect(c.destination); src.start(t);
    }
  }
};
const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ======================================================================
   HOST — the computer screen. Holds the whole game state.
   ====================================================================== */
const Host = {
  S: null, peer: null, clients: new Map(), /* token -> conn */ lastSec: null, lastRender: '', msg: '',

  init() {
    document.title = 'Tài Xỉu – Màn hình chính';
    $('#app').innerHTML = '<div id="hostWrap"><div id="stage"></div></div>';
    window.addEventListener('resize', () => this.fit()); this.fit();
    const saved = store.get('taixiu-host');
    this.S = saved && saved.v === 1 ? saved : this.fresh(randId(8));
    document.addEventListener('click', () => { if (!Sound.ctx) { Sound.enable(); this.render(true); } }, { capture: true });
    if (typeof Peer === 'undefined' || typeof qrcode === 'undefined') { this.msg = 'Không tải được thư viện. Máy tính cần có kết nối internet.'; this.render(true); return; }
    this.startPeer();
    setInterval(() => this.tick(), 200);
    setInterval(() => this.broadcast('ping'), 3000);
    this.render(true);
  },
  fresh(room) {
    return { v: 1, room, phase: 'lobby', round: 0, seats: { banker: null, bettor: null }, bal: { banker: CFG.START, bettor: CFG.START },
      lastBet: CFG.MIN, bet: null, draft: { bettor: null, banker: null }, bankerSide: null, dice: null, res: null, deadline: 0, overWho: null, autoB: false, autoK: false, paused: null };
  },
  save() { store.set('taixiu-host', this.S); },
  fit() {
    const st = $('#stage'); if (!st) return;
    const s = Math.min(innerWidth / 1440, innerHeight / 900);
    st.style.transform = `scale(${s})`; st.style.left = (innerWidth - 1440 * s) / 2 + 'px'; st.style.top = (innerHeight - 900 * s) / 2 + 'px';
  },
  joinUrl() { return location.origin + location.pathname + '?room=' + this.S.room; },

  startPeer() {
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} }
    this.msg = 'Đang mở bàn chơi…'; this.render(true);
    const peer = new Peer(PEER_PREFIX + this.S.room, { debug: 0 });
    this.peer = peer;
    peer.on('open', () => { this.msg = ''; this.render(true); });
    peer.on('connection', conn => this.onConn(conn));
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
    peer.on('error', err => {
      if (err.type === 'unavailable-id') { this.msg = 'Đang mở lại bàn chơi…'; this.render(true); setTimeout(() => this.startPeer(), 3000); }
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { this.msg = 'Mất kết nối internet, đang thử lại…'; this.render(true); setTimeout(() => this.startPeer(), 4000); }
    });
  },
  onConn(conn) {
    conn.on('data', m => this.onMsg(conn, m));
    conn.on('close', () => { for (const [tok, c] of this.clients) if (c === conn) { this.clients.delete(tok); this.render(); } });
    conn.on('error', () => {});
  },
  tokenOf(conn) { for (const [tok, c] of this.clients) if (c === conn) return tok; return null; },
  roleOf(tok) { const s = this.S.seats; return s.banker === tok ? 'banker' : s.bettor === tok ? 'bettor' : null; },

  onMsg(conn, m) {
    if (!m || typeof m !== 'object') return;
    const S = this.S;
    if (m.t === 'hello') {
      const tok = String(m.token || '').slice(0, 40); if (!tok) return;
      const known = this.roleOf(tok);
      if (!known && S.seats.banker && S.seats.bettor) { try { conn.send({ t: 'full' }); } catch (e) {} setTimeout(() => conn.close(), 500); return; }
      const old = this.clients.get(tok); if (old && old !== conn) { try { old.close(); } catch (e) {} }
      this.clients.set(tok, conn); this.sendState(tok); this.render(); return;
    }
    const tok = this.tokenOf(conn); if (!tok) return;
    const role = this.roleOf(tok);
    if (S.paused && ['bet', 'play', 'draft'].includes(m.t)) { this.sendState(tok); return; }
    if (m.t === 'role') {
      if (S.phase !== 'lobby' || role || !['banker', 'bettor'].includes(m.role) || S.seats[m.role]) { this.sendState(tok); return; }
      S.seats[m.role] = tok; Sound.play('ding');
      if (S.seats.banker && S.seats.bettor) { S.phase = 'ready'; S.deadline = Date.now() + CFG.READY; }
      this.changed(); return;
    }
    if (m.t === 'draft') {
      if ((S.phase === 'bet' && role === 'bettor') || (S.phase === 'banker' && role === 'banker'))
        S.draft[role] = { side: ['tai', 'xiu'].includes(m.side) ? m.side : null, amount: +m.amount || 0 };
      return;
    }
    if (m.t === 'bet' && S.phase === 'bet' && role === 'bettor' && ['tai', 'xiu'].includes(m.side)) { this.placeBet(m.side, m.amount, false); return; }
    if (m.t === 'play' && S.phase === 'banker' && role === 'banker' && ['tai', 'xiu'].includes(m.side)) { this.roll(m.side, false); return; }
    if (m.t === 'restart' && S.phase === 'over' && role) { this.restart(); return; }
    if (m.t === 'pause' && role) { this.pause(role); return; }
    if (m.t === 'resume' && role) { this.resume(); return; }
    if (m.t === 'stop' && role && S.paused) { this.restart(); return; }
  },

  /* ---------- tạm dừng / tiếp tục / dừng hẳn ---------- */
  pause(by) {
    const S = this.S;
    if (S.paused || !PAUSABLE.includes(S.phase)) { this.broadcast(); return; }
    S.paused = { by, remain: Math.max(0, S.deadline - Date.now()) }; S.deadline = 0;
    Sound.play('ding'); this.changed();
  },
  resume() {
    const S = this.S; if (!S.paused) { this.broadcast(); return; }
    S.deadline = Date.now() + Math.max(S.paused.remain, 1500); S.paused = null; this.lastSec = null;
    if (S.phase === 'rolling') Sound.play('rattle');
    this.changed();
  },

  startRound() {
    const S = this.S;
    S.round++; S.phase = 'bet'; S.bet = null; S.bankerSide = null; S.dice = null; S.res = null; S.autoB = S.autoK = false;
    S.draft = { bettor: null, banker: null }; S.deadline = Date.now() + CFG.TURN; this.changed();
  },
  placeBet(side, amount, auto) {
    const S = this.S;
    S.bet = { side, amount: clampBet(amount, S.bal.bettor) }; S.autoB = auto;
    S.phase = 'banker'; S.deadline = Date.now() + CFG.TURN; this.changed();
  },
  roll(side, auto) {
    const S = this.S;
    S.bankerSide = side; S.autoK = auto; S.dice = [rnd6(), rnd6(), rnd6()];
    S.phase = 'rolling'; S.deadline = Date.now() + CFG.ROLL; Sound.play('rattle'); this.changed();
  },
  reveal() {
    const S = this.S;
    const r = settle(S.bet.side, S.bankerSide, S.bet.amount, S.dice, S.bal.bettor, S.bal.banker);
    if (r.winner === 'bettor') { S.bal.bettor += r.amt; S.bal.banker -= r.amt; }
    if (r.winner === 'banker') { S.bal.bettor -= r.amt; S.bal.banker += r.amt; }
    S.res = r; S.lastBet = S.bet.amount; S.phase = 'result'; S.deadline = Date.now() + CFG.SHOW;
    Sound.play(r.winner === 'bettor' ? 'chime' : r.winner === 'banker' ? 'whistle' : 'ding');
    this.changed();
  },
  restart() {
    const room = this.S.room; this.S = this.fresh(room); Sound.play('ding'); this.changed();
  },
  newTable() {
    this.broadcast('bye'); this.S = this.fresh(randId(8)); this.clients.clear(); this.save(); this.startPeer();
  },
  tick() {
    const S = this.S, now = Date.now();
    if (['bet', 'banker'].includes(S.phase) && !S.paused) {
      const sec = Math.ceil((S.deadline - now) / 1000);
      if (sec !== this.lastSec) { this.lastSec = sec; if (sec <= 5 && sec > 0) Sound.play('tick'); }
    }
    this.updateTimers();
    if (S.paused || !S.deadline || now < S.deadline) return;
    S.deadline = 0;
    if (S.phase === 'ready') this.startRound();
    else if (S.phase === 'bet') {
      const d = S.draft.bettor;
      this.placeBet(d && d.side ? d.side : (Math.random() < 0.5 ? 'tai' : 'xiu'), d && d.amount ? d.amount : S.lastBet, true);
    } else if (S.phase === 'banker') {
      const d = S.draft.banker; this.roll(d && d.side ? d.side : (Math.random() < 0.5 ? 'tai' : 'xiu'), true);
    } else if (S.phase === 'rolling') this.reveal();
    else if (S.phase === 'result') {
      if (S.bal.bettor <= 0 || S.bal.banker <= 0) { S.phase = 'over'; S.overWho = S.bal.bettor <= 0 ? 'bettor' : 'banker'; this.changed(); }
      else this.startRound();
    }
  },
  changed() { this.save(); this.broadcast(); this.render(true); },

  viewFor(tok) {
    const S = this.S, role = this.roleOf(tok), reveal = ['result', 'over'].includes(S.phase) && S.res;
    const v = { phase: S.phase, round: S.round, role, taken: { banker: !!S.seats.banker, bettor: !!S.seats.bettor }, bal: S.bal,
      remain: S.paused ? S.paused.remain : S.deadline ? Math.max(0, S.deadline - Date.now()) : 0, paused: S.paused ? S.paused.by : null, lastBet: S.lastBet, overWho: S.overWho, dice: null, res: null };
    if (role === 'bettor' && S.bet) v.myBet = S.bet;
    if (role === 'banker' && S.bankerSide) v.mySide = S.bankerSide;
    if (role === 'banker' && S.phase !== 'bet') v.bettorDone = true;
    if (['result', 'over'].includes(S.phase) && S.dice) v.dice = S.dice;
    if (reveal) v.res = { ...S.res, bettorSide: S.bet.side, bankerSide: S.bankerSide, amount: S.bet.amount, autoB: S.autoB, autoK: S.autoK };
    return v;
  },
  sendState(tok) { const c = this.clients.get(tok); if (c && c.open) { try { c.send({ t: 'state', v: this.viewFor(tok) }); } catch (e) {} } },
  broadcast(kind) {
    for (const [tok, c] of this.clients) {
      if (!c.open) continue;
      try { if (kind === 'ping') c.send({ t: 'ping' }); else if (kind === 'bye') c.send({ t: 'bye' }); else this.sendState(tok); } catch (e) {}
    }
  },

  /* ---------- host rendering ---------- */
  online(role) { const t = this.S.seats[role]; return !!(t && this.clients.has(t) && this.clients.get(t).open); },
  render(force) {
    const st = $('#stage'); if (!st) return;
    const S = this.S;
    let html;
    if (this.msg && !this.peer?.open) html = this.viewMsg(this.msg);
    else if (S.phase === 'lobby' || S.phase === 'ready') html = this.viewLobby();
    else html = this.viewTable();
    html += `<div class="hbtns ${['lobby', 'ready'].includes(S.phase) ? 'lobby' : 'table'}">${['lobby', 'ready', 'over'].includes(S.phase) ? `<button class="hbtn" data-h="newtable" title="Tạo bàn mới với mã QR mới">Bàn mới</button>` : ''}${PAUSABLE.includes(S.phase) && !S.paused && S.phase !== 'ready' ? `<button class="hbtn" data-h="pause">${ICON.pause('#3A1410')}Tạm dừng</button>` : ''}<button class="hbtn" data-h="sound">${ICON.sound(Sound.on)}${Sound.on ? 'Âm thanh: bật' : 'Bấm để bật âm thanh'}</button></div>`;
    if (S.paused && !(this.msg && !this.peer?.open)) html += this.viewPause();
    html += `<div style="position:absolute;left:18px;bottom:20px;z-index:3;font-size:13px;color:#A07E70">v${VERSION}</div>`;
    if (!force && html === this.lastRender) return;
    this.lastRender = html; st.innerHTML = html;
    st.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const a = b.dataset.h; if (a === 'sound') { Sound.on ? (Sound.on = false) : Sound.enable(); this.render(true); } if (a === 'newtable') this.newTable(); if (a === 'pause') this.pause('host'); if (a === 'resume') this.resume(); if (a === 'stop') this.confirmStop(b); });
    if (S.phase === 'rolling' && !S.paused) startRollAnim(); else stopRollAnim();
    const qr = $('#qr'); if (qr && typeof qrcode !== 'undefined') { const q = qrcode(0, 'M'); q.addData(this.joinUrl()); q.make(); qr.innerHTML = `<img alt="Mã QR vào bàn" src="${q.createDataURL(8, 0)}">`; }
    this.updateTimers();
  },
  updateTimers() {
    const S = this.S, left = S.paused ? S.paused.remain : Math.max(0, S.deadline - Date.now());
    document.querySelectorAll('[data-cd]').forEach(el => { el.textContent = Math.ceil(left / 1000); });
    document.querySelectorAll('[data-ring]').forEach(el => { el.style.setProperty('--p', (left / CFG.TURN * 100).toFixed(1) + '%'); });
  },
  confirmStop(btn) {
    if (btn.dataset.armed) { this.restart(); return; }
    btn.dataset.armed = '1'; btn.textContent = 'Bấm lần nữa để dừng hẳn';
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = 'Dừng hẳn'; } }, 3000);
  },
  viewPause() {
    const S = this.S, left = Math.ceil(S.paused.remain / 1000);
    const what = { ready: 'Sắp bắt đầu ván mới', bet: `Lượt con bạc · còn ${left} giây`, banker: `Lượt nhà cái · còn ${left} giây`, rolling: 'Xúc xắc đang lắc dở', result: 'Đang xem kết quả' }[S.phase] || '';
    return `<div class="hpause"><div class="hpausecard"><div style="width:96px;height:96px;margin:0 auto;border-radius:50%;background:#F5B700;display:flex;align-items:center;justify-content:center"><svg width="44" height="44" viewBox="0 0 24 24" fill="#8E0B20" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg></div>
<h2 class="lob" style="margin:20px 0 0;font-size:64px;color:#C8102E;line-height:1.1">Tạm dừng</h2>
<div style="font-size:24px;margin-top:10px"><b>${BY_TXT[S.paused.by]}</b> đã bấm tạm dừng</div>
<div style="font-size:20px;color:#6B4A40;margin-top:6px">${what}</div>
<div style="display:flex;gap:16px;justify-content:center;margin-top:30px"><button class="mainbtn" data-h="resume" style="width:auto;padding:0 34px;height:68px;background:#C8102E;color:#fff;font-size:24px;box-shadow:0 6px 0 #8E0B20">${ICON.playi('#fff')}Tiếp tục</button><button class="mainbtn" data-h="stop" style="width:auto;padding:0 28px;height:68px;background:#fff;color:#8E0B20;border:3px solid #E3B9A0;font-size:20px">Dừng hẳn</button></div>
<div style="font-size:17px;color:#6B4A40;margin-top:20px">Có thể bấm “Tiếp tục” trên điện thoại hoặc trên màn hình này.<br>“Dừng hẳn” kết thúc ván, cả hai về vốn ${fmtN(CFG.START)} đ và chọn lại vai trò.</div></div></div>`;
  },
  viewMsg(text) {
    return `<div class="band"></div><div class="msgcard"><div style="text-align:center"><h1 class="lob htitle">Tài Xỉu</h1><div style="font-size:28px;font-weight:700;margin-top:24px">${text}</div></div></div>`;
  },
  viewLobby() {
    const S = this.S, both = S.seats.banker && S.seats.bettor;
    const seat = (role) => {
      const tok = S.seats[role], isK = role === 'banker', col = isK ? '#C8102E' : '#13938F';
      if (!tok) return `<div class="seat empty"><div class="av" style="background:#FCE3D2;padding:20px">${isK ? ICON.crown('#C99A86') : ICON.user('#C99A86')}</div><div style="flex:1"><div style="font-size:38px;font-weight:800;color:#B89383">${ROLE_TXT[role]}</div><div style="font-size:21px;color:#A07E70;margin-top:2px">Đang chờ người vào…</div></div></div>`;
      const on = this.online(role);
      return `<div class="seat"><div class="av" style="background:${isK ? '#F5B700' : '#DDF3EF'};padding:20px">${isK ? ICON.crown('#8E0B20') : ICON.user('#0D6E6A')}</div><div style="flex:1"><div style="font-size:38px;font-weight:800;color:${col}">${ROLE_TXT[role]}</div><div style="font-size:21px;color:#6B4A40;margin-top:2px">Vốn ${fmt(CFG.START)}</div></div><div class="chip" style="background:${on ? '#13938F' : '#B89383'};color:#fff;font-size:19px;font-weight:700">${on ? 'Đã vào bàn' : 'Mất kết nối'}</div></div>`;
    };
    const n = (S.seats.banker ? 1 : 0) + (S.seats.bettor ? 1 : 0);
    return `${branchHTML('left:-16px;top:14px', true, MAI, true)}${branchHTML('right:-16px;top:14px;transform:scaleX(-1)', true, DAO)}${branchHTML('left:-6px;bottom:16px', false, DAO)}${branchHTML('right:-6px;bottom:16px;transform:scaleX(-1)', false, MAI)}
<div class="hcontent"><div class="band"></div>
<div style="display:flex;flex-direction:column;align-items:center;padding-top:34px"><h1 class="lob htitle">Tài Xỉu</h1><div class="lob" style="font-size:34px;color:#E0691A;margin-top:4px">Vui Xuân · Đón Tết</div></div>
<div style="flex:1;display:flex;gap:48px;padding:32px 120px 56px;min-height:0">
 <div class="qrcard"><div style="font-size:30px;font-weight:800">Quét mã để vào bàn</div><div class="qrbox" id="qr">Đang tạo mã…</div><div style="font-size:19px;text-align:center;line-height:1.5;color:#FFE7B8">Mở camera điện thoại và quét mã.<br>Các máy dùng chung một mạng wifi.</div></div>
 <div style="flex:1;display:flex;flex-direction:column;gap:20px;min-width:0">
  <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:22px;font-weight:700;color:#8A3B2A">Người chơi tại bàn</div>
   <div class="chip" style="background:#fff;border:2px solid #F5B700;font-size:18px;font-weight:700;padding:8px 20px"><span style="width:12px;height:12px;border-radius:50%;background:${both ? '#C8102E' : '#13938F'}"></span>${both ? 'Đủ người · sắp bắt đầu!' : `Đang chờ · ${n}/2`}</div></div>
  ${seat('banker')}${seat('bettor')}
  <div style="margin-top:auto;background:#FFE7B8;border-radius:24px;padding:20px 28px;display:flex;gap:28px;align-items:center;font-size:21px"><div><b style="color:#13938F">Xỉu</b> tổng 4–10</div><div style="width:2px;height:26px;background:#E8C77A"></div><div><b style="color:#C8102E">Tài</b> tổng 11–17</div><div style="width:2px;height:26px;background:#E8C77A"></div><div><b style="color:#8E0B20">Bộ ba</b> nhà cái ăn</div></div>
 </div></div><div class="band rev"></div></div>`;
  },
  viewTable() {
    const S = this.S, ph = S.phase, showRes = ['result', 'over'].includes(ph) && S.res;
    const side = (role) => {
      const isK = role === 'banker', col = isK ? '#C8102E' : '#13938F', turn = (ph === 'bet' && !isK) || (ph === 'banker' && isK);
      let mid = '';
      if (showRes) {
        const s = isK ? S.bankerSide : S.bet.side, auto = isK ? S.autoK : S.autoB;
        const d = S.res.winner === 'none' ? 0 : (S.res.winner === role ? S.res.amt : -S.res.amt);
        mid = `<div class="lbl">${isK ? 'Đã chọn' : 'Đã chọn · cược ' + fmt(S.bet.amount)}${auto ? ' (máy chọn)' : ''}</div><div class="pick" style="background:${SIDE_COLOR[s]}">${SIDE_TXT[s]}</div>`;
        mid += `<div style="margin-top:auto" class="lbl">Số dư</div><div class="big">${fmt(S.bal[role])}</div><div class="pill ${d > 0 ? 'plus' : d < 0 ? 'minus' : 'zero'}" style="align-self:flex-start;font-size:22px">${d > 0 ? '+' + fmtN(d) : d < 0 ? '−' + fmtN(-d) : '±0'}</div>`;
      } else {
        const done = (!isK && ph !== 'bet') || (isK && ['rolling'].includes(ph));
        const chip = turn ? `<div class="chip" style="align-self:flex-start;background:#C8102E;color:#fff;font-size:18px;font-weight:700">Đến lượt</div>`
          : done ? `<div class="chip" style="align-self:flex-start;background:#DDF3EF;color:#0D6E6A;font-size:18px;font-weight:700">${ICON.check('#0D6E6A')}Đã chọn</div>`
          : `<div class="chip" style="align-self:flex-start;background:#F3E6D6;color:#8C7468;font-size:18px;font-weight:700">Chờ lượt</div>`;
        const txt = turn ? 'Đang chọn cửa…' : done ? (isK ? 'Cửa được giữ kín' : 'Cửa và tiền cược giữ kín') : 'Chờ con bạc đặt cược';
        mid = `${chip}<div style="font-size:20px;color:#6B4A40">${txt}</div><div style="margin-top:auto" class="lbl">Số dư</div><div class="big">${fmt(S.bal[role])}</div>`;
      }
      const off = this.online(role) ? '' : `<div class="pill zero" style="align-self:flex-start;font-size:15px">Mất kết nối</div>`;
      return `<div class="side ${turn ? 'turn' : ''}"><div class="nm" style="color:${col}">${ROLE_TXT[role]}</div>${off}${mid}</div>`;
    };
    let center;
    if (ph === 'bet' || ph === 'banker') {
      const t1 = ph === 'bet' ? 'Con bạc đang đặt cược' : 'Nhà cái đang chọn', t2 = ph === 'bet' ? 'chọn Tài/Xỉu và số tiền' : 'rồi bấm Play để tung';
      center = `${diceHTML(null)}<div style="display:flex;align-items:center;gap:28px"><div class="ring" data-ring style="width:150px;height:150px"><div style="width:120px;height:120px;font-size:64px" data-cd>15</div></div><div style="font-size:30px;font-weight:800;line-height:1.3">${t1}<br><span style="font-weight:600;font-size:22px;color:#6B4A40">${t2}</span></div></div>`;
    } else if (ph === 'rolling') {
      center = `${diceHTML(null, false, true)}<div style="font-size:32px;font-weight:800;color:#C8102E">Đang tung xúc xắc…</div>`;
    } else {
      const r = S.res.r, sum = S.dice[0] + S.dice[1] + S.dice[2];
      const card = r === 'triple'
        ? `<div class="rescard" style="border-color:#8E0B20;padding:28px 48px"><div style="text-align:center"><div style="font-size:72px;font-weight:800;color:#8E0B20;line-height:1">BỘ BA</div><div style="font-size:26px;color:#6B4A40;margin-top:10px">Ba con ${S.dice[0]} · Nhà cái ăn</div></div></div>`
        : `<div class="rescard" style="border-color:${SIDE_COLOR[r]}"><img src="${r === 'tai' ? TAI_IMG : XIU_IMG}" alt="${r === 'tai' ? 'Chữ Đại – Tài' : 'Chữ Tiểu – Xỉu'}" style="width:200px;height:200px;object-fit:contain"><div><div style="font-size:72px;font-weight:800;color:${SIDE_COLOR[r]};line-height:1">${SIDE_TXT[r]}</div><div style="font-size:26px;color:#6B4A40;margin-top:8px">${S.dice.join(' + ')} = <b>${sum}</b></div></div></div>`;
      center = `${diceHTML(S.dice)}${card}`;
    }
    let bottom = '';
    if (ph === 'result') bottom = `<div style="display:flex;align-items:center;gap:24px;padding:0 64px 28px"><div style="font-size:22px;font-weight:700;white-space:nowrap">${S.bal.bettor <= 0 || S.bal.banker <= 0 ? 'Kết thúc sau 3 giây' : 'Ván mới sau 3 giây'}</div><div class="barbox" style="flex:1;height:14px"><div style="animation-duration:${CFG.SHOW}ms"></div></div></div>`;
    let over = '';
    if (ph === 'over') over = `<div class="overlay"><div class="overcard"><div style="width:96px;height:96px;margin:0 auto;border-radius:50%;background:#F5B700;display:flex;align-items:center;justify-content:center"><div style="width:28px;height:28px;background:#C8102E;border-radius:4px"></div></div><h2 class="lob" style="margin:24px 0 0;font-size:64px;color:#fff">Hết vốn rồi!</h2><div style="font-size:24px;color:#FFE7B8;margin-top:8px">${ROLE_TXT[S.overWho]} đã hết tiền · bàn dừng lại</div><div style="background:#FFF4E2;color:#3A1410;border-radius:24px;padding:8px 28px;margin-top:28px;text-align:left"><div style="display:flex;justify-content:space-between;padding:14px 0;border-bottom:2px solid #FBE0B0;font-size:24px"><b style="color:#C8102E">Nhà cái</b><b>${fmt(S.bal.banker)}</b></div><div style="display:flex;justify-content:space-between;padding:14px 0;font-size:24px"><b style="color:#13938F">Con bạc</b><b>${fmt(S.bal.bettor)}</b></div></div><div style="font-size:22px;margin-top:24px;font-weight:700">Bấm “Chơi lại” trên điện thoại để bắt đầu lại</div></div></div>`;
    return `<div class="hcontent" style="display:flex;flex-direction:column"><div class="band"></div>
<div style="display:flex;align-items:center;justify-content:space-between;padding:24px 64px 0"><h1 class="lob" style="margin:0;font-size:64px;line-height:1;color:#C8102E">Tài Xỉu</h1><div style="background:#fff;border:2px solid #F5B700;border-radius:999px;padding:10px 24px;font-weight:700;font-size:20px">Ván ${S.round}</div></div>
<div style="flex:1;display:flex;gap:40px;align-items:stretch;padding:28px 64px;min-height:0">${side('banker')}<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;min-width:0">${center}</div>${side('bettor')}</div>
${bottom}<div class="band rev"></div></div>${over}`;
  }
};

/* ======================================================================
   PHONE — each player's device.
   ====================================================================== */
const Phone = {
  room: null, token: null, peer: null, conn: null, v: null, status: 'connecting', lastMsg: 0,
  sel: { round: -1, side: null, amount: CFG.MIN }, sent: false, lastKey: '', deadlineLocal: 0, buzzed5: false,

  init(room) {
    this.room = room.replace(/[^a-z0-9]/gi, '').slice(0, 16);
    document.title = 'Tài Xỉu – Người chơi';
    $('#app').innerHTML = '<div id="phone"></div>';
    this.token = store.get('taixiu-token-' + this.room);
    if (!this.token) { this.token = randId(16); store.set('taixiu-token-' + this.room, this.token); }
    $('#phone').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) this.act(b.dataset.a); });
    this.render();
    if (typeof Peer === 'undefined') { this.status = 'nolib'; this.render(); return; }
    this.connect();
    setInterval(() => this.tick(), 200);
  },
  connect() {
    if (this.status === 'full' || this.status === 'bye') return;
    if (!this.peer || this.peer.destroyed) {
      this.peer = new Peer({ debug: 0 });
      this.peer.on('open', () => this.dial());
      this.peer.on('disconnected', () => { if (!this.peer.destroyed) setTimeout(() => { try { this.peer.reconnect(); } catch (e) {} }, 1500); });
      this.peer.on('error', err => {
        if (err.type === 'peer-unavailable') { this.status = 'notfound'; this.render(); setTimeout(() => this.dial(), 3000); }
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { this.status = 'lost'; this.render(); setTimeout(() => { try { this.peer.destroy(); } catch (e) {} this.peer = null; this.connect(); }, 3000); }
      });
    } else if (this.peer.open) this.dial();
  },
  dial() {
    if (!this.peer || !this.peer.open || this.status === 'full' || this.status === 'bye') return;
    if (this.conn) { try { this.conn.close(); } catch (e) {} }
    const conn = this.peer.connect(PEER_PREFIX + this.room, { reliable: true });
    this.conn = conn;
    conn.on('open', () => { this.lastMsg = Date.now(); conn.send({ t: 'hello', token: this.token }); });
    conn.on('data', m => this.onMsg(m));
    conn.on('close', () => { if (this.conn === conn && !['full', 'bye'].includes(this.status)) { this.status = 'lost'; this.render(); setTimeout(() => this.dial(), 2000); } });
  },
  send(m) { if (this.conn && this.conn.open) { try { this.conn.send(m); } catch (e) {} } },
  onMsg(m) {
    this.lastMsg = Date.now();
    if (!m) return;
    if (m.t === 'full') { this.status = 'full'; this.render(); return; }
    if (m.t === 'bye') { this.status = 'bye'; this.render(); return; }
    if (m.t === 'state') {
      const prev = this.v; this.v = m.v; this.status = 'ok';
      if (!m.v.paused) this.stopArmed = false;
      this.deadlineLocal = Date.now() + (m.v.remain || 0);
      const v = m.v, myTurn = (v.phase === 'bet' && v.role === 'bettor') || (v.phase === 'banker' && v.role === 'banker');
      if (myTurn && this.sel.round !== v.round + ':' + v.phase) {
        this.sel = { round: v.round + ':' + v.phase, side: null, amount: v.role === 'bettor' ? clampBet(v.lastBet, v.bal.bettor) : 0 }; this.sent = false; this.buzzed5 = false;
        if (!prev || prev.phase !== v.phase) vib(200);
      }
      if (prev && prev.phase !== 'result' && v.phase === 'result' && v.res && v.role) {
        const w = v.res.winner; vib(w === v.role ? [60, 40, 60, 40, 120] : w === 'none' ? 80 : [300, 80, 300]);
      }
      this.render();
    }
  },
  tick() {
    if (this.status === 'ok' && Date.now() - this.lastMsg > 10000) { this.status = 'lost'; this.render(); this.dial(); this.lastMsg = Date.now(); }
    const v = this.v, left = v && v.paused ? v.remain : Math.max(0, this.deadlineLocal - Date.now());
    document.querySelectorAll('[data-cd]').forEach(el => { el.textContent = Math.ceil(left / 1000); });
    document.querySelectorAll('[data-ring]').forEach(el => el.style.setProperty('--p', (left / CFG.TURN * 100).toFixed(1) + '%'));
    if (v && !v.paused && !this.sent && ((v.phase === 'bet' && v.role === 'bettor') || (v.phase === 'banker' && v.role === 'banker')) && left <= 5000 && left > 0 && !this.buzzed5) { this.buzzed5 = true; vib([80, 60, 80]); }
  },
  act(a) {
    const v = this.v; if (!v) return;
    if (a === 'role-banker' || a === 'role-bettor') { this.send({ t: 'role', role: a.slice(5) }); return; }
    if (a === 'tai' || a === 'xiu') { this.sel.side = a; this.draft(); this.render(); return; }
    if (a === 'dec') { this.sel.amount = Math.max(CFG.MIN, this.sel.amount - CFG.STEP); this.draft(); this.render(); return; }
    if (a === 'inc') { this.sel.amount = Math.min(maxBet(v.bal.bettor), this.sel.amount + CFG.STEP); this.draft(); this.render(); return; }
    if (a === 'bet' && this.sel.side) { this.sent = true; this.send({ t: 'bet', side: this.sel.side, amount: this.sel.amount }); this.render(); return; }
    if (a === 'play' && this.sel.side) { this.sent = true; this.send({ t: 'play', side: this.sel.side }); this.render(); return; }
    if (a === 'restart') { this.send({ t: 'restart' }); return; }
    if (a === 'pause') { this.send({ t: 'pause' }); return; }
    if (a === 'resume') { this.send({ t: 'resume' }); return; }
    if (a === 'stop') {
      if (!this.stopArmed) { this.stopArmed = true; this.lastKey = ''; this.render(); setTimeout(() => { if (this.stopArmed) { this.stopArmed = false; this.lastKey = ''; this.render(); } }, 3000); return; }
      this.stopArmed = false; this.send({ t: 'stop' }); return;
    }
    if (a === 'retry') { location.reload(); }
  },
  draft() { this.send({ t: 'draft', side: this.sel.side, amount: this.sel.amount }); },

  /* ---------- phone rendering ---------- */
  render() {
    const el = $('#phone'); if (!el) return;
    const html = this.view();
    if (html === this.lastKey) return;
    this.lastKey = html; el.innerHTML = html;
    if (this.v && this.v.phase === 'rolling' && !this.v.paused && this.status === 'ok') startRollAnim(); else stopRollAnim();
    this.tick();
  },
  shell(inner, opts = {}) { return `<div class="band sm"></div>${inner}<div class="band sm rev"></div>${opts.petals ? petalsHTML(16) : ''}`; },
  title() { return `<div style="padding:40px 24px 0;text-align:center"><h1 class="lob" style="margin:0;font-size:60px;line-height:1;color:#C8102E">Tài Xỉu</h1><div class="lob" style="font-size:24px;color:#E0691A;margin-top:6px">Vui Xuân</div></div>`; },
  msg(head, body, btn) {
    return this.shell(`${this.title()}<div class="center-msg"><div style="font-size:22px;font-weight:800">${head}</div><div style="font-size:16px;color:#6B4A40;line-height:1.5">${body}</div>${btn || ''}</div>`);
  },
  top(right) {
    const v = this.v, isK = v.role === 'banker';
    const pb = PAUSABLE.includes(v.phase) && !v.paused ? `<button type="button" class="pbtn" data-a="pause" aria-label="Tạm dừng" title="Tạm dừng">${ICON.pause('#8E0B20')}</button>` : '';
    return `<div class="ph-top" style="gap:10px"><div style="display:flex;align-items:center;gap:10px"><div class="chip" style="background:${isK ? '#F5B700' : '#13938F'};color:${isK ? '#5A0715' : '#fff'};font-size:17px">${ROLE_TXT[v.role]}</div>${pb}</div>${right != null ? right : `<div style="text-align:right"><div style="font-size:13px;color:#6B4A40">Số dư</div><div style="font-size:22px;font-weight:800">${fmt(v.bal[v.role])}</div></div>`}</div>`;
  },
  ring(sub) { return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div class="ring" data-ring style="width:96px;height:96px"><div style="width:76px;height:76px;font-size:36px" data-cd>15</div></div><div style="font-size:15px;color:#6B4A40">${sub}</div></div>`; },
  sideBtns(sel) {
    return `<div class="sides ph-pad" style="padding-top:12px">${['tai', 'xiu'].map(s => `<button type="button" class="sidebtn ${sel === s ? 'on' : ''}" style="--c:${SIDE_COLOR[s]}" data-a="${s}" aria-pressed="${sel === s}"><b>${SIDE_TXT[s]}</b><small>${s === 'tai' ? 'tổng 11–17' : 'tổng 4–10'}</small></button>`).join('')}</div>`;
  },
  view() {
    const st = this.status;
    if (st === 'nolib') return this.msg('Không tải được trò chơi', 'Điện thoại cần có kết nối internet. Hãy kiểm tra wifi rồi thử lại.', `<button class="mainbtn" data-a="retry" style="height:56px;background:#C8102E;color:#fff;font-size:18px;max-width:260px">Thử lại</button>`);
    if (st === 'full') return this.msg('Bàn đã đủ người', 'Bàn này đã có nhà cái và con bạc. Hãy chờ ván sau nhé!');
    if (st === 'bye') return this.msg('Bàn đã đóng', 'Màn hình chính đã tạo bàn mới. Hãy quét lại mã QR trên màn hình.');
    if (st === 'notfound') return this.msg('Chưa thấy bàn chơi', 'Đang thử kết nối lại… Nếu lâu quá, hãy quét lại mã QR trên màn hình chính.');
    if (!this.v || st === 'connecting') return this.msg('Đang vào bàn…', 'Chờ một chút nhé.');
    let body = this.viewGame();
    if (this.v.paused && this.v.role) body += this.viewPause();
    if (st === 'lost') body += `<div style="position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9;background:#3A1410;color:#fff;border-radius:999px;padding:8px 16px;font-size:14px;font-weight:700">Mất kết nối, đang nối lại…</div>`;
    return body;
  },
  viewGame() {
    const v = this.v, ph = v.phase, role = v.role;
    if (!role) {
      if (ph !== 'lobby') return this.msg('Bàn đang chơi', 'Hai người chơi đã vào bàn. Hãy chờ ván sau nhé!');
      const btn = (r) => {
        const isK = r === 'banker', taken = v.taken[r];
        if (taken) return `<button type="button" class="rolebtn" disabled style="background:#F3E6D6;border:3px solid #E6D2BC;color:#8C7468"><div class="ic" style="background:#E6D2BC;padding:15px">${isK ? ICON.crown('#8C7468') : ICON.user('#8C7468')}</div><div style="flex:1"><div style="font-size:26px;font-weight:800">${ROLE_TXT[r]}</div><div style="font-size:15px;margin-top:2px">Đã có người chọn</div></div>${ICON.lock('#8C7468')}</button>`;
        return isK
          ? `<button type="button" class="rolebtn" data-a="role-banker" style="background:#F5B700;border:3px solid #C98F00;color:#5A0715"><div class="ic" style="background:#fff;padding:15px">${ICON.crown('#C8102E')}</div><div style="flex:1"><div style="font-size:26px;font-weight:800">Nhà cái</div><div style="font-size:15px;margin-top:2px">Chọn cửa rồi bấm Play tung xúc xắc</div></div>${ICON.chev('#5A0715')}</button>`
          : `<button type="button" class="rolebtn" data-a="role-bettor" style="background:#13938F;border:3px solid #0D6E6A;color:#fff"><div class="ic" style="background:#fff;padding:15px">${ICON.user('#13938F')}</div><div style="flex:1"><div style="font-size:26px;font-weight:800">Con bạc</div><div style="font-size:15px;margin-top:2px;color:#DDF3EF">Đặt Tài hoặc Xỉu mỗi ván</div></div>${ICON.chev('#fff')}</button>`;
      };
      return this.shell(`${this.title()}<div style="padding:36px 24px 0;font-size:22px;font-weight:800;text-align:center">Chọn vai trò của bạn</div><div style="display:flex;flex-direction:column;gap:18px;padding:24px">${btn('banker')}${btn('bettor')}</div><div style="margin:8px 24px 0;background:#FFE7B8;border-radius:20px;padding:18px 20px;text-align:center"><div style="font-size:15px;color:#6B4A40">Vốn ban đầu</div><div style="font-size:30px;font-weight:800;color:#C8102E">${fmt(CFG.START)}</div></div><div style="margin-top:auto;padding:24px 24px 28px" class="note">Xỉu 4–10 · Tài 11–17 · Bộ ba nhà cái ăn</div>`);
    }
    if (ph === 'lobby' || ph === 'ready') {
      return this.shell(`${this.top()}${this.title()}<div class="center-msg"><div style="font-size:24px;font-weight:800">${ph === 'ready' ? 'Đủ người rồi, sắp bắt đầu!' : 'Đang chờ người chơi còn lại…'}</div><div style="font-size:16px;color:#6B4A40">Bạn là <b>${ROLE_TXT[role]}</b> · vốn ${fmt(v.bal[role])}</div></div>`);
    }
    if (ph === 'over') {
      return `<div style="background:#C8102E;color:#FFF4E2;flex:1;display:flex;flex-direction:column"><div class="band sm" style="background:repeating-linear-gradient(90deg,#F5B700 0 24px,#FFF4E2 24px 48px)"></div>
<div style="padding:64px 24px 0;text-align:center"><div style="width:104px;height:104px;margin:0 auto;border-radius:50%;background:#F5B700;display:flex;align-items:center;justify-content:center"><div style="width:30px;height:30px;background:#C8102E;border-radius:4px"></div></div><h1 class="lob" style="margin:28px 0 0;font-size:52px;line-height:1.1;color:#fff">Hết vốn rồi!</h1><div style="font-size:18px;margin-top:10px;color:#FFE7B8">${ROLE_TXT[v.overWho]} đã hết tiền · bàn dừng lại</div></div>
<div style="margin:32px 24px 0;background:#FFF4E2;border-radius:24px;padding:8px 20px;color:#3A1410"><div style="display:flex;justify-content:space-between;align-items:center;padding:16px 0;border-bottom:2px solid #FBE0B0"><div style="font-size:18px;font-weight:800;color:#C8102E">Nhà cái</div><div style="font-size:24px;font-weight:800">${fmt(v.bal.banker)}</div></div><div style="display:flex;justify-content:space-between;align-items:center;padding:16px 0"><div style="font-size:18px;font-weight:800;color:#13938F">Con bạc</div><div style="font-size:24px;font-weight:800">${fmt(v.bal.bettor)}</div></div></div>
<div style="margin-top:auto;padding:24px 24px 28px"><button type="button" class="mainbtn" data-a="restart" style="height:80px;border-radius:24px;background:#F5B700;color:#5A0715;font-size:26px;box-shadow:0 7px 0 #8E0B20">${ICON.replay}Chơi lại</button><div style="padding-top:16px;font-size:15px;color:#FFE7B8;text-align:center;line-height:1.5">Cả hai về vốn ${fmt(CFG.START)}<br>và chọn lại vai trò từ đầu</div></div>
<div class="band sm" style="background:repeating-linear-gradient(90deg,#FFF4E2 0 24px,#F5B700 24px 48px)"></div></div>`;
    }
    if (ph === 'rolling') return this.shell(`${this.top()}<div class="center-msg">${diceHTML(null, true, true)}<div style="font-size:24px;font-weight:800;color:#C8102E">Đang tung xúc xắc…</div></div>`);
    if (ph === 'result' && v.res) return this.viewResult();

    // bet / banker phases
    if (ph === 'bet' && role === 'bettor' && !this.sent) {
      const max = maxBet(v.bal.bettor), a = this.sel.amount;
      return this.shell(`${this.top()}${this.ring('giây để đặt cược · Ván ' + v.round)}
<div class="ph-pad" style="padding-top:20px;font-size:17px;font-weight:800">Chọn cửa</div>${this.sideBtns(this.sel.side)}
<div class="ph-pad" style="padding-top:22px;font-size:17px;font-weight:800">Mức cược</div>
<div class="stepper" style="margin:12px 24px 0"><button type="button" aria-label="Giảm 10.000" data-a="dec" style="background:#FFE7B8" ${a <= CFG.MIN ? 'disabled' : ''}>${ICON.minus}</button><div style="flex:1;text-align:center;font-size:30px;font-weight:800">${fmt(a)}</div><button type="button" aria-label="Tăng 10.000" data-a="inc" style="background:#F5B700" ${a >= max ? 'disabled' : ''}>${ICON.plus}</button></div>
<div class="note" style="padding:8px 24px 0">Mỗi lần bấm 10.000 · tối đa 1.000.000 và không quá số dư</div>
<div style="margin-top:auto;padding:20px 24px 20px"><button type="button" class="mainbtn" data-a="bet" ${this.sel.side ? '' : 'disabled'} style="height:64px;background:#C8102E;color:#fff;font-size:22px;box-shadow:0 6px 0 #8E0B20">${this.sel.side ? 'Đặt cược' : 'Chọn Tài hoặc Xỉu'}</button><div class="note" style="padding-top:14px">Hết giờ, máy sẽ tự chọn cửa và giữ mức cược ván trước</div></div>`);
    }
    if (ph === 'banker' && role === 'banker' && !this.sent) {
      return this.shell(`${this.top()}
<div style="display:flex;align-items:center;gap:14px;margin:0 24px;background:#DDF3EF;border-radius:20px;padding:14px 18px">${ICON.check('#0D6E6A')}<div style="font-size:15px;color:#0D4F4C;line-height:1.4"><b>Con bạc đã đặt cược.</b><br>Cửa và số tiền được giữ kín đến khi mở bát.</div></div>
<div style="padding-top:20px">${this.ring('giây để chọn và tung · Ván ' + v.round)}</div>
<div class="ph-pad" style="padding-top:20px;font-size:17px;font-weight:800">Nhà cái chọn cửa</div>${this.sideBtns(this.sel.side)}
<div style="margin-top:auto;padding:24px 24px 20px"><button type="button" class="mainbtn" data-a="play" ${this.sel.side ? '' : 'disabled'} style="height:88px;border-radius:24px;background:#F5B700;color:#5A0715;font-size:28px;box-shadow:0 7px 0 #C98F00">${ICON.dice}${this.sel.side ? 'PLAY · Tung xúc xắc' : 'Chọn Tài hoặc Xỉu'}</button><div class="note" style="padding-top:14px">Hết giờ, máy sẽ tự chọn cửa và tung</div></div>`);
    }
    // waiting screens
    let head, sub;
    if (ph === 'bet') { head = role === 'bettor' ? 'Đã gửi cược!' : 'Con bạc đang đặt cược'; sub = role === 'bettor' ? 'Chờ nhà cái chọn cửa…' : 'Chuẩn bị đến lượt bạn chọn cửa'; }
    else { head = role === 'bettor' ? 'Nhà cái đang chọn' : 'Đã chọn cửa!'; sub = role === 'bettor' ? 'rồi bấm Play để tung xúc xắc' : 'Đang tung…'; }
    let mine = '';
    if (role === 'bettor' && v.myBet) mine = `<div class="card2" style="display:flex;justify-content:space-between;align-items:center;width:100%;max-width:320px"><div><div style="font-size:13px;color:#6B4A40">Bạn đã đặt</div><div style="font-size:24px;font-weight:800;color:${SIDE_COLOR[v.myBet.side]}">${SIDE_TXT[v.myBet.side]}</div></div><div style="font-size:22px;font-weight:800">${fmt(v.myBet.amount)}</div></div>`;
    if (role === 'banker' && v.mySide) mine = `<div class="card2" style="width:100%;max-width:320px"><div style="font-size:13px;color:#6B4A40">Bạn đã chọn</div><div style="font-size:24px;font-weight:800;color:${SIDE_COLOR[v.mySide]}">${SIDE_TXT[v.mySide]}</div></div>`;
    return this.shell(`${this.top()}<div class="center-msg">${this.ring('giây · Ván ' + v.round)}<div style="font-size:24px;font-weight:800">${head}</div><div style="font-size:16px;color:#6B4A40">${sub}</div>${mine}</div>`);
  },
  viewPause() {
    const v = this.v, by = v.paused === v.role ? 'Bạn' : BY_TXT[v.paused];
    const what = { ready: 'Sắp bắt đầu ván mới', bet: 'Đang ở lượt con bạc', banker: 'Đang ở lượt nhà cái', rolling: 'Xúc xắc đang lắc dở', result: 'Đang xem kết quả' }[v.phase] || '';
    const t = ['bet', 'banker'].includes(v.phase) ? ` · còn ${Math.ceil(v.remain / 1000)} giây` : '';
    return `<div class="pausewrap" role="dialog" aria-modal="true" aria-label="Tạm dừng"><div class="pausecard">
<div style="width:72px;height:72px;margin:0 auto;border-radius:50%;background:#F5B700;display:flex;align-items:center;justify-content:center"><svg width="34" height="34" viewBox="0 0 24 24" fill="#8E0B20" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg></div>
<h2 class="lob" style="margin:14px 0 0;font-size:44px;color:#C8102E;line-height:1.1">Tạm dừng</h2>
<div style="font-size:17px;margin-top:6px"><b>${by}</b> đã bấm tạm dừng</div>
<div style="font-size:15px;color:#6B4A40;margin-top:4px">${what}${t}</div>
<button type="button" class="mainbtn" data-a="resume" style="margin-top:24px;height:64px;background:#C8102E;color:#fff;font-size:22px;box-shadow:0 6px 0 #8E0B20">${ICON.playi('#fff')}Tiếp tục</button>
<button type="button" class="mainbtn" data-a="stop" style="margin-top:14px;height:52px;background:${this.stopArmed ? '#8E0B20' : '#fff'};color:${this.stopArmed ? '#fff' : '#8E0B20'};border:3px solid ${this.stopArmed ? '#8E0B20' : '#E3B9A0'};font-size:17px">${ICON.stop(this.stopArmed ? '#fff' : '#8E0B20')}${this.stopArmed ? 'Bấm lần nữa để dừng hẳn' : 'Dừng hẳn'}</button>
<div class="note" style="margin-top:12px;line-height:1.5">Dừng hẳn: kết thúc ván, cả hai về vốn ${fmtN(CFG.START)} đ và chọn lại vai trò.</div>
</div></div>`;
  },
  viewResult() {
    const v = this.v, r = v.res, role = v.role, isK = role === 'banker';
    const mySide = isK ? r.bankerSide : r.bettorSide, oSide = isK ? r.bettorSide : r.bankerSide;
    const outcome = r.winner === 'none' ? 'draw' : r.winner === role ? 'win' : 'lose';
    const sum = v.dice[0] + v.dice[1] + v.dice[2];
    const resCard = r.r === 'triple'
      ? `<div style="margin:16px 24px 0;background:#fff;border-radius:22px;padding:16px;border:3px solid #8E0B20;text-align:center"><div style="font-size:38px;font-weight:800;color:#8E0B20;line-height:1">BỘ BA</div><div style="font-size:16px;color:#6B4A40;margin-top:6px">Ba con ${v.dice[0]} · Nhà cái ăn</div></div>`
      : `<div style="display:flex;align-items:center;gap:14px;margin:16px 24px 0;background:#fff;border-radius:22px;padding:10px 18px 10px 10px;border:3px solid ${SIDE_COLOR[r.r]}"><img src="${r.r === 'tai' ? TAI_IMG : XIU_IMG}" alt="${r.r === 'tai' ? 'Chữ Đại – Tài' : 'Chữ Tiểu – Xỉu'}" style="width:86px;height:86px;object-fit:contain"><div><div style="font-size:38px;font-weight:800;color:${SIDE_COLOR[r.r]};line-height:1">${SIDE_TXT[r.r]}</div><div style="font-size:16px;color:#6B4A40;margin-top:4px">${v.dice.join(' + ')} = <b>${sum}</b></div></div></div>`;
    const choices = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px 24px 0"><div class="card2"><div style="font-size:13px;color:#6B4A40">Bạn chọn${(isK ? r.autoK : r.autoB) ? ' (máy chọn)' : ''}</div><div style="font-size:22px;font-weight:800;color:${SIDE_COLOR[mySide]}">${SIDE_TXT[mySide]}</div></div><div class="card2"><div style="font-size:13px;color:#6B4A40">${isK ? 'Con bạc chọn · cược ' + fmtN(r.amount) : 'Nhà cái chọn'}</div><div style="font-size:22px;font-weight:800;color:${SIDE_COLOR[oSide]}">${SIDE_TXT[oSide]}</div></div></div>`;
    let out;
    if (outcome === 'win') out = `<div style="margin:14px 24px 0;background:#FFE58A;border:3px solid #F5B700;border-radius:24px;padding:22px 20px;text-align:center;animation:glow 1.6s ease-in-out infinite"><div class="lob" style="font-size:46px;color:#C8102E;line-height:1">Lộc về!</div><div style="font-size:40px;font-weight:800;color:#8E0B20;line-height:1.25;margin-top:8px">+${fmt(r.amt)}</div><div style="font-size:15px;color:#6B4A40">${isK ? 'con bạc trả cho bạn' : 'nhà cái trả cho bạn'}</div></div>`;
    else if (outcome === 'lose') out = `<div style="display:flex;align-items:flex-end;gap:6px;margin:14px 24px 0;background:#E4F0D6;border:3px solid #4C7A34;border-radius:24px;padding:14px 16px 0 8px;overflow:hidden"><div style="flex:none;width:128px;height:182px;transform-origin:50% 100%;animation:popin .7s ease-out both">${OFFICER_SVG}</div><div style="flex:1;padding-bottom:18px;min-width:0"><div style="display:inline-block;background:#fff;border:2px solid #4C7A34;border-radius:14px;padding:6px 12px;font-size:19px;font-weight:800;color:#2F5A2A;animation:toot .7s ease-in-out infinite">TUÝT TUÝT!</div><div style="font-size:15px;font-weight:700;color:#A30D24;margin-top:10px">${r.r === 'triple' ? 'Ra bộ ba rồi!' : 'Bạn đoán sai rồi'}</div><div style="font-size:32px;font-weight:800;color:#A30D24;line-height:1.15">−${fmt(r.amt)}</div><div style="font-size:14px;color:#3D5A2E">${isK ? 'trả cho con bạc' : 'nộp cho nhà cái'}</div></div></div>`;
    else out = `<div style="margin:14px 24px 0;background:#fff;border:3px dashed #E3B9A0;border-radius:24px;padding:22px 20px;text-align:center"><div style="font-size:20px;font-weight:800">Cùng cửa với ${isK ? 'con bạc' : 'nhà cái'}</div><div style="font-size:36px;font-weight:800;color:#6B4A40;line-height:1.3">±0 đ</div><div style="font-size:15px;color:#6B4A40">Không ai trả ai</div></div>`;
    const end = v.bal.bettor <= 0 || v.bal.banker <= 0;
    return this.shell(`${this.top(`<div style="font-size:15px;font-weight:700;color:#6B4A40">Ván ${v.round}</div>`)}<div style="padding-top:0">${diceHTML(v.dice, true)}</div>${resCard}${choices}${out}
<div style="display:flex;justify-content:space-between;align-items:baseline;margin:14px 24px 0"><div style="font-size:15px;color:#6B4A40">Số dư mới</div><div style="font-size:26px;font-weight:800">${fmt(v.bal[role])}</div></div>
<div style="margin-top:auto;padding:20px 24px 20px"><div class="barbox"><div style="animation-duration:${Math.max(300, v.remain)}ms"></div></div><div style="padding-top:10px;font-size:15px;font-weight:700;text-align:center">${end ? 'Sắp kết thúc…' : 'Ván mới sau 3 giây'}</div></div>`, { petals: outcome === 'win' });
  }
};

/* ---------- start ---------- */
(function boot() {
  const room = new URLSearchParams(location.search).get('room');
  if (room) Phone.init(room); else Host.init();
})();
