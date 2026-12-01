"use strict";
/* ================= 小道具 ================= */
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Number(n).toLocaleString("ja-JP");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const store = {
  get(k, d) { try { const v = localStorage.getItem("gs_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("gs_" + k, JSON.stringify(v)); } catch { } },
};

/* ================= ルール ================= */
const SUBJ = ["国語", "数学", "英語", "理科", "社会"];
const YEARS = ["小学1年", "小学2年", "小学3年", "小学4年", "小学5年", "小学6年", "中学1年", "中学2年", "中学3年", "高校1年", "高校2年", "高校3年"];
const TIER_W = [12, 40, 28, 13, 5, 1.7, 0.3], LO = [0, 1, 3, 5, 7, 10, 15], HI = [0, 2, 4, 6, 9, 13, 20];
const TIER_NAME = ["空回り", "コツコツ", "いい調子", "伸びた", "赤ペン先生", "金の花丸", "覚醒"];
const TIER_COL = ["#5a6687", "#e6ecfb", "#39aaff", "#2fdc80", "#ff3b52", "#ffc93c", "linear-gradient(90deg,#ff3d6e,#ffe14a,#3dc8ff)"];
// 設定1〜6: 東京で 設定4→MARCH、設定5→早慶・旧帝、設定6→東大・京大・医学部 がだいたい中央になるよう合わせた
let DEBUG_SET = null, DEBUG_MIN = null; try { const q = new URLSearchParams(location.search).get("set") || "", v = parseInt(q); if (v >= 1 && v <= 6) { if (q.endsWith("+")) DEBUG_MIN = v; else DEBUG_SET = v; } } catch { }
const TAL_P = [0.268, 0.31, 0.25, 0.11, 0.05, 0.012], TAL_P_EASY = [0.22, 0.26, 0.22, 0.17, 0.10, 0.03], TAL_P_EZ = [0.20, 0.24, 0.20, 0.16, 0.10, 0.10], TAL_M = [0.80, 0.91, 1.0, 1.25, 1.38, 1.6];
const STAGE = [0.85, 0.85, 0.85, 0.9, 0.9, 0.95, 1.1, 1.1, 1.1, 1.05, 1.05, 1.15];
const TYPES = ["早熟", "普通", "晩成"], TYPE_P = [0.25, 0.5, 0.25];
const RUSH_IN = [
  [.06, .06, .14, .14, .2, .2, .12, .12, .1, .04, .04, .04],
  [.02, .02, .05, .05, .1, .1, .2, .2, .2, .12, .12, .12],
  [0, 0, .02, .02, .04, .04, .1, .1, .12, .26, .26, .3]];
const WEIGHTS = { bun: [1.0, 0.6, 1.2, 0.4, 1.0], ri: [0.6, 1.2, 1.1, 1.2, 0.4] };
const BASE_W = [1, 1, 1, 1, 1];   // 中学・高校受験は5教科均等
const GRADES = [[120, "極", "#e8a300"], [110, "SS", "#c99a06"], [90, "S", "#c2187a"], [80, "A", "#8b2fc9"], [70, "B", "#d0352a"], [60, "C", "#d06a10"], [50, "D", "#a88400"], [40, "E", "#2e8a3c"], [20, "F", "#2c78b8"], [0, "G", "#7d8790"]];
const gradeOf = v => GRADES.find(g => v >= g[0]);
const SEI = ["佐藤", "鈴木", "高橋", "田中", "伊藤", "渡辺", "山本", "中村", "小林", "加藤", "吉田", "山田", "松本", "井上", "木村", "斎藤"];
const MEI_M = ["蓮", "湊", "陽翔", "悠真", "樹", "大和", "颯太", "律", "蒼", "朝陽"], MEI_F = ["陽葵", "凛", "結菜", "芽依", "葵", "紬", "さくら", "美咲", "澪", "結衣"];
const T_LABEL = ["国立", "公立", "私立"];
const PUB_WORD = p => p === "東京都" ? "都立" : p === "北海道" ? "道立" : (p === "大阪府" || p === "京都府") ? "府立" : "県立";
const pubLabel = (pref, name) => /市立|区立|町立/.test(name) ? "公立" : PUB_WORD(pref);
const typeLabel = (pref, s) => s.t === 1 ? pubLabel(pref, s.n) : T_LABEL[s.t];

function pickW(rng, w) { let s = 0; for (const x of w) s += x; let u = rng() * s; for (let i = 0; i < w.length; i++) { u -= w[i]; if (u < 0) return i; } return w.length - 1; }
function gauss(rng) { let u = 0; while (u === 0) u = rng(); const v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

const ENG = 2;   // 英語は中1から
const HS_SUBJ = ["国語", "数学", "英語", "物理", "化学", "歴史", "地理", "公民"];
const G5 = [0, 1, 2, 3, 3, 4, 4, 4];   // 高校の科目 → 小中の5教科
const JUKU = { big: { n: "大手進学塾", mul: 1.12, rush: 1.5 }, none: { n: "", mul: 1, rush: 1 }, self: { n: "独学", mul: 1.2, rush: 1.7 } };
// 塾なし(小4〜小6)・公立中(中1〜中3)の各3年間で5%ずつ「才能開花」(設定+2、一生に1回まで)。起きる年は3年のどこかをランダム
const KAIKA_P = 0.05;
// 浪人: 1年=2回転。その1年で成績(同学年偏差値)が前年より「上がる/維持/下がる」を先に決め、2回転に割り振る。
// 大学は本番の出来(前年と一部だけ相関)で決まるので、成績が下がっても良い大学・上がっても下の大学はありうる
let RONIN_P = [[0.2, 0.6, 0.2], [0.12, 0.55, 0.33], [0.07, 0.5, 0.43]];   // 上/維持/下(1浪・2浪・3浪以上)
let RONIN_EC = 0.7;   // 本番の出来の前年との相関
let RONIN_MAG = 1.5;  // 上がる/下がるときの幅(偏差値で 1 + 平均1.5)
const roninK = L => Math.min(L.ronin, 3) - 1;
let _rsd = 0; const roninSD = () => _rsd || (_rsd = stats(SIM.perYear[11]).sd);
// 4浪目からも、浪数が増えるほど下がる確率が上がり続ける(1年ごとに+7%、最大80%)。上がる確率は年ごとに3/4に
function roninP(n) { if (n <= 3) return RONIN_P[n - 1]; const k = n - 3, dn = Math.min(0.8, RONIN_P[2][2] + 0.07 * k), up = Math.max(0.01, RONIN_P[2][0] * Math.pow(0.75, k)); return [up, 1 - up - dn, dn]; }
function roninPlan(L) {
  const c = pickW(L.rng, roninP(L.ronin)), ex = () => 1 + Math.min(7, -Math.log(1 - L.rng()) * RONIN_MAG);
  const dz = c === 0 ? ex() : c === 2 ? -ex() : (L.rng() * 2 - 1) * 0.8;
  return dz * roninSD() / 10;   // 偏差値の変化 → 点数
}
function roninYear(L) {
  if (!L.half) { L.rS0 = score(L); L.rPlan = roninPlan(L); L.rGoal = L.rS0 + L.rPlan; }
  const off = i => (i === ENG && !engOn(L)) || (L.drop && L.drop.includes(i));
  const s0 = score(L), want = L.half ? L.rGoal - s0 : L.rPlan / 2;   // 2回転目で予定の偏差値にぴったり合わせる
  const nz = L.vals.map(() => gauss(L.rng) * 2.5), nm = mean(nz.filter((x, i) => !off(i)));
  const mk = d => L.vals.map((v, i) => off(i) ? 0 : clamp(Math.round(v + d + nz[i] - nm), 0, VMAX) - v);
  let d = want, gains = mk(d);
  for (let it = 0; it < 4; it++) { const t = L.vals.slice(); L.vals = L.vals.map((v, i) => v + gains[i]); const got = score(L) - s0; L.vals = t; d += want - got; gains = mk(d); }
  const tiers = gains.map((g, i) => off(i) ? -1 : g <= 0 ? 0 : g <= 2 ? 1 : g <= 4 ? 2 : g <= 6 ? 3 : 4);
  return { tiers, gains, rush: null, bloom: false, awake: false, kaika: false, best: Math.max(...tiers) };
}
const SELF_P = 0.02;   // 塾に行かなかった子が、小4〜小6の各年に「独学覚醒」する確率(塾より伸びる)
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const topK = (a, k) => a.slice().sort((x, y) => y - x).slice(0, k);
function newLife(rng, name) {
  const good = Math.floor(rng() * 5); let bad = Math.floor(rng() * 4); if (bad >= good) bad++;
  const vals = SUBJ.map(() => 3 + Math.floor(rng() * 10)); vals[ENG] = 0;
  return {
    track: null, route: null, rng, name, year: 0, good, bad, talent: pickW(rng, TAL_P), type: pickW(rng, TYPE_P),
    subj: SUBJ.slice(), vals, rush: 0, rushYears: [], lamps: [], hist: [], bloom: 0,
    rainbow: 0, gold: 0, scoreHist: [], baseHist: [],
    jh: null, hs: null, jhMul: 1, hsMul: 1, juku: null,
  };
}
const isHS = L => L.vals.length === 8;
const g5 = (L, i) => isHS(L) ? G5[i] : i;
// 高1のはじめに理科を物理・化学に、社会を歴史・地理・公民に分ける
function splitHS(L) {
  if (isHS(L)) return; const v = L.vals, n = () => Math.round(gauss(L.rng) * 4);
  L.vals = [v[0], v[1], v[2], v[3] + n(), v[3] + n(), v[4] + n(), v[4] + n(), v[4] + n()].map(x => clamp(x, 0, VMAX));
  L.subj = HS_SUBJ.slice();
}
const engOn = L => L.vals[ENG] > 0;
// 5教科にまとめた値(文理で理科・社会の数え方が変わる)
function c5v(v, track) {
  if (v.length === 5) return v;
  const sci = [v[3], v[4]], soc = [v[5], v[6], v[7]];
  const s = track === "bun" ? Math.max(...sci) : mean(sci);
  const o = track === "bun" ? mean(topK(soc, 2)) : track === "ri" ? Math.max(...soc) : mean(soc);
  return [v[0], v[1], v[2], s, o];
}
const wOf = L => { const w = (L.track ? WEIGHTS[L.track] : BASE_W).slice(); if (!engOn(L)) w[ENG] = 0; return w; };
const wsum = (v, w) => { let s = 0, t = 0; for (let i = 0; i < 5; i++) { s += w[i] * v[i]; t += w[i]; } return s / t; };
const wscore = (L, w) => wsum(c5v(L.vals, L.track), w);
const score = L => wscore(L, wOf(L));
const base = L => { const w = BASE_W.slice(); if (!engOn(L)) w[ENG] = 0; return wsum(c5v(L.vals, null), w); };
const trackScore = (L, t) => wsum(c5v(L.vals, t), WEIGHTS[t]);
/* ---- 大学入試の点数(v は高校8科目の点) ---- */
const EXAM = {
  p: { bun: { 私立: [["国語", v => v[0]], ["英語", v => v[2]], ["社会(選択)", v => Math.max(v[5], v[6], v[7])]] },
       ri: { 私立: [["数学", v => v[1]], ["英語", v => v[2]], ["理科(選択)", v => Math.max(v[3], v[4])]] } },
  n: { bun: { 共通テスト: [["国語", v => v[0]], ["数学", v => v[1]], ["英語", v => v[2]], ["地歴公民①", v => topK(v.slice(5), 1)[0]], ["地歴公民②", v => topK(v.slice(5), 2)[1]], ["理科", v => Math.max(v[3], v[4])]],
             二次試験: [["国語", v => v[0]], ["英語", v => v[2]], ["数学か地歴", v => Math.max(v[1], topK(v.slice(5), 1)[0])]] },
       ri: { 共通テスト: [["国語", v => v[0]], ["数学", v => v[1]], ["英語", v => v[2]], ["物理", v => v[3]], ["化学", v => v[4]], ["地歴公民", v => topK(v.slice(5), 1)[0]]],
             二次試験: [["数学", v => v[1]], ["英語", v => v[2]], ["物理", v => v[3]], ["化学", v => v[4]]] } },
};
const partScore = (parts, v) => mean(parts.map(([, f]) => f(v)));
function routeScore(v, track, route) { const P = EXAM[route][track]; const ks = Object.keys(P); return mean(ks.map(k => partScore(P[k], v))); }
// 100 = 全国トップレベル。100〜120は「明確な得意科目」: 伸びはゆっくり、本番のブレも小さくなり、120(日本一)はブレなし
const VMAX = 120; let TD = { k: 1.5, p: 1 };
function overGain(L, t, raw, bloom, v) {
  if (t < 0) return 0;
  const g = Math.max(t > 0 ? 1 : 0, Math.round(raw)) + (bloom ? 15 : 0);
  if (v + g <= 100) return g;
  const below = Math.max(0, 100 - v), x = (g - below) * TD.k * Math.pow((VMAX - Math.max(v, 100)) / (VMAX - 100), TD.p);
  return below + Math.floor(x) + (L.rng() < x - Math.floor(x) ? 1 : 0);
}
// 本番のブレ。浪人の受け直しは前年の当日の出来(得意不得意)を一部引き継ぐ
const noisy = (L, rng) => {
  if (!L.ronin || !L.nz) L.nz = L.vals.map(() => gauss(rng) * 4);
  if (L.ronin) L.nz = L.nz.map(x => x * RONIN_EC + gauss(rng) * 4 * Math.sqrt(1 - RONIN_EC * RONIN_EC));
  const e = L.nz;
  return L.vals.map((x, i) => clamp(x + e[i] * (x <= 100 ? 1 : (VMAX - x) / (VMAX - 100)), 0, VMAX));
};
function stageMul(L) {
  let m = STAGE[L.year];
  if (L.juku && L.year >= 3 && L.year <= 5) m *= JUKU[L.juku].mul;
  if (L.year >= 6 && L.year <= 8) m *= L.jhMul; if (L.year >= 9) m *= L.hsMul; return m;
}
// 設定1〜6(内部): 上の色の出やすさと、数字の上がり幅の両方に効く
const SET_G = [0.85, 0.92, 1.0, 1.22, 1.34, 1.52];
const halfOn = L => L.year >= 6;              // 中学・高校は前期・後期の2回ずつ(6段階)
const stepOf = L => L.year < 6 ? L.year : 6 + (L.year - 6) * 2 + (L.half || 0);
const STEP_N = 18;
function rollYear(L) {
  if (L.ronin) return roninYear(L);
  let awake = false; if (L.juku === "none" && L.year >= 3 && L.year <= 5 && (L.half || 0) === 0 && L.rng() < SELF_P) { L.juku = "self"; awake = true; }
  let kaika = false;
  if (!L.kaika && (L.half || 0) === 0) {
    if (L.year === 3 && L.kz3 == null) L.kz3 = (L.juku === "none" || L.juku === "self") && L.rng() < KAIKA_P ? 3 + Math.floor(L.rng() * 3) : -1;
    if (L.year === 6 && L.kz6 == null) L.kz6 = (L.sim ? L.jhMul === 1 : !L.jh) && L.rng() < KAIKA_P ? 6 + Math.floor(L.rng() * 3) : -1;
    if (L.year === L.kz3 || L.year === L.kz6) { L.kaika = L.talent + 1; L.talent = Math.min(5, L.talent + 2); kaika = true; }
  }
  let rush = null;
  if (L.rush > 0) { if (L.rush < 4 && L.rng() < 0.6) { L.rush++; rush = "keep"; } else if (L.rng() < 0.12) { L.rush++; rush = "revive"; } else { L.rush = 0; rush = "end"; } }   // 終わるはずが12%で暗転から復活
  const hs = halfOn(L) ? 0.55 : 1;
  const rIn = RUSH_IN[L.type][L.year] * (L.juku && L.year <= 5 ? JUKU[L.juku].rush : 1) * (halfOn(L) ? 0.55 : 1);
  if (L.rush === 0 && rush !== "end" && L.rng() < rIn) { L.rush = 1; rush = "in"; }
  const m = TAL_M[L.talent] * (L.prefMul || 1) * stageMul(L) * (L.rush ? 1.6 : 1);
  const bloom = L.rng() < (L.rush ? 0.012 : 0.003) * hs;
  const tiers = L.vals.map((v, i) => {
    if (i === ENG && !engOn(L)) return -1;
    if (L.drop && L.drop.includes(i)) return -1;   // 私立にしぼって受験で使わなくなった科目は回さない
    const g = g5(L, i);
    const off = (L.track === "bun" && g === 3) || (L.track === "ri" && g === 4) ? 0.6 : 1;   // 受験で使わない科目は伸びにくい
    const mm = m * off * (g === L.good ? 1.25 : g === L.bad ? 0.8 : 1) * (v >= 85 ? 0.55 : v >= 70 ? 0.8 : 1) * (i === ENG && L.year <= 8 ? 1.5 : 1);
    return pickW(L.rng, TIER_W.map((w, k) => w * Math.pow(mm, k)));
  });
  const gains = tiers.map((t, i) => t < 0 ? 0 : Math.min(VMAX - L.vals[i], overGain(L, t, (LO[t] + Math.floor(L.rng() * (HI[t] - LO[t] + 1))) * SET_G[L.talent] * hs, bloom, L.vals[i])));
  return { tiers, gains, rush, bloom, awake, kaika, best: Math.max(...tiers) };
}
function applyYear(L, o, end = true) {
  for (let i = 0; i < L.vals.length; i++) L.vals[i] = clamp(L.vals[i] + o.gains[i], 0, VMAX);
  L.lamps[stepOf(L)] = o.best; L.rushYears[stepOf(L)] = !!L.rush; L.hist.push(o.tiers);
  L.gold += o.tiers.filter(t => t === 5).length; L.rainbow += o.tiers.filter(t => t === 6).length; if (o.bloom) L.bloom++;
  if (end) { L.scoreHist.push(score(L)); L.baseHist.push(base(L)); }
}
// 中1で英語を始めるときは、ほかの教科の平均の6〜8割から(小学校の英語活動・塾ぶん)
const engStart = (L, rng) => { const o = L.vals.filter((v, i) => i !== ENG), m = o.reduce((a, b) => a + b, 0) / o.length; return Math.max(4, Math.round(m * (0.6 + rng() * 0.2))); };
const peerMul = h => clamp(1 + (h - 50) * 0.004, 0.94, 1.12);
const autoTrack = (L, rng) => { const d = trackScore(L, "ri") - trackScore(L, "bun") + gauss(rng) * 3; return d > 1 ? "ri" : "bun"; };
const JUKU_LINE = 0.35;

/* ================= 同学年の分布(起動時に3万人を回す) ================= */
const SIM_N = 30000; let SIM = null, PRE = null;
function stats(a) { let m = 0; for (const x of a) m += x; m /= a.length; let v = 0; for (const x of a) v += (x - m) ** 2; return { mean: m, sd: Math.sqrt(v / a.length) }; }
function simulate(pre) {
  const rng = mulberry32(20261130);
  const perYear = Array.from({ length: 12 }, () => new Float32Array(SIM_N));
  const baseY = [new Float32Array(SIM_N), new Float32Array(SIM_N)];
  const ex = { bun: { p: [], n: [] }, ri: { p: [], n: [] } };
  for (let n = 0; n < SIM_N; n++) {
    const L = newLife(rng, ""); L.sim = true;
    for (let y = 0; y < 12; y++) {
      L.year = y;
      if (y === 3) { const f = pre ? topFrac(pre.perYear[2], score(L)) : 0.5; L.juku = f <= JUKU_LINE && rng() < 0.6 ? "big" : "none"; }
      if (y === 6) { if (L.vals[ENG] === 0) L.vals[ENG] = engStart(L, rng); L.jhMul = L._jz != null && L._jz > 58 && rng() < 0.5 ? peerMul(L._jz - 1) : 1; }
      if (y === 9) { L.hsMul = peerMul((L._hz ?? 50) - 1); splitHS(L); }
      if (y === 10) L.track = autoTrack(L, rng);
      if (y >= 6) { L.half = 0; applyYear(L, rollYear(L), false); L.half = 1; }
      applyYear(L, rollYear(L)); L.half = 0; perYear[y][n] = score(L);
      if (y === 5 || y === 8) { const k = y === 5 ? 0 : 1, b = base(L); baseY[k][n] = b; const z = pre ? 50 + 10 * (b - pre.bst[k].mean) / pre.bst[k].sd : 50; if (k === 0) L._jz = z; else L._hz = z; }
    }
    const v = noisy(L, rng);
    ex[L.track].p.push(routeScore(v, L.track, "p")); ex[L.track].n.push(routeScore(v, L.track, "n"));
  }
  perYear.forEach(a => a.sort()); baseY.forEach(a => a.sort());
  const exam = {}, est = {};
  for (const t of ["bun", "ri"]) { exam[t] = {}; est[t] = {}; for (const r of ["p", "n"]) { exam[t][r] = Float32Array.from(ex[t][r]).sort(); est[t][r] = stats(exam[t][r]); } }
  return { perYear, baseY, exam, est, bst: baseY.map(stats), riShare: ex.ri.p.length / SIM_N };
}
// 高校の進学実績から見た「その高校の標準的な進学先の大学偏差値」(表の大学偏差値の物差しで)
// 灘・開成78→東大・京大70、72→阪大・東北64、66→千葉・横国・明治58、60→地方国立・関大52、52→日東駒専44、45→ボーダーフリー37
// 進学実績は合格者数(併願の重複あり)なので、実際の進学先はそこから1.5ほど下げて見る
const hsAnchor = h => h - 9.5, HS_BAND = 6;
// 基本は本番の偏差値で決まる。高校の標準から±6を超えて離れたときだけ、はみ出た分を4割に縮める
const correctH = (h0, hsH) => { const a = hsAnchor(hsH), d = h0 - a; return Math.abs(d) <= HS_BAND ? h0 : a + Math.sign(d) * (HS_BAND + (Math.abs(d) - HS_BAND) * 0.4); };
function build() { if (!PRE) PRE = simulate(null); if (!SIM) SIM = simulate(PRE); return SIM; }
function upper(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] <= x) lo = mid + 1; else hi = mid; } return lo; }
function lower(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] < x) lo = mid + 1; else hi = mid; } return lo; }
// 大学入試の順位: 上位0.1%の線から120(天下無双)までは、点数がそのまま難易度に効く(対数で直線)。120なら理三の線より上
let Q_TOP = 1.5e-5;
const Q_TAIL = 0.001;
function uFrac(a, x, rng) { const n = a.length, t = a[n - Math.ceil(n * Q_TAIL)]; if (x <= t) return topFrac(a, x, rng); return Q_TAIL * Math.pow(Q_TOP / Q_TAIL, Math.min(1, (x - t) / (VMAX - t))); }
function topFrac(a, x, rng) { const lb = lower(a, x), ub = upper(a, x); return (a.length - ub + (rng ? rng() : 0.5) * (ub - lb)) / a.length; }
// 上位 r の人たちだけの平均とばらつき(中学受験の受験者層)
function topStats(sorted, r) { const k = Math.max(50, Math.floor(sorted.length * r)); return stats(sorted.subarray(sorted.length - k)); }

