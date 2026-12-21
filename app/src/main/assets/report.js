"use strict";
// This is the only point where the formatted report reads diary records.
// Project first so even derived values and accessible labels use selected answers only.
function reportSnapshot() {
  const cards = [];
  for (const c of sorted().reverse()) {
    const answers = new Map();
    for (const [key, value] of Object.entries(c.data)) {
      if (!selected.has(c.id + "|" + key)) continue;
      const [id, score] = diaryScale(key, value);
      const { label, s, type, group } = field(id);
      answers.set(id, {
        label,
        s,
        type,
        group,
        value: score,
        rescaled: key === "f0~coach",
      });
    }
    if (answers.size) cards.push({ date: c.date, draft: !c.done, answers });
  }
  if (!cards.length) return null;
  return { cards, range: weeklyWindow };
}

function selectedReport(displayName = "", snapshot = reportSnapshot()) {
  if (!snapshot) return null;
  return diaryReview(
    snapshot.cards,
    snapshot.range,
    fields[0].id,
    fields.find((f) => f.label === "Hours of sleep").id,
    displayName,
  );
}

// Only change the filesystem copy. Preserve the spelling in the report.
function reportFileStem(displayName, date) {
  const safe = displayName
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Leave room for the date and extension even on filesystems with byte limits.
  const { read } = new TextEncoder().encodeInto(safe, new Uint8Array(210));
  const name = safe.slice(0, read).replace(/^[. ]+/, "").trimEnd();
  return ["DBT Diary", name, date].filter(Boolean).join(" - ");
}

