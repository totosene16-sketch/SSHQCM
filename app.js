"use strict";

const PTS_PER_ITEM = 0.2;
const LS_HISTORY = "qcm_history_v1";
const LS_POINTS = "qcm_points_v1";

let DB = { chapters: [] };
let series = null;        // {questions:[{q, chapter}], idx, answers:{}}
let editing = false;      // false = réponses verrouillées (correction affichée)

/* ---------------- Storage ---------------- */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(LS_HISTORY)) || []; }
  catch { return []; }
}
function saveHistory(h) { localStorage.setItem(LS_HISTORY, JSON.stringify(h)); }
function loadPoints() { return parseFloat(localStorage.getItem(LS_POINTS)) || 0; }
function addPoints(p) {
  const t = loadPoints() + p;
  localStorage.setItem(LS_POINTS, t.toFixed(2));
  return t;
}

/* ---------------- Helpers ---------------- */
const $ = (id) => document.getElementById(id);
function fmt(n) { return n.toFixed(1).replace(".", ","); }
function esc(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- Views ---------------- */
function showView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $("view-" + name).classList.add("active");
  document.querySelectorAll(".tab").forEach(t =>
    t.classList.toggle("active", t.dataset.view === (name === "home" || name === "quiz" || name === "result" ? "home" : "history")));
  window.scrollTo({ top: 0 });
}

/* ---------------- Home ---------------- */
function renderHome() {
  const list = $("chapter-list");
  list.innerHTML = "";
  let pool = 0;
  DB.chapters.forEach(ch => {
    pool += ch.questions.length;
    const div = document.createElement("label");
    div.className = "chapter-item checked";
    div.innerHTML = `<input type="checkbox" checked data-ch="${ch.id}">
      <span><span class="c-name">${esc(ch.title)}</span><br>
      <span class="c-fiche">${esc(ch.fiche)} — ${ch.questions.length} questions</span></span>`;
    div.querySelector("input").addEventListener("change", () => {
      div.classList.toggle("checked", div.querySelector("input").checked);
      updatePool();
    });
    list.appendChild(div);
  });
  const slider = $("q-count");
  slider.max = pool;
  slider.value = Math.min(10, pool);
  updatePool();
}

function selectedChapters() {
  return DB.chapters.filter(ch =>
    document.querySelector(`input[data-ch="${ch.id}"]`)?.checked);
}

function updatePool() {
  const sel = selectedChapters();
  const pool = sel.reduce((s, c) => s + c.questions.length, 0);
  $("pool-info").textContent = sel.length
    ? `${pool} questions disponibles dans la sélection`
    : "Coche au moins un chapitre";
  const slider = $("q-count");
  slider.max = Math.max(1, pool);
  if (+slider.value > pool) slider.value = pool;
  $("q-count-label").textContent = slider.value;
  $("count-hint").textContent = pool
    ? `La série sera tirée au sort parmi ${pool} questions des chapitres cochés.`
    : "";
  $("start-btn").disabled = sel.length === 0;
}

/* ---------------- Série ---------------- */
function startSeries() {
  const sel = selectedChapters();
  if (!sel.length) return;
  const n = Math.min(+$("q-count").value, sel.reduce((s, c) => s + c.questions.length, 0));
  const pool = [];
  sel.forEach(ch => ch.questions.forEach(q => pool.push({ q, chapter: ch })));
  const picked = shuffle(pool).slice(0, n);
  series = {
    questions: picked,
    idx: 0,
    answers: {},          // qKey -> array of selected labels
    chapters: sel.map(c => c.fiche).join(", "),
    date: new Date().toISOString()
  };
  editing = true;
  $("validate-btn").classList.add("hidden");
  showView("quiz");
  renderQuestion();
}

function qKey(q, chapter) { return chapter.id + "-" + q.n; }

function renderQuestion() {
  const { q, chapter } = series.questions[series.idx];
  const key = qKey(q, chapter);
  const sel = new Set(series.answers[key] || []);

  $("quiz-pos").textContent = `Question ${series.idx + 1} / ${series.questions.length}`;
  $("quiz-chapter").textContent = chapter.title;
  $("progress-fill").style.width = `${(series.idx / series.questions.length) * 100}%`;

  $("question-stem").innerHTML = esc(q.stem);
  const items = $("question-items");
  items.innerHTML = "";
  q.items.forEach(it => {
    const row = document.createElement("div");
    row.className = "item-row" + (sel.has(it.label) ? " selected" : "");
    row.innerHTML = `<span class="letter">${it.label}</span><span>${esc(it.text)}</span>`;
    if (editing) {
      row.addEventListener("click", () => {
        const cur = new Set(series.answers[key] || []);
        cur.has(it.label) ? cur.delete(it.label) : cur.add(it.label);
        series.answers[key] = [...cur];
        row.classList.toggle("selected", cur.has(it.label));
      });
    } else {
      row.classList.add("disabled");
    }
    items.appendChild(row);
  });

  $("prev-btn").disabled = series.idx === 0;
  const last = series.idx === series.questions.length - 1;
  $("next-btn").classList.toggle("hidden", last);
  $("validate-btn").classList.toggle("hidden", !last);
}

/* ---------------- Correction & score ---------------- */
function scoreQuestion(q, given) {
  const g = new Set(given || []);
  let good = 0;
  q.items.forEach(it => { if (g.has(it.label) === it.correct) good++; });
  return good * PTS_PER_ITEM;
}

