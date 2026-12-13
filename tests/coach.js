/* Coach payloads, gates, rule check and UI — Carbon mocked. */
const { ok, done, boot, mockFetch, until, fs } = require("./harness");
const [,, H, B] = process.argv;
const st = { reqs:[], next:null };
const { doc, J } = boot(H, fs.readFileSync(B, "utf8"), { sdk:"../vendor/google-genai.js", local:{ "mesocycle.key.vertex":"AQ.test" }, fetch: mockFetch("aiplatform.googleapis.com", st) });
const sets = (d, ex, a) => J(`getSession('${d}', true).ex[${JSON.stringify(ex)}] = ${JSON.stringify(a)}`);
(async () => {
  J("S.bw = { '2026-12-01':'70.1', '2026-12-03':'70.3', '2026-12-05':'70.2' }");
  sets("2026-12-01", "Pullups", [{ w:"15", r:"8", rpe:"8" }, { w:"15", r:"8", rpe:"8" }, { w:"15", r:"7", rpe:"8.5" }]);
  sets("2026-12-02", "Squat", [{ w:"65", r:"5", rpe:"7" }, { w:"65", r:"5", rpe:"7.5", clean:false }]);
  sets("2026-12-02", "Back Extension (Hip Hinge)", [{ w:"10", r:"12" }, { w:"10", r:"12" }]);
  sets("2026-12-04", "Lumbar Extension", [{ w:"40", r:"10" }]);
  sets("2026-12-03", "Bench Press", [{ w:"80", r:"5", rpe:"8.5" }]);
  sets("2026-12-05", "Pullups", [{ w:"30", r:"5", rpe:"8" }, { w:"27.5", r:"5" }]);
  J("getSession('2026-11-30', true).t = '2026-11-30T09:00:00'"); sets("2026-11-30", "Lateral Raises", [{ w:"10", r:"12" }]);
  J("S.journal = [{ id:'a', date:'2026-11-30', type:'No-Gi', start:'17:30', min:'90', rpe:7, text:'t', ai:{ src: hashText('t'), data:{ problems:[{ position:'Half guard', role:'bottom', detail:'flattened' }], worked:[] } } }]");
  J("S.checkins['2026-11-30'] = { sleep:7, protein:'mostly', stress:3, elbow:1, done:true }");
  const P = JSON.parse(J("JSON.stringify(payloadWeekly('2026-12-05'))"));
  const role = k => P.main_lifts.find(x => x.role === k);
  ok(role("d6:Pullups").top.eff_kg === 100.2 && Math.abs(role("d6:Pullups").e1rm - 123.6) < 0.05, "d6 pull-ups on bodyweight + belt");
  ok(role("d3:Squat").unclean_sets === 1 && P.backext_combined_sets === 3, "unclean sets; back-ext variants combined");
  ok(P.load_7d.min_lift_to_bjj_buffer_h === 8.5 && P.bjj_week[0].problems[0].detail === "flattened" && P.bjj_week[0].raw_fallback === null, "buffer 8.5 h; journal structured");
  ok(!JSON.stringify(P).includes("AQ.test"), "no key in payload");
  const PA = JSON.parse(J("JSON.stringify(payloadAudit('2026-12-27'))"));
  ok(!("goals" in PA) && !JSON.stringify(PA).includes("top_sets"), "audit payload trimmed");
  ok(J("coachGate('weekly_check','2026-12-05')") === null && J("coachGate('block_audit','2026-12-05')").includes("Dec 20"), "gates");
  const v = JSON.parse(J(`JSON.stringify(validateActions([{ action_type:'enable_sat_bench_3rd', target:'d4:Bench Press', reason:'', evidence:'', verify_after_days:28 },
     { action_type:'advance_bjj_ramp', target:'bjj', reason:'', evidence:'', verify_after_days:14 }],
     { lift_trends_4wk:[{ role:'d4:Bench Press', sessions_n:4, slope_kg_per_4wk:2 }], load_7d:{ acwr_total:1.4 }, recovery_ctx:{ joints_0_10:{ elbow:3 } }, athlete_state:{} }))`));
  ok(v[0].rule_ok === false && v[1].violations.length === 2, "rule check blocks bad actions");
  ["weekly_check", "block_audit", "trigger_triage"].forEach(m => ok(J(`COACH_MODES.${m}.effort`) === "low", m + " runs at low thinking"));
  const sys = J("COACH_MODES.block_audit.system");
  ok(sys.length < 2400 && !/deadlift|every claim|23-year/i.test(sys), "slim prompt (" + sys.length + " chars)");
  const bad = [];
  const walk = (s, p) => { if(!s || typeof s !== "object") return;
    if(s.type === "object"){ if(s.additionalProperties !== false) bad.push(p);
      const k = Object.keys(s.properties || {}); if(JSON.stringify((s.required || []).slice().sort()) !== JSON.stringify(k.slice().sort())) bad.push(p + " req");
      k.forEach(x => walk(s.properties[x], p + "." + x)); }
    if(s.type === "array") walk(s.items, p + "[]"); };
  ["weekly_check", "block_audit", "trigger_triage"].forEach(m => walk(JSON.parse(J(`JSON.stringify(COACH_SCHEMAS.${m})`)), m));
  ok(bad.length === 0, "schemas closed and fully required " + bad.join(","));
  const WK = { headline:"Solid week.", overall_status:"on_track", lift_verdicts:[{ role:"d6:Pullups", status:"progressing", note:"e1rm 123.6" }],
    interference:{ severity:"none", note:"8.5 h buffer." }, actions:[{ action_type:"enable_sat_bench_3rd", target:"d4:Bench Press", reason:"x", evidence:"top.r 5", verify_after_days:28 }] };
  st.next = { body:{ modelVersion:"gemini-4-carbon", candidates:[{ content:{ parts:[{ text:JSON.stringify(WK) }] }, finishReason:"STOP" }] } };
  J("runCoach('weekly_check', '2026-12-05')");
  await until(() => J("S.analyses.length"));
  const rq = st.reqs[0];
  ok(/gemini-4-carbon:generateContent/.test(rq.url) && rq.body.generationConfig.thinkingConfig.thinkingLevel === "LOW" && rq.body.generationConfig.maxOutputTokens === 24000, "Carbon, LOW, 24k budget");
  ok(J("S.analyses[0].data.actions[0].rule_ok") === false, "returned action rule-checked");
  J("renderAnalysis()");
  const card = doc.querySelector("#ana .revcard");
  ok(card && card.textContent.includes("Solid week") && card.querySelector(".act.bad .viol"), "coach card with violation");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