function diaryReview(cards, range, moodId, sleepId, displayName) {
  // Use the calendar date here, independent of the diary's night-owl rollover.
  const now = new Date();
  const filename = reportFileStem(displayName, localDate(now));
  const exported = now.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const from = range?.from || cards[0].date,
    end = range?.end || cards.at(-1).date;
  const byDate = new Map();
  for (const c of cards) {
    if (!byDate.has(c.date)) byDate.set(c.date, []);
    byDate.get(c.date).push(c);
  }
  const fmt = (date, opts) =>
    new Date(date + "T12:00").toLocaleDateString("en-US", opts);
  const dates = (a, b) =>
    a === b
      ? pretty(a)
      : fmt(a, {
          month: "short",
          day: "numeric",
          year: a.slice(0, 4) === b.slice(0, 4) ? undefined : "numeric",
        }) +
        " – " +
        fmt(b, { month: "short", day: "numeric", year: "numeric" });
  const title = dates(from, end);
  const days = [];
  if (range) {
    for (let i = 0; i < 7; i++) days.push(offsetDate(from, i));
  } else days.push(...byDate.keys());
  const columns = days.flatMap((date) => {
    const records = byDate.get(date) || [];
    if (!records.length) return [{ date, answers: new Map() }];
    return records.map((c, i) => ({
      ...c,
      index: records.length > 1 ? i + 1 : 0,
    }));
  });
  const pages = [];
  const ranges = { m: "0–10", e: "1–10", 0: "0–5", 1: "1–5", u: "0–7" };
  const valueOf = (c, id) => c.answers.get(id)?.value;
  const average = (values) =>
    (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1);
  const numeric = (values) =>
    values
      .filter((v) => v !== undefined && v !== "" && Number.isFinite(Number(v)))
      .map(Number);
  const isSkill = (f) => f.s === 4 && f.type === "1";
  const label = (c) =>
    (c.index ? " #" + c.index : "") + (c.draft ? " · Draft" : "");
  const heading = (name, period, count) =>
    `<header><div class=brand><span>DBT DIARY &nbsp; / &nbsp; SESSION REVIEW</span><span>PRIVATE</span></div><div class=identity><bdi class=reportName>${esc(displayName)}</bdi><span>Exported ${exported}</span></div><div class=heading><h1>${name}</h1><div>${period}<small>${count}</small></div></div></header>`;
  const intensity = (f, v) => {
    if (v === "Used" || v === "Yes") return 2;
    if (!ranges[f.type]) return 0;
    const max = { m: 10, e: 10, 0: 5, 1: 5, u: 7 }[f.type];
    return Math.min(4, Math.ceil((4 * Number(v)) / max));
  };
  function grid(name, rows, cols, skill = false) {
    const binary = rows.every(([, f]) => f.type === "y");
    const last = skill ? "Uses" : binary ? "Yes" : "Mean";
    return `<div class="grid${rows.length > 14 ? " long" : ""}"><table aria-label="${esc(name)}"><thead><tr><th scope=col>${esc(name)}</th>${cols.map((c) => `<th scope=col>${fmt(c.date, { weekday: "short" })}<span><b class=month>${Number(c.date.slice(5, 7))}/</b>${Number(c.date.slice(8))}${label(c)}</span></th>`).join("")}<th scope=col>${last}</th></tr></thead><tbody>${rows
      .map(([id, f]) => {
        const values = cols.map((c) => valueOf(c, id));
        const nums = numeric(values);
        const result = skill
          ? values.filter((v) => v !== undefined).length
          : binary
            ? values.filter((v) => v === "Yes").length
            : nums.length
              ? average(nums)
              : "—";
        return `<tr><th scope=row>${esc(f.label)} ${ranges[f.type] && !skill ? `<i>${ranges[f.type]}</i>` : ""}</th>${values.map((v, i) => (v === undefined ? "<td class=empty>—</td>" : `<td class="s${f.s} l${intensity(f, v)}">${esc(v)}${cols[i].answers.get(id).rescaled ? "<sup>*</sup>" : ""}</td>`)).join("")}<td class=result>${result}</td></tr>`;
      })
      .join("")}</tbody></table></div>`;
  }
  function alongside(cols) {
    const entries = cols
      .map((c) => {
        const fields = [...c.answers.values()];
        const practices = fields.filter(isSkill);
        const urges = fields.filter(
          (f) => f.s === 2 && f.type === "e" && Number(f.value) > 0,
        );
        if (!practices.length || !urges.length) return "";
        const peak = Math.max(...urges.map((f) => Number(f.value)));
        const targets = urges
          .filter((f) => Number(f.value) === peak)
          .map((f) => esc(f.label))
          .join(", ");
        return `<tr><th scope=row>${fmt(c.date, { weekday: "short", day: "numeric", month: "short" })}${label(c)}</th><td>${targets} <b>${peak}/10</b></td><td>${practices.map((f) => esc(f.label)).join(" · ")}</td></tr>`;
      })
      .join("");
    if (!entries) return "";
    return `<div class="paired"><h2>Urges and skills on the same card</h2><p class=guide>Highest urge above zero and skills recorded together. Timing and sequence may vary.</p><table><thead><tr><th scope=col>Date</th><th scope=col>Peak urge</th><th scope=col>Skills practiced</th></tr></thead><tbody>${entries}</tbody></table></div>`;
  }
  function moodPlot(cols) {
    const values = cols.map((c) => valueOf(c, moodId)),
      nums = numeric(values);
    if (!nums.length) return "";
    const x = (i) =>
      cols.length === 1 ? 150 : 18 + (i * 264) / (cols.length - 1);
    const y = (v) => 64 - 4.8 * Number(v);
    return `<div class=trend><b>Mood</b><span>0–10</span><svg viewBox="0 0 300 86" aria-hidden="true"><path stroke="#c9dfdc" stroke-dasharray="3 3" d="M10 16H290M10 40H290M10 64H290"/>${values.map((v, i) => (v !== undefined && values[i - 1] !== undefined && offsetDate(cols[i - 1].date, 1) === cols[i].date ? `<line stroke="#17746d" stroke-width="2" x1="${x(i - 1)}" y1="${y(values[i - 1])}" x2="${x(i)}" y2="${y(v)}"/>` : "")).join("")}${values.map((v, i) => `<text x="${x(i)}" y="83">${fmt(cols[i].date, { weekday: "short" })}</text>${v === undefined ? "" : `<circle cx="${x(i)}" cy="${y(v)}" r="3.4" fill="#17746d"/><text x="${x(i)}" y="${y(v) - 6}" font-weight="bold">${esc(v)}</text>`}`).join("")}</svg></div>`;
  }
  const guide = (withUrges = false) =>
    `<p class=guide>— No answer included &nbsp; · &nbsp; 0 Recorded zero${withUrges ? " (for urges, none)" : ""} &nbsp; · &nbsp; Means use selected numeric answers only.</p>`;
  for (let i = 0; i < columns.length; i += 7) {
    const cols = columns.slice(i, i + 7);
    const period = dates(cols[0].date, cols.at(-1).date);
    const entries = cols.filter((c) => c.answers.size);
    const count =
      entries.length + " selected card" + (entries.length === 1 ? "" : "s");
    const rows = new Map(
      entries.flatMap((c) => [...c.answers].filter(([, f]) => f.type !== "t")),
    );
    const items = [...rows].sort((a, b) =>
      a[1].label.localeCompare(b[1].label),
    );
    const groups = [0, 1, 2, 3, 5, 6, 7]
      .map((s) => {
        const subset = items.filter(([, f]) => f.s === s);
        return subset.length ? grid(sections[s], subset, cols) : "";
      })
      .join("");
    const practices = items.filter(([, f]) => isSkill(f));
    const overall = items.filter(([, f]) => f.s === 4 && !isSkill(f));
    const practiceDays = new Set(
      entries
        .filter((c) => practices.some(([id]) => c.answers.has(id)))
        .map((c) => c.date),
    ).size;
    if (groups) {
      const moods = numeric(cols.map((c) => valueOf(c, moodId)));
      const scaleGuide = entries.some((c) => c.answers.get(moodId)?.rescaled)
        ? "Mood maps 1–5 to 0–10."
        : "";
      const sleep = numeric(cols.map((c) => valueOf(c, sleepId)));
      const urges = numeric(
        entries.flatMap((c) =>
          [...c.answers.values()]
            .filter((f) => f.s === 2 && f.type === "e")
            .map((f) => f.value),
        ),
      );
      const stat = (key, value, unit) =>
        `<div><small>${key}</small><strong>${value}</strong> ${unit}</div>`;
      const stats = [
        moods.length ? stat("Avg mood", average(moods), "/ 10") : "",
        urges.length ? stat("Peak urge", Math.max(...urges), "/ 10") : "",
        sleep.length ? stat("Avg sleep", average(sleep), "h") : "",
        practiceDays ? stat("Skill days", practiceDays, "") : "",
      ].join("");
      pages.push(
        heading("Diary card", period, count) +
          (stats
            ? `<div class=overview>${moodPlot(cols)}<div class=stats>${stats}</div></div>`
            : "") +
          guide(urges.length > 0) +
          (scaleGuide
            ? `<p class=guide>* Rescaled for comparison. ${scaleGuide}</p>`
            : "") +
          groups,
      );
    }
    if (practices.length || overall.length) {
      const modules = new Map();
      for (const row of practices) {
        const name = row[1].group || "Other skills";
        if (!modules.has(name)) modules.set(name, []);
        modules.get(name).push(row);
      }
      const summary = practices.length
        ? `<p class=lead>${practices.length} distinct skill${practices.length === 1 ? "" : "s"} practiced across ${practiceDays} day${practiceDays === 1 ? "" : "s"}</p><p class=guide>Helpfulness from 1 (low) to 5 (high). “Used” means practiced without a rating. Uses count the cards where each skill appears. A dash means no answer was included.</p>`
        : "";
      pages.push(
        heading("Skills practice", period, count) +
          summary +
          [...modules]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, subset]) => grid(name, subset, cols, true))
            .join("") +
          (overall.length
            ? grid("Skill ratings", overall, cols) + guide()
            : "") +
          alongside(cols),
      );
    }
  }
  const notes = columns.flatMap((c) =>
    [...c.answers.values()]
      .filter((f) => f.type === "t")
      .map((f) => ({
        c,
        f,
        topic: f.s === 6 && f.label === "For my next session",
      })),
  );
  if (notes.length) {
    const topics = notes.filter((n) => n.topic);
    const byCard = new Map();
    for (const { c, f, topic } of notes) {
      if (topic) continue;
      if (!byCard.has(c)) byCard.set(c, []);
      byCard.get(c).push(f);
    }
    const agenda = topics.length
      ? "<h2>For my next session</h2>" +
        topics
          .map(
            ({ c, f }) =>
              `<section class=topic><h3>${pretty(c.date)}${label(c)}</h3><p>${esc(f.value)}</p></section>`,
          )
          .join("")
      : "";
    const headingText = notes.some((n) => !n.topic && n.f.s === 6)
      ? notes.some((n) => n.f.s !== 6)
        ? "Journal and other notes"
        : "Journal entries"
      : "Selected notes";
    const journal = byCard.size
      ? `<h2>${headingText}</h2>` +
        [...byCard]
          .map(
            ([c, answers]) =>
              `<section class=entry><h3>${pretty(c.date)}${label(c)}</h3>${answers
                .map(
                  (f) =>
                    `<div class=answer><h4>${f.s === 6 ? "" : esc(sections[f.s]) + " · "}${esc(f.label)}</h4> <p>${esc(f.value)}</p></div>`,
                )
                .join("")}</section>`,
          )
          .join("")
      : "";
    pages.push(
      heading(
        "Session notes",
        title,
        notes.length + " selected " + (notes.length === 1 ? "note" : "notes"),
      ) +
        agenda +
        journal,
    );
  }
  const body =
    "<main class=paper>" +
    pages.map((p) => "<article>" + p + "</article>").join("") +
    "</main>";
  const content = "<style>" + reviewStyles + "</style>" + body;
  return {
    content,
    name: filename,
    html: `<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(filename)}</title></head><body>${content}</body></html>`,
  };
}