/* ================= 都道府県・学校 ================= */
const PREFS = Object.keys(DATA.pref);
let SCH = null;   // schools.json
const schoolsReady = Promise.resolve(SCHOOLS_RAW).then(j => {
  SCH = { hs: {}, jh: {}, natHs: [], natJh: [] };
  const conv = (pref, a) => a.map(([n, t, h, g, id]) => ({ n, t, h, g, pref, id }));
  for (const p of PREFS) { SCH.hs[p] = conv(p, j.hs[p] || []); SCH.jh[p] = conv(p, j.jh[p] || []); }
  // 全国区の超上位校(県外からも受けられる)
  // 全国区＝寮や全国募集があり県外から受けられる学校（偏差値の線＋個別に足し引き）
  const pickN = (lst, kind) => lst.map(([p, n]) => SCH[kind][p].find(s => s.n === n)).filter(Boolean);
  SCH.natHs = pickN(j.natHs, "hs"); SCH.natJh = pickN(j.natJh, "jh");
  SCH.meta = j.meta;
}).catch(() => { SCH = null; });

/* ================= 大学 ================= */
const UNIV_TOTAL = DATA.univ.reduce((a, u) => a + u.p, 0);   // 0.586
// 理系の学部しかない大学は文系の進路に出さない(逆も同じ)。そのぶんの人数は同じ側の大学に割り振る
const RI_ONLY = new Set(["東京科学大学", "名古屋工業大学", "東京農工大学", "電気通信大学", "京都工芸繊維大学", "東京海洋大学", "九州工業大学", "帯広畜産大学", "豊橋技術科学大学", "室蘭工業大学", "長岡技術科学大学", "北見工業大学", "豊田工業大学", "芝浦工業大学", "工学院大学", "東邦大学", "東京電機大学", "北里大学", "大阪工業大学", "千葉工業大学"]);
const BUN_ONLY = new Set(["一橋大学", "東京外国語大学", "小樽商科大学", "高崎経済大学", "武蔵大学", "國學院大學", "成城大学", "明治学院大学", "立命館アジア太平洋大学", "西南学院大学", "獨協大学", "愛知大学", "関西外国語大学", "東京経済大学", "大阪経済大学", "大東文化大学", "亜細亜大学", "桃山学院大学"]);
// 東大だけは科類に分ける(偏差値は東大全体の値と各科類の難しさの差からの推定、在籍者は前期定員の比で按分)
const TODAI = [["文科一類", 72.5, 0, 401], ["文科二類", 71.0, 0, 353], ["文科三類", 70.5, 0, 469], ["理科一類", 71.0, 1, 1108], ["理科二類", 70.0, 1, 532], ["理科三類", 75.5, 1, 97]];
const UNIV_L = DATA.univ.flatMap(u => u.n !== "東京大学" ? [u] : TODAI.map(([k, h, ri, cap]) => ({ ...u, n: `東京大学 ${k}`, b: h, r: h, he: true, todai: ri ? "ri" : "bun", p: u.p * cap / 2960, ug: Math.round(u.ug * cap / 2960) })));
// 女子大は男子の進路に出さない(その分の人数は他の大学に割り振る)
const WOMEN_U = new Set(["お茶の水女子大学", "奈良女子大学", "東京女子大学", "日本女子大学", "京都女子大学", "同志社女子大学", "武庫川女子大学", "津田塾大学"]);
function ladderFor(track, pref, sex) {
  const P = DATA.pref[pref], key = track === "bun" ? "b" : "r", ru = P.univ / 100;
  const pool = UNIV_L.filter(u => !(track === "bun" ? RI_ONLY : BUN_ONLY).has(u.n) && (!u.todai || u.todai === track) && !(sex === "m" && WOMEN_U.has(u.n))), keep = UNIV_TOTAL / pool.reduce((a, u) => a + u.p, 0);
  const univ = pool.slice().sort((a, b) => b[key] - a[key] || b.ug - a.ug)
    .map(u => ({ ...u, h: u[key], hEst: u.he || (track === "bun" ? u.bo : u.ro), univ: true, pp: u.p * keep / UNIV_TOTAL * ru }));
  const rest = 1 - ru - P.tan / 100 - P.sen / 100;
  const list = univ.concat([
    { n: "短期大学", k: "x", univ: false, p: P.tan / 100, pp: P.tan / 100 },
    { n: "専門学校", k: "x", univ: false, p: P.sen / 100, pp: P.sen / 100 },
    { n: "就職・その他", k: "x", univ: false, p: rest, pp: rest }]);
  let c = 0; for (const x of list) { x.c0 = c; c += x.pp; x.c1 = c; }
  list[list.length - 1].c1 = 1;
  return list;
}
const oneIn = p => p >= 0.1 ? (Math.round(1 / p * 10) / 10) : Math.round(1 / p);
$("tTodai") && ($("tTodai").textContent = fmt(oneIn(DATA.univ.find(u => u.n === "東京大学").p)));

/* ================= 音 ================= */
/* ================= 音(すべてその場で合成する。素材ファイルは使わない) =================
   元サイトの「場面ごとの音」の割り当てを参考に、同じ役目の音を Web Audio で作っている:
   レバー / 回転中のカチカチ / 停止(色ごとに高さが上がる) / 赤・金・虹の当たり / 予告 / カットイン /
   リーチの溜め / プツン(電源断) / 大爆発 / 確変突入・継続・終了と専用BGM / 点数の数え上げ /
   ランクアップ / 立場の上下 / 分かれ道の登場・決定 / 合格発表のドラムロール・一段ずつ・不合格 / 結果カード / 設定の玉 */
const Sound = (() => {
  let ctx = null, master = null, bus = null, noiseBuf = null, on = store.get("snd", true);
  let spinT = null, bgm = null; const VOL = 1.0;
  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 3; comp.knee.value = 8;
      master = ctx.createGain(); master.gain.value = on ? VOL : 0; bus = ctx.createGain(); bus.gain.value = 2.2; bus.connect(comp); comp.connect(master); master.connect(ctx.destination);
      // 余韻: 合成した残響(2.8秒)を薄く足す
      const rv = ctx.createConvolver(), len = ctx.sampleRate * 2.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      rv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .45; bus.connect(rv); rv.connect(wet); wet.connect(comp);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
    return ctx;
  }
  const T = () => ctx.currentTime;
  // 1音: 周波数 f(配列なら滑らせる)、長さ d、波形、音量 g、開始 t
  function tone(f, d = .1, type = "square", g = .05, t = 0, f2 = null, attack = .004) {
    if (!ctx || !on) return; const s = T() + t, o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
    v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(g, s + attack); v.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(v).connect(bus); o.start(s); o.stop(s + d + .05);
  }
  function noise(d = .3, g = .2, t = 0, lp = 2000, lp2 = null, hp = 0) {
    if (!ctx || !on) return; const s = T() + t, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    src.buffer = noiseBuf; f.type = "lowpass"; f.frequency.setValueAtTime(lp, s); if (lp2) f.frequency.exponentialRampToValueAtTime(lp2, s + d);
    let last = f; if (hp) { const h = ctx.createBiquadFilter(); h.type = "highpass"; h.frequency.value = hp; f.connect(h); last = h; }
    v.gain.setValueAtTime(g, s); v.gain.exponentialRampToValueAtTime(0.0001, s + d);
    src.connect(f); last.connect(v).connect(bus); src.start(s); src.stop(s + d + .05);
  }
  const coin = (n, span, g = .025) => { for (let i = 0; i < n; i++) { const f = 1800 + Math.random() * 1600, t = .05 + Math.random() * span; tone(f, .07, "triangle", g, t); tone(f * 1.5, .09, "sine", g * .7, t + .03); } };
  const arp = (fs, gap, g, t0 = 0, type = "triangle") => fs.forEach((f, i) => tone(f, i === fs.length - 1 ? .9 : .32, type, g, t0 + i * gap));
  const thump = (t = 0, g = .35) => { tone(140, .22, "sine", g, t, 45); noise(.08, .12, t, 900); };
  const C = 523.25;
  const api = {
    get on() { return on; },
    toggle() { on = !on; store.set("snd", on); if (master) master.gain.setTargetAtTime(on ? VOL : 0, T(), .02); if (!on) api.bgm(false); return on; },
    unlock() { ensure(); ctx && ctx.state === "suspended" && ctx.resume(); },
    tap() { tone(1320, .05, "square", .05, 0, 990); tone(1980, .04, "sine", .04, .02); },
    press() { noise(.05, .25, 0, 3000); tone(220, .08, "square", .05, 0, 110); },                         // レバー
    spinStart(slow) { api.spinStop(); spinT = setInterval(() => tone(1100 + Math.random() * 150, .018, "square", .012), slow ? 110 : 58); },
    spinStop() { if (spinT) { clearInterval(spinT); spinT = null; } },
    tick() { tone(1250, .02, "square", .015); },
    stop(t, i = 0) {                                                                                     // 停止音: 色が上がるほど高く太く
      if (t <= 3) { tone([330, 440, 587, 698][Math.max(0, t)] * (1 + i * .012), .07, "square", [.03, .035, .045, .055][Math.max(0, t)]); noise(.03, .05, 0, 4000); return; }
      tone(440, .06, "square", .03);
      if (t === 4) { api.kyui(.06); arp([C, C * 1.26, C * 1.5, C * 2], .055, .06, 0, "square"); thump(0, .25); coin(4, .35); }
      if (t === 5) api.gold(); if (t === 6) api.rainbow();
    },
    // パチンコの確変風: 「キュイン」(急上昇する矩形波＋ビブラート)を重ね、ブラス風の和音ファンファーレと鐘
    // キュイン: 回数を重ねるごとに間隔が詰まり、音も少しずつ高く短くなる(加速)
    kyuin(n = 2, g = .07, total = 0, skip = 0) {
      if (!ctx || !on) return; let at = 0, gap = .3, dur = .34;
      if (total) { let sum = 0, gg = .3; for (let k = 0; k < n - 1; k++) { sum += gg; gg = Math.max(.085, gg * .8); } const sc = (total - .3) / sum; gap *= sc; }
      let off = 0;
      for (let k = 0; k < n; k++) { if (k === skip) off = at; if (k < skip) { at += gap; gap = Math.max(.085 * (total ? (total - .3) / 1.6 : 1), gap * .8); dur = Math.max(.14, dur * .88); continue; } const s0 = T() + at - off, up = Math.pow(1.045, k), f0 = 700 * up, f1 = 2600 * up, d = dur;
        [["square", 1], ["sawtooth", 1.007]].forEach(([ty, det]) => { const o = ctx.createOscillator(), v = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
          o.type = ty; o.frequency.setValueAtTime(f0 * det, s0); o.frequency.exponentialRampToValueAtTime(f1 * det, s0 + d * .47); o.frequency.setValueAtTime(f1 * det, s0 + d * .6);
          lfo.frequency.value = 28 + k * 3; lg.gain.value = 60 * up; lfo.connect(lg).connect(o.frequency);
          v.gain.setValueAtTime(.0001, s0); v.gain.exponentialRampToValueAtTime(g, s0 + .015); v.gain.setValueAtTime(g, s0 + d * .5); v.gain.exponentialRampToValueAtTime(.0001, s0 + d);
          o.connect(v).connect(bus); o.start(s0); lfo.start(s0); o.stop(s0 + d + .05); lfo.stop(s0 + d + .05); });
        at += gap; gap = Math.max(.085 * (total ? (total - .3) / 1.6 : 1), gap * .8); dur = Math.max(.14, dur * .88); }
    },

    brass(fs, t = 0, d = .5, g = .05) {
      if (!ctx || !on) return; const s0 = T() + t, f = ctx.createBiquadFilter(), v = ctx.createGain();
      f.type = "lowpass"; f.frequency.setValueAtTime(600, s0); f.frequency.exponentialRampToValueAtTime(4200, s0 + .06); f.frequency.exponentialRampToValueAtTime(1800, s0 + d);
      v.gain.setValueAtTime(.0001, s0); v.gain.exponentialRampToValueAtTime(g, s0 + .03); v.gain.setValueAtTime(g * .8, s0 + d * .7); v.gain.exponentialRampToValueAtTime(.0001, s0 + d + .25);
      f.connect(v).connect(bus);
      fs.forEach(fr => [1, 1.006, .994].forEach(det => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr * det; o.connect(f); o.start(s0); o.stop(s0 + d + .3); }));
    },
    bell(f, t = 0, g = .05) { tone(f, 1.6, "sine", g, t); tone(f * 2.76, .9, "sine", g * .45, t); tone(f * 5.4, .5, "sine", g * .25, t); },
    // 「キュイーン」: 一気に駆け上がって、高いところでビブラートしながら伸ばす1回
    kyuinL(g = .07, d = 1.0) {
      if (!ctx || !on) return; const s0 = T();
      [["square", 1], ["sawtooth", 1.006]].forEach(([ty, det]) => { const o = ctx.createOscillator(), v = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = ty; o.frequency.setValueAtTime(600 * det, s0); o.frequency.exponentialRampToValueAtTime(2700 * det, s0 + .22); o.frequency.linearRampToValueAtTime(2900 * det, s0 + d);
        lfo.frequency.setValueAtTime(14, s0); lfo.frequency.linearRampToValueAtTime(30, s0 + d); lg.gain.setValueAtTime(20, s0); lg.gain.linearRampToValueAtTime(90, s0 + d); lfo.connect(lg).connect(o.frequency);
        v.gain.setValueAtTime(.0001, s0); v.gain.exponentialRampToValueAtTime(g, s0 + .02); v.gain.setValueAtTime(g, s0 + d * .7); v.gain.exponentialRampToValueAtTime(.0001, s0 + d);
        o.connect(v).connect(bus); o.start(s0); lfo.start(s0); o.stop(s0 + d + .05); lfo.stop(s0 + d + .05); });
    },
    // 赤の「キュウイ」: 短く上がって、少し落ちて、もう一度上がる
    kyui(g = .06) {
      if (!ctx || !on) return; const s0 = T();
      [["square", 1], ["sawtooth", 1.006]].forEach(([ty, det]) => { const o = ctx.createOscillator(), v = ctx.createGain();
        o.type = ty; o.frequency.setValueAtTime(800 * det, s0); o.frequency.exponentialRampToValueAtTime(2100 * det, s0 + .08); o.frequency.exponentialRampToValueAtTime(1550 * det, s0 + .17); o.frequency.exponentialRampToValueAtTime(2500 * det, s0 + .3);
        v.gain.setValueAtTime(.0001, s0); v.gain.exponentialRampToValueAtTime(g, s0 + .012); v.gain.setValueAtTime(g, s0 + .26); v.gain.exponentialRampToValueAtTime(.0001, s0 + .4);
        o.connect(v).connect(bus); o.start(s0); o.stop(s0 + .45); });
    },
    kakuhen(big) { api.kyuin(big ? 10 : 14, .07, big ? 1.8 : 2.4, big ? 3 : 4); thump(.1, .5); },   // 最初のゆっくりした数回は削って短く   // 確変風: キュインが加速しながら連続(前のファンファーレと同じくらいの長さ)

    gold() { api.kyuinL(.07); arp([C, C * 1.26, C * 1.5, C * 2, C * 2.52, C * 3], .06, .07, 0, "sawtooth"); arp([C * 2, C * 2.52, C * 3, C * 4], .07, .05, .4, "triangle"); thump(0, .4); tone(C * 4, 1.6, "sine", .05, .45); tone(C * 2, 1.8, "triangle", .04, .45); coin(14, 1.4); },
    rainbow() { api.kakuhen(true); noise(1.6, .07, .7, 9000, 2000, 3000); },
    yokoku(l) { for (let i = 0; i < Math.min(4, l - 1); i++) tone(900 + l * 120 + i * 140, .09, "sine", .05, i * .08); if (l >= 4) tone(200, .35, "sawtooth", .04, .05, 1200); if (l >= 5) tone(300, .6, "sawtooth", .05, .1, 2400); if (l >= 6) { noise(.2, .25, .1, 6000); tone(1600, .5, "square", .04, .2, 3200); } },
    cutIn() { noise(.25, .3, 0, 9000, 600, 800); thump(.05, .45); },                                      // シュッ＋ドン
    word() { thump(0, .5); noise(.15, .18, 0, 7000, 1500, 1000); },
    reachStart(big) { api.spinStart(true); tone(big ? 180 : 240, big ? 1.2 : .9, "sawtooth", .045, 0, big ? 1800 : 1200, .1); },
    reachStop() { api.spinStop(); },
    cut() { api.spinStop(); api.bgmDuck(true); tone(800, .35, "square", .08, 0, 40); noise(.12, .2, 0, 1500); },  // プツン
    // 低レアの着地: F〜Dは「てててん」と3音で下がる、Cは控えめに3音で上がる(キュインは鳴らさない)
    lowLand(fi) { thump(0, .35); noise(.18, .12, 0, 2500, 300); const f = fi >= 3 ? [C, C * 1.26, C * 1.5] : fi === 2 ? [C * 1.5, C * 1.26, C] : [C * 1.26, C, C * .75];
      f.forEach((x, i) => tone(x, i === 2 ? .55 : .1, "square", .045, .12 + i * .13)); },
    whoosh() { noise(.9, .18, 0, 6000, 400, 2500); },
    boom(tier = 6) {
      noise(1.4, .7, 0, 3000, 120); tone(90, 1, "sine", .6, 0, 30); noise(.6, .35, .08, 9000, 2000, 3000); thump(.02, .6);
      setTimeout(() => { tier >= 6 ? api.rainbow() : tier === 5 ? api.gold() : api.stop(4); api.bgmDuck(false); }, 260);
    },
    chance(l) { api.yokoku(l); },
    fan() { api.rainbow(); },
    rushIn() { api.kakuhen(false); api.bgm(true); },
    rushKeep() { arp([C * 1.5, C * 2, C * 2.52, C * 3], .07, .06, 0, "square"); thump(0, .35); coin(6, .6); },
    rushEnd() { api.bgm(false); tone(600, .6, "sawtooth", .06, 0, 60); },
    // 確変中の曲(短いループを合成)
    // 確変中の曲: 明るい長調のループ(C→Am→F→G、跳ねるベース、裏拍のハイハット、2・4拍のクラップ、16分のきらきらメロディ)
    // 確変中の曲: 激しめ(約145BPMの16分刻み。4つ打ちキック、裏拍オープンハット、2・4拍スネア、刻むノコギリ波ベース、パワーコード、鋭いリード)
    bgm(go) {
      if (bgm) { clearInterval(bgm.id); bgm = null; }
      if (!go || !ensure() || !on) return;
      const n = m => 261.63 * Math.pow(2, m / 12), roots = [-3, -7, -5, -8];   // Am → F → G → E
      const lead = [12, 12, 15, 12, 17, 15, 12, 10,  12, 12, 15, 17, 19, 17, 15, 12,
                    9, 12, 13, 12, 17, 13, 12, 9,   10, 12, 14, 15, 19, 17, 15, 11];
      let k = 0; bgm = { duck: false, id: setInterval(() => {
        if (bgm.duck) { k++; return; }
        const step = k % 16, bar = Math.floor(k / 16) % 4, r = roots[bar];
        if (step % 4 === 0) { tone(150, .16, "sine", .5, 0, 42); noise(.02, .12, 0, 2500); }                 // キック
        if (step === 4 || step === 12) noise(.14, .28, 0, 6000, 1500, 1200);                                  // スネア
        if (step % 4 === 2) noise(.08, .1, 0, 14000, null, 7000); else noise(.02, .04, 0, 14000, null, 8000); // ハット
        tone(n(r - 24 + (step % 2 ? 12 : 0)), .09, "sawtooth", .04);                                        // 刻むベース
        if (step === 0 || step === 6 || step === 10) [0, 7, 12].forEach(i => tone(n(r - 12 + i), .22, "sawtooth", .022));   // パワーコード
        if (step % 2 === 0) { const m = lead[(Math.floor(k / 2)) % 32]; tone(n(m + r + 3), .1, "square", .03); tone(n(m + r + 15), .08, "sawtooth", .012); }
        k++;
      }, 104) };
    },


    bgmOn() { return !!bgm; },
    bgmDuck(d) { if (bgm) bgm.duck = d; },
    count(k = 0) { tone(1400 + k * 900, .025, "square", .012); },
    gradeUp(i = 0) { arp([C * 2, C * 3], .06, .05, 0, "triangle"); },
    role(up) { if (up) { arp([C, C * 1.5, C * 2], .07, .06, 0, "square"); tone(C * 3, .3, "sine", .04, .2); } else { tone(300, .15, "square", .04); tone(220, .2, "square", .04, .12); } },
    forkIn() { noise(.5, .07, 0, 10000, 3000, 4000); arp([C * 1.5, C * 2, C * 2.52, C * 3], .06, .05, 0, "triangle"); tone(C * 4, 1.1, "sine", .035, .26); thump(.02, .3); coin(5, .35); },   // キラッと上がるチャイム
    pick() { thump(0, .45); arp([C * 1.5, C * 2, C * 3], .05, .06, .03, "square"); },
    heart() { tone(70, .16, "sine", .7, 0, 40); noise(.05, .1, 0, 300); tone(62, .2, "sine", .55, .19, 36); },
    tap() { tone(1500, .03, "square", .02); },
    stamp() { thump(0, .6); noise(.1, .2, 0, 1200); },
    lose() { tone(392, .4, "sawtooth", .05, 0, 98); noise(.4, .1, .1, 600); [330, 262, 196].forEach((f, i) => tone(f, .35, "triangle", .05, .3 + i * .22)); },
    fail() { [392, 330, 262, 196].forEach((f, i) => tone(f, .3, "triangle", .06, i * .2)); },
    drum(d = 1.3) { for (let t = 0; t < d; t += .055) noise(.05, .06 + t * .08, t, 1400); thump(d, .6); },
    step(i = 0) { tone(500 * Math.pow(1.06, Math.min(i, 12)), .05, "square", .03); },
    cardIn(r) { tone(300, .7, "sawtooth", .04, 0, 1800, .2); setTimeout(() => { thump(0, .5); r >= 2 ? api.rainbow() : r === 1 ? api.gold() : arp([C, C * 1.26, C * 1.5], .07, .05); }, 780); },
    pip(i, last, high) { tone(900 * Math.pow(1.12, i), .08, "square", .04); if (last) { high ? api.rainbow() : arp([C * 2, C * 2.52, C * 3], .06, .05); if (high) coin(8, .7); } },
    start() { arp([C, C * 1.26, C * 1.5, C * 2], .07, .06, 0, "square"); thump(.28, .35); },
  };
  return api;
})();