function validateSeries() {
  let total = 0, max = 0, perfect = 0;
  const details = series.questions.map(({ q, chapter }) => {
    const given = series.answers[qKey(q, chapter)] || [];
    const pts = scoreQuestion(q, given);
    const mx = q.items.length * PTS_PER_ITEM;
    total += pts; max += mx;
    if (pts === mx) perfect++;
    return { q, chapter, given, pts, mx };
  });

  const pct = max ? Math.round((total / max) * 100) : 0;
  const pts = addPoints(total);
  $("total-points").textContent = fmt(pts);

  const hist = loadHistory();
  hist.unshift({
    date: series.date,
    chapters: series.chapters,
    n: series.questions.length,
    score: +total.toFixed(2),
    max: +max.toFixed(2),
    pct
  });
  saveHistory(hist);

  $("result-score").innerHTML = `${fmt(total)} pts <small>/ ${fmt(max)} — ${pct}%</small>`;
  $("result-detail").textContent =
    `${series.questions.length} questions · ${perfect} sans faute · ${hist.length} série${hist.length > 1 ? "s" : ""} au total`;

  const list = $("correction-list");
  list.innerHTML = "";
  details.forEach((d, i) => {
    const div = document.createElement("div");
    div.className = "q-result " + (d.pts === d.mx ? "q-perfect" : "q-imperfect");
    const head = document.createElement("div");
    head.className = "qr-head";
    head.innerHTML = `<span>Q${i + 1} · ${esc(d.chapter.fiche)} — ${esc(d.q.stem)}</span>
      <span class="qr-pts">${fmt(d.pts)} / ${fmt(d.mx)} pts</span>`;
    div.appendChild(head);

    const items = document.createElement("div");
    items.className = "items";
    const g = new Set(d.given);
    d.q.items.forEach(it => {
      const row = document.createElement("div");
      let cls = "item-row disabled", tag = "";
      if (g.has(it.label) && it.correct) { cls += " correct-pick"; tag = `<span class="tag good">Juste ✓</span>`; }
      else if (g.has(it.label) && !it.correct) { cls += " wrong-pick"; tag = `<span class="tag bad">Erreur — à cocher : non</span>`; }
      else if (!g.has(it.label) && it.correct) { cls += " missed"; tag = `<span class="tag bad">Oublié — à cocher : oui</span>`; }
      row.className = cls;
      row.innerHTML = `<span class="letter">${it.label}</span><span>${esc(it.text)}</span>${tag}`;
      items.appendChild(row);
    });
    div.appendChild(items);
    list.appendChild(div);
  });

  showView("result");
}

/* ---------------- Historique ---------------- */
function renderHistory() {
  const hist = loadHistory();
  const total = loadPoints();
  $("total-points").textContent = fmt(total);
  const avg = hist.length
    ? (hist.reduce((s, e) => s + (e.max ? e.score / e.max : 0), 0) / hist.length) * 100
    : 0;
  const qSeen = hist.reduce((s, e) => s + e.n, 0);
  $("stats-line").innerHTML = hist.length
    ? `<span>Séries : <b>${hist.length}</b></span>
       <span>Questions travaillées : <b>${qSeen}</b></span>
       <span>Score moyen : <b>${avg.toFixed(0)} %</b></span>
       <span>Points cumulés : <b>${fmt(total)}</b></span>`
    : "";

  if (!hist.length) {
    $("history-table").innerHTML = `<div class="empty">Aucune série pour l'instant — lance ta première série !</div>`;
    return;
  }
  const rows = hist.map((e, i) => {
    const d = new Date(e.date);
    const ds = d.toLocaleDateString("fr-FR") + " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `<tr>
      <td>${ds}</td>
      <td>${e.n}</td>
      <td class="h-chapters">${esc(e.chapters)}</td>
      <td class="h-score">${fmt(e.score)} / ${fmt(e.max)} pts (${e.pct} %)</td>
    </tr>`;
  }).join("");
  $("history-table").innerHTML = `<table class="hist">
    <thead><tr><th>Date</th><th>Questions</th><th>Chapitres</th><th>Score</th></tr></thead>
    <tbody>${rows}</tbody></table>`;
}

/* ---------------- Init ---------------- */
async function init() {
  if (window.QCM_DB) {
    DB = window.QCM_DB;
  } else {
    const res = await fetch("data/questions.json");
    DB = await res.json();
  }
  $("total-points").textContent = fmt(loadPoints());
  renderHome();

  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
    if (t.dataset.view === "history") { renderHistory(); showView("history"); }
    else showView("home");
  }));

  $("sel-all").addEventListener("click", () => {
    document.querySelectorAll(".chapter-item").forEach(d => {
      d.querySelector("input").checked = true; d.classList.add("checked");
    });
    updatePool();
  });
  $("sel-none").addEventListener("click", () => {
    document.querySelectorAll(".chapter-item").forEach(d => {
      d.querySelector("input").checked = false; d.classList.remove("checked");
    });
    updatePool();
  });
  $("q-count").addEventListener("input", () => $("q-count-label").textContent = $("q-count").value);
  $("start-btn").addEventListener("click", startSeries);
  $("prev-btn").addEventListener("click", () => { if (series.idx > 0) { series.idx--; renderQuestion(); } });
  $("next-btn").addEventListener("click", () => { if (series.idx < series.questions.length - 1) { series.idx++; renderQuestion(); } });
  $("validate-btn").addEventListener("click", validateSeries);
  $("again-btn").addEventListener("click", () => { renderHome(); showView("home"); });
  $("clear-history").addEventListener("click", () => {
    if (confirm("Effacer tout l'historique ? (les points cumulés seront conservés)")) {
      saveHistory([]); renderHistory();
    }
  });
}

init();
