/* Shared jsdom boot for the suites. Each suite: node <suite>.js ../index.html <backup.json> [sdk bundle] */
const { JSDOM } = require("jsdom");
const fs = require("fs");
let fails = 0, passes = 0;
function ok(c, m){ if(c) passes++; else fails++; console.log((c ? "PASS " : "FAIL ") + m); }
function done(){ console.log((fails ? fails + " FAILED, " : "ALL PASSED, ") + passes + " passed"); process.exit(fails ? 1 : 0); }
function boot(htmlPath, raw, opts){
  opts = opts || {};
  const html = fs.readFileSync(htmlPath, "utf8");
  const w = new JSDOM(html, { runScripts:"dangerously", url:"https://totlay.github.io/workout-tracker/",
    beforeParse(w){
      if(raw) w.localStorage.setItem("mesocycle.v1", raw);
      Object.entries(opts.local || {}).forEach(([k, v]) => w.localStorage.setItem(k, v));
      w.CSS = { escape: s => s.replace(/["\\]/g, "\\$&") };
      w.prompt = () => null; w.confirm = opts.confirm || (() => true); w.alert = () => {};
      w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {};
      Object.assign(w, { Headers, Request, Response, ReadableStream, TextEncoder, TextDecoder, AbortController, FormData, Blob });
      w.fetch = opts.fetch || (() => Promise.reject(new TypeError("offline")));
    }}).window;
  if(opts.sdk) w.eval(fs.readFileSync(opts.sdk, "utf8"));
  const J = x => w.eval(x);
  const click = el => el.dispatchEvent(new w.MouseEvent("click", { bubbles:true }));
  const type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event("input", { bubbles:true })); };
  const change = (el, v) => { el.value = v; el.dispatchEvent(new w.Event("change", { bubbles:true })); };
  return { w, doc: w.document, J, click, type, change };
}
/* A fetch stand-in that records requests (Request objects or url+init) and replies from a queue. */
function mockFetch(host, state){
  return async (url, init) => {
    const isReq = url && typeof url === "object" && "url" in url;
    const u = isReq ? url.url : String(url);
    if(!u.includes(host)) throw new TypeError("offline");
    const headers = Object.fromEntries(new Headers(isReq ? url.headers : (init && init.headers)).entries());
    const body = init && init.body ? JSON.parse(init.body) : (isReq ? await url.clone().json().catch(() => null) : null);
    state.reqs.push({ url:u, headers, body });
    const r = typeof state.next === "function" ? state.next() : state.next;
    if(r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body), { status:r.status || 200, headers:{ "content-type":"application/json" } });
  };
}
const tick = ms => new Promise(r => setTimeout(r, ms || 30));
async function until(f, ms){ for(let i = 0; i < (ms || 3000) / 25 && !f(); i++) await tick(25); return f(); }
module.exports = { ok, done, boot, mockFetch, tick, until, fs };