/* ================= 粒・光の演出 ================= */
const fxc = $("fx"), fxg = fxc.getContext("2d"); let W = 0, H = 0, DPR = 1, raf = 0, lastT = 0; const PTS = [];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function resizeFx() { DPR = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; fxc.width = W * DPR; fxc.height = H * DPR; fxg.setTransform(DPR, 0, 0, DPR, 0, 0); }
addEventListener("resize", resizeFx); resizeFx();
function fxTick(now) {
  const dt = Math.min(.033, (now - lastT) / 1000 || .016); lastT = now; fxg.clearRect(0, 0, W, H);
  for (let i = PTS.length - 1; i >= 0; i--) {
    const p = PTS[i]; p.t += dt; if (p.t >= p.life) { PTS.splice(i, 1); continue; } const k = p.t / p.life;
    if (p.kind === "ring") { fxg.globalCompositeOperation = "lighter"; fxg.globalAlpha = (1 - k) * .9; fxg.strokeStyle = p.c; fxg.lineWidth = p.w * (1 - k) + 1; fxg.beginPath(); fxg.arc(p.x, p.y, Math.max(.5, 8 + (p.r1 - 8) * (1 - Math.pow(1 - k, 3))), 0, 6.283); fxg.stroke(); continue; }
    p.vy += p.gr * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === "spark") { fxg.globalCompositeOperation = "lighter"; fxg.globalAlpha = 1 - k * k; fxg.fillStyle = p.c; const s = Math.max(.3, p.s * .8 * (1 - k * .6)); fxg.beginPath(); fxg.arc(p.x, p.y, s, 0, 6.283); fxg.fill(); if (PTS.length < 140) { fxg.globalAlpha *= .28; fxg.beginPath(); fxg.arc(p.x, p.y, s * 2.1, 0, 6.283); fxg.fill(); } }
    else if (p.kind === "star") { fxg.globalCompositeOperation = "lighter"; fxg.globalAlpha = Math.sin(Math.min(1, k * 1.2) * 3.14); fxg.fillStyle = p.c; fxg.save(); fxg.translate(p.x, p.y); fxg.rotate(p.rot); fxg.beginPath(); for (let a = 0; a < 4; a++) { fxg.lineTo(0, -p.s); fxg.rotate(.785); fxg.lineTo(0, -p.s * .22); fxg.rotate(.785); } fxg.fill(); fxg.restore(); }
    else { fxg.globalCompositeOperation = "source-over"; fxg.globalAlpha = k > .8 ? (1 - k) * 5 : 1; fxg.fillStyle = p.c; fxg.save(); fxg.translate(p.x, p.y); fxg.rotate(p.rot); fxg.scale(1, Math.cos(p.t * p.flip)); fxg.fillRect(-p.s, -p.s * .55, p.s * 2, p.s * 1.1); fxg.restore(); }
  }
  fxg.globalAlpha = 1; fxg.globalCompositeOperation = "source-over"; raf = PTS.length ? requestAnimationFrame(fxTick) : 0;
}
const kick = () => { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(fxTick); } };
const FX = {
  burst(x, y, { n = 24, colors = ["#fff"], speed = 420, life = .8, size = 3, gravity = 700, kind = "spark" } = {}) {
    if (calm) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .75); PTS.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .2, gr: gravity, s: size * (.6 + Math.random() * .9), c: colors[i % colors.length], t: 0, life: life * (.6 + Math.random() * .7), rot: Math.random() * 6, vr: (Math.random() - .5) * 10, flip: 6 + Math.random() * 10 }); }
    kick();
  },
  ring(x, y, c = "#fff", r1 = 160, w = 10) { PTS.push({ kind: "ring", x, y, c, r1, w, t: 0, life: .55 }); kick(); },
  rain(colors, n = 90, kind = "confetti") { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) PTS.push({ kind, x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 120, vy: 180 + Math.random() * 260, gr: 240, s: 3 + Math.random() * 4, c: colors[i % colors.length], t: 0, life: 2.2 + Math.random() * 1.4, rot: Math.random() * 6, vr: (Math.random() - .5) * 9, flip: 5 + Math.random() * 9 }); kick(); },
  clear() { PTS.length = 0; },
};
const GOLDS = ["#fff7c9", "#ffe066", "#ffc93c", "#ffa20d", "#ffffff"], RAINBOW = ["#ff3d6e", "#ff9a3d", "#ffe14a", "#3dff9a", "#3dc8ff", "#9a6bff", "#ffffff"], REDS = ["#ff2e4d", "#ff9aa8", "#ffffff"];
// 旧来の呼び方(数・色)も使えるようにしておく
function burst(x, y, n, cols) { FX.burst(x, y, { n, colors: cols, speed: 200 + n * 5, life: .9 }); }
function flash(col) { const f = $("flash"); f.style.background = col; f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); }

const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
let toastT = 0; function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 1800); }

/* ================= 画面 ================= */
const SCREENS = ["scrGacha", "scrTitle", "scrSlot", "scrFork", "scrExam", "scrStage", "scrResult"];
function show(id) { SCREENS.forEach(k => $(k).classList.toggle("on", k === id)); window.scrollTo({ top: 0 }); fit(); if (id === "scrSlot") { clearTimeout(show.t); show.t = setTimeout(rushBgm, 2200); } }
// 確変中はスロット画面に戻ったら(カットインが終わるころ)曲を流し直す。回すときも確認。合格発表・本番の日は止めたまま
function rushBgm() { if (L && L.rush > 0 && L.year < 12 && !L.ronin && $("scrSlot").classList.contains("on") && !document.querySelector(".ov-cut.on,#ovDay.on") && !Sound.bgmOn()) Sound.bgm(true); }
// どの画面もスクロールなしで1画面に収める(はみ出すぶんだけ全体を縮める)
// 実際に見える高さ(Safariの下のツールバーやホームバーのぶんを除く)
function viewH() {
  let p = $("vhProbe"); if (!p) { p = document.createElement("div"); p.id = "vhProbe"; p.style.cssText = "position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)"; document.body.appendChild(p); }
  const cs = getComputedStyle(p), ins = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  const h = Math.min(innerHeight, (window.visualViewport && visualViewport.height) || innerHeight, document.documentElement.clientHeight || innerHeight);
  return h - ins;
}
function fit() {
  const a = $("app"), scr = document.querySelector(".scr.on"); if (!a || !scr) return;
  a.style.zoom = ""; a.style.minHeight = ""; const need = scr.offsetHeight + 24, z = Math.min(1, viewH() / need);
  if (z < .995) a.style.zoom = Math.max(.6, z).toFixed(3);
  // iPhoneは16px未満の入力欄に触れると勝手に拡大するので、縮小ぶん文字を大きくして防ぐ
  const zz = parseFloat(a.style.zoom) || 1; a.style.minHeight = (innerHeight / zz) + "px"; document.querySelectorAll("input,select,textarea").forEach(el => el.style.fontSize = Math.ceil(16 / zz + .5) + "px");
}
addEventListener("resize", () => fit()); if (window.visualViewport) visualViewport.addEventListener("resize", () => fit());
let L = null, U = { busy: false, fast: false };
let form = { mode: store.get("mode", store.get("hard", false) ? "hard" : "normal"), get hard() { return this.mode === "hard"; }, track: store.get("track", "bun"), sex: store.get("sex", "m"), pref: store.get("pref", "東京都") };
if (!DATA.pref[form.pref]) form.pref = "東京都";
$("ttPref").innerHTML = PREFS.map(p => `<option value="${p}">${p}</option>`).join("");
function paintPrefFacts() {
  const P = DATA.pref[form.pref];
  $("ttPrefFacts").innerHTML = `中受率 <b>${P.jhRate.toFixed(1)}%</b> ・ 大学進学率 <b>${P.univ.toFixed(1)}%</b> ・ 専門学校 <b>${P.sen.toFixed(1)}%</b>`;
}
function paintTitle() {
  const lives = store.get("lives", 0), best = store.get("best", null);
  $("ttLife").textContent = `${lives + 1}回目の人生`; $("app").dataset.hard = form.hard ? "1" : ""; zkCount(); $("app").dataset.mode = form.mode; document.querySelectorAll("[data-mode-btn]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.modeBtn === form.mode)));
  $("ttBest").textContent = best ? `これまでの最高：${best.n}（同い年の約${fmt(best.one)}人に1人）` : "";
  document.querySelectorAll("#ttSex button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === form.sex)));
  $("ttPref").value = form.pref; paintPrefFacts();
  $("ttName").value = store.get("name", "");
}
document.querySelectorAll("#ttSex button").forEach(b => b.addEventListener("click", () => { form.sex = b.dataset.v; paintTitle(); }));
$("ttPref").addEventListener("change", e => { form.pref = e.target.value; paintPrefFacts(); });
$("ttForm").addEventListener("submit", async e => { e.preventDefault(); Sound.unlock(); Sound.pick(); $("ttStart").textContent = "準備中…"; await schoolsReady; $("ttStart").textContent = "入学する"; startLife(); });

// 都道府県の難しさ: 大学進学率が低い県ほど塾・学校・まわりの環境が薄く、伸びにくい(東京=1.00、いちばん低い県=0.86)
function prefMul(pref) { const rs = PREFS.map(p => DATA.pref[p].univ), mn = Math.min(...rs), mx = Math.max(...rs); return 0.86 + 0.14 * (DATA.pref[pref].univ - mn) / (mx - mn); }
function startLife() {
  const typed = $("ttName").value.trim().slice(0, 8);
  store.set("name", typed); store.set("sex", form.sex); store.set("pref", form.pref);
  const seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0; const rng = mulberry32(seed);
  const name = typed || `${SEI[Math.floor(Math.random() * SEI.length)]} ${(form.sex === "f" ? MEI_F : MEI_M)[Math.floor(Math.random() * 10)]}`;
  L = newLife(rng, name); L.hard = !!form.hard; L.mode = form.mode; const TP = L.hard ? TAL_P : L.mode === "easy" ? TAL_P_EZ : TAL_P_EASY; if (!L.hard) L.talent = pickW(L.rng, TP); if (DEBUG_SET) L.talent = DEBUG_SET - 1; if (DEBUG_MIN) { const w = TP.map((p, i) => i >= DEBUG_MIN - 1 ? p : 0); L.talent = pickW(L.rng, w); } L.pref = form.pref; L.prefMul = prefMul(form.pref); L.sex = form.sex; U = { busy: false, fast: false };
  build();
  $("trackChip").textContent = form.pref;
  $("yrName").textContent = name; $("yrSchool").textContent = "地元の公立小学校";
  buildRail(); buildReels(); paintHud(); paintScore(null); marquee("ボタンを押して1年を回す");
  $("cab").classList.remove("rush"); delete $("cab").dataset.edge;
  show("scrSlot");
}
function buildRail() {
  const g = [["小学校", 6], ["中学", 6], ["高校", 6]];
  $("rail").innerHTML = g.map(([l, n]) => `<div class="grp" style="flex:${n}"><div class="lamps">${'<i class="lamp"></i>'.repeat(n)}</div><span class="glabel">${l}</span></div>`).join("");
}
function paintRail() {
  [...document.querySelectorAll(".rail .lamp")].forEach((el, i) => {
    el.className = "lamp" + (i === stepOf(L) && L.lamps[i] == null ? " now" : "") + (L.rushYears[i] ? " rush" : "");
    if (L.lamps[i] != null) el.dataset.t = L.lamps[i]; else delete el.dataset.t;
  });
}
function buildReels() {
  $("reels").dataset.n = L.drop ? L.subj.length - L.drop.length : engOn(L) || L.subj.length > 5 ? L.subj.length : 4; setTimeout(fit, 0);
  $("reels").innerHTML = L.subj.map((s, i) => `<div class="reel${g5(L, i) === L.good ? " good" : g5(L, i) === L.bad ? " bad" : ""}${(i === ENG && !engOn(L)) || (L.drop && L.drop.includes(i)) ? " locked" : ""}${(L.track === "bun" && g5(L, i) === 3) || (L.track === "ri" && g5(L, i) === 4) ? " off" : ""}" data-i="${i}">
    <span class="sub">${s}</span><span class="plate"><span class="grade"></span><span class="val"></span></span>
    <div class="win"><div class="cell t1">${i === ENG && !engOn(L) ? "中1〜" : "?"}</div></div><div class="gauge"><i></i></div></div>`).join("");
  for (let i = 0; i < L.vals.length; i++) paintPlate(i, false);
}
function paintPlate(i, animate) {
  const el = $("reels").children[i], v = L.vals[i], [, g, col] = gradeOf(v), ge = el.querySelector(".grade"), ve = el.querySelector(".val");
  const changed = ge.textContent && ge.textContent !== g;
  if (i === ENG && !engOn(L) && v === 0) { ge.textContent = "—"; ge.style.color = ""; ve.textContent = ""; el.querySelector(".gauge i").style.width = "0"; return; }
  ge.textContent = g; ge.style.color = col; ve.textContent = v;
  const bar = el.querySelector(".gauge i"); bar.style.width = (v / VMAX * 100) + "%"; bar.style.background = col;
  if (animate) { ve.classList.remove("bump"); void ve.offsetWidth; ve.classList.add("bump"); if (changed) { ge.classList.remove("pop"); void ge.offsetWidth; ge.classList.add("pop"); } }
}
const yrLabel = L => (L.ronin && L.year >= 11 ? `浪人${L.ronin}年目` : YEARS[Math.min(L.year, 11)]) + (halfOn(L) && L.year < 12 ? (L.half ? " 後期" : " 前期") : "");
function paintHud() { $("yrMain").textContent = yrLabel(L); $("spinSub").textContent = yrLabel(L); paintRail(); }
function paintScore(delta) {
  const s = score(L); $("score").textContent = s.toFixed(1);
  const d = $("delta"); if (delta != null) { d.textContent = (delta < 0 ? "−" : "+") + Math.abs(delta).toFixed(1); d.classList.add("show"); setTimeout(() => d.classList.remove("show"), 1200); }
  const S = SIM;
  if (L.scoreHist.length) { const f = topFrac(S.perYear[Math.min(11, L.scoreHist.length - 1)], s); L.rankName = rankOf(f); $("rank").innerHTML = `${L.rankName} <small>(上位 ${pctTxt(f)})</small>`; }
  else $("rank").textContent = "—";
}
function pctTxt(f) { const p = f * 100; return p < 1 ? `${p.toFixed(2)}<small>%</small>` : p < 10 ? `${p.toFixed(1)}<small>%</small>` : `${Math.round(p)}<small>%</small>`; }
function marquee(t, mode = "") { const m = $("marquee"); m.dataset.mode = ""; void m.offsetWidth; m.dataset.mode = mode; m.textContent = t; }
function schoolLine() {
  const s = L.year >= 9 ? L.hs : L.year >= 6 ? L.jh : null;
  $("yrSchool").textContent = s ? `${s.n}（${typeLabel(s.pref, s)}）` : L.year >= 6 ? "地元の公立中学校" : "地元の公立小学校";
}

const wait = ms => sleep(U.fast ? Math.min(ms, 30) : ms);
// カットイン類はタップで飛ばせる(出た直後の誤タップだけ無視)
const skipWait = ms => new Promise(r => { if (U.fast) return setTimeout(r, Math.min(ms, 30)); const t0 = performance.now(); let done = false;
  const fin = () => { if (done) return; done = true; clearTimeout(id); removeEventListener("pointerdown", on, true); r(); };
  const on = () => { if (performance.now() - t0 > 180) fin(); }; const id = setTimeout(fin, ms); addEventListener("pointerdown", on, true); });
/* ---- 演出: カットイン・フリーズ・揺れ ---- */
const fxLayer = document.createElement("div"); fxLayer.className = "cutin"; fxLayer.innerHTML = '<div class="ci-band"><b class="ci-main"></b><span class="ci-sub"></span></div><div class="ci-tap">画面タップで次へ</div>'; document.body.appendChild(fxLayer);
const blackout = document.createElement("div"); blackout.className = "blackout"; document.body.appendChild(blackout);
async function cutin(main, sub = "", kind = "gold", ms = 1100, hold = false) {
  fxLayer.querySelector(".ci-main").textContent = main; fxLayer.querySelector(".ci-main").style.fontSize = `min(58px, ${(86 / Math.max(4, [...main].length)).toFixed(1)}vw)`; fxLayer.querySelector(".ci-sub").textContent = sub;
  fxLayer.dataset.kind = kind; fxLayer.querySelector(".ci-band").style.animationDuration = (U.fast ? 300 : ms) + "ms"; fxLayer.classList.remove("go"); void fxLayer.offsetWidth; fxLayer.classList.add("go");
  if (!hold || U.fast) { await skipWait(ms); fxLayer.classList.remove("go"); return; }
  fxLayer.classList.add("hold"); await sleep(250); fxLayer.classList.add("tapok");
  await new Promise(r => fxLayer.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); r(); }, { once: true }));
  Sound.press(); fxLayer.classList.add("out"); await sleep(280); fxLayer.classList.remove("go", "hold", "tapok", "out");
}
function shake(px = 8) { const a = $("app"); a.style.setProperty("--sh", px + "px"); a.classList.remove("shake"); void a.offsetWidth; a.classList.add("shake"); }
/* ---- 演出: 大文字・画面ふち・画面色・お祭り・電源断・担任カットイン ---- */
const mk = (cls, html = "") => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; document.body.appendChild(d); return d; };
const ovWord = mk("ovWord", "<b></b><small></small>"), ovEdge = mk("ovEdge"), ovGlow = mk("ovGlow"), ovCrt = mk("ovCrt"),
  ovChar = mk("ovChar", '<div class="ch-band"><span class="ch-who">担任</span><b class="ch-line"></b></div>');
