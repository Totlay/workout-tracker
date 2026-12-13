/* Programs, migrations, journal, PRs, tabs, inputs, CSV — no network. */
const { ok, done, boot, tick, fs } = require("./harness");
const [,, H, B] = process.argv;
const backup = fs.readFileSync(B, "utf8"), old = JSON.parse(backup);
(async () => {
  const { w, doc, J, click, type, change } = boot(H, backup);
  // migrations
  ok(J("S.version") === J("SCHEMA") && J("SCHEMA") >= 6, "migrated to current schema " + J("S.version"));
  ok(J("Object.keys(S.sessions).length") === Object.keys(old.sessions).length, "every session kept");
  ok(J("JSON.stringify(Object.values(S.sessions).map(s => s.ex))") === JSON.stringify(Object.values(old.sessions).map(s => s.ex)), "logged sets byte-identical");
  ok(J("Array.isArray(S.journal) && Array.isArray(S.reviews) && Array.isArray(S.analyses) && Array.isArray(S.changelog) && typeof S.bw === 'object' && typeof S.checkins === 'object'"), "all stores present");
  ok(J("Object.values(S.sessions).filter(s => s.program === 'summer-2026').length") >= 99, "old sessions tagged Summer 2026");
  ok(J("Object.entries(S.sessions).filter(([d,s]) => s.program === 'summer-2026' && s.dayNum !== dayNumOf(d)).length") === 0, "summer cycle days unchanged");
  const migCount = J("Object.keys(MIGRATIONS).length");
  ok(migCount === J("SCHEMA") - 1, "a migration for every schema step (" + migCount + ")");
  // programs
  J("view='2026-11-05'; render()");
  ok(doc.getElementById("prog").textContent === "Summer 2026" && doc.querySelectorAll("#strip .cell").length === 14, "Nov 5: Summer 2026, 14-day strip");
  const want = { "2026-11-30":"BJJ · No-Gi", "2026-12-01":"Upper 1", "2026-12-02":"Lower 1", "2026-12-03":"Upper 2", "2026-12-04":"Lower 2", "2026-12-05":"Upper 3", "2026-12-06":"Open Mat" };
  for(const [d, t] of Object.entries(want)){ J(`view='${d}'; render()`); ok(doc.getElementById("h1").textContent.startsWith(t), d + " → " + t); }
  J("view='2026-12-05'; render()");
  ok(doc.querySelector('.ex[data-ex="Pullups"] .ext').textContent === "1 × 4–5 + 3 × 5–6", "Sat pull-up target");
  J("view='2026-12-02'; render()");
  ok(!!doc.querySelector('.ex[data-ex="Back Extension (Hip Hinge)"]'), "Wed back-ext defaults to hip hinge");
  type(doc.querySelector('.ex[data-ex="Back Extension (Hip Hinge)"] .row [data-f=w]'), "20");
  click(doc.querySelector('[data-name="Lumbar Extension"]'));
  ok(J("S.sessions['2026-12-02'].ex['Lumbar Extension'][0].w") === "20", "variant switch moves typed sets");
  J("view='2026-12-03'; render(); setProgram('summer-2026')");
  ok(doc.getElementById("prog").textContent === "Summer 2026", "per-day program override"); J("setProgram('liftbjj-1')");
  J("S.blocks = [{program:'summer-2026',start:null},{program:'liftbjj-1',start:'2026-12-07'}]");
  ok(J("programFor('2026-12-02').id") === "liftbjj-1" && J("programFor('2026-12-05').id") === "summer-2026", "stored program wins over the timeline");
  J("S.blocks = defaultBlocks()");
  // journal + tabs
  click(doc.querySelector('.tab[data-i="1"]')); ok(J("tab") === 1, "BJJ tab");
  click(doc.querySelector('.tab[data-i="0"]'));
  J("view='2026-11-30'; render()"); click(doc.querySelector('[data-act="jlift"]'));
  ok(doc.querySelector('#jtypes .chip.on').dataset.jtype === "No-Gi" && doc.getElementById("jstart").value === "17:30", "Mon entry: No-Gi, 17:30");
  type(doc.getElementById("jtext"), "drilled knee cut"); type(doc.getElementById("jmin"), "90"); click(doc.querySelector('#jrpe [data-jrpe="7"]'));
  ok(doc.getElementById("jload").textContent === "Load 630 AU", "load 90 × 7"); J("closeModal()");
  ok(doc.querySelector('[data-act="jlift"]').textContent === "Open journal (1)", "mat card opens the entry");
  J("view='2026-12-06'; render()"); click(doc.querySelector('[data-act="jlift"]')); J("closeModal()");
  ok(J("S.journal.length") === 1, "empty entry dropped");
  // PR jump
  J("view='2026-12-03'; render()");
  const b = JSON.parse(J("JSON.stringify(prFor('Bench Press').best)"));
  click(doc.querySelector('.ex[data-ex="Bench Press"] button.prcell[data-kind="best"]'));
  const fl = doc.querySelector('.ex[data-ex="Bench Press"] .row.flash');
  ok(J("view") === b.date && fl && +fl.dataset.set === b.i, "PR tap jumps to " + b.date + " and flashes the set");
  // today
  J("view='2026-10-23'; render()"); ok(doc.getElementById("dt").classList.contains("away"), "away marker");
  click(doc.querySelector(".datewrap")); ok(J("view === isoToday()"), "tap date → today");
  // inputs
  J("view='2026-12-01'; render()"); type(doc.getElementById("bw"), "70.4");
  ok(J("S.bw['2026-12-01']") === "70.4", "bodyweight stored");
  const row = doc.querySelector('.ex[data-ex="Pullups"] .row[data-set="0"]');
  type(row.querySelector('[data-f=w]'), "20"); type(row.querySelector('[data-f=r]'), "7"); type(row.querySelector('[data-f=rpe]'), "8.5");
  ok(J("JSON.stringify(S.sessions['2026-12-01'].ex.Pullups[0])") === '{"w":"20","r":"7","rpe":"8.5"}', "set with RPE");
  J("view='2026-12-02'; render()"); click(doc.querySelector('.ex[data-ex="Squat"] .row[data-set="0"] button.idx'));
  ok(J("S.sessions['2026-12-02'].ex.Squat[0].clean") === false, "squat form flag");
  click(doc.querySelector('.ex[data-ex="Hip Abductor"] [data-act=uni]')); ok(J("S.sessions['2026-12-02'].uni['Hip Abductor']") === true, "single-leg flag");
  J("view='2026-12-03'; render(); openProgramPicker()"); click(doc.querySelector('[data-scrim] [data-act=setslot][data-n="2"]'));
  ok(doc.getElementById("pos").textContent === "W1 · as Tue" && J("S.changelog.some(c => c.type === 'day_moved')"), "log as another day");
  J("openProgramPicker()"); click(doc.querySelector('[data-scrim] [data-act=setslot][data-n="4"]'));
  ok(J("checkinWeekFor('2026-12-06')") === "2026-11-30" && J("checkinWeekFor('2026-12-03')") === null, "check-in due Sunday");
  J("S.checkins['2026-11-30'] = {}");
  const box = doc.createElement("div"); doc.body.appendChild(box);
  box.innerHTML = J("checkinHTML('2026-12-06')"); click(box.querySelector('[data-k=sleep][data-v="7"]'));
  box.innerHTML = J("checkinHTML('2026-12-06')"); click(box.querySelector('[data-act=cisave]'));
  ok(J("S.checkins['2026-11-30'].sleep") === 7 && J("checkinHTML('2026-12-06')") === "", "check-in saved and hidden");
  // CSV
  const csv = J("buildCSV()").split("\r\n");
  ok(csv[0].startsWith("date,weekday,program,cycle,cycle_day,day_title,exercise") && csv[0].endsWith(",notes,rpe,clean,single_leg,bodyweight"), "CSV header");
  ok(csv.some(r => r.startsWith("2026-12-01,") && r.includes(",8.5,") && r.endsWith(",70.4")), "CSV row has rpe + bodyweight");
  // guards
  const v = boot(H, JSON.stringify(Object.assign({}, old, { version: 99 })));
  ok(v.J("readOnly") === true, "newer data → read-only");
  await tick(500);
  const st = JSON.parse(w.localStorage.getItem("mesocycle.v1"));
  ok(st.journal.length === 1 && st.bw["2026-12-01"] === "70.4", "persisted");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
