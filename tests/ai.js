/* AI providers against mocked endpoints: Vertex (default), AI Studio, Claude. */
const { ok, done, boot, mockFetch, until, fs } = require("./harness");
const [,, H, B] = process.argv;
const backup = fs.readFileSync(B, "utf8");
const G = "../vendor/google-genai.js", C = "../vendor/anthropic-sdk.js";
const STRUCT = { summary:"Knee cut drilling.", topic:"Knee cut", techniques:[], worked:[], problems:[{ position:"Half guard", role:"top", detail:"underhook" }], takeaways:[], next_focus:["Crossface first"], questions:[] };
(async () => {
  // Vertex
  const st = { reqs:[], next:null };
  const v = boot(H, backup, { sdk:G, local:{ "mesocycle.key.vertex":"AQ.test" }, fetch: mockFetch("aiplatform.googleapis.com", st) });
  ok(v.J("provider().id") === "vertex" && v.J("modelFor('entry')") === "gemini-3.8-flash" && v.J("modelFor('deep')") === "gemini-4-carbon", "Vertex default; Flash entries, Carbon deep");
  v.J("view='2026-11-30'; render()"); v.click(v.doc.querySelector('[data-act="jlift"]'));
  v.type(v.doc.getElementById("jtext"), "knee cut, underhooked");
  st.next = { body:{ modelVersion:"gemini-3.8-flash", candidates:[{ content:{ parts:[{ text:JSON.stringify(STRUCT) }] }, finishReason:"STOP" }] } };
  v.click(v.doc.getElementById("jai"));
  await until(() => v.J("!!S.journal[0].ai"));
  const rq = st.reqs[0];
  ok(/gemini-3\.8-flash:generateContent/.test(rq.url) && rq.headers["x-goog-api-key"] === "AQ.test", "entry → Flash on Vertex");
  ok(rq.body.generationConfig.responseJsonSchema && rq.body.generationConfig.thinkingConfig.thinkingLevel === "MEDIUM", "JSON schema + MEDIUM");
  st.next = { status:403, body:{ error:{ code:403, status:"PERMISSION_DENIED", message:"Permission 'aiplatform.endpoints.predict' denied" } } };
  v.click(v.doc.getElementById("jai"));
  await until(() => v.doc.getElementById("jaierr").textContent);
  ok(v.doc.getElementById("jaierr").textContent.includes("aiplatform.endpoints.predict"), "403 explained");
  st.next = { body:{ candidates:[{ content:{ parts:[{ text:"{\"a" }] }, finishReason:"MAX_TOKENS" }] } };
  v.click(v.doc.getElementById("jai"));
  await until(() => /cut off/.test(v.doc.getElementById("jaierr").textContent));
  ok(/cut off/.test(v.doc.getElementById("jaierr").textContent), "MAX_TOKENS → cut off");
  ok(v.J("httpErrorKind(Object.assign(new Error('The operation was aborted due to timeout'), { name:'TimeoutError' }))") === "timeout", "timeouts recognised");
  // AI Studio
  const s2 = { reqs:[], next:{ body:{ id:"i", status:"completed", steps:[{ type:"model_output", content:[{ type:"text", text:JSON.stringify(STRUCT) }] }] } } };
  const g = boot(H, backup, { sdk:G, local:{ "mesocycle.aiprovider":"gemini", "mesocycle.key.gemini":"AQ.s" }, fetch: mockFetch("generativelanguage.googleapis.com", s2) });
  g.J("view='2026-11-30'; render()"); g.click(g.doc.querySelector('[data-act="jlift"]'));
  g.type(g.doc.getElementById("jtext"), "x"); g.click(g.doc.getElementById("jai"));
  await until(() => g.J("!!S.journal[0].ai"));
  ok(/\/v1\/interactions/.test(s2.reqs[0].url) && s2.reqs[0].body.response_format.type === "text", "AI Studio → Interactions API");
  // Claude
  const s3 = { reqs:[], next:{ body:{ id:"m", type:"message", role:"assistant", model:"claude-opus-5-5", content:[{ type:"text", text:JSON.stringify(STRUCT) }], stop_reason:"end_turn", usage:{ input_tokens:1, output_tokens:1 } } } };
  const c = boot(H, backup, { sdk:C, local:{ "mesocycle.aiprovider":"claude", "mesocycle.apikey":"sk-ant-x" }, fetch: mockFetch("api.anthropic.com", s3) });
  c.J("view='2026-11-30'; render()"); c.click(c.doc.querySelector('[data-act="jlift"]'));
  c.type(c.doc.getElementById("jtext"), "x"); c.click(c.doc.getElementById("jai"));
  await until(() => c.J("!!S.journal[0].ai"));
  ok(s3.reqs[0].body.model === "claude-opus-5-5" && s3.reqs[0].body.fallbacks === "default" && s3.reqs[0].body.output_config.format.type === "json_schema", "Claude → Opus 5.5, JSON schema, fallbacks");
  ok(!v.w.localStorage.getItem("mesocycle.v1").includes("AQ.test"), "keys never in stored state");
  done();
})().catch(e => { console.log("CRASH", e); process.exit(1); });