async function word(t, kind = "gold", ms = 1000, sub = "", hard = false) {
  ovWord.querySelector("b").textContent = t; ovWord.querySelector("small").textContent = sub; ovWord.dataset.kind = kind;
  ovWord.classList.remove("on"); void ovWord.offsetWidth; ovWord.classList.add("on"); Sound.word();
  await (hard ? sleep(ms) : skipWait(ms)); ovWord.classList.remove("on");
}
function edge(l) { ovEdge.dataset.l = l || ""; }
function glow(kind, ms = 1200) { ovGlow.dataset.kind = kind; ovGlow.classList.remove("on"); void ovGlow.offsetWidth; ovGlow.classList.add("on"); setTimeout(() => ovGlow.classList.remove("on"), ms); }
function party(kind = "gold", at) {
  const p = at || { x: innerWidth / 2, y: innerHeight * .42 }, cols = kind === "rainbow" ? RAINBOW : kind === "gold" ? GOLDS : REDS;
  flash(kind === "rainbow" ? "rgba(255,255,255,.9)" : "rgba(255,201,60,.5)");
  FX.burst(p.x, p.y, { n: kind === "rainbow" ? 90 : 55, colors: cols, speed: 620, life: 1.1, size: 3.4 });
  FX.burst(p.x, p.y, { n: 18, colors: cols, speed: 380, life: 1.2, size: 9, kind: "star", gravity: 200 });
  FX.ring(p.x, p.y, cols[1], 240, 14); FX.rain(cols, kind === "rainbow" ? 80 : 50); glow(kind, 1600); shake(kind === "rainbow" ? 14 : 8);
}
async function crtOff(hold) { ovCrt.classList.remove("on"); void ovCrt.offsetWidth; ovCrt.classList.add("on"); await wait(900); if (hold) { blackout.style.transition = "none"; blackout.classList.add("on"); void blackout.offsetWidth; } ovCrt.classList.remove("on"); }
async function charCut(line, kind = "gold", ms = 1000) {
  ovChar.querySelector(".ch-line").textContent = line; ovChar.dataset.kind = kind;
  ovChar.classList.remove("on"); void ovChar.offsetWidth; ovChar.classList.add("on"); Sound.cutIn();
  await skipWait(ms); ovChar.classList.remove("on");
}
// 点数を数え上げる
async function countUp(el, from, to, ms = 520) {
  if (U.fast || to - from < .05) { el.textContent = to.toFixed(1); return; }
  const t0 = performance.now(); let n = 0;
  while (true) { const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = (from + (to - from) * e).toFixed(1); if (n++ % 2 === 0) Sound.count(k); if (k >= 1) break; await sleep(30); }
  el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
}
// 予告の出し方(元サイトの「本当より弱く出す/たまに嘘の赤」の比率を参考)
function yokokuOf(o, r) {
  const b = o.bloom ? 6 : o.best;
  if (b >= 6) return r < .6 ? 0 : r < .85 ? 2 : 3;   // 大当たりはあえて静かに回す
  if (b === 5) return r < .75 ? 5 : r < .88 ? 4 : 0;
  if (b === 4) return r < .5 ? 4 : r < .7 ? 3 : 0;
  if (b === 3) return r < .3 ? 3 : r < .45 ? 2 : 0;
  return r < .04 ? 4 : r < .12 ? 2 : 0;
}
const CHAR = { 6: ["天才か…", "別人みたいだ", "目の色が変わった"], 5: ["本物だ", "やるじゃないか", "先生も驚いた"], 4: ["変わったな", "いい顔してる", "その調子"] };
async function freeze() {   // プツンと切れる → 暗転したまま止まる → 大爆発
  if (U.fast) return; Sound.cut(); edge(0); await crtOff(true); await sleep(1500);
  blackout.classList.remove("on"); blackout.style.transition = ""; $("reels").classList.remove("paused"); Sound.boom(6); party("rainbow", centerOf($("reels")));
}
const QUIPS = CHAR;
// 学年での立場
const RANKS = [[0.01, "学年トップ"], [0.05, "上位5%"], [0.1, "上位10%"], [0.3, "上位30%"], [0.6, "真ん中"], [1.01, "下のほう"]];
const rankOf = f => RANKS.find(r => f < r[0])[1];
const rankIx = n => RANKS.findIndex(r => r[1] === n);

