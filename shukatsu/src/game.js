/* ================= 就活スロット ================= */
const TIER_W = [12, 40, 28, 13, 5, 1.7, 0.3], LO = [0, 1, 3, 5, 7, 10, 15], HI = [0, 2, 4, 6, 9, 13, 20];
const TAL_P = [0.268, 0.31, 0.25, 0.11, 0.05, 0.012], TAL_P_EASY = [0.22, 0.26, 0.22, 0.17, 0.10, 0.03], TAL_P_EZ = [0.20, 0.24, 0.20, 0.16, 0.10, 0.10], TAL_M = [0.80, 0.91, 1.0, 1.25, 1.38, 1.6];
const SET_G = [0.85, 0.92, 1.0, 1.22, 1.34, 1.52];
let DEBUG_SET = null; try { const v = parseInt(new URLSearchParams(location.search).get("set")); if (v >= 1 && v <= 6) DEBUG_SET = v; } catch { }
const VMAX = 100, STEP_N = 12;
const GRADES = [[90, "S", "#c2187a"], [80, "A", "#8b2fc9"], [70, "B", "#d0352a"], [60, "C", "#d06a10"], [50, "D", "#a88400"], [40, "E", "#2e8a3c"], [20, "F", "#2c78b8"], [0, "G", "#7d8790"]];
const gradeOf = v => GRADES.find(g => v >= g[0]);
const TERMS = ["春学期", "夏休み", "秋学期"];
const stepLabel = s => `${Math.floor(Math.min(s, 11) / 3) + 1}年 ${TERMS[Math.min(s, 11) % 3]}`;
const RUSH_IN = [.04, .07, .08, .1, .12, .1, .12, .14, .1, .1, .08, .05];
// 課外活動: 伸びやすさの倍率(パラメータごと)
const ACTS = [
  { k: "club", req: 55, t: "体育会の部活", ic: "🏉", d: "リーダー・行動力が伸びやすい。知識はやや伸びにくい", m: [1.1, .85, 1.35, 1.25, .95] },
  { k: "circle", req: 45, t: "サークルの幹部", ic: "🎉", d: "コミュ力・リーダーが伸びやすい", m: [1.35, .9, 1.25, 1.05, .9] },
  { k: "hira", req: 30, t: "サークル（ヒラ）", ic: "🍻", d: "気楽に参加。コミュ力が少し伸びやすい", m: [1.12, .97, .97, 1.0, .95] },
  { k: "intern", req: 50, t: "長期インターン", ic: "💼", d: "活躍できれば行動力・論理思考が大きく伸びる。埋もれると変わらない", m: [1.05, 1.0, .95, 1.3, 1.25] },
  { k: "abroad", req: 55, t: "海外留学", ic: "✈️", d: "コミュ力・知識・行動力が伸び、英語(TOEIC)が大きく上がる", m: [1.2, 1.15, .95, 1.15, 1.0] },
  { k: "study", req: 40, t: "ゼミ・研究・資格", ic: "📚", d: "知識・論理思考が伸びやすい。英語も少し上がる", m: [.9, 1.35, .95, .9, 1.3] },
];
const ACT_NONE = { k: "none", req: 0, t: "なんとなく過ごす", ic: "🛋️", d: "何にも打ち込めず、全体に伸びにくい", m: [.92, .92, .92, .92, .92] };
const ACT_INTERN0 = { k: "intern0", req: 0, t: "長期インターン（埋もれた）", ic: "💼", d: "活躍できず、伸び方は変わらない", m: [1, 1, 1, 1, 1] };
const actOf = k => k === "none" ? ACT_NONE : k === "intern0" ? ACT_INTERN0 : ACTS.find(a => a.k === k);
// 長期インターンで活躍できるか: 1年の終わりの実力(同期での順位)とやる気と運
const internOkP = L => clamp(0.2 + 0.55 * (1 - topFrac(SIM ? SIM.perStep[3] : [0], meanP(L.vals))) + (L.yk - 50) / 150, 0.1, 0.85);
const YK_MIN = 30;   // やる気がこれ未満だと何にも打ち込めない(いちばん低い条件と同じ)
// 外資系(英語面接あり): TOEIC 800未満は不採用
const GAI = new Set(["ゴールドマンサックス", "JPモルガン・チェース", "マッキンゼー", "ボストン・コンサルティング", "ベイン・アンド・カンパニー", "A.T.カーニー", "アクセンチュア(戦略)", "ローランド・ベルガー", "Google日本", "日本マイクロソフト", "OpenAI日本", "Anthropic日本", "Appleジャパン", "Cisco日本", "Salesforceジャパン", "Netflix日本", "日本オラクル", "SAPジャパン", "AWSジャパン", "日本IBM", "日本HP", "日本コカ・コーラ"]), TOEIC_GAI = 800;
const SEI = ["佐藤", "鈴木", "高橋", "田中", "伊藤", "渡辺", "山本", "中村", "小林", "加藤", "吉田", "山田", "松本", "井上", "木村", "斎藤"];
const MEI = ["蓮", "湊", "陽翔", "悠真", "樹", "大和", "陽葵", "凛", "結菜", "芽依", "葵", "紬", "さくら", "颯太", "律", "澪"];
const MODE_JP = { easy: "イージー", normal: "ノーマル", hard: "ハード" };
const UNIV = n => { const u = UNIVS.find(x => x[0] === n) || UNIVS[0]; return { n: u[0], U: u[1], g: u[2] }; };
const ALL_CO = FIELDS.flatMap(f => f.c.map(([n, h]) => ({ n, h, f: f.k }))).filter((x, i, a) => a.findIndex(y => y.n === x.n) === i).sort((a, b) => b.h - a.h);
const coRank = h => h >= 77 ? "S" : h >= 72 ? "A" : h >= 67 ? "B" : h >= 62 ? "C" : h >= 57 ? "D" : h >= 52 ? "E" : "F";
const fieldP = (vals, f) => f.w.reduce((a, w, i) => a + w * vals[i], 0);
const meanP = vals => vals.reduce((a, b) => a + b, 0) / vals.length;

