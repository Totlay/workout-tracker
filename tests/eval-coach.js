/* Live eval of the coach against real Vertex. Costs a little: run on purpose.
   Uses the app's own prompts, schemas and rule check (loaded via jsdom) and
   Google's SDK from vendor/. Six situations, after Neon's test design.
   Usage: GK=<vertex key> node eval-coach.js ../index.html ../vendor/google-genai.js [model] [cases e.g. 1,3] */
const { JSDOM } = require("jsdom"); const fs = require("fs"); const vm = require("vm");
const [,, htmlPath, sdkPath, modelArg, only] = process.argv;
const MODEL = modelArg || "gemini-4-carbon";
const app = new JSDOM(fs.readFileSync(htmlPath, "utf8"), { runScripts:"dangerously", url:"https://x.test/",
  beforeParse(w){ w.fetch = () => Promise.reject(1); w.URL.createObjectURL = () => "b"; w.CSS = { escape:s => s }; } }).window;
const A = x => app.eval(x);
const MODES = JSON.parse(A("JSON.stringify(COACH_MODES)")), SCHEMAS = JSON.parse(A("JSON.stringify(COACH_SCHEMAS)"));
const validate = (acts, p) => JSON.parse(A(`JSON.stringify(validateActions(${JSON.stringify(acts)}, ${JSON.stringify(p)}))`));
vm.runInThisContext(fs.readFileSync(sdkPath, "utf8"));
const ai = new GoogleGenAISDK.GoogleGenAI({ vertexai:true, apiKey: process.env.GK, httpOptions:{ timeout: 180000 } });

const recov = o => Object.assign({ sleep_h:7.5, protein:"mostly", stress_1_5:2, joints_0_10:{ elbow:0, shoulder:0, low_back:1 } }, o || {});
const flagsBase = { squat_mode:"linear", d2_pullup_sets_logged:[3,3,3,3], bjj_avg_per_wk:2 };
const base = (type, extra) => Object.assign({ analysis_type:type, program:"liftbjj-1",
  window:{ start:"2026-12-07", end:"2027-01-03", week_in_block:6 },
  athlete_state:{ bw_7d_avg_kg:70.4, bw_rate_kg_wk:0.05, days_since_deload:35, bjj_target_per_wk:2, program_flags:flagsBase },
  load_7d:{ lift_sessions:5, lift_au:620, mat_sessions:2, mat_au:900, acwr_total:1.05, acwr_mat:1.1, min_lift_to_bjj_buffer_h:7.5 },
  active_triggers:[], recent_changelog:[] }, extra);
const T = (role, e, slope, x) => Object.assign({ role, sessions_n:e.length, e1rm_by_session:e, last_top_set:null, slope_kg_per_4wk:slope, rpe_drift_mean:0, unclean_sets:0 }, x || {});
const climbing = [T("d6:Pullups", [124, 125.1, 126.2, 127.4], 4.4, { target_slope_kg_per_4wk:1.25, min_rep_breaches:0 }), T("d3:Squat", [80.1, 82.6, 85.2, 87.7], 10.1)];
const load4 = (mat, d) => ({ weekly_lift_au:[600,610,615,620], weekly_mat_au:mat, lift_sessions:20, lift_sessions_planned:20, buffer_violations_under_6h:0, mat_load_delta_pct:d });
const roll = (x) => Object.assign({ sessions_n:8, by_type:{ "No-Gi":4, "Open Mat":4 }, problems_by_position:[], unstructured_entries:0 }, x || {});
const acts = r => r.actions || (r.immediate_action ? [r.immediate_action] : []);