async function spin() {
  rushBgm();
  if (U.busy) { if (!U.noskip) U.fast = true; return; }
  if (!L || L.year > 11 || !$("scrSlot").classList.contains("on")) return;
  U.busy = true; U.fast = false; $("spinBtn").classList.add("busy"); Sound.unlock(); Sound.press();
  if (L.year === 6 && L.vals[ENG] === 0) { L.vals[ENG] = engStart(L, L.rng); unlockEng(); }
  const before = score(L), prevRank = L.rankName, prevG = L.vals.map(v => gradeOf(v)[1]);
  const o = rollYear(L);
  const yearEnd = !halfOn(L) || L.half === 1;
  const yokoku = yokokuOf(o, L.rng()); U.noskip = o.best >= 5 || o.bloom || o.rush === "in" || o.kaika;
  if (o.kaika) {   // 暗転 → 虹色の最大演出(スキップ不可)
    U.noskip = true; const tint0 = $("app").dataset.tint;
    Sound.cut(); await crtOff(true); await sleep(1100); blackout.classList.remove("on"); blackout.style.transition = "";
    $("app").dataset.tint = "rainbow"; document.body.classList.add("kaikaOn"); Sound.boom(6); Sound.rainbow(); party("rainbow");
    setTimeout(() => party("rainbow", { x: innerWidth * .25, y: innerHeight * .3 }), 450); setTimeout(() => party("rainbow", { x: innerWidth * .75, y: innerHeight * .55 }), 900); setTimeout(() => { Sound.kakuhen(false); party("rainbow"); }, 1400);
    await word("才能開花", "kaika", 3000, "素質が上がった！", true);
    document.body.classList.remove("kaikaOn"); $("app").dataset.tint = tint0 || "";
  }
  if (o.awake) { Sound.kakuhen(false); party("gold"); await word("独学覚醒", "rainbow", 1500, "塾に行かずに、自分で勉強に火がついた（小6まで伸びが1.2倍）"); $("yrSchool").textContent = "地元の公立小学校・独学で覚醒"; }
  if (o.rush === "in") { $("cab").classList.add("rush"); Sound.rushIn(); party("rainbow"); await word("確変突入！", "rush", 1400, "継続率60%　金と虹が出やすくなる"); marquee("確変 1回目　継続率60%", "rush"); }
  else if (o.rush === "keep") { Sound.rushKeep(); await word("確変継続", "rush", 800, `確変 ${L.rush}回目`); marquee(`確変 ${L.rush}回目　継続率60%`, "rush"); }
  else if (o.rush === "revive") {   // 終わったと見せて、暗転から復活
    U.noskip = true; Sound.rushEnd(); marquee("確変終了", ""); $("cab").classList.remove("rush"); $("app").dataset.tint = ""; await sleep(1000);
    Sound.cut(); await crtOff(true); await sleep(1300); blackout.classList.remove("on"); blackout.style.transition = "";
    Sound.boom(6); party("rainbow"); $("cab").classList.add("rush"); $("app").dataset.tint = "rainbow"; Sound.rushIn();
    await word("確変復活！", "rush", 1400, `確変 ${L.rush}回目　まだ終わらない`); marquee(`確変 ${L.rush}回目　継続率60%`, "rush");
  }
  else if (o.rush === "end") { Sound.rushEnd(); marquee("確変終了", ""); $("cab").classList.remove("rush"); await wait(450); }
  else marquee(yrLabel(L) + (halfOn(L) ? "" : "の1年"), "");
  const cells = [...document.querySelectorAll(".reel .cell")];
  cells.forEach((c, i) => { if (o.tiers[i] >= 0) c.className = "cell spin"; });
  const roll = () => cells.forEach(c => { if (c.classList.contains("spin") && !c.querySelector(".strip")) { c.style.setProperty("--rowh", c.clientHeight + "px"); c.innerHTML = stripHTML(); } });
  roll();
  let tick = setInterval(roll, 55); Sound.spinStart(false);
  const tSpin = performance.now();
  if (yokoku >= 2) {
    $("cab").dataset.edge = yokoku; edge(yokoku >= 4 ? yokoku : 0);
    marquee(yokoku >= 6 ? "！？ 何かが起きる" : yokoku === 5 ? "大チャンス！" : yokoku === 4 ? "チャンス！" : yokoku === 3 ? "いい予感" : "…？", yokoku >= 5 ? "gold" : yokoku >= 3 ? "chance" : "");
    Sound.yokoku(yokoku); if (yokoku >= 5) shake(4); if (yokoku >= 6) glow("rainbow", 900);
    await wait(yokoku >= 5 ? 750 : 480);
    const cc = yokoku >= 6 ? 1 : yokoku === 5 ? .6 : yokoku === 4 ? .35 : 0;
    if (L.rng() < cc) await charCut(CHAR[yokoku][Math.floor(L.rng() * 3)], yokoku >= 6 ? "rainbow" : yokoku === 5 ? "gold" : "red", 950);
  }
  await wait(Math.max(0, 380 - (performance.now() - tSpin)));
  // 高い色ほど後に止める(リーチ)。虹の1/3は一度「+0」で死んだふりをしてから復活する
  const order = L.vals.map((_, i) => i).filter(i => o.tiers[i] >= 0).sort((a, b) => o.tiers[a] - o.tiers[b] || a - b);
  const blackRoll = !U.fast && L.rng() < 1 / 6;   // 暗転は大当たりのときでも6回に1回くらい
  let highLeft = order.filter(i => o.tiers[i] === 5).length, reached = false; const hidden = [];
  for (let k = 0; k < order.length; k++) {
    const i = order[k], t = o.tiers[i], c = cells[i];
    if (t === 5 && !U.fast && !reached) {
      reached = true; Sound.reachStart(highLeft >= 2 || t === 6); marquee(highLeft >= 2 ? "まだ来る…！" : "最後の1枚…", "gold");
      $("reels").classList.add("reach"); cells.forEach(x => x.classList.contains("spin") && x.classList.add("slow"));
      await decel(c, highLeft >= 2 ? 800 : 600); Sound.reachStop();
    } else if (t === 5 && !U.fast) await decel(c, 400);
    await wait(110);
    if (t === 6 && blackRoll) { c.className = "cell t1 landed hold"; setNum(c, "+" + Math.floor(L.rng() * 3)); Sound.stop(1, k); hidden.push(i); }
    else if (t === 6) { c.className = "cell t6 landed"; setNum(c, "+" + o.gains[i]); floatUp(c, o.gains[i], 6); Sound.stop(6, k); party("rainbow", centerOf(c)); await wait(400); }
    else {
      c.className = `cell t${t} landed${o.gains[i] < 0 ? " down" : ""}`; setNum(c, o.gains[i] < 0 ? "−" + (-o.gains[i]) : t === 0 ? "±0" : "+" + o.gains[i]); floatUp(c, o.gains[i], t);
      Sound.stop(t, k);
      const p = centerOf(c);
      if (t === 4) { FX.burst(p.x, p.y, { n: 22, colors: REDS, speed: 300, life: .6 }); FX.ring(p.x, p.y, "#ff3b52", 90, 6); }
      if (t === 5) { FX.burst(p.x, p.y, { n: 60, colors: GOLDS, speed: 460, life: .9 }); FX.burst(p.x, p.y, { n: 8, colors: GOLDS, kind: "star", size: 8, speed: 260, gravity: 150 }); FX.ring(p.x, p.y, "#ffc93c", 150, 10); flash("rgba(255,201,60,.45)"); glow("gold", 900); shake(6); }
    }
    if (t === 5) highLeft--;
  }
  clearInterval(tick); Sound.spinStop(); $("reels").classList.remove("reach"); edge(0);
  if (hidden.length || (o.bloom && blackRoll)) {
    marquee(o.best >= 5 ? "まずまず…" : "地味な半年…", ""); await wait(900);   // 普通に止まったように見せる
    await freeze();
    for (const i of hidden) { const c = cells[i]; c.className = "cell t6 landed"; setNum(c, "+" + o.gains[i]); floatUp(c, o.gains[i], 6); FX.burst(centerOf(c).x, centerOf(c).y, { n: 70, colors: RAINBOW, speed: 480 }); }
    if (o.bloom) cells.forEach((c, i) => { if (o.tiers[i] >= 0 && !hidden.includes(i)) { c.className = `cell t${Math.max(4, o.tiers[i])} landed`; setNum(c, "+" + o.gains[i]); } });
    if (hidden.length && !o.bloom) await word(L.rng() < .4 ? "復活" : "覚醒", "rainbow", 1100);
  }
  $("app").dataset.tint = o.bloom || o.best >= 6 ? "rainbow" : o.best === 5 ? "gold" : o.best === 4 ? "red" : L.rush ? "rainbow" : "";
  const allBloom = !o.bloom && o.tiers.filter(t => t >= 0).every(t => t >= 4);
  if (o.bloom && !blackRoll) { party("rainbow"); Sound.rainbow(); cells.forEach((c, i) => { if (o.tiers[i] >= 0) { c.className = `cell t${Math.max(4, o.tiers[i])} landed`; setNum(c, "+" + o.gains[i]); } }); }
  if (o.bloom) { await word("全教科開花", "rainbow", 1500, "すべての教科が大きく伸びた（全科目 +15）"); }
  else if (allBloom) { party("gold"); Sound.gold(); await word("全開花", "gold", 1200, "全部の教科に赤以上が出た"); }
  else if (o.best === 6) await charCut(CHAR[6][Math.floor(L.rng() * 3)], "rainbow", 1000);
  else if (o.best === 5) { Sound.cutIn(); await cutin(`${L.subj[o.tiers.indexOf(5)]}に金の花丸`, CHAR[5][Math.floor(L.rng() * 3)], "gold", 950); }
  applyYear(L, o, yearEnd);
  for (let i = 0; i < L.vals.length; i++) {
    paintPlate(i, o.gains[i] > 0);
    if (gradeOf(L.vals[i])[1] !== prevG[i] && o.gains[i] > 0) { const p = centerOf($("reels").children[i].querySelector(".grade")); FX.burst(p.x, p.y, { n: 10, colors: GOLDS, kind: "star", size: 6, speed: 180, gravity: 120 }); Sound.gradeUp(i); }
  }
  const after = score(L); await countUp($("score"), before, after); paintScore(after - before);
  const msg = o.bloom ? "全教科開花！" : o.best === 6 ? `${L.subj[o.tiers.indexOf(6)]}が覚醒した！` : o.best === 5 ? `${L.subj[o.tiers.indexOf(5)]}に金の花丸` : o.best === 4 ? "赤ペン先生の大きな丸" : (o.tiers.every(t => t <= 1) ? "地味な半年だった" : "まずまず");
  marquee(msg, o.best >= 5 ? "gold" : "");
  delete $("cab").dataset.edge;
  // 立場が変わったら知らせる
  if (prevRank && L.rankName !== prevRank) {
    const up = rankIx(L.rankName) < rankIx(prevRank); Sound.role(up);
    const r = $("rank"); r.classList.remove("up", "down"); void r.offsetWidth; r.classList.add(up ? "up" : "down");
    if (up) { const p = centerOf(r); FX.burst(p.x, p.y, { n: 30, colors: GOLDS, speed: 320 }); await cutin(`${L.rankName}に浮上`, `${yrLabel(L)}の終わり`, "red", 900); }
  }
  await wait(o.best >= 5 ? 500 : 280);
  if (!yearEnd) { L.half = 1; paintHud(); popYear(); $("spinBtn").classList.remove("busy"); U.busy = false; U.fast = false; U.noskip = false; return; }
  L.year++; L.half = 0; paintHud(); popYear();
  $("spinBtn").classList.remove("busy"); U.busy = false; U.fast = false; U.noskip = false;
  if (L.rush && L.year >= 12) Sound.bgm(false);
  if (L.year === 3) return jukuStage();
  if (L.year === 6) return juniorStage();
  if (L.year === 9) return highStage();
  if (L.year === 10) return trackStage();
  if (L.year === 11) return routeStage();
  if (L.year === 12) { Sound.bgm(false); return univExam(); }
}
// 金のリール: 同じ時間のまま、数字の切り替わりをだんだん遅くして止める
// 回転中の帯: 色つきの数字を縦に並べ、CSSで途切れなく流す
const rN = n => n >= 26 ? 6 : n >= 20 ? 5 : n >= 14 ? 4 : n >= 9 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0;
function stripHTML() { const ns = Array.from({ length: 8 }, () => Math.floor(Math.random() * 30)); const one = ns.map(n => `<i data-r="${rN(n)}">+${n}</i>`).join(""); return `<div class="strip">${one}${one}</div>`; }
// 金のリール: 同じ時間のまま、帯の流れをなめらかに遅くして止める
async function decel(c, ms) {
  const st = c.querySelector(".strip"); if (!st || U.fast) { await wait(ms); return; }
  const rowH = c.clientHeight, loop = rowH * 8, cs = getComputedStyle(st).transform, m = cs && cs !== "none" ? new DOMMatrix(cs) : null;
  let y = m ? -m.m42 : 0; st.style.animation = "none";
  const v0 = loop / .55, v1 = rowH / .45, t0 = performance.now(); let last = t0, lastRow = Math.floor(y / rowH);
  await new Promise(res => { const step = now => {
    const k = Math.min(1, (now - t0) / ms), v = v0 * Math.pow(v1 / v0, 1 - Math.pow(1 - k, 2)); y = ((y - v * (now - last) / 1000) % loop + loop) % loop; last = now;
    st.style.transform = `translateY(${-y}px)`; const r = Math.floor(y / rowH); if (r !== lastRow) { lastRow = r; Sound.tick(); }
    if (k < 1 && !U.fast) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
}
// 合格発表: 偏差値表を下からのぼる。最後はひとつ下で心臓の音を鳴らして溜め、ときどき上を見せてから止まる
async function climb(lr, seq, target, nRows, msg) {
  const pos = r => `translateY(${86 - r * 44}px)`, scr = $("scrExam"), rows = [...lr.children];
  const go = (r, d) => { lr.style.transition = `transform ${Math.min(d, 420)}ms cubic-bezier(.2,.8,.3,1)`; lr.style.transform = pos(r); };
  rows.forEach(x => x.classList.remove("hit", "near"));
  scr.classList.add("tense"); Sound.drum(1.4); $("examMsg").textContent = msg || "合格発表…"; await sleep(1500);
  const path = seq.slice(1, -1); if (target + 1 < nRows && path[path.length - 1] !== target + 1) path.push(target + 1);
  for (let k = 0; k < path.length; k++) { const left = path.length - 1 - k, d = left > 6 ? 75 : left > 3 ? 140 : left > 1 ? 260 : 420; go(path[k], d); Sound.step(k); await sleep(d); }
  // ひとつ下で止まったように見せる
  if (target + 1 < nRows) { rows[target + 1]?.classList.add("near"); $("examMsg").textContent = "ここで止まる……？"; for (let b = 0; b < 3; b++) { Sound.heart(); await sleep(520 - b * 80); } }
  const tease = target > 0 && L.rng() < .35;
  if (tease) { go(target - 1, 380); rows[target - 1]?.classList.add("near"); $("examMsg").textContent = "まだ上がる……！？"; Sound.reachStart(true); await sleep(900); Sound.reachStop(); Sound.heart(); go(target, 520); await sleep(600); }
  else { go(target, 520); Sound.yokoku(4); $("examMsg").textContent = "まだ上がる！"; await sleep(650); }
  Sound.spinStop(); await sleep(450);   // 無音の間
  rows.forEach(x => x.classList.remove("near")); rows[target]?.classList.add("hit"); scr.classList.remove("tense");
  flash("rgba(255,255,255,.7)"); const p = centerOf(rows[target] || lr); FX.burst(p.x, p.y, { n: 50, colors: GOLDS, speed: 420 }); FX.ring(p.x, p.y, "#ffc93c", 180, 10); Sound.stamp();
  await sleep(700);
}
// 止まった数字の上に「+N」が浮かんで消える
// 数字だけを動かす(背景は枠の中に置いたまま)
function setNum(c, t) { c.innerHTML = `<span class="num">${t}</span>`; }
function floatUp(c, g, t) {
  if (!g || U.fast) return; const r = c.getBoundingClientRect(), d = document.createElement("div");
  d.className = "dUp t" + t + (g < 0 ? " neg" : ""); d.textContent = g < 0 ? "−" + (-g) : "+" + g; d.style.left = (r.left + r.width / 2) + "px"; d.style.top = r.top + "px";
  document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
}
function popYear() { const y = $("yrMain"); y.classList.remove("pop"); void y.offsetWidth; y.classList.add("pop"); }
function unlockEng() {
  const r = $("reels").children[ENG]; r.classList.remove("locked"); $("reels").dataset.n = L.subj.length; fit(); paintPlate(ENG, true);
  r.querySelector(".cell").textContent = "?"; toast("中学生になって英語が始まった");
}
$("spinBtn").addEventListener("click", spin);
document.addEventListener("pointerdown", e => { const b = e.target.closest("button,.choice,select"); if (!b || b.closest("#spinBtn,#forkGo,#ttStart,#stageBtn,#againBtn") || b.disabled) return; Sound.unlock(); Sound.tap(); }, true);
$("sndBtn").addEventListener("click", () => { const on = Sound.toggle(); $("sndBtn").style.opacity = on ? 1 : .4; toast(on ? "音オン" : "音オフ"); });

// 分かれ道: カードを選んで、下のボタンで決める(連打で勝手に決まらない)
const FK_IC = t => /塾/.test(t) && !/行かない/.test(t) ? "📚" : /行かない/.test(t) ? "⚽" : /中学受験/.test(t) ? "✏️" : /公立中/.test(t) ? "🏫" : /文系/.test(t) ? "📖" : /理系/.test(t) ? "🔬" : /内部/.test(t) ? "🏛️" : /外部/.test(t) ? "🚪" : /国立大附属/.test(t) ? "🎓" : /私立/.test(t) ? "🏰" : /公立/.test(t) ? "🏫" : /国公立/.test(t) ? "⚖️" : "⭐";
function fork(h, say, opts, quote, chip) {
  return new Promise(res => {
    $("forkH").innerHTML = h.includes("<br>") ? h : h.replace("、", "、<br>"); $("forkQ").textContent = quote ? `「${quote}」` : ""; $("forkSay").innerHTML = say;
    $("forkChip").textContent = chip || ""; $("forkWho").textContent = quote ? "🧑‍🏫" : "🤔";
    let sel = opts.findIndex(o => o.def); if (sel < 0) sel = Math.max(0, opts.findIndex(o => o.hot));
    const fc = $("forkChoices"); fc.style.cssText = `--n:${Math.min(3, opts.length)}`;
    fc.innerHTML = opts.map((o, i) => `<button class="choice${o.hot ? " hot" : ""}" type="button" data-i="${i}" aria-pressed="${i === sel}">${o.tag ? `<em class="ctag">${esc(o.tag)}</em>` : ""}<em class="c-sel">選択中</em><i class="c-ic" aria-hidden="true">${o.ic || FK_IC(o.t)}</i><div class="c-body"><b>${esc(o.t)}</b><span>${esc(o.d)}</span></div></button>`).join("");
    const old = $("forkGo"), go = old.cloneNode(false); old.replaceWith(go);
    const label = () => { go.textContent = opts[sel].t; };
    label(); go.disabled = true; setTimeout(() => go.disabled = false, 500);   // 出た直後の連打で勝手に決まらない
    [...fc.querySelectorAll(".choice")].forEach(b => b.addEventListener("click", () => {
      sel = +b.dataset.i; fc.querySelectorAll(".choice").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      label(); go.classList.remove("ready"); void go.offsetWidth; go.classList.add("ready"); Sound.tap();
    }));
    go.addEventListener("click", () => { if (go.disabled) return; go.disabled = true; Sound.pick(); const p = centerOf(go); FX.burst(p.x, p.y, { n: 40, colors: GOLDS, speed: 360 }); res(opts[sel].v); });
    show("scrFork");
    setTimeout(() => { Sound.forkIn(); flash("rgba(255,201,60,.35)"); glow("gold", 1000); FX.rain(GOLDS, 30, "star"); if (opts.some(o => o.hot)) { const h = fc.querySelector(".hot"); const p = centerOf(h); FX.burst(p.x, p.y, { n: 30, colors: GOLDS, speed: 300 }); } }, 150);
  });
}

/* ---- 小4: 塾 ---- */
async function jukuStage() {
  const f = topFrac(SIM.perYear[2], score(L)), invited = f <= JUKU_LINE;
  const opts = [];
  if (invited) opts.push({ v: "big", t: "大手進学塾に入る", d: "小4〜小6の伸びが1.12倍。確変にも入りやすい。中学受験向き。", tag: "成績優秀者だけ", hot: true });
  opts.push({ v: "none", t: "塾には行かない", d: "学校の勉強と遊びで、のびのび過ごす。ごくまれに自分で火がついて、塾より伸びることも。" });
  if (!invited) { L.juku = "none"; await sadSplash("入塾テスト不合格", `大手進学塾は上位${JUKU_LINE * 100}%から　小3の終わりは上位${(f * 100).toFixed(0)}%`); $("yrSchool").textContent = "地元の公立小学校"; marquee("塾には行かずに過ごす"); show("scrSlot"); paintHud(); return; }
  const h = invited ? "進学塾から<br>誘いが来た" : "塾、どうする？";
  const say = `小3の終わりで学年の上位 <b>${(f * 100).toFixed(0)}%</b>（${rankOf(f)}）。${invited ? "" : `大手進学塾の入塾テストは上位${JUKU_LINE * 100}%以内が目安。`}`;
  L.juku = await fork(h, say, opts, invited ? "うちの選抜クラスで、上を目指してみないか" : "", `同学年の上位${(f * 100).toFixed(0)}%`);
  if (L.juku === "big") { await stageSplash(`${JUKU.big.n}に入塾`, "選抜クラス"); }
  $("yrSchool").textContent = "地元の公立小学校" + (L.juku === "big" ? `・${JUKU.big.n}` : "");
  marquee(L.juku === "big" ? `${JUKU.big.n}に通い始めた` : "塾には行かずに過ごす"); show("scrSlot"); paintHud();
}
// うれしくない知らせ: 灰色の文字が静かに沈み、下がる音だけ
async function sadSplash(main, sub) {
  show("scrSlot"); Sound.bgm(false); Sound.fail(); $("app").dataset.tint = "";
  blackout.style.transition = "opacity .4s"; blackout.style.opacity = ".55";
  await cutin(main, sub, "sad", 2200, true); blackout.style.opacity = ""; blackout.style.transition = "";
}
async function stageSplash(main, sub) { show("scrSlot"); Sound.bgm(false); Sound.cutIn(); await cutin(main, sub, "red", 1800); }

/* ---- 高2: 文理選択 ---- */
async function trackStage() {
  const bs = trackScore(L, "bun"), rs = trackScore(L, "ri");
  const pb = topFrac(SIM.exam.bun.p, routeScore(L.vals, "bun", "p")), pr = topFrac(SIM.exam.ri.p, routeScore(L.vals, "ri", "p"));
  const rec = rs - rs * 0 > bs ? "ri" : "bun";
  const grades = L.subj.map((s, i) => { const [, g, c] = gradeOf(L.vals[i]); return `<span class="mini" style="color:${c}">${s}<b>${g}</b>${L.vals[i]}</span>`; }).join("");
  const t = await fork("文系と理系、<br>どっちに進む？", `<span class="minis">${grades}</span>高2から大学受験の科目が分かれます。`, [
    { v: "bun", t: "文系に進む", d: `国語・英語・地歴公民が効く。物理・化学は伸びにくくなる。いまの力だと文系の上位 ${(pb * 100).toFixed(pb < .01 ? 2 : 1)}% 相当。`, tag: rec === "bun" ? "おすすめ" : "", hot: rec === "bun" },
    { v: "ri", t: "理系に進む", d: `数学・英語・物理・化学が効く。地歴公民は伸びにくくなる。いまの力だと理系の上位 ${(pr * 100).toFixed(pr < .01 ? 2 : 1)}% 相当。`, tag: rec === "ri" ? "おすすめ" : "", hot: rec === "ri" }],
    "そろそろ進路を決める時期だな");
  L.track = t; L.ladder = ladderFor(t, L.pref, L.sex); buildReels();
  $("trackChip").textContent = `${L.pref} ・ ${t === "bun" ? "文系" : "理系"}`;
  await stageSplash(t === "bun" ? "文系コースへ" : "理系コースへ", "ここからは受験科目に絞って伸ばす");
  paintScore(null); marquee("高校2年、受験に向けて"); show("scrSlot"); paintHud();
}

/* ================= 学校の受験(中学・高校) ================= */
const sexOk = s => s.g === 0 || (s.g === 1 && L.sex === "m") || (s.g === 2 && L.sex === "f");
function pickSchool(cands, myH, luck) {
  // 自分の偏差値 + 当日の運 で届く学校のうち、上のほう(いちばん上から3以内)からばらけて選ぶ。
  // 同じ偏差値の学校はどれも同じ重み、県外校は出にくくする(わざわざ遠くへ行く子は少ない)
  const reach = myH + luck, ok = cands.filter(s => s.h <= reach && sexOk(s)); if (!ok.length) return null;
  const top = Math.max(...ok.map(s => s.h)), band = ok.filter(s => s.h >= top - 3);
  const w = band.map(s => Math.exp((s.h - top) / 1.6) * (L && s.pref !== L.pref ? .15 : 1)), sum = w.reduce((a, b) => a + b, 0);
  let x = (L && L.rng ? L.rng() : Math.random()) * sum; for (let i = 0; i < band.length; i++) { x -= w[i]; if (x <= 0) return band[i]; } return band[band.length - 1];
}

/* ---- 合格発表ガチャ ---- */
const G_ORDER = "FEDCBAS";
function gTap() { if (U.fast) return wait(60); return new Promise(r => $("scrGacha").addEventListener("pointerdown", e => { e.preventDefault(); r(); }, { once: true })); }
let G_ROWS = null;
const G_RGB = { F: "255,255,255", E: "220,230,255", D: "62,199,255", C: "69,224,122", B: "255,59,82", A: "255,201,60", S: "255,125,233" };
let gSkip = false; document.body.appendChild($("gSkip"));
async function flyUp(kind, target, fi) {
  const rows = G_ROWS; G_ROWS = null; const fly = $("gFly"), pl = $("gPlane"), sc = $("scrGacha");
  if (!rows || rows.length < 3 || U.fast) return;
  let pick = rows; if (rows.length > 44) { const top = rows.slice(0, 10), rest = rows.slice(10), st = rest.length / 34; pick = top.concat(Array.from({ length: 34 }, (_, i) => rest[Math.floor(i * st)])); }
  if (target && !pick.some(x => x.n === target)) { const t = rows.find(x => x.n === target); if (t) { pick = pick.concat([t]).sort((a, b) => b.h - a.h); } }
  pl.innerHTML = pick.map(x => `<div class="g-row${target && x.n === target ? " tgt" : ""}" data-r="${x.r || zkRank(kind, x.h)}"><span>${esc(x.n)}</span><i>${(+x.h).toFixed(kind === "u" ? 1 : 0)}</i></div>`).join("");
  sc.classList.add("flying"); fly.classList.add("on");
  const H = pl.scrollHeight, Hc = fly.clientHeight, y0 = pl.offsetTop, from = -(H - 260), yTop = 40;
  const T = (a, s2, rx, rz, tx, b) => `translateY(${a}px) scale(${s2}) rotateX(${rx}deg) rotateZ(${rz}deg) translateX(${tx}px) translateY(${b}px)`;
  const lerp = (a, b, t) => a + (b - a) * t, sstep = t => t * t * t * (t * (t * 6 - 15) + 10);   // smootherstep(速度も連続)
  const ez = o => o < .5 ? 4 * o * o * o : 1 - Math.pow(-2 * o + 2, 3) / 2, sw = L.rng() < .5 ? 1 : -1;
  const frames = (dur, fn) => new Promise(res => { if (gSkip) return res(); const t0 = performance.now(); const f = now => { if (gSkip) return res(); const o = Math.min(1, (now - t0) / dur); fn(o); o < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  const end = () => { clearInterval(tick); Sound.spinStop(); blackout.classList.remove("on"); blackout.style.transition = ""; fly.classList.remove("on"); sc.classList.remove("flying"); pl.style.transform = ""; };
  // 1) 駆け上がり: 揺れは始めと終わりで0になる包絡線つきの正弦波で、全部なめらかに
  let tick = 0; const d1 = 3200 + Math.min(1400, pick.length * 25);
  Sound.drum(d1 / 1000 * .8); let k = 0; tick = setInterval(() => Sound.step(k++ % 8), 140);
  await frames(d1, o => { const env = Math.sin(Math.PI * o), y = lerp(from, yTop, ez(o));
    pl.style.transform = T(0, 1 + .07 * env, 64 + 9 * Math.sin(2 * Math.PI * 1.2 * o) * env, 13 * Math.sin(2 * Math.PI * 1.1 * o + .6) * env * sw, 42 * Math.sin(2 * Math.PI * .9 * o + 1.2) * env * sw, y); });
  clearInterval(tick); if (gSkip) return end();
  // 2) 真上へ上昇して表全体を見下ろす
  const s2 = Math.min(1, (Hc - 30) / H), A2 = Hc / 2 - y0 - s2 * H / 2;
  await frames(1500, o => { const t = sstep(o); pl.style.transform = T(lerp(0, A2, t), lerp(1, s2, t), lerp(64, 0, t), 0, 0, lerp(yTop, 0, t)); });
  if (gSkip) return end();
  if (fi === 6) {
    // 俯瞰を映したままゆっくり暗転 → 闇で溜め → 虹爆発で復帰
    Sound.cut(); blackout.style.transition = "opacity .7s cubic-bezier(.4,0,.6,1)"; blackout.classList.add("on");
    await sleep(700); await sleep(300);
    blackout.style.transition = "opacity .12s"; blackout.classList.remove("on"); Sound.boom(6); party("rainbow"); await wait(450); blackout.style.transition = "";
  }
  if (gSkip) return end();
  const tg = pl.querySelector(".tgt");
  if (tg) {
    // 3) 画面が光り、合格した欄が光る
    tg.classList.add("hit"); flash(`rgba(${G_RGB[G_ORDER[Math.min(fi, 5)]]},.55)`); for (let b = 0; b < 3 && !gSkip; b++) { Sound.heart(); await wait(330 - b * 50); }
    // 4) 加速しながら欄へ突っ込み、奥まで抜ける
    const oy = tg.offsetTop + tg.offsetHeight / 2, P0 = y0 + A2 + s2 * oy, SE = 90;
    fi >= 4 ? Sound.kyuinL(.07, 1.2) : Sound.whoosh();
    await frames(1250, o => { const e = o * o * o, sc2 = s2 * Math.pow(SE / s2, e), P = lerp(P0, Hc / 2, sstep(Math.min(1, o * 1.6)));
      pl.style.transform = T(P - y0 - sc2 * oy, sc2, 0, 0, 0, 0); });
    flash(`rgba(${G_RGB[G_ORDER[Math.min(fi, 5)]]},1)`); fi >= 4 ? Sound.boom(fi) : Sound.lowLand(fi);
  } else { Sound.lose(); await wait(700); }
  fly.classList.remove("on"); sc.classList.remove("flying"); await wait(300); pl.style.transform = "";
}
async function gacha({ title, rank, name, sub, fail }) {
  const sc = $("scrGacha"), card = $("gCard"), msg = t => $("gMsg").textContent = t;
  const fi = fail ? 0 : G_ORDER.indexOf(rank);
  card.className = "g-card"; card.innerHTML = "";
  $("gH").textContent = title; show("scrGacha");
  gSkip = false; const skB = $("gSkip"); skB.hidden = false; skB.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); gSkip = true; skB.hidden = true; Sound.press(); };
  await flyUp(title.startsWith("大学") ? "u" : title.startsWith("中学") ? "j" : "h", fail ? null : name, fi);
  skB.hidden = true;
  card.dataset.r = fail ? "F" : rank; card.classList.toggle("fail", !!fail);
  card.innerHTML = `<div class="g-rk">${fail ? "×" : rank}</div><div class="g-st">${fail ? "不合格" : "合格"}</div><b>${esc(name)}</b><small>${sub}</small>`;
  card.classList.add("on");
  if (fail) Sound.fail(); else { Sound.stamp(); const p = centerOf(card); if (fi >= 5) party(fi === 6 ? "rainbow" : "gold", p); else FX.burst(p.x, p.y, { n: 30 + fi * 12, colors: fi >= 4 ? REDS : GOLDS, speed: 360 }); if (fi >= 4) Sound.kyuin(fi === 6 ? 6 : 3); }
  await wait(900); msg("タップで次へ"); await gTap(); Sound.pick(); msg("");
}
// 受験当日: 1枚はさむ(タップで飛ばせる)
const ovDay = mk("ovDay", '<div class="dy-in"><span class="dy-k">受験当日</span><b class="dy-d"></b><div class="dy-t"></div><p class="dy-l"></p><span class="dy-tap">タップでスキップ</span></div>');
async function examDay(kind) {
  if (U.fast) return;
  const D = { 中学受験: ["2月1日 午前7時", "中学受験 当日", ["校門の前に、塾の先生たちが並んでいる", "「いつもどおりでいい」と肩をたたかれた", "鉛筆は6本。消しゴムは2個。"]],
    高校受験: ["2月 某日 午前8時", "高校受験 当日", ["受験票を何度も確かめる", "同じ制服の顔が、ちらほら見える", "時計の針の音だけが聞こえる"]],
    共通テスト: ["1月中旬 午前9時", "共通テスト 当日", ["全国で50万人が、同じ問題を開く", "マークシートの丸が、やけに小さく見える", "深呼吸して、最初のページをめくる"]],
    私立入試: ["2月 某日 午前9時", "大学入試 当日", ["大きなキャンパスに、受験生の列", "ここまで来たら、やるだけ", "試験開始のチャイムが鳴る"]] }[kind];
  ovDay.querySelector(".dy-d").textContent = D[0]; ovDay.querySelector(".dy-t").textContent = D[1];
  ovDay.querySelector(".dy-l").innerHTML = D[2].map((t, i) => `<span style="--i:${i}">${t}</span>`).join("");
  ovDay.classList.remove("on", "out"); void ovDay.offsetWidth; ovDay.classList.add("on"); Sound.bgm(false); Sound.drum(.9);
  await skipWait(4200); Sound.press(); ovDay.classList.add("out"); await sleep(350); ovDay.classList.remove("on", "out");
}
async function schoolExam({ title, myH, cands, sortedAll }) {
  await examDay(title);
  // 受験演出: 偏差値表をのぼって止まる
  show("scrExam"); $("examH").textContent = title;
  const luck = gauss(L.rng) * 2.2;
  const got = pickSchool(cands, myH, luck);
  $("examSheet").innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;color:#5d6577"><span>本番の点数（得点率）</span><span>${engOn(L) ? 5 : 4}教科</span></div>` +
    L.subj.map((s, i) => i === ENG && !engOn(L) ? "" : `<div class="erow"><span>${s}</span><span class="bar"><i></i></span><span class="sc">0</span></div>`).join("");
  const marks = L.vals.map(v => clamp(Math.round(v + gauss(L.rng) * 4), 0, 100)).filter((_, i) => !(i === ENG && !engOn(L)));
  $("examMsg").textContent = "答案を回収しています…";
  await sleep(250);
  [...$("examSheet").querySelectorAll(".erow")].forEach((r, i) => setTimeout(() => { r.querySelector(".bar i").style.width = marks[i] + "%"; r.querySelector(".sc").textContent = marks[i] + "%"; Sound.step(i); }, i * 160));
  await sleep(1100);
  $("examMsg").innerHTML = `あなたの偏差値 <b style="font-family:var(--f-num);color:var(--gold)">${myH.toFixed(1)}</b>　当日の出来 <b style="font-family:var(--f-num)">${luck >= 0 ? "+" : ""}${luck.toFixed(1)}</b>`;
  await sleep(900);
  const list = sortedAll.filter(sexOk);   // 偏差値の高い順
  const di = got ? list.indexOf(got) : list.length;
  const show2 = list.slice(Math.max(0, di - 2), Math.min(list.length, di + 26));
  const rowsArr = got ? show2 : list.slice(Math.max(0, list.length - 28));
  const lr = $("ladder");
  lr.innerHTML = rowsArr.map(s => `<div class="lrow"><span class="nm">${esc(s.n)}</span><span class="hn">${esc(typeLabel(s.pref, s))} ${s.h}</span></div>`).join("");
  const targetIdx = got ? rowsArr.indexOf(got) : 0;
  const steps = []; for (let i = rowsArr.length - 1; i > targetIdx; i -= Math.max(1, Math.floor((i - targetIdx) / 5))) steps.push(i); steps.push(targetIdx);
  const pos = i => `translateY(${86 - i * 44}px)`;
  lr.style.transition = "none"; lr.style.transform = pos(steps[0]); void lr.offsetWidth;
  const kz = title.startsWith("中学") ? "j" : "h";
  G_ROWS = list.map(x => ({ n: x.n, h: x.h }));
  await gacha(got ? { title: title + " 合格発表", rank: zkRank(kz, got.h), name: got.n, sub: `${esc(typeLabel(got.pref, got))}・偏差値${got.h}` } : { title: title + " 合格発表", fail: true, name: kz === "j" ? "地元の公立中学校へ" : "第一志望には届かず", sub: kz === "j" ? "どの学校にも届かなかった" : "併願校へ" });
  return { got, luck };
}
function stageCard({ endText, kick, school, sub, stampText, lines, ok }) {
  $("stageEnd").textContent = endText;
  $("stageCard").innerHTML = `
    <div class="kick"><span>${esc(kick)}</span></div>
    <div class="stamp" id="stStamp">${stampText}</div>
    <div class="dest">${esc(school)}<small>${sub}</small></div>
    <div class="facts">${lines.map(([k, v]) => `<div class="fact"><span class="k">${k}</span><span class="v">${v}</span></div>`).join("")}</div>
    <div class="subj">${L.subj.map((s, i) => { if (i === ENG && !engOn(L)) return ""; const [, g, c] = gradeOf(L.vals[i]); return `<div><div class="s">${s}</div><div class="g" style="color:${c}">${g}</div><div class="n">${L.vals[i]}</div></div>`; }).join("")}</div>`;
  show("scrStage");
  setTimeout(() => { const st = $("stStamp"); st.classList.add("on"); if (ok) { Sound.stamp(); const p = centerOf(st); party("gold", p); } else Sound.fail(); }, 250);
  return new Promise(res => { $("stageBtn").onclick = () => { Sound.pick(); res(); }; });
}
// 中受の偏差値: 平均・標準偏差でなく「受験する層の中での順位」を正規分布の偏差値に直す(上が伸びすぎない)
function poolH(r) { const pool = Math.min(0.6, r * 2), q = topFrac(SIM.baseY[0], base(L)); const h = 50 - 11.6 * normInv(Math.min(.9999, Math.max(1e-5, q / pool))); return h > 70 ? 70 + (h - 70) * .8 : h; }   // 東京: 偏差値70≒上位2.5%、78≒0.5%
function cohortZ(stIdx) { const q = topFrac(SIM.baseY[stIdx], base(L)), h = 50 - 10 * normInv(Math.min(.9999, Math.max(1e-5, q))); return h > 70 ? 70 + (h - 70) * .8 : h; }   // 順位から(上が伸びすぎない)

async function juniorStage() {
  const P = DATA.pref[L.pref], r = P.jhRate / 100;
  const local = SCH.jh[L.pref], nat = SCH.natJh.filter(s => s.pref !== L.pref);
  const cands = local.concat(nat);
  const z = cohortZ(0);
  // 成績がかなり低いときは中学受験の選択肢を出さない(同学年偏差値45未満、または届く学校がない)
  const myHP = poolH(r), minH = Math.min(...cands.map(s => s.h));
  const canTry = cands.length && z >= 45 && myHP >= minH - 4;
  if (!canTry) { await sadSplash("中学受験は見送り", `同学年での偏差値 ${z.toFixed(1)}　地元の公立中学校へ`); }
  const take = !canTry ? false : await fork("中学受験、する？", `${esc(L.pref)}では中1の <b>${P.jhRate.toFixed(1)}%</b> が国立・私立・中等教育学校に通っています。いまの同学年での偏差値は <b>${z.toFixed(1)}</b>。`, [
    { v: true, hot: L.juku === "big", tag: L.juku === "big" ? "塾の先生のおすすめ" : "", t: "中学受験する", d: `${local.length}校の中から、偏差値で届くいちばん上の学校に挑戦。県外の超難関校も受けられる。` },
    { v: false, t: "地元の公立中に行く", d: "受験はせず、高校受験で勝負する。" }]);
  L.jhTook = take;
  if (take && cands.length) {
    // 中学受験の偏差値は受験する層(上位 中受率×1.6)の中での位置
    const S = SIM, st = topStats(S.baseY[0], Math.min(0.6, r * 1.6));
    const myH = poolH(r);
    const sorted = cands.slice().sort((a, b) => b.h - a.h);
    const { got } = await schoolExam({ title: "中学受験", myH, cands, sortedAll: sorted });
    L.jhH = myH;
    if (got) {
      L.jh = got;
      const cz = st.mean + (got.h - 50) / 10 * st.sd; const czH = 50 + 10 * (cz - SIM.bst[0].mean) / SIM.bst[0].sd;
      L.jhMul = peerMul(czH);
      await stageCard({ endText: "小学校編 おわり", kick: `中学受験 ・ ${L.pref}`, school: got.n, sub: `<span class="sch-type">${typeLabel(got.pref, got)}</span>偏差値 ${got.h}${got.pref !== L.pref ? `（${got.pref}・県外から挑戦）` : ""}`, stampText: "合格", ok: true,
        lines: [["受験での偏差値", myH.toFixed(1)], ["同学年での偏差値", z.toFixed(1)], ["中受率", P.jhRate.toFixed(1) + "%"]] });
    } else {
      await stageCard({ endText: "小学校編 おわり", kick: `中学受験 ・ ${L.pref}`, school: "地元の公立中学校", sub: "どの学校にも届かず、地元の中学へ", stampText: "不合格", ok: false,
        lines: [["受験での偏差値", myH.toFixed(1)], ["同学年での偏差値", z.toFixed(1)], ["中受率", P.jhRate.toFixed(1) + "%"]] });
    }
  } else {
    await stageCard({ endText: "小学校編 おわり", kick: `進学 ・ ${L.pref}`, school: "地元の公立中学校", sub: "受験せずに地元の中学へ", stampText: "進学", ok: true,
      lines: [["同学年での偏差値", z.toFixed(1)], ["中受率", P.jhRate.toFixed(1) + "%"], ["大学進学率", P.univ.toFixed(1) + "%"]] });
  }
  schoolLine(); marquee(L.jh ? `${L.jh.n}に入学` : "地元の中学に入学"); show("scrSlot"); paintHud();
}

// 名前が違う系列高校(確認済み)。慶應義塾中等部は男子→慶應義塾高校、女子→慶應義塾女子高校
const SIS_FIX = { "慶應義塾中等部": [["神奈川県", "慶應義塾高校"], ["東京都", "慶應義塾女子高校"]], "関西大学中等部": "関西大学高等部", "福山中学校": "福山市立福山高校" };
const SIS_PRE = new Set(["勝田中等教育学校", "伊奈学園中学校", "国府台女子学院中学部", "志学館中等部", "早稲田大学系属早稲田実業学校中等部", "早稲田大学高等学院中学部", "青山学院中等部", "玉川聖学院中等部", "玉川学園中学部", "自由学園中等部", "慶應義塾湘南藤沢中等部", "捜真女学校中学部", "相模女子大学中学部", "北陸中学校", "駿台甲府中学校", "関西学院千里国際中等部", "関西学院中学部", "親和中学校", "智辯学園奈良カレッジ中学部", "清心中学校", "山陽女学園中等部", "宇部フロンティア大学付属中学校", "純心中学校", "志學館中等部", "神村学園中等部"]);
function sisterHS(jh) {
  // 中高一貫: 同じ名前の高校があれば内部進学
  const hs = SCH.hs[jh.pref], k1 = jh.n.replace(/中学校$|中等教育学校$|中等部$|中学部$|中学$/, ""), k2 = k1.replace(/(高等学校|高校)?(附属|付属)$/, "");
  const by = (p, n) => (SCH.hs[p] || []).find(s => s.n === n);
  const fix = SIS_FIX[jh.n]; if (fix) { const r = typeof fix === "string" ? by(jh.pref, fix) : by(...fix[L && L.sex === "f" ? 1 : 0]); if (r) return r; }
  const f = hs.find(s => s.n === jh.n) || hs.find(s => s.n === k1 + "高校") || hs.find(s => s.n === k2 + "高校")
    || (SIS_PRE.has(jh.n) ? hs.find(s => s.n.startsWith(k1) && s.t === jh.t) : null);   // 前方一致は確認済みの学校だけ(武蔵→武蔵野大学 のような誤りを防ぐ)
  if (f) return f;
  // 高校から募集しない一貫校は高校の偏差値が出ないので、中学の偏差値から推定する
  if (/^(横浜国立大学|千葉大学|埼玉大学|福岡教育大学)/.test(jh.n)) return null;   // 附属高校がない
  return { n: /中等教育学校$/.test(jh.n) ? jh.n + "（後期課程）" : (k2 || k1) + "高校", t: jh.t, h: Math.min(78, jh.h + 4), g: jh.g, pref: jh.pref, est: true };
}
async function highStage() {
  const P = DATA.pref[L.pref];
  const z = cohortZ(1);
  const sis = L.jh && (L.jh.t !== 1 || /中等教育|附属|付属/.test(L.jh.n)) ? sisterHS(L.jh) : null;
  if (sis) {
    const inner = await fork("高校、どうする？", `中高一貫の${esc(L.jh.n)}に通っています。同学年での偏差値は <b>${z.toFixed(1)}</b>。`, [
      { v: true, t: "そのまま内部進学", d: `${sis.n}（偏差値 ${sis.h}${sis.est ? "・推定" : ""}）へ。受験なし。` },
      { v: false, t: "外部の高校を受験する", d: "地元の高校を偏差値で受け直す。" }]);
    if (inner) {
      L.hs = sis;
      L.hsMul = peerMul(Math.max(z, L.hs.h - 3));
      await stageCard({ endText: "中学校編 おわり", kick: `内部進学 ・ ${L.hs.pref}`, school: L.hs.n, sub: `<span class="sch-type">${typeLabel(L.hs.pref, L.hs)}</span>偏差値 ${L.hs.h}`, stampText: "進級", ok: true,
        lines: [["同学年での偏差値", z.toFixed(1)], ["大学進学率", P.univ.toFixed(1) + "%"], ["中学", "一貫校"]] });
      splitHS(L); buildReels(); schoolLine(); marquee("高校生になった　理科と社会が細かく分かれた"); show("scrSlot"); paintHud(); return;
    }
  }
  const local = SCH.hs[L.pref];
  const hasNat = local.some(s => s.t === 0);
  const opts = [{ v: 1, t: `${PUB_WORD(L.pref)}・公立が第一志望`, d: "公立高校の中で、届くいちばん上を狙う。届かなければ私立へ。" },
    { v: 2, def: true, t: "私立が第一志望", d: "私立高校の中で、届くいちばん上を狙う。県外の超難関私立も受けられる。" }];
  if (hasNat) opts.push({ v: 0, t: "国立大附属が第一志望", d: "国立の附属高校を受ける。届かなければ公立へ。" });
  const want = await fork("高校受験、第一志望は？", `${esc(L.pref)}の高校 ${local.length}校。いまの同学年での偏差値は <b>${z.toFixed(1)}</b>。`, opts);
  const nat = SCH.natHs.filter(s => s.pref !== L.pref && s.t !== 1);
  const pool = local.concat(nat);
  const first = pool.filter(s => s.t === want && (s.pref === L.pref || want !== 1));
  const sorted = first.slice().sort((a, b) => b.h - a.h);
  let { got } = await schoolExam({ title: "高校受験", myH: z, cands: first, sortedAll: sorted });
  let note = "";
  if (!got) {
    const fallback = local.filter(s => s.t !== want);
    got = pickSchool(fallback, z, 2 + L.rng() * 2) || local.filter(sexOk).sort((a, b) => a.h - b.h)[0];
    note = "第一志望には届かず、併願校へ";
  }
  L.hs = got; L.hsMul = peerMul(got ? got.h : 45);
  await stageCard({ endText: "中学校編 おわり", kick: `高校受験 ・ ${L.pref}`, school: got.n, sub: `<span class="sch-type">${typeLabel(got.pref, got)}</span>偏差値 ${got.h}${got.pref !== L.pref ? `（${got.pref}・県外から挑戦）` : ""}${note ? "<br>" + note : ""}`, stampText: note ? "併願<br>合格" : "合格", ok: true,
    lines: [["同学年での偏差値", z.toFixed(1)], ["第一志望", want === 1 ? "公立" : want === 2 ? "私立" : "国立"], ["大学進学率", P.univ.toFixed(1) + "%"]] });
  splitHS(L); buildReels(); schoolLine(); marquee(`${got.n}に入学　理科と社会が細かく分かれた`); show("scrSlot"); paintHud();
}

/* ---- 高3: 国立か私立か ---- */
// 私立にしぼったら3科目だけ残す(文系: 国語・英語・社会のいちばん得意な1つ / 理系: 数学・英語・物理か化学の得意なほう)
function dropFor(L) {
  const v = L.vals, keep = L.track === "bun" ? [0, 2, [5, 6, 7].reduce((a, b) => v[b] > v[a] ? b : a)] : [1, 2, v[3] >= v[4] ? 3 : 4];
  L.drop = L.vals.map((_, i) => i).filter(i => !keep.includes(i)); buildReels(); for (let i = 0; i < L.vals.length; i++) paintPlate(i, false);
}
async function routeStage() {
  const v = L.vals, t = L.track;
  const pp = topFrac(SIM.exam[t].p, routeScore(v, t, "p")), pn = topFrac(SIM.exam[t].n, routeScore(v, t, "n"));
  const rec = pn <= pp ? "n" : "p";
  const lst = r => Object.entries(EXAM[r][t]).map(([k, ps]) => `${k}：${ps.map(p => p[0]).join("・")}`).join(" ／ ");
  const grades = L.subj.map((s, i) => { const [, g, c] = gradeOf(v[i]); return `<span class="mini" style="color:${c}">${s}<b>${g}</b>${v[i]}</span>`; }).join("");
  const pct = f => (f * 100).toFixed(f < .01 ? 2 : 1);
  // 国公立のいちばん下の大学にも届きそうにない(模試の順位がその線より15%以上下)なら私立だけ
  const lastN = Math.max(...ladderFor(t, L.pref, L.sex).filter(x => x.k === "n").map(x => x.c1)), nOk = pn <= lastN * 1.15;
  if (!nOk) {
    L.route = "p"; dropFor(L); $("trackChip").textContent = `${L.pref} ・ ${t === "bun" ? "文系" : "理系"} ・ 私立`;
    await sadSplash("国公立は厳しい", `模試の国立型は上位${pct(pn)}%　国公立は厳しく、3科目に全てをかける`); marquee("高校3年、受験の年"); show("scrSlot"); paintHud(); return;
  }
  L.route = await fork("国立か私立か、<br>どっちで勝負する？", `<span class="minis">${grades}</span>模試の判定では、国立型で上位 <b>${pct(pn)}%</b>、私立型で上位 <b>${pct(pp)}%</b>。`, [
    { v: "n", t: "国公立を目指す", d: `共通テストと二次試験の2回勝負。科目が多いぶん、苦手があると響く。${lst("n")}`, tag: rec === "n" ? "おすすめ" : "", hot: rec === "n" },
    { v: "p", t: "私立にしぼる", d: `3科目で勝負。得意科目を伸ばせば届く。${lst("p")}`, tag: rec === "p" ? "おすすめ" : "", hot: rec === "p" }],
    "最後の1年だ。どこで戦うか決めよう");
  $("trackChip").textContent = `${L.pref} ・ ${t === "bun" ? "文系" : "理系"} ・ ${L.route === "n" ? "国公立" : "私立"}`;
  if (L.route === "p") dropFor(L);
  await stageSplash(L.route === "n" ? "国公立志望" : "私立専願", L.route === "n" ? "共通テストまであと1年" : "3科目に全てをかける");
  marquee("高校3年、受験の年"); show("scrSlot"); paintHud();
}

/* ================= 大学受験 ================= */
// 標準正規分布の逆関数(Acklamの近似)
function normInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-.007784894002430293, -.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [.007784695709041462, .3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < .02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > .97575) return -normInv(1 - p);
  const q = p - .5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function destOf(lad, q) { for (let i = 0; i < lad.length; i++) if (q < lad[i].c1) return i; return lad.length - 1; }
async function sitExam(title, parts, v) {
  $("examH").textContent = title;
  $("examSheet").innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;color:#5d6577"><span>得点率</span><span>${L.track === "bun" ? "文系" : "理系"}</span></div>` +
    parts.map(([n]) => `<div class="erow"><span>${n}</span><span class="bar"><i></i></span><span class="sc">0</span></div>`).join("");
  $("examMsg").textContent = "答案を回収しています…"; $("ladder").innerHTML = "";
  const marks = parts.map(([, f]) => Math.min(100, Math.round(f(v))));
  await sleep(300);
  [...$("examSheet").querySelectorAll(".erow")].forEach((r, i) => setTimeout(() => { r.querySelector(".bar i").style.width = marks[i] + "%"; r.querySelector(".sc").textContent = marks[i] + "%"; Sound.step(i); }, i * 170));
  await sleep(parts.length * 170 + 500);
  const avg = mean(marks);
  $("examMsg").innerHTML = `${title} 平均 <b style="font-family:var(--f-num);color:var(--gold)">${avg.toFixed(1)}%</b>`;
  if (avg >= 80) { Sound.yokoku(5); party("gold"); } else if (avg < 45) Sound.fail();
  await sleep(1100);
  return avg;
}
// 本番の点数 → 同学年での順位 → 届く大学(演出なしの計算部分。浪人のシミュレーションでも使う)
function placeOf(L, v) {
  const S = SIM, t = L.track, r = L.route || "p", ex = routeScore(v, t, r), lad = L.ladder;
  const hsH = L.hs ? L.hs.h : 45, q = ex >= VMAX - 1e-6 ? 0 : uFrac(S.exam[t][r], ex, L.rng), z = 50 - 10 * normInv(Math.min(.9999, Math.max(.0001, q)));
  const g0 = destOf(lad, q), h0 = lad[g0].univ ? lad[g0].h : 33, tH = correctH(h0, hsH), fixed = tH !== h0;
  let gi = g0; if (fixed) { const k = lad.findIndex(x => x.univ && x.h <= tH); gi = tH < 36 || k < 0 ? Math.max(g0, lad.findIndex(x => !x.univ)) : k; }
  const want = r === "n" ? "n" : "p";
  let di = gi, fell = false;
  if (lad[gi].univ) {
    di = lad.findIndex((x, i) => i >= gi && x.k === want);
    if (r === "n" && (di < 0 || lad[di].h < lad[gi].h - 6)) { fell = true; di = lad.findIndex((x, i) => i >= gi && x.k === "p"); }
    if (di < 0) di = gi;
  }
  return { ex, lad, hsH, q, z, h0, tH, fixed, gi, di, fell, dest: lad[di] };
}
async function univExam() {
  await examDay(L.route === "n" ? "共通テスト" : "私立入試");
  show("scrExam");
  const t = L.track, r = L.route || "p", v = noisy(L, L.rng), parts = EXAM[r][t];
  for (const k of Object.keys(parts)) {
    const avg = await sitExam(r === "n" ? k : "私立 一般入試", parts[k], v);
    if (r === "n" && k === "共通テスト") { await cutin(avg >= 80 ? "共通テスト 大成功" : avg >= 65 ? "共通テスト 手ごたえあり" : "共通テスト 苦戦", avg >= 80 ? "このまま二次へ" : "二次で取り返す", avg >= 80 ? "gold" : "red", 1000, true); }
  }
  const { ex, lad, hsH, q, z, h0, tH, fixed, di, fell, dest } = placeOf(L, v);
  $("examH").textContent = "合格発表";
  $("examMsg").innerHTML = `全国の${t === "bun" ? "文系" : "理系"}受験生での偏差値 <b style="font-family:var(--f-num);color:var(--gold)">${z.toFixed(1)}</b><br><span style="font-size:12px;color:#9aa6c4">${esc(L.hs ? L.hs.n : "高校")}（偏差値${hsH}）の進学実績と本番の出来${fixed ? `から見て離れすぎていたため、届く大学の偏差値を ${h0.toFixed(1)} → <b style="color:var(--gold)">${tH.toFixed(1)}</b> に補正` : "の範囲内"}</span>`;
  await sleep(900);
  const sub = lad.map((x, i) => i).filter(i => !lad[i].univ || lad[i].k === dest.k || !dest.univ);
  const si = sub.indexOf(di), steps = [];
  for (let i = sub.length - 1; i > si; i -= Math.max(1, Math.floor((i - si) / 6))) steps.push(i);
  steps.push(si);
  const aboveIdx = [1, 2].map(k => si - k).filter(i => i >= 0).reverse();
  const rowsArr = aboveIdx.concat(steps.slice().reverse()).map(k => sub[k]);
  const lr = $("ladder");
  lr.innerHTML = rowsArr.map(i => `<div class="lrow"><span class="nm">${esc(lad[i].n)}</span><span class="hn">${lad[i].univ ? "偏差値 " + lad[i].h.toFixed(1) : ""}</span></div>`).join("");
  const pos = k => `translateY(${86 - (rowsArr.length - 1 - k) * 44}px)`;
  lr.style.transition = "none"; lr.style.transform = pos(0); void lr.offsetWidth;
  if (fell) { Sound.lose(); await cutin("国公立 不合格", "併願の私立へ", "red", 1100, true); }
  const uu = dest.univ && UNIV_L.find(u => u.n === dest.n);
  G_ROWS = lad.filter(x => x.univ && (!dest.univ || x.k === dest.k)).map(x => { const u0 = UNIV_L.find(u => u.n === x.n); return { n: x.n, h: t === "ri" ? x.h + 5 : x.h, r: u0 ? uRank(u0) : "F" }; });
  await gacha({ title: "大学 合格発表", rank: uu ? uRank(uu) : "F", name: dest.n, sub: dest.univ ? `${dest.k === "n" ? "国公立" : "私立"}・偏差値${(dest.h + (t === "ri" ? 5 : 0)).toFixed(1)}` : "進路決定" });
  L.fell = fell;
  finish(dest, di, q, z);
}

/* ================= 結果 ================= */
function titleFor(dest, z) {
  const T = TYPES[L.type];
  if (dest.n === "東京大学 理科三類") return "日本の最高峰";
  if (dest.n.startsWith("東京大学")) return "日本の頂点";
  if (L.rainbow >= 3) return "覚醒の常連";
  if (dest.univ && dest.h >= 65 && !L.jh && L.hs && L.hs.t === 1) return "公立からの逆襲";
  if (dest.univ && dest.h >= 65) return "最難関の住人";
  if (L.jhTook && !L.jh && dest.univ && dest.h >= 60) return "中受の雪辱";
  if (T === "晩成" && L.scoreHist[11] - L.scoreHist[8] > 22) return "大器晩成";
  if (T === "早熟" && L.jh && L.jh.h >= 60 && z < 50) return "元・神童";
  if (L.talent >= 4 && z < 45) return "眠れる才能";
  if (L.talent <= 1 && z >= 60) return "努力の人";
  if (L.rainbow >= 1) return "一夜の覚醒";
  if (dest.univ && dest.h >= 55) return "堅実な進学";
  if (!dest.univ) return "自分の道へ";
  return "ふつうが一番";
}
function finish(dest, di, q, z) {
  const lad = L.ladder, one = oneIn(dest.pp), T = TYPES[L.type], title = titleFor(dest, z);
  const lives = L.ronin ? store.get("lives", 1) : store.get("lives", 0) + 1; if (!L.ronin) store.set("lives", lives); zkAdd(dest); L.lastDest = dest;
  $("copyBtn").textContent = `浪人する（${(L.ronin || 0) + 1}浪目へ）`;
  const best = store.get("best", null);
  if (!best || dest.pp < best.p) store.set("best", { n: dest.n, p: dest.pp, one });
  let above = null; for (let i = di - 1; i >= 0; i--) if (lad[i].k === dest.k || !dest.univ) { above = lad[i]; break; }
  const need = above ? Math.max(0, q - above.c1) : 0;
  const kind = dest.k === "n" ? "国公立" : dest.k === "p" ? "私立" : "";
  const hTag = dest.univ ? `偏差値 ${(dest.h + (L.track === "ri" ? 5 : 0)).toFixed(1)}${dest.hEst ? "（推定）" : ""}` : "";
  const sl = s => s ? `${esc(s.n)} <span>（${typeLabel(s.pref, s)}・偏差値${s.h}）</span>` : "";
  const uu = dest.univ && UNIV_L.find(u => u.n === dest.n), rkL = uu ? uRank(uu) : "F";
  const nS = L.subj.length, R = 74, cx = 90, cy = 88;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / nS; return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; };
  const ring = k => L.subj.map((_, i) => pt(i, R * k).join(",")).join(" ");
  const radar = `<svg class="rc-radar" viewBox="0 0 180 176" aria-hidden="true">${[1, .75, .5, .25].map(k => `<polygon points="${ring(k)}" class="rc-grid"/>`).join("")}${L.subj.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" class="rc-grid"/>`).join("")}<polygon class="rc-poly" points="${L.subj.map((_, i) => pt(i, R * Math.max(.06, Math.min(1, L.vals[i] / VMAX))).join(",")).join(" ")}"/>${L.subj.map((s, i) => { const [x, y] = pt(i, R + 11); return `<text x="${x}" y="${y}" class="rc-ax">${s}</text>`; }).join("")}</svg>`;
  const row = (tag, s, fb, note) => `<div class="rc-row"><em>${tag}</em><b>${s ? esc(s.n) : fb}</b><span>${s ? `偏差値${s.h}` : note || ""}</span></div>`;
  $("card").className = "card rc";
  $("card").innerHTML = `
    <div class="rc-ban">
      <div class="rc-brush"></div>
      <div class="rc-top"><span class="rc-logo">学歴スロット</span><span class="rc-life">${L.hard ? "ハード ・ " : L.mode === "easy" ? "イージー ・ " : ""}${lives}回目の人生</span></div>
      <div class="rc-hero"><div class="rc-crest" data-r="${rkL}"><i>${rkL}</i></div>
        <div class="rc-tt"><div class="rc-title">${esc(title)}</div><div class="rc-who">${esc(L.name)}${L.ronin ? `<em class="rc-ronin">${L.ronin}浪</em>` : ""}<em>${L.track === "bun" ? "文系" : "理系"}</em><em>${esc(L.pref)}</em></div></div></div>
      <div class="stamp" id="stamp">${!dest.univ ? "進路<br>決定" : L.fell ? "併願<br>合格" : "合格"}</div>
    </div>
    <div class="rc-dest">${esc(dest.n)}<small>${[kind, hTag].filter(Boolean).join(" ・ ")}</small></div>
    <div class="rc-nums"><div><span>同学年偏差値</span><b>${z.toFixed(1)}</b>${L.ronin && L.rS0 != null ? (d => `<small class="rc-dz ${d >= 0 ? "up" : "dn"}">成績 前年比 ${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}</small>`)((score(L) - L.rS0) * 10 / roninSD()) : ""}</div><div><span>${esc(L.pref)}の同い年で</span><b>${fmt(one)}<small>人に1人</small></b></div></div>
    <div class="rc-mid">${radar}<div class="rc-tbl">${L.subj.map((s, i) => { const [, g, c] = gradeOf(L.vals[i]); return `<div><span>${s}</span><b style="color:${c}">${g}</b><i>${L.vals[i]}</i></div>`; }).join("")}</div></div>
    <div class="rc-path">${row("中学", L.jh, `地元の公立中学校`, L.jhTook ? "中受は不合格" : "")}${row("高校", L.hs, "—")}<div class="rc-row"><em>${dest.univ ? "大学" : "進路"}</em><b>${esc(dest.n)}</b><span>${dest.univ ? hTag.replace("偏差値 ", "偏差値") : ""}</span></div></div>
    <div class="rc-sum"><span class="rc-k">18回の通算</span><b>${L.gold}</b><span>金</span><b>${L.rainbow}</b><span>覚醒</span><b>${(q * 100).toFixed(q < 0.01 ? 2 : 1)}<small>%</small></b><span>上位</span></div>
    <div class="hist rc-hist">${L.lamps.map(t => `<i data-t="${t}"></i>`).join("")}</div>
    <div class="rc-foot"><span class="rc-k">素質</span><span class="pips" id="pips">${[1,2,3,4,5,6].map(i => `<i data-on="${i <= L.talent + 1 ? 1 : 0}">${i}</i>`).join("")}</span><b class="pipN" id="pipN">設定${L.talent + 1}${L.kaika ? `<small>（才能開花 ${L.kaika}→${L.talent + 1}）</small>` : ""}</b><span class="rc-type">成長の型 <b>${T}</b></span></div>`;
  $("cardAfter").innerHTML = above ? (need < 0.00005 ? `あとほんの少しで ${esc(above.n)} だった` : `あと上位 ${(need * 100).toFixed(need < 0.01 ? 2 : 1)}% で ${esc(above.n)} だった`) : "";
  show("scrResult");
  U.result = `学歴スロット ${lives}回目の人生（${L.pref}）：${L.jh ? L.jh.n + "→" : ""}${L.hs ? L.hs.n + "→" : ""}${dest.n}（同い年の約${fmt(one)}人に1人）／称号「${title}」`;
  // 合格した大学の偏差値で結果画面の基調色を変える(虹67〜・金62〜・赤57〜・緑52〜・青46〜・灰それ以外)
  // 理系の偏差値は文系より5高い難しさとして扱う(色分けだけ。合格の確率は変えない)
  const H = dest.univ ? dest.h + (L.track === "ri" ? 5 : 0) : 0, rk = H >= 67 ? "rainbow" : H >= 62 ? "gold" : H >= 57 ? "red" : H >= 52 ? "green" : H >= 46 ? "blue" : "gray";
  $("scrResult").dataset.rk = rk; $("app").dataset.tint = "";
  const rar = rk === "rainbow" ? 2 : rk === "gold" ? 1 : 0;
  [...$("card").children].forEach((el, i) => el.style.setProperty("--i", i)); $("cardAfter").style.setProperty("--i", $("card").children.length); $("card").classList.remove("in"); void $("card").offsetWidth; $("card").classList.add("in"); Sound.cardIn(rar);
  setTimeout(() => { $("stamp").classList.add("on"); const p = centerOf($("stamp")); if (rar) party(rar === 2 ? "rainbow" : "gold", p); else { Sound.stamp(); FX.burst(p.x, p.y, { n: 30, colors: REDS, speed: 300 }); } }, 950);
  histAdd({ t: Date.now(), m: L.mode, n: dest.n, nm: L.name, lv: lives, r: L.ronin || 0, rk, k: { u: dest.univ ? dest.n : null, h: L.hs ? L.hs.pref + "|" + L.hs.n : null, j: L.jh ? L.jh.pref + "|" + L.jh.n : null }, html: $("card").innerHTML, af: $("cardAfter").innerHTML });
  U.viewing = false; $("scrResult").classList.remove("viewing");
  const pips = [...$("card").querySelectorAll("#pips i")], n = L.talent + 1;
  pips.forEach((el, i) => setTimeout(() => { if (i < n) { el.classList.add("lit"); Sound.pip(i, i === n - 1, n >= 5); if (i === n - 1) { const p = centerOf(el); FX.burst(p.x, p.y, { n: n >= 5 ? 50 : 20, colors: n >= 6 ? RAINBOW : GOLDS, speed: 300 }); $("pipN").classList.add("on"); } } }, 1500 + i * 220));
}

/* ---- 図鑑 ---- */
const ZK_TH = { u: [67, 62, 57, 52, 47, 42], h: [70, 65, 60, 55, 50, 45], j: [71, 63, 57, 52, 47, 42] };
const zkRank = (k, h) => { const t = ZK_TH[k]; const i = t.findIndex(x => h >= x); return "SABCDE"[i] || "F"; };
const ZK_OVR = { "北海道大学": "S", "九州大学": "S", "東北大学": "S", "名古屋大学": "S", "大阪大学": "S", "京都大学": "S", "一橋大学": "S", "早稲田大学": "A", "慶應義塾大学": "A", "東京外国語大学": "A", "明治大学": "B", "青山学院大学": "B", "立教大学": "B", "中央大学": "B", "法政大学": "B", "関西大学": "B", "関西学院大学": "B", "同志社大学": "B", "立命館大学": "B", "東京理科大学": "B", "東京科学大学": "S", "東京都市大学": "C", "芝浦工業大学": "B", "神戸大学": "A", "横浜国立大学": "A" };   // 世間の格付けに合わせて図鑑のランクだけ調整
const uRank = u => ZK_OVR[u.n] || zkRank("u", uH(u));   // 理系単科大は理系偏差値(+5)でランク付け
const uH = u => RI_ONLY.has(u.n) ? (u.r ?? u.b) + 5 : BUN_ONLY.has(u.n) || u.r == null ? u.b : Math.max(u.b ?? 0, u.r + 5);   // 図鑑: 文系と理系(+5)の高いほう
let zkTab = "u", zkLast = null;
const zkOf = m => m === "hard" ? "zkh" : m === "easy" ? "zke" : "zk";   // 図鑑はモードごとに別
const zkKey = () => zkOf(L && $("scrResult").classList.contains("on") ? L.mode : form.mode);
function zkAdd(dest) {
  const key = zkOf(L.mode), z = store.get(key, { u: {}, h: {}, j: {} }); const add = (k, key) => { z[k][key] = (z[k][key] || 0) + 1; };
  if (dest.univ) add("u", dest.n); if (L.hs) add("h", L.hs.pref + "|" + L.hs.n); if (L.jh) add("j", L.jh.pref + "|" + L.jh.n);
  store.set(key, z); zkLast = { u: dest.univ ? dest.n : null, h: L.hs && L.hs.pref + "|" + L.hs.n, j: L.jh && L.jh.pref + "|" + L.jh.n }; zkCount();
}
function zkCount() { const z = store.get(zkKey(), { u: {}, h: {}, j: {} }); const n = Object.keys(z.u).length; $("zkCount").textContent = n ? `${n}校` : ""; }
function zkPaint() {
  const z = store.get(zkKey(), { u: {}, h: {}, j: {} }), pref = $("zkPref").value;
  document.querySelectorAll("[data-zt]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.zt === zkTab)));
  $("zkPref").hidden = zkTab === "u";
  let items;
  if (zkTab === "u") items = UNIV_L.map(u => ({ key: u.n, n: u.n, h: uH(u), r: uRank(u), sub: (u.k === "n" ? "国公立" : "私立") }));
  else items = (zkTab === "h" ? SCH.hs[pref] : SCH.jh[pref]).map(s => ({ key: s.pref + "|" + s.n, n: s.n, h: s.h, sub: typeLabel(s.pref, s) }));
  items.sort((a, b) => b.h - a.h);
  const got = zkTab === "u" ? z.u : zkTab === "h" ? z.h : z.j;
  const have = items.filter(x => got[x.key]).length, zk = zkKey(), hk = new Set(store.get("hist", []).filter(e => zkOf(e.m) === zk).map(e => e.k ? e.k[zkTab] : zkTab === "u" ? e.n : null));
  $("zkProg").textContent = `${zkTab === "u" ? "全国" : pref}　${have} / ${items.length}`;
  $("zkBody").innerHTML = [..."SABCDEF"].map(r => {
    const xs = items.filter(x => (x.r || zkRank(zkTab, x.h)) === r); if (!xs.length) return "";
    const g = xs.filter(x => got[x.key]).length;
    return `<section class="zk-sec" data-r="${r}"><h3><span class="zk-r" data-r="${r}">${r}</span>${g} / ${xs.length}<small>偏差値${r === "F" ? ZK_TH[zkTab][5] + "未満" : ZK_TH[zkTab]["SABCDE".indexOf(r)] + "以上"}</small></h3><div class="zk-grid">` +
      xs.map(x => got[x.key] ? `<div class="zk-c got${hk.has(x.key) ? " rec" : ""}" data-k="${esc(x.key)}"><b>${esc(x.n)}${zkLast && zkLast[zkTab] === x.key ? '<span class="zk-new">NEW</span>' : ""}</b><small>${esc(x.sub)}・偏差値${(+x.h).toFixed(zkTab === "u" ? 1 : 0)}・${got[x.key]}回</small></div>` : `<div class="zk-c"><b>？？？</b><small>偏差値${(+x.h).toFixed(zkTab === "u" ? 1 : 0)}</small></div>`).join("") + "</div></section>";
  }).join("");
  $("zkBody").scrollTop = 0;
}
async function zkOpen() { $("zkPanel").querySelector("h2").textContent = form.mode === "hard" ? "🔥 ハード図鑑" : form.mode === "easy" ? "🌱 イージー図鑑" : "ノーマル図鑑"; await schoolsReady; const sel = $("zkPref"); if (!sel.options.length) sel.innerHTML = PREFS.map(p => `<option>${p}</option>`).join(""); sel.value = (L && L.pref) || form.pref; zkTab = "u"; zkPaint(); $("zkOv").classList.add("on"); }
$("zkBtn").addEventListener("click", zkOpen);
document.querySelectorAll("[data-mode-btn]").forEach(b => b.addEventListener("click", () => { form.mode = b.dataset.modeBtn; store.set("mode", form.mode); paintTitle(); fit(); toast(form.mode === "hard" ? "ハード：合格できる割合が現実と同じ" : form.mode === "easy" ? "イージー：理三に合格できる確率 約0.1%" : "ノーマル"); }));
$("zkClose").addEventListener("click", () => $("zkOv").classList.remove("on"));
$("zkOv").addEventListener("click", e => { if (e.target.id === "zkOv") $("zkOv").classList.remove("on"); });
document.querySelectorAll("[data-zt]").forEach(b => b.addEventListener("click", () => { zkTab = b.dataset.zt; zkPaint(); }));
$("zkPref").addEventListener("change", zkPaint);
zkCount();
/* ---- 記録(結果画面をブラウザに保存して見返す) ---- */
const HIST_MAX = 100;
function histAdd(e) { const h = store.get("hist", []); h.unshift(e); while (h.length > HIST_MAX) h.pop(); store.set("hist", h); if (store.get("hist", []).length !== h.length) { h.length = Math.max(1, Math.floor(h.length / 2)); store.set("hist", h); } }   // 容量オーバー時は古いものから半分消す
const MODE_JP = { easy: "イージー", normal: "ノーマル", hard: "ハード" };
let hsFilter = null;   // 図鑑から開いたときの絞り込み { tab, key, n }
const histMatch = (e, f) => !f || (zkOf(e.m) === f.zk && (e.k ? e.k[f.tab] === f.key : f.tab === "u" && e.n === f.key));
function histOpen(f = hsFilter) {
  hsFilter = f;
  const all = store.get("hist", []), h = all.map((e, i) => [e, i]).filter(([e]) => histMatch(e, f)), d = t => { const x = new Date(t); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`; };
  $("hsOv").querySelector("h2").textContent = f ? f.n + " の記録" : "記録";
  $("hsBody").innerHTML = h.length ? h.map(([e, i]) => `<button type="button" class="hs-row" data-hi="${i}" data-rk="${e.rk}"><span class="hs-d">${d(e.t)}<small>${MODE_JP[e.m] || ""}</small></span><b>${esc(e.n)}</b><span class="hs-w">${esc(e.nm)}${e.r ? ` ・ ${e.r}浪` : ""} ・ ${e.lv}回目</span></button>`).join("") : `<p class="hs-empty">${f ? "この学校の結果画面は残っていません（記録機能を入れる前のプレイは保存されていません）。" : "まだ記録がありません。1回遊ぶと、ここに結果画面が残ります。"}</p>`;
  $("hsOv").classList.add("on");
}
let hvList = [], hvPos = 0;   // 見返し中の並び(新しい順)と今の位置
function histView(i, dir = 0) {
  const all = store.get("hist", []), e = all[i]; if (!e) return;
  hvList = all.map((x, k) => k).filter(k => histMatch(all[k], hsFilter)); hvPos = Math.max(0, hvList.indexOf(i));
  $("hvNav").hidden = hvList.length < 2; $("hvPos").textContent = `${hvPos + 1} / ${hvList.length}`; $("hvNew").disabled = hvPos === 0; $("hvOld").disabled = hvPos === hvList.length - 1;
  $("card").style.setProperty("--sx", dir > 0 ? "60px" : dir < 0 ? "-60px" : "0px"); $("card").classList.toggle("slide", !!dir);
  $("hsOv").classList.remove("on"); $("zkOv").classList.remove("on"); U.viewing = true;
  $("card").className = "card rc"; $("card").innerHTML = e.html; $("cardAfter").innerHTML = e.af || "";
  $("card").querySelector("#stamp")?.classList.add("on"); $("card").querySelectorAll("#pips i[data-on='1']").forEach(x => x.classList.add("lit")); $("card").querySelector("#pipN")?.classList.add("on");
  $("scrResult").dataset.rk = e.rk; $("scrResult").classList.add("viewing"); $("app").dataset.tint = "";
  [...$("card").children].forEach((el, k) => el.style.setProperty("--i", k)); void $("card").offsetWidth; $("card").classList.add("in");
  show("scrResult");
}
// 見返し中: 右スライド=新しい記録、左スライド=古い記録
function hvStep(d) { const k = hvPos + d; if (k < 0 || k >= hvList.length) return; Sound.pick(); histView(hvList[k], -d); }
$("hvNew").addEventListener("click", () => hvStep(-1)); $("hvOld").addEventListener("click", () => hvStep(1));
{ let sx = 0, sy = 0, on = false;
  $("scrResult").addEventListener("touchstart", e => { if (!U.viewing || e.touches.length > 1) return; on = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $("scrResult").addEventListener("touchend", e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) hvStep(dx > 0 ? -1 : 1); }, { passive: true }); }