/* ---- 1人の大学生活 ---- */
function newLife(rng, talentP) {
  return { rng, talent: pickW(rng, talentP), vals: PARAMS.map(() => Math.round(8 + rng() * 14)), step: 0, rush: 0, act: null, field: null,
    yk: clamp(Math.round(58 + gauss(rng) * 15), 5, 95), lamps: Array(STEP_N).fill(null), rushYears: Array(STEP_N).fill(false), gold: 0, rainbow: 0, bonus: 0, hist: [] };
}
function rollStep(L) {
  let rush = null;
  if (L.rush > 0) { if (L.rush < 4 && L.rng() < 0.6) { L.rush++; rush = "keep"; } else if (L.rng() < 0.12) { L.rush++; rush = "revive"; } else { L.rush = 0; rush = "end"; } }
  if (L.rush === 0 && rush !== "end" && L.rng() < RUSH_IN[L.step]) { L.rush = 1; rush = "in"; }
  const m = TAL_M[L.talent] * (L.rush ? 1.6 : 1) * (L.step % 3 === 1 ? 1.08 : 1);   // 夏休みは少しだけ伸びやすい
  const bloom = L.rng() < (L.rush ? 0.012 : 0.003);
  const am = L.act ? actOf(L.act).m : [1, 1, 1, 1, 1], ykm = 0.85 + L.yk / 100 * 0.3;
  const fw = L.field ? FIELDS.find(f => f.k === L.field).w : null;
  const tiers = L.vals.map((v, i) => {
    const mm = m * ykm * am[i] * (fw ? 0.88 + fw[i] * 0.9 : 1) * (v >= 85 ? 0.55 : v >= 70 ? 0.8 : 1);   // 志望業界で使う力は意識して伸ばせる
    return pickW(L.rng, TIER_W.map((w, k) => w * Math.pow(mm, k)));
  });
  const gains = tiers.map((t, i) => Math.min(VMAX - L.vals[i], Math.max(t > 0 ? 1 : 0, Math.round((LO[t] + Math.floor(L.rng() * (HI[t] - LO[t] + 1))) * SET_G[L.talent])) + (bloom ? 12 : 0)));
  return { tiers, gains, rush, bloom, best: Math.max(...tiers) };
}
function applyStep(L, o) {
  for (let i = 0; i < L.vals.length; i++) L.vals[i] = clamp(L.vals[i] + o.gains[i], 0, VMAX);
  L.lamps[L.step] = o.best; L.rushYears[L.step] = !!L.rush; L.hist.push(o.tiers);
  L.gold += o.tiers.filter(t => t === 5).length; L.rainbow += o.tiers.filter(t => t === 6).length;
  L.yk = clamp(Math.round(L.yk + (o.best - 3) * 3 + (55 - L.yk) * 0.12 + (L.rush ? 2 : 0) + gauss(L.rng) * 4), 0, 100);   // いい結果が出るとやる気が出る
  if (L.toeic != null) L.toeic = Math.min(990, Math.round((L.toeic + 4 + o.gains[1] * 1.5 + (L.act === "abroad" ? 40 : L.act === "study" ? 10 : 0) + gauss(L.rng) * 6) / 5) * 5);
}
const autoAct = L => { const A = ACTS.filter(a => L.yk >= a.req); if (L.yk < YK_MIN || !A.length) return "none"; const s = A.map(a => a.m.reduce((x, m, i) => x + m * (L.vals[i] + 5), 0) + gauss(L.rng) * 8); return A[s.indexOf(Math.max(...s))].k; };
const autoField = L => { const s = FIELDS.map(f => fieldP(L.vals, f) + gauss(L.rng) * 4); return FIELDS[s.indexOf(Math.max(...s))].k; };

/* ---- 現実の大学生の分布(ハード=現実の素質で3万人) ---- */
const SIM_N = 30000; let SIM = null;
function simulate() {
  const rng = mulberry32(20261209), perStep = Array.from({ length: STEP_N + 1 }, () => new Float32Array(SIM_N));
  const byField = Object.fromEntries(FIELDS.map(f => [f.k, Array.from({ length: STEP_N + 1 }, () => new Float32Array(SIM_N))]));
  for (let n = 0; n < SIM_N; n++) {
    const L = newLife(rng, TAL_P);
    const rec = s => { perStep[s][n] = meanP(L.vals); for (const f of FIELDS) byField[f.k][s][n] = fieldP(L.vals, f); };
    rec(0);
    for (let s = 0; s < STEP_N; s++) { if (s === 3) { L.act = autoAct(L); if (L.act === "intern" && L.rng() > 0.5) L.act = "intern0"; } if (s === 6) L.field = autoField(L); const o = rollStep(L); applyStep(L, o); L.step++; rec(s + 1); }
  }
  perStep.forEach(a => a.sort()); for (const f of FIELDS) byField[f.k].forEach(a => a.sort());
  return { perStep, byField };
}
const build = () => SIM || (SIM = simulate());
function upper(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] <= x) lo = mid + 1; else hi = mid; } return lo; }
function lower(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] < x) lo = mid + 1; else hi = mid; } return lo; }
const topFrac = (a, x) => { const lb = lower(a, x), ub = upper(a, x); return Math.max(.5 / a.length, (a.length - (lb + ub) / 2) / a.length); };
const zOf = f => -normInv(clamp(f, 1e-5, 1 - 1e-5));
// 就職偏差値の届く目安 = 大学の基準 + 業界で使う力の順位(同期の中で) × 5.5
const ZK = 5.5;
// 学歴フィルター: 上に伸びたときの伸び幅は学歴が高いほど大きい(日大≈3.9 / MARCH≈5.2 / 東大≈7.2)。下ぶれは共通
const zkUp = u => ZK * clamp(0.7 + 0.6 * (u.U - 52) / 18, 0.65, 1.35);
const lift = (u, z) => (z > 0 ? zkUp(u) : ZK) * z;
const MODE_B = { easy: 2, normal: 1, hard: 0 };   // イージー・ノーマルは面接で少し有利
const reachOf = (L, fk, s = L.step) => L.univ.U + MODE_B[L.mode] + lift(L.univ, zOf(topFrac(SIM.byField[fk][s], fieldP(L.vals, FIELDS.find(f => f.k === fk)))));