const reviewStyles = `
@page {size:letter portrait;margin:0.45in}
:host, body {display:block;margin:0;background:#edf2f0;color-scheme:light}
.paper {font:15px/1.4 "Segoe UI",Arial,sans-serif;color:#173c42;max-width:940px;margin:auto;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
article {background:white;padding:40px;margin:20px auto;box-shadow:0 4px 24px #1339340c}
.month{font-weight:inherit}
.paired th,.paired td {text-align:left;padding:6px;font-weight:400;border-left:0}
.paired th:first-child {width:19%}
.paired th:nth-child(2) {width:32%}
.paired thead th {font-weight:bold}
.paired h2 {margin-bottom:4px}
.paired .guide {margin-top:0}
.guide {break-after:avoid}
header,h2,h3,thead {break-after:avoid}
.brand,.heading,.overview {display:flex;justify-content:space-between;align-items:center;gap:12px}
.brand {font-size:.76em;font-weight:700;letter-spacing:.14em;color:#16675f;padding-bottom:10px;border-bottom:2px solid #16776b}
.brand span+span {color:#657678;font-size:.9em}
.heading {margin:18px 0;text-align:right;font-weight:600}
h1 {font:normal 2.65em/1.13 Georgia,serif;letter-spacing:-.035em;margin:0;text-align:left}
small {display:block;color:#52656a;font-weight:400;font-size:.87em}
.overview {background:#f0f7f5;border-radius:12px;padding:12px 18px;justify-content:space-evenly}
.trend {width:48%;font-size:.91em}
.trend span,i {color:#546a70;font-size:.89em;font-weight:400;margin-left:5px;font-style:normal;white-space:nowrap}
svg {width:100%;display:block;overflow:visible}
svg text {font:11px Arial;fill:#23464a;text-anchor:middle}
svg text[font-weight] {font-weight:bold}
.stats {display:grid;grid-template-columns:repeat(2,minmax(82px,1fr));gap:10px 20px;color:#476769;font-size:.98em}
.stats strong {color:#144a48;font-size:1.45em;line-height:1.15}
.guide {font-size:.91em;color:#4d6069;margin:12px 0}
.grid {margin:14px 0 0}
table {width:100%;border-spacing:0;border-collapse:separate;table-layout:fixed;font-size:.95em}
th,td {padding:5px 3px;text-align:center;border-bottom:1px solid #dae4e4}
tr {break-inside:avoid}
th:first-child {text-align:left;width:29%;padding-left:6px}
thead th {line-height:1.17;font-size:.88em;color:#456068;background:#f2f5f5}
thead th:first-child {font-size:1.07em;color:#12665c}
th span {display:block;font-weight:400}
tbody th {font-weight:500}
td {font-weight:600;border-left:2px solid white}
.result {color:#194e50;background:#f7f9fa}
.empty {font-weight:400;color:#869799}
.l1 {background:#eaf5f2}.l2 {background:#cceae3}.l3 {background:#a2dace}.l4 {background:#6cc6b5}
.s1.l1 {background:#f1f1fc}.s1.l2 {background:#e1e3fa}.s1.l3 {background:#cbccef}.s1.l4 {background:#afaee7}
.s2.l1 {background:#fff4e6}.s2.l2 {background:#ffe6cd}.s2.l3 {background:#ffccac}.s2.l4 {background:#ffa988}
.lead {font-size:1.15em;background:#edf6f4;border-left:4px solid #56a99b;padding:14px}
h2 {font:normal 1.5em Georgia,serif;margin:24px 0 10px}
h3 {font-size:.93em;color:#17695e;margin:0 0 6px}
section {border-top:1px solid #d6e2e0;padding:15px 0}
section p {margin:0;white-space:pre-wrap;line-height:1.55;orphans:3;widows:3;font-size:1.07em}
.entry {padding:12px 0}
.entry h3 {font-size:1em}
.entry h4 {font-size:.94em;color:#486066;margin:0 0 3px;break-after:avoid}
.entry .answer+.answer {margin-top:10px}
.topic {background:#eef7f4;border-left:4px solid #56a99b;border-top:none;margin-top:8px;padding:16px}
.identity {display:flex;align-items:baseline;gap:2px 12px;flex-wrap:wrap;margin-top:7px;font-size:.93em;color:#52656a}
.reportName {font-weight:600;color:#173c42;overflow-wrap:anywhere;min-width:0}
.reportName:empty {display:none}
.identity span {margin-left:auto;white-space:nowrap}
header {break-inside:avoid}
@media screen and (max-width:720px) {
 article {margin:0 auto 12px;padding:18px 12px}
 .heading {display:block;text-align:left;margin:12px 0}
 h1 {font-size:2.1em;margin-bottom:4px}
 .brand {font-size:.69em;letter-spacing:.09em}
 .overview {flex-wrap:wrap;padding:12px}
 .trend {width:100%;max-width:330px}
 .stats {width:100%;display:flex;justify-content:space-around;flex-wrap:wrap;font-size:13px;gap:8px}
 .stats strong {font-size:1.27em}
 .grid {overflow:auto}
 table {font-size:13px}
 .grid table {min-width:316px}
 .grid th,.grid td {padding:6px 1px}
 .grid th:first-child {padding-left:2px}
 .grid td {border-left:1px solid white}
 .grid thead th {font-size:clamp(10px,2.9vw,12px)}
 .grid tbody td {font-size:clamp(11px,3vw,13px)}
 .grid thead th:first-child {font-size:13px}
 .grid .month {display:none}
 .paired th,.paired td {padding:5px 2px}
 th:first-child {position:sticky;left:0;background:white;width:25%}
 thead th:first-child {background:#f2f5f5}
 .guide {font-size:13px}
 .grid:first-of-type {margin-top:10px}
 .identity {font-size:.85em}
}
@media print {
 * {-webkit-print-color-adjust:exact;print-color-adjust:exact}
 body {background:white}
 .paper {font-size:10.5pt;max-width:none}
 article {padding:0;margin:0;box-shadow:none;break-before:page}
 article:first-child {break-before:auto}
 th,td {padding:3.5px 2px}
 .grid {margin-top:11px}
 .heading {margin:6px 0 12px}
 .overview {padding:10px 16px}
 .guide {margin:9px 0}
 .grid:not(.long), .paired {break-inside:avoid}
 .entry {padding:9px 0}
 .entry h4,.entry p {display:inline}
 .entry h4 {margin-right:8px;color:#20554e}
 .entry h3 {margin-bottom:4px}
 .entry .answer+.answer {margin-top:6px}
 .entry p {font-size:1.02em;line-height:1.45}
 thead {display:table-header-group}
}
`;