$("hsBtn").addEventListener("click", () => { Sound.pick(); histOpen(null); });
// 図鑑で取った学校を押すと、その学校に行けたときの結果画面
$("zkBody").addEventListener("click", e => { const c = e.target.closest(".zk-c.got[data-k]"); if (!c) return; Sound.pick();
  const f = { tab: zkTab, key: c.dataset.k, n: c.querySelector("b").firstChild.textContent, zk: zkKey() }, all = store.get("hist", []), hit = all.map((x, i) => i).filter(i => histMatch(all[i], f));
  if (hit.length === 1) { hsFilter = f; histView(hit[0]); } else histOpen(f); });
$("hsClose").addEventListener("click", () => $("hsOv").classList.remove("on"));
$("hsOv").addEventListener("click", e => { const b = e.target.closest("[data-hi]"); if (b) { Sound.pick(); histView(+b.dataset.hi); } else if (e.target.id === "hsOv") $("hsOv").classList.remove("on"); });
$("hsBack").addEventListener("click", () => { Sound.pick(); U.viewing = false; $("scrResult").classList.remove("viewing"); paintTitle(); show("scrTitle"); if (hsFilter) { $("zkOv").classList.add("on"); const f = hsFilter, all = store.get("hist", []); if (all.filter(e => histMatch(e, f)).length > 1) histOpen(f); } else histOpen(null); });
$("againBtn").addEventListener("click", () => { Sound.pick(); paintTitle(); show("scrTitle"); });
// 浪人: 高3の後期のあとに1年(2回転)を足して、同じ文理・国私で受け直す
$("copyBtn").addEventListener("click", () => { if (!L || U.busy) return; Sound.pick(); startRonin(); });
async function startRonin() {
  L.ronin = (L.ronin || 0) + 1; L.year = 11; L.half = 0; L.rush = 0; L.fell = false;
  L.lamps[16] = L.lamps[17] = null; L.rushYears[16] = L.rushYears[17] = false;
  $("app").dataset.tint = ""; $("cab").classList.remove("rush");
  show("scrSlot"); buildReels(); for (let i = 0; i < L.vals.length; i++) paintPlate(i, false); paintHud(); paintScore();
  const k = roninK(L);
  await cutin(`浪人${L.ronin}年目`, ["もう1年、勝負する", "まだ終われない", "背水の陣"][k], k ? "red" : "gold", 1400, true);
  marquee(`${L.lastDest ? L.lastDest.n : "進路"}をけって浪人${L.ronin}年目`, k ? "" : "gold");
}