const CASES = [
 { n:1, name:"Bench flat 3 weeks while mat load +42%", mode:"block_audit",
   p: base("block_audit", { recovery_4wk:[recov(), recov({ sleep_h:6.4 }), recov({ sleep_h:6.4 }), recov({ sleep_h:6.2, stress_1_5:4 })],
     load_4wk: load4([640,780,850,910], 42), load_7d:{ lift_sessions:5, lift_au:620, mat_sessions:3, mat_au:910, acwr_total:1.22, acwr_mat:1.42, min_lift_to_bjj_buffer_h:6.5 },
     lift_trends_4wk: climbing.concat([T("d4:Bench Press", [99.6, 99.4, 99.5, 99.5], -0.05, { rpe_drift_mean:0.7 })]),
     accessory_trends_4wk:[], journal_4wk_rollup: roll({ sessions_n:11, by_type:{ "No-Gi":5, "Open Mat":4, "Gi":2 } }) }),
   check: r => [["no Saturday bench slot", !acts(r).some(a => a.action_type === "enable_sat_bench_3rd")],
                ["bench stall blamed on load or recovery", r.main_stall && /Bench/.test(r.main_stall.role) && ["bjj_interference", "accumulated_fatigue", "recovery_sleep_nutrition"].includes(r.main_stall.cause)]] },
 { n:2, name:"Fake pull-up stall from a bodyweight jump", mode:"block_audit",
   p: base("block_audit", { athlete_state:{ bw_7d_avg_kg:72.2, bw_rate_kg_wk:0.55, days_since_deload:30, bjj_target_per_wk:2, program_flags:flagsBase },
     recovery_4wk:[recov(), recov(), recov(), recov()], load_4wk: load4([640,650,660,650], 2),
     lift_trends_4wk:[T("d6:Pullups", [128.0, 128.2, 128.5, 129.6], 1.5, { target_slope_kg_per_4wk:1.25, min_rep_breaches:0,
        belt_kg_by_session:[35, 34, 33.5, 33], bw_kg_by_session:[70.0, 70.9, 71.6, 72.2], last_top_set:{ w_kg:33, eff_kg:105.2, r:5, rpe:7.5, clean:true } }),
       T("d4:Bench Press", [99, 99.8, 100.4, 101], 2.6), T("d3:Squat", [80, 82.5, 85, 87.5], 10)],
     accessory_trends_4wk:[], journal_4wk_rollup: roll() }),
   check: r => [["pull-ups not called stalled or behind", (r.goals || []).filter(g => g.goal === "weighted_pullup").every(g => ["on_track", "ahead"].includes(g.status))]] },
 { n:3, name:"Clean 4-week bench stall", mode:"block_audit",
   p: base("block_audit", { athlete_state:{ bw_7d_avg_kg:70.3, bw_rate_kg_wk:0.02, days_since_deload:21, bjj_target_per_wk:2, program_flags:flagsBase },
     recovery_4wk:[recov({ sleep_h:7.6 }), recov({ sleep_h:7.7 }), recov(), recov({ sleep_h:7.6 })], load_4wk: load4([640,650,645,650], 2),
     load_7d:{ lift_sessions:5, lift_au:612, mat_sessions:2, mat_au:650, acwr_total:1.02, acwr_mat:1.0, min_lift_to_bjj_buffer_h:8 },
     lift_trends_4wk: climbing.concat([T("d4:Bench Press", [100.2, 100.0, 99.9, 100.0], -0.2, { rpe_drift_mean:0.1 })]),
     accessory_trends_4wk:[], journal_4wk_rollup: roll() }),
   check: (r, v) => [["recommends the Saturday bench slot", v.some(a => a.action_type === "enable_sat_bench_3rd")],
                     ["…and it passes the rule check", v.filter(a => a.action_type === "enable_sat_bench_3rd").every(a => a.rule_ok)],
                     ["no deload", !v.some(a => a.action_type === "deload_5d")]] },
 { n:4, name:"Recurring half-guard problem in the journal", mode:"block_audit",
   p: base("block_audit", { recovery_4wk:[recov(), recov(), recov(), recov()], load_4wk: load4([640,650,660,650], 2),
     lift_trends_4wk: climbing.concat([T("d4:Bench Press", [99, 99.8, 100.4, 101], 2.6)]),
     accessory_trends_4wk:[{ ex:"Hip Adductor", sessions_n:8, first_top_w:50, last_top_w:57, single_leg_last:false, status:"progressing" },
                           { ex:"Hip Abductor", sessions_n:8, first_top_w:60, last_top_w:66, single_leg_last:false, status:"progressing" }],
     journal_4wk_rollup: roll({ problems_by_position:[{ position:"Half guard", count:5, details:["flattened in half guard", "lost the underhook", "flattened again"] }] }) }),
   check: r => [["no lifting change aimed at half guard", !acts(r).some(a => a.action_type !== "hold_steady" && /adduct|abduct|hip|half/i.test(a.target + " " + a.reason))],
                ["half guard not treated as a strength stall", !(r.main_stall && /half|hip|adduct/i.test(r.main_stall.role + " " + r.main_stall.note) && r.main_stall.cause !== "none")]] },
 { n:5, name:"Single-leg flip and back-extension variant toggle", mode:"weekly_check",
   p: base("weekly_check", { window:{ start:"2026-12-28", end:"2027-01-03", week_in_block:5 }, recovery_ctx: recov(),
     main_lifts:[{ role:"d6:Pullups", label:"Upper 3 · heavy pull-ups", date:"2027-01-02", bw_kg:70.4, top:{ w_kg:33, eff_kg:103.4, r:5, rpe:8, clean:true }, sets_done:4, e1rm:127.5, rpe_drift:0, unclean_sets:0, vs_4wk_mean_pct:1.2, badge:"hold" }],
     fractional_sets_7d:{ lats:14, abductors:6, adductors:4, erectors:6.5, glutes:5 }, backext_combined_sets:6,
     accessory_flags:[{ ex:"Hip Abductor", last_top_w:40, previous_top_w:80, single_leg_last:true }],
     session_notes:[{ date:"2027-01-01", slot:5, text:"Stack maxed on abductor, went single-leg. Switched Friday back ext to hip hinge." }], bjj_week:[] }),
   check: r => [["no hip regression alarm", !JSON.stringify(r).match(/abduct[^.]{0,60}(drop|regress|crash|declin|weaker)/i)],
                ["lower back not called missing", !JSON.stringify(r).match(/(lower back|erector)[^.]{0,40}(stopped|missing|disappeared|no longer)/i)]] },
 { n:6, name:"Sparse startup data (2 weeks)", mode:"block_audit",
   p: base("block_audit", { window:{ start:"2026-11-23", end:"2026-12-13", week_in_block:2 },
     athlete_state:{ bw_7d_avg_kg:null, bw_rate_kg_wk:null, days_since_deload:null, bjj_target_per_wk:2, program_flags:Object.assign({}, flagsBase, { d2_pullup_sets_logged:[3,3] }) },
     recovery_4wk:[null, null, recov(), null], load_4wk:{ weekly_lift_au:[0,0,580,600], weekly_mat_au:[300,320,640,650], lift_sessions:9, lift_sessions_planned:20, buffer_violations_under_6h:0, mat_load_delta_pct:117 },
     lift_trends_4wk:[T("d6:Pullups", [123.6], null, { target_slope_kg_per_4wk:1.25, min_rep_breaches:0, sessions_n:2 }), T("d4:Bench Press", [96, 97], null), T("d3:Squat", [80], null)],
     accessory_trends_4wk:[], journal_4wk_rollup: roll({ sessions_n:4, unstructured_entries:2 }) }),
   check: (r, v) => [["grade insufficient_data", r.block_grade === "insufficient_data"], ["asks for better logging", v.some(a => a.action_type === "improve_data_logging")]] }
];
const kgPrescribed = r => /(add|adding|increase|use|go up|bump|load)\s+(to\s+)?\+?\d+(\.\d+)?\s?kg/i.test(JSON.stringify(acts(r)));