/* ---- 画面 ---- */
const SCREENS = ["scrGacha", "scrTitle", "scrSlot", "scrFork", "scrExam", "scrStage", "scrResult"];
function forkMany(pr, n) { $("forkChoices").classList.toggle("many", n > 3); fit(); return pr; }
function show(id) { SCREENS.forEach(k => $(k).classList.toggle("on", k === id)); window.scrollTo({ top: 0 }); fit(); if (id === "scrSlot") { clearTimeout(show.t); show.t = setTimeout(rushBgm, 2200); } }
function rushBgm() { if (L && L.rush > 0 && L.step < STEP_N && $("scrSlot").classList.contains("on") && !document.querySelector(".ov-cut.on,.ovDay.on") && !Sound.bgmOn()) Sound.bgm(true); }
let L = null, U = { busy: false, fast: false };
const form = { mode: store.get("mode", "normal"), univ: store.get("univ", "日本大学"), get hard() { return this.mode === "hard"; } };
const GROUPS = [...new Set(UNIVS.map(u => u[2]))];
$("ttUniv").innerHTML = GROUPS.map(g => `<optgroup label="${g}">${UNIVS.filter(u => u[2] === g).map(u => `<option value="${u[0]}">${u[0]}</option>`).join("")}</optgroup>`).join("");
function paintUnivFacts() {
  const u = UNIV(form.univ), ex = ALL_CO.filter(c => Math.abs(c.h - Math.round(u.U)) < .6).slice(0, 3).map(c => c.n);
  $("ttUnivFacts").innerHTML = `学歴グループ <b>${u.g}</b>　平均的に届く就職偏差値 <b>${u.U}</b>${ex.length ? `（${ex.join("・")}など）` : ""}`;
}
function paintTitle() {
  const lives = store.get("lives", 0), best = store.get("best", null);
  $("ttLife").textContent = `${lives + 1}回目の就活`; $("app").dataset.hard = form.hard ? "1" : ""; $("app").dataset.mode = form.mode;
  document.querySelectorAll("[data-mode-btn]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.modeBtn === form.mode)));
  $("ttBest").textContent = best ? `これまでの最高：${best.n}（就職偏差値${best.h}・${best.u}）` : "";
  $("ttUniv").value = form.univ; paintUnivFacts(); $("ttName").value = store.get("name", "");
}
document.querySelectorAll("[data-mode-btn]").forEach(b => b.addEventListener("click", () => { form.mode = b.dataset.modeBtn; store.set("mode", form.mode); Sound.tap(); paintTitle(); }));
$("ttUniv").addEventListener("change", e => { form.univ = e.target.value; paintUnivFacts(); });
$("ttForm").addEventListener("submit", e => { e.preventDefault(); Sound.unlock(); Sound.pick(); build(); startLife(); });

function startLife() {
  const typed = $("ttName").value.trim().slice(0, 8); store.set("name", typed); store.set("univ", form.univ);
  const rng = mulberry32((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0);
  const TP = form.mode === "hard" ? TAL_P : form.mode === "easy" ? TAL_P_EZ : TAL_P_EASY;
  L = newLife(rng, TP); if (DEBUG_SET) L.talent = DEBUG_SET - 1;
  L.name = typed || `${SEI[Math.floor(Math.random() * SEI.length)]} ${MEI[Math.floor(Math.random() * MEI.length)]}`;
  L.univ = UNIV(form.univ); L.toeic = clamp(Math.round((380 + (L.univ.U - 52) * 15 + gauss(L.rng) * 70) / 5) * 5, 200, 900); L.mode = form.mode; L.hard = form.hard; L.scoreHist = [];
  U = { busy: false, fast: false };
  $("trackChip").textContent = L.univ.g; $("yrName").textContent = L.name; paintSchool();
  buildRail(); buildReels(); paintHud(); paintScore(null); marquee("ボタンを押して鍛える");
  $("cab").classList.remove("rush"); delete $("cab").dataset.edge; $("app").dataset.tint = "";
  show("scrSlot");
}
function paintSchool() { $("yrSchool").textContent = [L.univ.n, L.act ? actOf(L.act).t : "", L.intern ? L.intern + "インターン" : "", `TOEIC ${L.toeic}`].filter(Boolean).join("・"); }
function buildRail() { $("rail").innerHTML = ["1年", "2年", "3年", "4年"].map(l => `<div class="grp" style="flex:3"><div class="lamps">${'<i class="lamp"></i>'.repeat(3)}</div><span class="glabel">${l}</span></div>`).join(""); }
function paintRail() {
  [...document.querySelectorAll(".rail .lamp")].forEach((el, i) => {
    el.className = "lamp" + (i === L.step && L.lamps[i] == null ? " now" : "") + (L.rushYears[i] ? " rush" : "");
    if (L.lamps[i] != null) el.dataset.t = L.lamps[i]; else delete el.dataset.t;
  });
}
function buildReels() {
  const fw = L.field ? FIELDS.find(f => f.k === L.field).w : null, mx = fw ? Math.max(...fw) : 0;
  $("reels").dataset.n = 5; setTimeout(fit, 0);
  $("reels").innerHTML = PARAMS.map((s, i) => `<div class="reel${fw && fw[i] === mx ? " good" : ""}" data-i="${i}">
    <span class="sub">${s}</span><span class="plate"><span class="grade"></span><span class="val"></span></span>
    <div class="win"><div class="cell t1">?</div></div><div class="gauge"><i></i></div></div>`).join("");
  for (let i = 0; i < L.vals.length; i++) paintPlate(i, false);
}
function paintPlate(i, animate) {
  const el = $("reels").children[i], v = L.vals[i], [, g, col] = gradeOf(v), ge = el.querySelector(".grade"), ve = el.querySelector(".val");
  const changed = ge.textContent && ge.textContent !== g;
  ge.textContent = g; ge.style.color = col; ve.textContent = v;
  const bar = el.querySelector(".gauge i"); bar.style.width = (v / VMAX * 100) + "%"; bar.style.background = col;
  if (animate) { ve.classList.remove("bump"); void ve.offsetWidth; ve.classList.add("bump"); if (changed) { ge.classList.remove("pop"); void ge.offsetWidth; ge.classList.add("pop"); } }
}
function paintHud() { const t = L.step < STEP_N ? stepLabel(L.step) : "就活本番"; $("yrMain").textContent = t; $("spinSub").textContent = t; paintRail(); }
const score = L => L.field ? fieldP(L.vals, FIELDS.find(f => f.k === L.field)) : meanP(L.vals);
const scoreArr = s => L.field ? SIM.byField[L.field][s] : SIM.perStep[s];
const RANKS = [[0.01, "学内トップ"], [0.05, "上位5%"], [0.1, "上位10%"], [0.3, "上位30%"], [0.6, "真ん中"], [1.01, "下のほう"]];
const rankOf = f => RANKS.find(r => f < r[0])[1];
const rankIx = n => RANKS.findIndex(r => r[1] === n);
function pctTxt(f) { const p = f * 100; return p < 1 ? `${p.toFixed(2)}<small>%</small>` : p < 10 ? `${p.toFixed(1)}<small>%</small>` : `${Math.round(p)}<small>%</small>`; }
function paintScore(delta) {
  const s = score(L); $("score").textContent = s.toFixed(1);
  const d = $("delta"); if (delta != null) { d.textContent = (delta < 0 ? "−" : "+") + Math.abs(delta).toFixed(1); d.classList.add("show"); setTimeout(() => d.classList.remove("show"), 1200); }
  if (L.step > 0) { const f = topFrac(scoreArr(L.step), s); L.rankName = rankOf(f); $("rank").innerHTML = `${L.rankName} <small>(上位 ${pctTxt(f)})</small>`; }
  else $("rank").textContent = "—";
}
function marquee(t, mode = "") { const m = $("marquee"); m.dataset.mode = ""; void m.offsetWidth; m.dataset.mode = mode; m.textContent = t; }
function popYear() { const y = $("yrMain"); y.classList.remove("pop"); void y.offsetWidth; y.classList.add("pop"); }
ovChar.querySelector(".ch-who").textContent = "先輩";
CHAR[6] = ["化けたな…", "別人みたいだ", "もう内定レベルだ"]; CHAR[5] = ["本物だ", "やるじゃないか", "面接官も驚くぞ"]; CHAR[4] = ["変わったな", "いい顔してる", "その調子"];
const TIER_MSG = ["空回り", "コツコツ", "いい調子", "伸びた", "手応えあり", "大きな成長", "覚醒"];

/* ---- 1回分を回す ---- */
async function spin() {
  rushBgm();
  if (U.busy) { if (!U.noskip) U.fast = true; return; }
  if (!L || L.step >= STEP_N || !$("scrSlot").classList.contains("on")) return;
  U.busy = true; U.fast = false; $("spinBtn").classList.add("busy"); Sound.unlock(); Sound.press();
  const before = score(L), prevRank = L.rankName, prevG = L.vals.map(v => gradeOf(v)[1]);
  const o = rollStep(L);
  const yokoku = yokokuOf(o, L.rng()); U.noskip = o.best >= 5 || o.bloom || o.rush === "in";
  if (o.rush === "in") { $("cab").classList.add("rush"); Sound.rushIn(); party("rainbow"); await word("確変突入！", "rush", 1400, "継続率60%　金と虹が出やすくなる"); marquee("確変 1回目　継続率60%", "rush"); }
  else if (o.rush === "keep") { Sound.rushKeep(); await word("確変継続", "rush", 800, `確変 ${L.rush}回目`); marquee(`確変 ${L.rush}回目　継続率60%`, "rush"); }
  else if (o.rush === "revive") {
    U.noskip = true; Sound.rushEnd(); marquee("確変終了", ""); $("cab").classList.remove("rush"); $("app").dataset.tint = ""; await sleep(1000);
    Sound.cut(); await crtOff(true); await sleep(1300); blackout.classList.remove("on"); blackout.style.transition = "";
    Sound.boom(6); party("rainbow"); $("cab").classList.add("rush"); $("app").dataset.tint = "rainbow"; Sound.rushIn();
    await word("確変復活！", "rush", 1400, `確変 ${L.rush}回目　まだ終わらない`); marquee(`確変 ${L.rush}回目　継続率60%`, "rush");
  }
  else if (o.rush === "end") { Sound.rushEnd(); marquee("確変終了", ""); $("cab").classList.remove("rush"); await wait(450); }
  else marquee(stepLabel(L.step), "");
  const cells = [...document.querySelectorAll(".reel .cell")];
  cells.forEach(c => c.className = "cell spin");
  const roll = () => cells.forEach(c => { if (c.classList.contains("spin") && !c.querySelector(".strip")) { c.style.setProperty("--rowh", c.clientHeight + "px"); c.innerHTML = stripHTML(); } });
  roll(); const tick = setInterval(roll, 55); Sound.spinStart(false);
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
  const order = L.vals.map((_, i) => i).sort((a, b) => o.tiers[a] - o.tiers[b] || a - b);
  const blackRoll = !U.fast && L.rng() < 1 / 6;
  let highLeft = order.filter(i => o.tiers[i] === 5).length, reached = false; const hidden = [];
  for (let k = 0; k < order.length; k++) {
    const i = order[k], t = o.tiers[i], c = cells[i];
    if (t === 5 && !U.fast && !reached) {
      reached = true; Sound.reachStart(highLeft >= 2); marquee(highLeft >= 2 ? "まだ来る…！" : "最後の1枚…", "gold");
      $("reels").classList.add("reach"); cells.forEach(x => x.classList.contains("spin") && x.classList.add("slow"));
      await decel(c, highLeft >= 2 ? 800 : 600); Sound.reachStop();
    } else if (t === 5 && !U.fast) await decel(c, 400);
    await wait(110);
    if (t === 6 && blackRoll) { c.className = "cell t1 landed hold"; setNum(c, "+" + Math.floor(L.rng() * 3)); Sound.stop(1, k); hidden.push(i); }
    else if (t === 6) { c.className = "cell t6 landed"; setNum(c, "+" + o.gains[i]); floatUp(c, o.gains[i], 6); Sound.stop(6, k); party("rainbow", centerOf(c)); await wait(400); }
    else {
      c.className = `cell t${t} landed`; setNum(c, t === 0 ? "±0" : "+" + o.gains[i]); floatUp(c, o.gains[i], t); Sound.stop(t, k);
      const p = centerOf(c);
      if (t === 4) { FX.burst(p.x, p.y, { n: 22, colors: REDS, speed: 300, life: .6 }); FX.ring(p.x, p.y, "#ff3b52", 90, 6); }
      if (t === 5) { FX.burst(p.x, p.y, { n: 60, colors: GOLDS, speed: 460, life: .9 }); FX.burst(p.x, p.y, { n: 8, colors: GOLDS, kind: "star", size: 8, speed: 260, gravity: 150 }); FX.ring(p.x, p.y, "#ffc93c", 150, 10); flash("rgba(255,201,60,.45)"); glow("gold", 900); shake(6); }
    }
    if (t === 5) highLeft--;
  }
  clearInterval(tick); Sound.spinStop(); $("reels").classList.remove("reach"); edge(0);
  if (hidden.length || (o.bloom && blackRoll)) {
    marquee("まずまず…", ""); await wait(900);
    await freeze();
    for (const i of hidden) { const c = cells[i]; c.className = "cell t6 landed"; setNum(c, "+" + o.gains[i]); floatUp(c, o.gains[i], 6); FX.burst(centerOf(c).x, centerOf(c).y, { n: 70, colors: RAINBOW, speed: 480 }); }
    if (o.bloom) cells.forEach((c, i) => { if (!hidden.includes(i)) { c.className = `cell t${Math.max(4, o.tiers[i])} landed`; setNum(c, "+" + o.gains[i]); } });
    if (hidden.length && !o.bloom) await word(L.rng() < .4 ? "復活" : "覚醒", "rainbow", 1100);
  }
  $("app").dataset.tint = o.bloom || o.best >= 6 ? "rainbow" : o.best === 5 ? "gold" : o.best === 4 ? "red" : L.rush ? "rainbow" : "";
  const allBloom = !o.bloom && o.tiers.every(t => t >= 4);
  if (o.bloom && !blackRoll) { party("rainbow"); Sound.rainbow(); cells.forEach((c, i) => { c.className = `cell t${Math.max(4, o.tiers[i])} landed`; setNum(c, "+" + o.gains[i]); }); }
  if (o.bloom) await word("全能力開花", "rainbow", 1500, "すべての力が大きく伸びた（全パラメータ +12）");
  else if (allBloom) { party("gold"); Sound.gold(); await word("全開花", "gold", 1200, "全部のパラメータに赤以上が出た"); }
  else if (o.best === 6) await charCut(CHAR[6][Math.floor(L.rng() * 3)], "rainbow", 1000);
  else if (o.best === 5) { Sound.cutIn(); await cutin(`${PARAMS[o.tiers.indexOf(5)]}が大きく成長`, CHAR[5][Math.floor(L.rng() * 3)], "gold", 950); }
  applyStep(L, o); L.step++;
  for (let i = 0; i < L.vals.length; i++) {
    paintPlate(i, o.gains[i] > 0);
    if (gradeOf(L.vals[i])[1] !== prevG[i] && o.gains[i] > 0) { const p = centerOf($("reels").children[i].querySelector(".grade")); FX.burst(p.x, p.y, { n: 10, colors: GOLDS, kind: "star", size: 6, speed: 180, gravity: 120 }); Sound.gradeUp(i); }
  }
  const after = score(L); await countUp($("score"), before, after); paintScore(after - before);
  marquee(o.bloom ? "全能力開花！" : o.best === 6 ? `${PARAMS[o.tiers.indexOf(6)]}が覚醒した！` : o.best === 5 ? `${PARAMS[o.tiers.indexOf(5)]}が大きく成長` : o.best === 4 ? "手応えのある学期だった" : o.tiers.every(t => t <= 1) ? "地味な学期だった" : "まずまず", o.best >= 5 ? "gold" : "");
  delete $("cab").dataset.edge;
  if (prevRank && L.rankName !== prevRank && rankIx(L.rankName) >= 0) {
    const up = rankIx(L.rankName) < rankIx(prevRank); Sound.role(up);
    const r = $("rank"); r.classList.remove("up", "down"); void r.offsetWidth; r.classList.add(up ? "up" : "down");
    if (up) { const p = centerOf(r); FX.burst(p.x, p.y, { n: 30, colors: GOLDS, speed: 320 }); await cutin(`${L.rankName}に浮上`, `${stepLabel(L.step - 1)}の終わり`, "red", 900); }
  }
  await wait(o.best >= 5 ? 500 : 280);
  paintHud(); popYear(); paintSchool();
  if (L.yk < 25 && !L.ykWarn) { L.ykWarn = 1; toast("なんだかやる気が出ない…"); }
  $("spinBtn").classList.remove("busy"); U.busy = false; U.fast = false; U.noskip = false;
  if (L.step === 3) return actStage();
  if (L.step === 6) return fieldStage();
  if (L.step === 8) return internStage();
  if (L.step === STEP_N) { Sound.bgm(false); return jobHunt(); }
}
$("spinBtn").addEventListener("click", spin);
document.addEventListener("pointerdown", e => { const b = e.target.closest("button,.choice,select"); if (!b || b.closest("#spinBtn,#forkGo,#ttStart,#stageBtn,#againBtn") || b.disabled) return; Sound.unlock(); Sound.tap(); }, true);
$("sndBtn").addEventListener("click", () => { const on = Sound.toggle(); $("sndBtn").style.opacity = on ? 1 : .4; toast(on ? "音オン" : "音オフ"); });

const minis = () => `<span class="minis">${PARAMS.map((s, i) => { const [, g, c] = gradeOf(L.vals[i]); return `<span class="mini" style="color:${c}">${s}<b>${g}</b>${L.vals[i]}</span>`; }).join("")}</span>`;
/* ---- 1年の終わり: 課外活動 ---- */
async function actStage() {
  if (!ACTS.some(a => L.yk >= a.req)) {
    L.act = "none"; await sadSplash("何にも打ち込めなかった", "やる気が出ないまま、なんとなく2年生に");
    paintSchool(); marquee("2年 春学期　なんとなく過ごす"); show("scrSlot"); paintHud(); return;
  }
  const rec = autoAct(L), A = ACTS.filter(a => L.yk >= a.req), no = ACTS.filter(a => L.yk < a.req);
  const k = await forkMany(fork("大学生活、<br>何に打ち込む？", `${minis()}2年からの課外活動で、伸びやすい力が変わります。${no.length ? `<br><small>やる気が足りず選べない：${no.map(a => a.t).join("・")}</small>` : ""}`,
    A.map(a => ({ v: a.k, t: `${a.ic} ${a.t}`, d: a.d, ic: a.ic, tag: a.k === rec ? "向いている" : "", hot: a.k === rec })), "2年からは本気で何かに打ち込めよ", "1年の終わり"), A.length);
  L.act = k; let a = actOf(k);
  if (k === "intern") {
    const p = internOkP(L);
    if (L.rng() < p) { show("scrSlot"); Sound.bgm(false); Sound.cutIn(); party("gold"); await cutin("長期インターンで大活躍", "任される仕事が増えた　行動力・論理思考が大きく伸びる", "gold", 2000, true); }
    else { L.act = "intern0"; a = actOf("intern0"); await sadSplash("インターン先で埋もれた", "雑用ばかりで、伸び方は変わらない"); }
  } else await stageSplash(`${a.t}に打ち込む`, a.d);
  paintSchool(); marquee(`2年 春学期　${a.t}`); show("scrSlot"); paintHud();
}
/* ---- 2年の終わり: 志望業界 ---- */
async function fieldStage() {
  const est = FIELDS.map(f => ({ f, r: reachOf(L, f.k) }));
  const ranked = est.map(e => ({ ...e, fitZ: zOf(topFrac(SIM.byField[e.f.k][L.step], fieldP(L.vals, e.f))) })).sort((a, b) => b.fitZ - a.fitZ);
  const top3 = ranked.slice(0, 3).map(e => e.f.k);
  const exOf = (f, r) => { const c = f.c.filter(x => x.h <= r + .5); return c.length ? `${c[0][0]}あたり` : "まだ届く企業がない"; };
  const k = await forkMany(fork("どの業界を<br>目指す？", `${minis()}3年からは志望業界で使う力を意識して伸ばします（★の力が伸びやすくなる）。いまの力で届く目安も出ています。外資系は英語面接があり TOEIC ${TOEIC_GAI} 以上が必要（いまは ${L.toeic}）。`,
    est.map(({ f, r }) => ({ v: f.k, t: `${f.ic} ${f.n}`, ic: f.ic, d: `${f.d}。重視：${PARAMS.filter((_, i) => f.w[i] === Math.max(...f.w)).join("・")}。いまなら ${exOf(f, r)}`, tag: top3.includes(f.k) ? "向いている" : "", hot: f.k === top3[0] })),
    "そろそろ業界研究を始めないとな", "2年の終わり"), FIELDS.length);
  L.field = k; const f = FIELDS.find(x => x.k === k); buildReels();
  $("trackChip").textContent = `${L.univ.g} ・ ${f.n}`;
  await stageSplash(`${f.n}志望`, `ここからは${PARAMS.filter((_, i) => f.w[i] === Math.max(...f.w)).join("・")}を重点的に`);
  paintScore(null); marquee("3年 春学期　業界研究スタート"); show("scrSlot"); paintHud();
}
/* ---- 3年の夏: サマーインターン ---- */
async function internStage() {
  const f = FIELDS.find(x => x.k === L.field), r = reachOf(L, f.k) + gauss(L.rng) * 2.5 + 1;
  if (L.yk < 30) { await sadSplash("インターンに応募しなかった", "やる気が出ず、夏が終わった"); marquee("3年 秋学期　本選考に向けて"); show("scrSlot"); paintHud(); return; }
  const ok = f.c.filter(c => c[1] <= r && (L.toeic >= TOEIC_GAI || !GAI.has(c[0])));
  if (!ok.length) { await sadSplash("サマーインターン全落ち", `${f.n}の選考は厳しかった　本選考で巻き返す`); marquee("3年 秋学期　本選考に向けて"); show("scrSlot"); paintHud(); return; }
  const top = ok[0][1], band = ok.filter(c => c[1] >= top - 2), got = band[Math.floor(L.rng() * band.length)];
  L.intern = got[0]; const early = L.rng() < 0.5; L.bonus = early ? 1.5 : 0.7;
  Sound.cutIn(); party(got[1] >= 72 ? "gold" : "red");
  await cutin(`${got[0]}のインターンに参加`, early ? "早期選考に呼ばれた！（本選考で有利）" : "社員とつながりができた（本選考で少し有利）", got[1] >= 72 ? "gold" : "red", 2000, true);
  paintSchool();
  marquee("3年 秋学期　本選考に向けて"); show("scrSlot"); paintHud();
}

/* ---- 就活本番 ---- */
const ovDay2 = mk("ovDay", '<div class="dy-in"><span class="dy-k">就活本番</span><b class="dy-d"></b><div class="dy-t"></div><p class="dy-l"></p><span class="dy-tap">タップでスキップ</span></div>');
async function dayCard(d, t, lines) {
  if (U.fast) return;
  ovDay2.querySelector(".dy-d").textContent = d; ovDay2.querySelector(".dy-t").textContent = t;
  ovDay2.querySelector(".dy-l").innerHTML = lines.map((s, i) => `<span style="--i:${i}">${s}</span>`).join("");
  ovDay2.classList.remove("on", "out"); void ovDay2.offsetWidth; ovDay2.classList.add("on"); Sound.bgm(false); Sound.drum(.9);
  await skipWait(4200); Sound.press(); ovDay2.classList.add("out"); await sleep(350); ovDay2.classList.remove("on", "out");
}
function pickCo(list, reach) {
  const ok = list.filter(c => c.h <= reach); if (!ok.length) return null;
  const top = ok[0].h, band = ok.filter(c => c.h >= top - 2), w = band.map(c => Math.exp((c.h - top) / 1.2)), s = w.reduce((a, b) => a + b, 0);
  let x = L.rng() * s; for (let i = 0; i < band.length; i++) { x -= w[i]; if (x <= 0) return band[i]; } return band[band.length - 1];
}
async function jobHunt() {
  const f = FIELDS.find(x => x.k === L.field);
  await dayCard("3月1日 午前0時", "就活解禁", ["エントリーボタンを押す指がふるえる", "ESを書いて、Webテストを受けて", "スーツの袖に、少しずつ慣れてきた"]);
  show("scrExam"); $("examH").textContent = `${f.n} 本選考`;
  const fz = zOf(topFrac(SIM.byField[f.k][STEP_N], fieldP(L.vals, f))), luck = gauss(L.rng) * 2;
  const reach = Math.min(82, L.univ.U + lift(L.univ, fz) + L.bonus + MODE_B[L.mode] + luck);
  $("examSheet").innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;color:#5d6577"><span>面接官の評価</span><span>${esc(f.n)}</span></div>` +
    PARAMS.map((s, i) => `<div class="erow"><span>${s}${f.w[i] === Math.max(...f.w) ? "★" : ""}</span><span class="bar"><i></i></span><span class="sc">0</span></div>`).join("");
  const marks = L.vals.map(v => clamp(Math.round(v + gauss(L.rng) * 5), 0, 100));
  $("examMsg").textContent = "ES・Webテスト・面接…";
  await sleep(250);
  [...$("examSheet").querySelectorAll(".erow")].forEach((r, i) => setTimeout(() => { r.querySelector(".bar i").style.width = marks[i] + "%"; r.querySelector(".sc").textContent = marks[i]; Sound.step(i); }, i * 160));
  await sleep(1200);
  $("examMsg").innerHTML = `届く就職偏差値 <b style="font-family:var(--f-num);color:var(--gold)">${reach.toFixed(1)}</b>　面接の出来 <b style="font-family:var(--f-num)">${luck >= 0 ? "+" : ""}${luck.toFixed(1)}</b>${L.bonus ? `　インターン <b style="font-family:var(--f-num)">+${L.bonus}</b>` : ""}`;
  await sleep(1500);
  const fl = f.c.map(([n, h]) => ({ n, h, f: f.k })), eng = c => L.toeic >= TOEIC_GAI || !GAI.has(c.n);
  const want = pickCo(fl, reach);
  if (want && !eng(want)) { Sound.fail(); await cutin(`${want.n}は英語面接で不採用`, `TOEIC ${L.toeic}　外資は${TOEIC_GAI}点以上が必要`, "sad", 2200, true); }
  let got = pickCo(fl.filter(eng), reach), fell = false;
  G_ROWS = fl.map(x => ({ n: x.n, h: x.h, r: coRank(x.h) }));
  if (got) await gacha({ title: `${f.n} 内定発表`, rank: coRank(got.h), name: got.n, sub: `就職偏差値 ${got.h}` });
  else {
    await gacha({ title: `${f.n} 内定発表`, fail: true, name: `${f.n}は全滅`, sub: "業界を広げて、併願先で勝負" });
    fell = true; const pool = ALL_CO.concat([{ n: SME[0], h: SME[1], f: "" }]);
    await dayCard("6月 某日", "併願先の最終面接", ["第一志望の業界は、もうない", "それでも、ここで決める", "ネクタイを締めなおす"]);
    got = pickCo(pool.filter(eng), reach + 1);
    G_ROWS = pool.filter(x => x.h <= reach + 8).slice(0, 60).map(x => ({ n: x.n, h: x.h, r: coRank(x.h) }));
    if (got) await gacha({ title: "併願先 内定発表", rank: coRank(got.h), name: got.n, sub: `就職偏差値 ${got.h}` });
    else await gacha({ title: "併願先 内定発表", fail: true, name: "内定ゼロ", sub: "就職浪人で再挑戦…" });
  }
  finish(got, fell, reach, f);
}
// 学歴グループと内定先の差で「勝ち・負け」
// 勝ち・大勝ちは就職偏差値ランキングの学歴グループ別の境界で判定(その線以上なら勝ち)
function winLabel(L, h) { const [w, bw] = WIN_LINE[L.univ.g], d = h - L.univ.U; return h >= bw ? "大勝ち" : h >= w ? "勝ち" : d >= -2 ? "相応" : d >= -6 ? "負け" : "大負け"; }
function titleFor(h) { return h == null ? "就職浪人" : h >= 79 ? "就活の頂点" : h >= 76 ? "超一流企業の内定者" : h >= 72 ? "大手のエリート" : h >= 67 ? "有名企業の内定者" : h >= 62 ? "堅実な社会人" : h >= 57 ? "まずまずの社会人" : h >= 52 ? "滑り込み内定" : "とにかく社会人"; }
function finish(got, fell, reach, f) {
  const lives = store.get("lives", 0) + 1; store.set("lives", lives);
  const h = got ? got.h : null, rk = got ? coRank(h) : "F", wl = got ? winLabel(L, h) : "大負け", title = titleFor(h);
  const best = store.get("best", null); if (got && (!best || h > best.h)) store.set("best", { n: got.n, h, u: L.univ.n });
  const fl = fell ? ALL_CO : f.c.map(([n, hh]) => ({ n, h: hh }));
  const above = got ? fl.filter(c => c.h > h).slice(-1)[0] : null;
  const nS = PARAMS.length, R = 74, cx = 90, cy = 88;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / nS; return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; };
  const ring = k => PARAMS.map((_, i) => pt(i, R * k).join(",")).join(" ");
  const radar = `<svg class="rc-radar" viewBox="0 0 180 176" aria-hidden="true">${[1, .75, .5, .25].map(k => `<polygon points="${ring(k)}" class="rc-grid"/>`).join("")}${PARAMS.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" class="rc-grid"/>`).join("")}<polygon class="rc-poly" points="${PARAMS.map((_, i) => pt(i, R * Math.max(.06, Math.min(1, L.vals[i] / VMAX))).join(",")).join(" ")}"/>${PARAMS.map((s, i) => { const [x, y] = pt(i, R + 11); return `<text x="${x}" y="${y}" class="rc-ax">${s}</text>`; }).join("")}</svg>`;
  const fz = topFrac(SIM.byField[f.k][STEP_N], fieldP(L.vals, f)), act = actOf(L.act);
  $("card").className = "card rc";
  $("card").innerHTML = `
    <div class="rc-ban">
      <div class="rc-brush"></div>
      <div class="rc-top"><span class="rc-logo">就活スロット</span><span class="rc-life">${L.mode !== "normal" ? MODE_JP[L.mode] + " ・ " : ""}${lives}回目の就活</span></div>
      <div class="rc-hero"><div class="rc-crest" data-r="${rk}"><i>${rk}</i></div>
        <div class="rc-tt"><div class="rc-title">${esc(title)}</div><div class="rc-who">${esc(L.name)}<em>${esc(L.univ.n)}</em><em>${esc(f.n)}志望</em></div></div></div>
      <div class="stamp" id="stamp">${!got ? "就職<br>浪人" : fell ? "併願<br>内定" : "内定"}</div>
    </div>
    <div class="rc-dest">${esc(got ? got.n : "内定ゼロ")}<small>${got ? `就職偏差値 ${h} ・ ${esc(L.univ.g)}の${wl}` : "就職浪人して再挑戦"}</small></div>
    <div class="rc-nums"><div><span>届いた就職偏差値</span><b>${reach.toFixed(1)}</b></div><div><span>${esc(f.n)}で使う力</span><b>上位 ${(fz * 100).toFixed(fz < .01 ? 2 : 1)}<small>%</small></b></div></div>
    <div class="rc-mid">${radar}<div class="rc-tbl">${PARAMS.map((s, i) => { const [, g, c] = gradeOf(L.vals[i]); return `<div><span>${s}</span><b style="color:${c}">${g}</b><i>${L.vals[i]}</i></div>`; }).join("")}</div></div>
    <div class="rc-path"><div class="rc-row"><em>大学</em><b>${esc(L.univ.n)}</b><span>${esc(L.univ.g)}</span></div><div class="rc-row"><em>活動</em><b>${esc(act ? act.t : "—")}</b><span>${L.intern ? esc(L.intern) + "のインターン" : "インターンなし"}</span></div><div class="rc-row"><em>英語</em><b>TOEIC ${L.toeic}</b><span>${L.toeic >= TOEIC_GAI ? "外資OK" : "外資は不可"}</span></div><div class="rc-row"><em>${fell ? "併願" : "内定"}</em><b>${esc(got ? got.n : "なし")}</b><span>${got ? "偏差値" + h : ""}</span></div></div>
    <div class="rc-sum"><span class="rc-k">12回の通算</span><b>${L.gold}</b><span>金</span><b>${L.rainbow}</b><span>覚醒</span><b>${esc(wl)}</b><span></span></div>
    <div class="hist rc-hist">${L.lamps.map(t => `<i data-t="${t}"></i>`).join("")}</div>
    <div class="rc-foot"><span class="rc-k">素質</span><span class="pips" id="pips">${[1, 2, 3, 4, 5, 6].map(i => `<i data-on="${i <= L.talent + 1 ? 1 : 0}">${i}</i>`).join("")}</span><b class="pipN" id="pipN">設定${L.talent + 1}</b><span class="rc-type">やる気 <b>${L.yk}</b></span></div>`;
  $("cardAfter").innerHTML = above ? `あと就職偏差値 ${(above.h - reach).toFixed(1)} で ${esc(above.n)} だった` : got ? "この道の頂点に立った" : "";
  show("scrResult");
  const bg = !got ? "gray" : h >= 77 ? "rainbow" : h >= 72 ? "gold" : h >= 67 ? "red" : h >= 62 ? "green" : h >= 56 ? "blue" : "gray";
  $("scrResult").dataset.rk = bg; $("app").dataset.tint = "";
  const rar = bg === "rainbow" ? 2 : bg === "gold" ? 1 : 0;
  [...$("card").children].forEach((el, i) => el.style.setProperty("--i", i)); $("cardAfter").style.setProperty("--i", $("card").children.length); $("card").classList.remove("in"); void $("card").offsetWidth; $("card").classList.add("in"); Sound.cardIn(rar);
  setTimeout(() => { $("stamp").classList.add("on"); const p = centerOf($("stamp")); if (rar) party(rar === 2 ? "rainbow" : "gold", p); else { Sound.stamp(); FX.burst(p.x, p.y, { n: 30, colors: REDS, speed: 300 }); } }, 950);
  const pips = [...$("card").querySelectorAll("#pips i")], n = L.talent + 1;
  pips.forEach((el, i) => setTimeout(() => { if (i < n) { el.classList.add("lit"); Sound.pip(i, i === n - 1, n >= 5); if (i === n - 1) { const p = centerOf(el); FX.burst(p.x, p.y, { n: n >= 5 ? 50 : 20, colors: n >= 6 ? RAINBOW : GOLDS, speed: 300 }); $("pipN").classList.add("on"); } } }, 1500 + i * 220));
}
$("againBtn").addEventListener("click", () => { Sound.pick(); paintTitle(); show("scrTitle"); });
$("hsBack") && ($("hsBack").hidden = true);

/* ---- 仕組みと出典 ---- */
function openSheet() {
  build();
  // 大学ごとの結果の目安(ハード=現実の素質の学生が、いちばん向いた業界を選んだとき)
  const tierLine = u => { const zs = [-1, 0, 1, 2].map(z => (u.U + lift(u, z)).toFixed(0)); return `<tr><td>${esc(u.n)}</td><td>${zs.join(" / ")}</td></tr>`; };
  $("panel").innerHTML = `<div class="zk-head"><h2>仕組みと出典</h2><button class="icon-btn" type="button" id="ovClose" aria-label="閉じる">×</button></div>
  <p style="font-size:13px;line-height:1.7">大学1年の春から4年の秋まで、1年に3回（春学期・夏休み・秋学期）、全部で12回スロットを回して <b>コミュ力・知識・リーダー・行動力・論理思考</b> を鍛えます。1年の終わりに課外活動、2年の終わりに志望業界を選び、3年の夏にはサマーインターンがあります。</p>
  <p style="font-size:13px;line-height:1.7">本選考では、志望業界で効く力（業界ごとの重み）が同期の中で上位何%かを出し、<b>大学の基準値 + 伸び幅 × その順位の偏差（σ）</b> に面接の出来（±2くらい）とインターンの加点を足した「届く就職偏差値」で内定先が決まります。業界の企業に届かなかったときは（伸び幅は下ぶれでは5.5、上ぶれでは学歴フィルターで日大≈3.9・MARCH≈5.2・東大≈7.2と学歴が高いほど大きい）、他業界の併願先に回ります。</p>
  <p style="font-size:13px;line-height:1.7"><b>やる気</b>は見えない内部の値で、いい結果が出ると上がり、空回りが続くと下がります。伸びやすさに効き、1年の終わりに30未満だと何にも打ち込めません（体育会・留学は55、長期インターンは50、サークル幹部は45、ゼミは40、サークル（ヒラ）は30以上が必要）。長期インターンは1年の終わりの実力とやる気で活躍できるかが決まり、埋もれると伸び方は変わりません。<b>外資系</b>（GS・JPモルガン・戦略コンサル・外資ITなど）は英語面接があり、TOEIC 800未満だと不採用です。TOEICは大学で初期値が変わり、留学で大きく伸びます。</p>\n  <p style="font-size:13px;line-height:1.7"><b>勝ち・大勝ち</b>は就職偏差値ランキングの学歴グループ別の境界で判定します（この線以上の企業なら勝ち）。東京一工 勝ち74・大勝ち77、地帝早慶 66・69、上理ICU・上位国公立 63・67、MARCH・関関同立 60・65、地方国立・公立 59・63、成成明学獨國武 57・62、日東駒専・産近甲龍 55・60（表にない線は推定）。大学の基準値は、勝ち以上になる割合が学歴の高い大学ほど大きくなるように合わせています（ハードで東大≈44%・早稲田≈38%・明治≈29%・日大≈21%）。</p>
  <p style="font-size:13px;line-height:1.7">同期の分布は、現実と同じ素質（ハードモード）の学生3万人のシミュレーションです。イージー・ノーマルは高い設定が出やすく、本選考でもそれぞれ +2・+1 のおまけがつきます。</p>
  <table style="font-size:12px;width:100%;border-collapse:collapse"><tr><th style="text-align:left">大学（例）</th><th style="text-align:left">届く就職偏差値（下位16% / 平均 / 上位16% / 上位2%）</th></tr>${["東京大学", "早稲田大学", "明治大学", "日本大学"].map(n => tierLine(UNIV(n))).join("")}</table>
  <p style="font-size:12px;line-height:1.7;margin-top:10px">出典：企業の就職偏差値は <a href="https://corp-ratings.com/" target="_blank" rel="noopener">就職偏差値ランキング（日本企業格付センター, corp-ratings.com）</a> の2027年卒向けの値。地銀・信金の段と「地元の中小企業」は同ページの区分見出しからの目安、大学の基準値は同ページの「東京一工・地帝早慶・MARCH・日東駒専」の勝ちレベルをもとにした推定です。</p>`;
  $("ov").classList.add("on"); $("ovClose").onclick = closeSheet;
}
function closeSheet() { $("ov").classList.remove("on"); }
document.querySelectorAll("[data-open-sheet]").forEach(b => b.addEventListener("click", openSheet));
$("ov").addEventListener("click", e => { if (e.target === $("ov")) closeSheet(); });
addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); if ((e.key === " " || e.key === "Enter") && $("scrSlot").classList.contains("on") && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); spin(); } });

paintTitle();
$("sndBtn").style.opacity = Sound.on ? 1 : .4;
setTimeout(build, 60);
