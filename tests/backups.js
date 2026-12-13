/* Automatic backups: taken before upgrades and daily, deduped, capped, restorable. */
const { ok, done, boot, tick, fs } = require("./harness");
const [,, H, B] = process.argv;
const backup = fs.readFileSync(B, "utf8");
(async () => {
  // 1. an old-schema log → copy of the exact bytes before the upgrade
  const a = boot(H, backup);
  const snaps = JSON.parse(a.w.localStorage.getItem("mesocycle.snapshots"));
  ok(snaps.length === 1 && snaps[0].raw === backup, "pre-upgrade copy holds the exact original bytes");
  ok(/^before upgrade to v\d+$/.test(snaps[0].reason) && snaps[0].version === JSON.parse(backup).version && snaps[0].sessions === Object.keys(JSON.parse(backup).sessions).length, "labelled: " + snaps[0].reason + ", v" + snaps[0].version + ", " + snaps[0].sessions + " sessions");
  a.J("save(true)"); await tick(500);
  const upgraded = a.w.localStorage.getItem("mesocycle.v1");
  ok(JSON.parse(upgraded).version === a.J("SCHEMA"), "upgraded log saved");
  // 2. reopening the same day: no second copy
  const local = { "mesocycle.snapshots": a.w.localStorage.getItem("mesocycle.snapshots") };
  const b = boot(H, upgraded, { local });
  ok(JSON.parse(b.w.localStorage.getItem("mesocycle.snapshots")).length === 1, "same day, current schema → no extra copy");
  // 3. next day → a daily copy
  const old = JSON.parse(local["mesocycle.snapshots"]); old[0].at = "2026-01-01T08:00:00.000Z";
  const c = boot(H, upgraded, { local: { "mesocycle.snapshots": JSON.stringify(old) } });
  const cs = JSON.parse(c.w.localStorage.getItem("mesocycle.snapshots"));
  ok(cs.length === 2 && cs[1].reason === "daily" && cs[1].raw === upgraded, "first launch of a new day → daily copy");
  // 4. cap at 5, identical copies skipped
  c.J("for(let i = 0; i < 8; i++) snapshot(JSON.stringify(Object.assign({}, S, { n:i })), 'test ' + i)");
  ok(c.J("readSnaps().length") === 5 && c.J("readSnaps()[4].reason") === "test 7", "keeps the last 5");
  ok(c.J("snapshot(readSnaps()[4].raw, 'dup')") === false && c.J("readSnaps().length") === 5, "identical copy not stored twice");
  // 5. a full quota drops the oldest copy instead of failing
  c.J(`(() => { const P = Storage.prototype, set = P.setItem; let n = 0;
        P.setItem = function(k, v){ if(k === SNAP_KEY && n++ < 2) throw new Error("QuotaExceededError"); return set.call(this, k, v); }; })()`);
  ok(c.J("snapshot('{\"version\":6,\"sessions\":{}}', 'quota')") === true && c.J("readSnaps().pop().reason") === "quota" && c.J("readSnaps().length") === 3, "quota pressure trims the oldest copies");
  // 6. restore from the list (and the current state is saved first)
  const d = boot(H, upgraded, { local: { "mesocycle.snapshots": JSON.stringify([{ at:"2026-12-01T10:00:00.000Z", reason:"daily", version:6, sessions:1,
      raw: JSON.stringify({ version:6, anchorDate:"2026-08-06", anchorDay:12, unit:"kg", sessions:{ "2026-12-01":{ program:"liftbjj-1", dayNum:2, notes:"from copy", ex:{} } } }) }]) } });
  d.J("openBackup()");
  const rows = d.doc.querySelectorAll("[data-snap]");
  ok(rows.length >= 1 && d.doc.querySelector(".snaps").textContent.includes("daily"), "Backup modal lists the copies (" + rows.length + ")");
  d.click([...rows].find(b => b.closest(".snap").textContent.includes("1 sessions")));
  ok(d.J("Object.keys(S.sessions).length") === 1 && d.J("S.sessions['2026-12-01'].notes") === "from copy" && d.J("S.version") === d.J("SCHEMA"), "restore replaces the state and upgrades it");
  ok(d.J("readSnaps().some(x => Object.keys(JSON.parse(x.raw).sessions || {}).length > 50)"), "pre-restore state still available as a copy (undo)");
  // 7. erase keeps a copy
  d.J("openSetup()"); d.click(d.doc.getElementById("wipe"));
  ok(d.J("Object.keys(S.sessions).length") === 0 && d.J("readSnaps().some(x => x.reason === 'before erase')"), "erase leaves a copy behind");
  // 8. snapshots never end up inside the app state or the JSON backup
  ok(!d.J("JSON.stringify(S)").includes("snapshots") && !("snapshots" in JSON.parse(d.J("JSON.stringify(S)"))), "copies are not part of the backup JSON");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