/* ================= 確率と出典 ================= */
let sheetTrack = "bun";
function openSheet() {
  const pref = (L && L.pref) || form.pref, P = DATA.pref[pref];
  const lad = ladderFor(sheetTrack, pref);
  const tag = x => x === "m" ? '<span class="tag m">実測</span>' : x === "e" ? '<span class="tag e">推計</span>' : '<span class="tag g">推定</span>';
  const rows = lad.map(x => `<tr><td>${esc(x.n)}</td><td>${x.k === "n" ? "国公立" : x.k === "p" ? "私立" : "—"}</td>
    <td class="r">${x.univ ? x.h.toFixed(1) : "—"}${x.univ && x.hEst ? tag("g") : ""}</td>
    <td class="r">${x.univ ? fmt(x.ug) : "—"}${x.univ && x.est ? tag("e") : ""}</td>
    <td class="r">${(x.pp * 100).toFixed(x.pp < 0.01 ? 3 : 2)}%</td><td class="r">${fmt(oneIn(x.pp))}</td></tr>`).join("");
  const prefRows = PREFS.map(p => { const d = DATA.pref[p]; return `<tr${p === pref ? ' style="background:#fff1d6"' : ""}><td>${p}</td><td class="r">${d.jhRate.toFixed(1)}%</td><td class="r">${d.univ.toFixed(1)}%</td><td class="r">${d.tan.toFixed(1)}%</td><td class="r">${d.sen.toFixed(1)}%</td><td class="r">${SCH ? SCH.jh[p].length : "—"}</td><td class="r">${SCH ? SCH.hs[p].length : "—"}</td></tr>`; }).join("");
  $("panel").innerHTML = `<button class="close" type="button" aria-label="閉じる" id="sheetClose">✕</button>
  <h2>確率と出典</h2>
  <p>選んだ都道府県に生まれ、小1から高3まで18回スロットを回して科目を伸ばします。中学・高校は<strong>偏差値</strong>で決まり、大学は<strong>実際の学部在籍者数の割合</strong>で決まります。</p>
  <h3>塾（小4のはじめ）と英語・文理</h3>
  <p>小3の終わりに学年の上位${JUKU_LINE * 100}%以内なら大手進学塾（小4〜小6の伸び1.12倍、確変に入りやすい）を選べます。塾に行かなかった場合、小4〜小6の各年に2%の確率で「独学覚醒」し、小6まで伸びが1.2倍（塾より上）になります。また、塾に行かなかった小4〜小6と、公立中学校に通う中1〜中3では、それぞれ5%の確率で「才能開花」が起き、そこから伸び方が大きく変わります（一生に1回まで）。英語は中1から始まり、小学生のあいだは4教科で比べます。高2のはじめに文系か理系、高3のはじめに国公立か私立を選びます。同学年の分布をつくる3万人も、同じルールで塾に入り（誘われた人の6割）、塾なしの人は同じ確率で独学覚醒し、得点が高くなる方の文理を選びやすいとしています。</p>
  <h3>中学受験（小6の終わり）</h3>
  <p>受験するかは自分で選べます。受験での偏差値は、その都道府県の中受率×1.6（上限60%）にあたる上位層を受験者とみなし、その中での位置から出します。偏差値＋当日の運（標準偏差2.2）で届く学校のうち、いちばん偏差値の高い学校に合格します。県外の学校は、偏差値70以上の国立・私立のうち通学区域などの制限がない学校と、寮があり全国から集まる学校（ラ・サール、北嶺、海陽、愛光、西大和学園、青雲など）だけ受けられます。男子校・女子校は性別で判定します。</p>
  <h3>高校受験（中3の終わり）</h3>
  <p>同じ都道府県の同学年全体での偏差値で受けます。第一志望を国立・公立・私立から選び、その中で届くいちばん上の学校に合格。届かなければ併願校に進みます。中高一貫校の人は内部進学も選べます。県外は偏差値75以上の国立・私立（通学区域のある筑波大学附属駒場などを除く）と、寮のある全国区の学校だけです。高校から募集しない一貫校の高校偏差値は中学の偏差値＋4で推定しています。</p>
  <p>入った学校の偏差値（同学年全体に直した値）が高いほど、その後の伸びが少し良くなります（0.94〜1.12倍）。</p>
  <h3>高校の科目と大学受験</h3>
  <p>高1から理科が物理・化学に、社会が歴史・地理・公民に分かれ、8科目になります（共通テストの科目にあわせ、国語と数学はまとめて1つ）。高2のはじめに文系・理系を選ぶと、受験で使わない側（文系なら物理・化学、理系なら地歴公民）は伸びにくくなります。</p>
  <p>高3のはじめに国公立か私立かを選びます。私立は3科目（文系：国語・英語・地歴公民1、理系：数学・英語・理科1）。国公立は共通テスト（文系：国数英・地歴公民2・理科1、理系：国数英・物理・化学・地歴公民1）と二次試験（文系：国語・英語・数学か地歴、理系：数学・英語・物理・化学）の平均で勝負します。</p>
  <p>点数は全国の同じ文理・同じ受け方の3万人の中で上位何%かに直し、${esc(pref)}の大学進学率 ${P.univ.toFixed(1)}% を全国の学部在籍者数の割合で大学ごとに分けた並びに当てはめます。その位置の偏差値から、選んだ側（国公立か私立）で届くいちばん上の大学に入ります。国公立で近い偏差値の大学がないときは不合格になり、併願の私立に進みます。その下は短大 ${P.tan.toFixed(1)}%、専門学校 ${P.sen.toFixed(1)}%、就職・その他です。</p>
  <h3>スロットの色と伸び</h3>
  <div class="tw"><table><tr><th>色</th><th class="r">伸び</th><th class="r">基本の出やすさ</th></tr>
  ${TIER_NAME.map((n, i) => `<tr><td><i class="sw" style="background:${TIER_COL[i]}"></i>${n}</td><td class="r">${i === 0 ? "0" : `+${LO[i]}〜${HI[i]}`}</td><td class="r">${TIER_W[i]}%</td></tr>`).join("")}</table></div>
  <p>大学進学率が低い県ほど伸びにくく（東京1.00〜いちばん低い県0.86倍）、地方のほうが難しくなります。東京大学は科類別に分け、偏差値は東大全体の値から各科類の難しさの差を足し引きした推定、在籍者は前期定員の比で按分しています。</p>
  <p>小学校は1年に1回、中学・高校は前期・後期の年2回（各6回、計18回）回します。中高の1回あたりの伸びは小学校の0.55倍です。確変、得意・苦手、学年、通う学校で上の色の出やすさが変わります。70点・85点を超えると伸びにくくなります。</p>
  <h3>都道府県の数字</h3>
  <div class="tw"><table><tr><th>都道府県</th><th class="r">中受率</th><th class="r">大学</th><th class="r">短大</th><th class="r">専門</th><th class="r">中学数</th><th class="r">高校数</th></tr>${prefRows}</table></div>
  <p class="tiny" style="color:#5d6577">中受率＝（国立中＋私立中＋中等教育学校前期課程の1年生＋公立併設型中高一貫校の1学年定員）÷（中学校＋中等教育学校前期課程の1年生）。併設型の定員は各教育委員会の募集要項から集計しました（令和7年度の値がわかる学校はその値）。進学率は高校所在地別の現役進学率（令和7年3月卒）。中学数・高校数はゲームに入っている偏差値つきの学校数です。</p>
  <h3>${esc(pref)}からの大学進学先と確率</h3>
  <div class="tabs"><button type="button" data-st="bun" aria-pressed="${sheetTrack === "bun"}">文系の並び</button><button type="button" data-st="ri" aria-pressed="${sheetTrack === "ri"}">理系の並び</button></div>
  <div class="tw"><table><tr><th>進学先</th><th>区分</th><th class="r">偏差値</th><th class="r">学部在籍者</th><th class="r">確率</th><th class="r">何人に1人</th></tr>${rows}</table></div>
  <h3>出典</h3>
  <p>・中受率：文部科学省「学校基本調査」令和7年度 中学校 表75「学年別生徒数」、中等教育学校 表181「前期課程の学年別生徒数」（<a href="https://www.e-stat.go.jp/stat-search/files?toukei=00400001&tstat=000001011528" target="_blank" rel="noopener">e-Stat</a>）。</p>
  <p>・都道府県別の進学率：同 令和7年度 高等学校卒業後の状況調査 表283「状況別卒業者数」・表287「都道府県別大学・短期大学等への進学者数」。</p>
  <p>・全国の進学率：文部科学省「<a href="https://www.mext.go.jp/content/20251226-mxt_chousa01-000044291_01.pdf" target="_blank" rel="noopener">令和7年度学校基本統計（確定値）</a>」。学部在籍者の全国合計：「<a href="https://www.mext.go.jp/content/20260826-mxt_chousa01-000050842_01.pdf" target="_blank" rel="noopener">令和8年度学校基本統計（速報値）</a>」。</p>
  <p>・大学ごとの学部在籍者：国公立は「<a href="https://portraits.niad.ac.jp/" target="_blank" rel="noopener">大学ポートレート</a>」、私立は「<a href="https://up-j.shigaku.go.jp/" target="_blank" rel="noopener">大学ポートレート（私学版）</a>」（2026年5月1日現在）。${tag("e")}は大学院生ぶんを差し引いた推計。</p>
  <p>・大学の偏差値：河合塾「Kei-Net 栄冠めざして」をもとにした一覧。表にない大学は相対で${tag("g")}。</p>
  <p>・中学・高校の偏差値と国立・公立・私立の区分：「<a href="https://www.minkou.jp/hischool/ranking/deviation/" target="_blank" rel="noopener">みんなの高校情報</a>」「<a href="https://www.minkou.jp/junior/ranking/deviation/" target="_blank" rel="noopener">みんなの中学情報</a>」の偏差値ランキング（${SCH ? esc(SCH.meta.date) : ""}取得）。コースが複数ある高校は最も高いコースの値を使っています。</p>
  <h3>ゲームとして単純にしたところ</h3>
  <p>・学校の定員は使わず、偏差値だけで合否を決めています。中学・高校の偏差値は模試を受けた人の中での値なので、ゲーム内の偏差値とは厳密には一致しません。</p>
  <p>・大学の確率は全国の在籍者の割合を使い、都道府県で変わるのは大学・短大・専門学校の進学率だけです。現実には地元の大学に進む人が多いなどの偏りがあります。</p>
  <p>・名前を出していない大学は「その他」にまとめています。私立の「その他」を3つに分けた比率（35/40/25%）はゲーム用の仮定です。</p>`;
  $("ov").classList.add("on");
  $("sheetClose").addEventListener("click", closeSheet);
  $("panel").querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => { sheetTrack = b.dataset.st; const st = $("panel").scrollTop; openSheet(); $("panel").scrollTop = st; }));
  $("sheetClose").focus();
}
function closeSheet() { $("ov").classList.remove("on"); }
document.querySelectorAll("[data-open-sheet]").forEach(b => b.addEventListener("click", async () => { await schoolsReady; sheetTrack = (L && L.track) || "bun"; openSheet(); }));
$("ov").addEventListener("click", e => { if (e.target === $("ov")) closeSheet(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); if ((e.key === " " || e.key === "Enter") && $("scrSlot").classList.contains("on") && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); spin(); } });

paintTitle();
$("sndBtn").style.opacity = Sound.on ? 1 : .4;
setTimeout(() => { build(); }, 60);

/* ---- 拡大・ピンチ・ダブルタップズームを止めて画面を固定 ---- */
const zoomed = () => window.visualViewport && visualViewport.scale > 1.01;   // 万一拡大されたら元に戻すピンチだけは許す
["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => { if (!zoomed()) e.preventDefault(); }, { passive: false }));
document.addEventListener("touchmove", e => { if (zoomed()) return; if (e.touches.length > 1 || !e.target.closest(".panel,#zkBody,#scrTitle")) e.preventDefault(); }, { passive: false });
document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });
document.addEventListener("focusout", () => setTimeout(() => { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }, 60));