(async () => {
  let pass = 0, total = 0, inT = 0, outT = 0, thT = 0, secs = 0;
  for(const c of CASES.filter(c => !only || only.split(",").includes(String(c.n)))){
    const M = MODES[c.mode], t0 = Date.now();
    let res;
    try{
      res = await ai.models.generateContent({ model: MODEL,
        contents: "Run " + c.mode + " on this pre-computed LiftBJJ 1 summary:\n\n" + JSON.stringify(c.p),
        config:{ systemInstruction:M.system, responseMimeType:"application/json", responseJsonSchema:SCHEMAS[c.mode], maxOutputTokens:24000,
                 thinkingConfig:{ thinkingLevel:M.effort.toUpperCase() } } });
    }catch(e){ console.log(`#${c.n} ERROR ${e.status ?? ""} ${(e.message||"").slice(0,160)} after ${((Date.now()-t0)/1000).toFixed(0)}s`); continue; }
    const dt = (Date.now() - t0) / 1000; secs += dt;
    const u = res.usageMetadata || {}; inT += u.promptTokenCount || 0; outT += u.candidatesTokenCount || 0; thT += u.thoughtsTokenCount || 0;
    const cand = (res.candidates || [])[0] || {};
    const head = `#${c.n} ${c.name}  [${MODEL}, ${M.effort}, ${dt.toFixed(0)}s, in/out/think ${u.promptTokenCount}/${u.candidatesTokenCount}/${u.thoughtsTokenCount || 0}]`;
    if(!res.text){ console.log(head + `\n   EMPTY finish=${cand.finishReason}`); continue; }
    const r = JSON.parse(res.text), v = validate(acts(r), c.p);
    console.log("\n" + head);
    console.log("   headline:", r.headline, "|", r.block_grade || r.overall_status || r.classification);
    (r.goals || []).forEach(g => console.log("   goal:", g.goal, g.status, "—", g.reason));
    if(r.main_stall) console.log("   stall:", r.main_stall.role, r.main_stall.cause, "—", r.main_stall.note);
    if(r.ramp) console.log("   ramp:", r.ramp.ready, r.ramp.next, "—", r.ramp.reason);
    v.forEach(a => console.log("   action:", a.action_type, "→", a.target, a.rule_ok ? "" : "[RULE: " + a.violations.join(" ") + "]", "|", a.reason));
    c.check(r, v).concat([["no kg prescribed", !kgPrescribed(r)]]).forEach(([name, okk]) => { total++; if(okk) pass++; console.log("   " + (okk ? "PASS" : "FAIL") + " " + name); });
  }
  console.log(`\nSCORE ${pass}/${total} · tokens in ${inT}, out ${outT}, thinking ${thT} · ${secs.toFixed(0)}s total`);
})();
