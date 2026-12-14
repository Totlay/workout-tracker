/* The codex (BJJ tree): seed, navigation, editing, links, undo, search; plus Setup access. */
const { ok, done, boot, tick, fs } = require("./harness");
const [,, H, B] = process.argv;
(async () => {
  const { w, doc, J, click, type, change } = boot(H, fs.readFileSync(B, "utf8"));
  const $ = s => doc.querySelector(s), $$ = s => [...doc.querySelectorAll(s)];
  ok(J("S.version") === 8 && J("!!S.tree.nodes.mount && !!S.tree.nodes.standing && !!S.tree.nodes.closed && !!S.tree.nodes.finish"), "schema 8: fundamentals map seeded");
  ok($$(".tab").map(t => t.textContent).join("|") === "Lift|BJJ|Codex|Analysis", "four tabs");
  click($('.tab[data-i="2"]')); ok(J("tab") === 2, "Codex tab opens");
  ok($$("#tree .tcol").length === 2 && $$("#tree .tcol")[0].querySelectorAll(".titem").length === 7 && $(".tstand .titem") && !$$("#tree .tcol")[0].textContent.includes("Finish"), "root: Standing + Top 7 / Bottom 7, no Finish");
  ok($('#tree .tcol .titem img').getAttribute("src") === "tree/badges/mount-iron.svg", "badge = family × tier");
  // open Mount from the Bottom column
  click($$("#tree .tcol")[1].querySelector('[data-id="mount"]'));
  ok($(".tcodex h3").textContent === "Mount" && J("treeSide") === "bottom" && $(".tcol h2.mine").textContent === "As bottom", "opened from Bottom → bottom first");
  // add options both sides (button and Enter)
  type($("#tadd-bottom"), "Post on the hips"); click($('[data-act="t-addopt"][data-side="bottom"]'));
  const e = $("#tadd-top"); type(e, "Sink the hips"); e.dispatchEvent(new w.KeyboardEvent("keydown", { key:"Enter", bubbles:true }));
  ok(J("S.tree.nodes.mount.opts.slice(-2).map(o => o.text + ':' + o.side).join()") === "Post on the hips:bottom,Sink the hips:top", "options added on both sides");
  // add a variant
  click($('[data-act="t-addkid"]')); type($("#tn-name"), "Hip-pressure mount"); $("#tn-sub").value = "heavy hips"; click($("#tn-save"));
  const hip = J("Object.values(S.tree.nodes).find(n => n.name === 'Hip-pressure mount').id");
  ok(J(`S.tree.nodes['${hip}'].parent`) === "mount" && $$(".tsec .titem").some(x => x.dataset.id === hip), "variant nested under Mount");
  ok($(`.tsec .titem[data-id="${hip}"] img`).getAttribute("src") === "tree/badges/mount-iron.svg", "variant wears the family emblem");
  click($(`.tsec .titem[data-id="${hip}"]`));
  ok($(".tcrumbs").textContent === "Codex›Mount›Hip-pressure mount", "breadcrumb: " + $(".tcrumbs").textContent);
  // mastery
  click($('.tmast [data-m="4"]'));
  ok(J(`S.tree.nodes['${hip}'].m`) === 4 && $(".tbadge.big").getAttribute("src") === "tree/badges/mount-radiant.svg", "mastery → radiant badge");
  // option → technique link
  type($("#tadd-bottom"), "Trap and roll"); click($('[data-act="t-addopt"][data-side="bottom"]'));
  const oid = J(`S.tree.nodes['${hip}'].opts[0].id`);
  click($(`[data-act="t-opt"][data-oid="${oid}"]`));
  change($("#to-to"), "guard"); click($("#to-ts-top")); click($('#to-m [data-m="2"]')); $("#to-note").value = "block the posting arm"; click($("#to-save"));
  const o = JSON.parse(J(`JSON.stringify(S.tree.nodes['${hip}'].opts[0])`));
  ok(o.to === "guard" && o.toSide === "top" && o.m === 2 && o.note === "block the posting arm", "option linked: → Guard · top, drilling, detail");
  ok($$(".tsec h2").some(h => h.textContent === "Leads to") && $$(".tedge").some(x => x.textContent.includes("Guard · top")), "Leads to section");
  click($$(".tedge").find(x => x.textContent.includes("Trap and roll")));
  ok($(".tcodex h3").textContent === "Guard" && $$(".tsec h2").some(h => h.textContent === "Ways in") && $$(".tedge").some(x => x.textContent.includes("Trap and roll")), "Guard shows the way in");
  // flip
  const before = $(".tcol h2").textContent; click($('[data-act="t-flip"]'));
  ok($(".tcol h2").textContent !== before, "flip swaps the columns");
  // notes
  type($("#tnote"), "closed guard: break posture first");
  ok(J("S.tree.nodes.guard.note") === "closed guard: break posture first", "notes saved");
  // search
  type($("#tq"), "posting");
  ok($$("#tree .titem").length >= 1 && $$("#tree .titem").some(x => x.textContent.includes("Hip-pressure mount")), "search finds the option's detail");
  click($$("#tree .titem").find(x => x.textContent.includes("Hip-pressure mount")));
  ok(J("treeQuery") === "" && $(".tcodex h3").textContent === "Hip-pressure mount", "search result jumps to the node");
  // edit: rename and move to the top level (keeps its emblem)
  click($('[data-act="t-edit"]')); $("#te-name").value = "Heavy mount"; change($("#te-parent"), ""); click($("#te-save"));
  ok(J(`S.tree.nodes['${hip}'].parent`) === null && J(`S.tree.nodes['${hip}'].family`) === "mount" && J("S.tree.order.top").includes(hip), "moved to top level, kept the mount emblem");
  click($('[data-act="t-edit"]')); change($("#te-parent"), "mount"); click($("#te-save"));
  ok(J(`S.tree.nodes['${hip}'].parent`) === "mount" && !J("S.tree.order.top").includes(hip), "moved back under Mount");
  // delete Mount with its variant, then undo
  J("treePath=['mount']; renderTree()"); click($('[data-act="t-edit"]')); click($("#te-del"));
  ok(!J("S.tree.nodes.mount") && !J(`S.tree.nodes['${hip}']`) && J("S.tree.order.top.indexOf('mount')") === -1, "delete removes the node and its variants");
  ok($(".tundo") && $(".tundo").textContent.includes("Deleted Mount"), "undo offered");
  click($('[data-act="t-undo"]'));
  ok(J("!!S.tree.nodes.mount") && J(`S.tree.nodes['${hip}'].opts[0].to`) === "guard", "undo restores everything");
  // add a top-level position with an emblem
  J("treePath=[]; renderTree()"); click($('[data-act="t-addroot"]')); type($("#tn-name"), "Crucifix"); click($('#tn-fam [data-fam="back"]')); click($("#tn-save"));
  const tu = J("Object.values(S.tree.nodes).find(n => n.name === 'Crucifix')");
  ok(J("Object.values(S.tree.nodes).find(n => n.name === 'Crucifix').family") === "back" && $$("#tree .tcol")[0].textContent.includes("Crucifix"), "new position in both columns");
  // escaping
  J("treePath=['mount']; renderTree()"); type($("#tadd-top"), "<img src=x onerror=alert(1)>"); click($('[data-act="t-addopt"][data-side="top"]'));
  ok(!$("#tree .topts img") && $("#tree .topts").textContent.includes("<img"), "user text is escaped");
  // Setup reachable everywhere + storage meter
  ok($$(".gear[data-act=setup]").length >= 3, "⚙ on BJJ, Codex and Analysis");
  click($("#tree .tgear")); ok(!!$("#akey") && $(".meter i") && /of about 5 MB/.test(doc.querySelector(".meter").nextElementSibling.textContent), "Setup opens from the Codex, with storage meter");
  J("closeModal(); renderFeed(); renderAnalysis()");
  ok($("#review .setupcta") && $("#ana .setupcta"), "no key: tappable Setup buttons on BJJ and Analysis");
  // the map (pure parts; the canvas itself needs a real browser)
  const fresh = boot(H, null), F = fresh.J;
  const el = () => JSON.parse(F("JSON.stringify(mapElements())"));
  let m = el();
  ok(m.nodes.length === 8 && !m.nodes.some(x => x.data.id === "finish") && m.nodes.every(x => !x.classes.includes("ghost")), "map starts basic: 8 unlocked positions, no Finish");
  ok(m.nodes.find(x => x.data.id === "mount").data.label === "Mount ⚔ 0/2", "submissions shown as a count");
  ok(m.edges.filter(x => x.classes.includes("tech") && !x.classes.includes("ghost")).length === 6, "six basic techniques unlocked");
  ok(!m.edges.some(x => x.data.target === "finish"), "no lines to Finish");
  F("S.tree.nodes.mount.m = 2"); m = el();
  ok(["highmount", "smount", "techmount"].every(id => m.nodes.some(x => x.data.id === id && x.classes.includes("ghost"))), "Drilling reveals Mount's variants as frontier");
  ok(m.nodes.find(x => x.data.id === "mount").classes.includes("t2"), "glow class follows mastery");
  F("mapShowAll = true"); ok(el().nodes.length === 24, "Show all: 24 positions"); F("mapShowAll = false");
  F("S.tree.nodes.mount.m = 4; S.tree.nodes.mount.x = 999; mergeSeed(S.tree); mergeSeed(S.tree)");
  ok(F("S.tree.nodes.mount.m") === 4 && F("S.tree.nodes.mount.x") === 999 && F("S.tree.nodes.mount.opts.filter(o => o.id === 'e-mount-arm').length") === 1, "seed merge never overwrites and never duplicates");
  F("openNewTech('side', 'back')"); fresh.type(fresh.doc.getElementById("nt-name"), "Gift wrap to back");
  fresh.click(fresh.doc.querySelector('#nt-k [data-k="transition"]')); fresh.click(fresh.doc.getElementById("nt-save"));
  const nt = JSON.parse(F("JSON.stringify(S.tree.nodes.side.opts.find(o => o.text === 'Gift wrap to back'))"));
  ok(nt && nt.to === "back" && nt.side === "top" && nt.toSide === "top" && nt.kind === "transition" && nt.m === 1, "drawn connection becomes a technique option");
  ok(el().edges.some(x => x.data.id === nt.id), "…and shows on the map");
  F("treeView = 'map'; renderTree()");
  ok(fresh.doc.querySelector("#tmap") && fresh.doc.querySelector(".tcount").textContent.includes("positions unlocked") && fresh.doc.querySelectorAll(".tmapbar button").length === 5, "map view: canvas host, counter, toolbar");
  fresh.click(fresh.doc.querySelector('[data-act="t-mode"][data-v="connect"]'));
  ok(F("mapMode") === "connect" && fresh.doc.querySelector(".tmaphint").textContent.includes("Drag from one badge"), "connect mode");
  fresh.click(fresh.doc.querySelector('[data-act="t-view"][data-v="list"]'));
  ok(F("treeView") === "list" && fresh.doc.querySelector(".tcols"), "back to list");

  // persistence
  await tick(500);
  const st = JSON.parse(w.localStorage.getItem("mesocycle.v1"));
  ok(st.version === 8 && st.tree.nodes.guard.note === "closed guard: break posture first" && Object.values(st.tree.nodes).some(n => n.name === "Crucifix"), "codex persisted");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
