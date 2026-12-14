/* The codex (BJJ tree): seed, navigation, editing, links, undo, search; plus Setup access. */
const { ok, done, boot, tick, fs } = require("./harness");
const [,, H, B] = process.argv;
(async () => {
  const { w, doc, J, click, type, change } = boot(H, fs.readFileSync(B, "utf8"));
  const $ = s => doc.querySelector(s), $$ = s => [...doc.querySelectorAll(s)];
  ok(J("S.version") === 7 && J("!!S.tree.nodes.mount && !!S.tree.nodes.standing"), "schema 7: codex seeded");
  ok($$(".tab").map(t => t.textContent).join("|") === "Lift|BJJ|Codex|Analysis", "four tabs");
  click($('.tab[data-i="2"]')); ok(J("tab") === 2, "Codex tab opens");
  ok($$("#tree .tcol").length === 2 && $$("#tree .tcol")[0].querySelectorAll(".titem").length === 5 && $(".tstand .titem"), "root: Standing + Top 5 / Bottom 5");
  ok($('#tree .tcol .titem img').getAttribute("src") === "tree/badges/mount-iron.svg", "badge = family × tier");
  // open Mount from the Bottom column
  click($$("#tree .tcol")[1].querySelector('[data-id="mount"]'));
  ok($(".tcodex h3").textContent === "Mount" && J("treeSide") === "bottom" && $(".tcol h2.mine").textContent === "As bottom", "opened from Bottom → bottom first");
  // add options both sides (button and Enter)
  type($("#tadd-bottom"), "Post on the hips"); click($('[data-act="t-addopt"][data-side="bottom"]'));
  const e = $("#tadd-top"); type(e, "Sink the hips"); e.dispatchEvent(new w.KeyboardEvent("keydown", { key:"Enter", bubbles:true }));
  ok(J("S.tree.nodes.mount.opts.length") === 2 && J("S.tree.nodes.mount.opts.map(o => o.side).join()") === "bottom,top", "options added on both sides");
  // add a variant
  click($('[data-act="t-addkid"]')); type($("#tn-name"), "Hip-pressure mount"); $("#tn-sub").value = "heavy hips"; click($("#tn-save"));
  const hip = J("Object.values(S.tree.nodes).find(n => n.name === 'Hip-pressure mount').id");
  ok(J(`S.tree.nodes['${hip}'].parent`) === "mount" && $$(".tsec .titem").length === 1, "variant nested under Mount");
  ok($('.tsec .titem img').getAttribute("src") === "tree/badges/mount-iron.svg", "variant wears the family emblem");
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
  ok($$(".tsec h2").some(h => h.textContent === "Leads to") && $(".tedge").textContent.includes("Guard · top"), "Leads to section");
  click($(".tedge"));
  ok($(".tcodex h3").textContent === "Guard" && $$(".tsec h2").some(h => h.textContent === "Ways in") && $(".tedge").textContent.includes("Trap and roll"), "Guard shows the way in");
  // flip
  const before = $(".tcol h2").textContent; click($('[data-act="t-flip"]'));
  ok($(".tcol h2").textContent !== before, "flip swaps the columns");
  // notes
  type($("#tnote"), "closed guard: break posture first");
  ok(J("S.tree.nodes.guard.note") === "closed guard: break posture first", "notes saved");
  // search
  type($("#tq"), "posting");
  ok($$("#tree .titem").length === 1 && $("#tree .titem").textContent.includes("Hip-pressure mount"), "search finds the option's detail");
  click($("#tree .titem"));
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
  J("treePath=[]; renderTree()"); click($('[data-act="t-addroot"]')); type($("#tn-name"), "Turtle"); click($('#tn-fam [data-fam="back"]')); click($("#tn-save"));
  const tu = J("Object.values(S.tree.nodes).find(n => n.name === 'Turtle')");
  ok(J("Object.values(S.tree.nodes).find(n => n.name === 'Turtle').family") === "back" && $$("#tree .tcol")[0].textContent.includes("Turtle"), "new position in both columns");
  // escaping
  J("treePath=['mount']; renderTree()"); type($("#tadd-top"), "<img src=x onerror=alert(1)>"); click($('[data-act="t-addopt"][data-side="top"]'));
  ok(!$("#tree .topts img") && $("#tree .topts").textContent.includes("<img"), "user text is escaped");
  // Setup reachable everywhere + storage meter
  ok($$(".gear[data-act=setup]").length >= 3, "⚙ on BJJ, Codex and Analysis");
  click($("#tree .tgear")); ok(!!$("#akey") && $(".meter i") && /of about 5 MB/.test(doc.querySelector(".meter").nextElementSibling.textContent), "Setup opens from the Codex, with storage meter");
  J("closeModal(); renderFeed(); renderAnalysis()");
  ok($("#review .setupcta") && $("#ana .setupcta"), "no key: tappable Setup buttons on BJJ and Analysis");
  // persistence
  await tick(500);
  const st = JSON.parse(w.localStorage.getItem("mesocycle.v1"));
  ok(st.version === 7 && st.tree.nodes.guard.note === "closed guard: break posture first" && Object.values(st.tree.nodes).some(n => n.name === "Turtle"), "codex persisted");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
