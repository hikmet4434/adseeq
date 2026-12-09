import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { analyzeCreatives, analyzeAccountAds, analyzeWinningAd } from "../src/lib/openai-analysis";
import { callStructuredAi } from "../src/lib/ai-provider";

const originalFetch = global.fetch;
const keys = ["ADSEEQ_AI_PROVIDER", "GEMINI_API_KEY", "GEMINI_MODEL", "OPENAI_API_KEY"] as const;
const originalEnv = Object.fromEntries(keys.map(k => [k, process.env[k]]));
let calls: Array<{ url: string; init?: RequestInit }> = [];
function stub(response: unknown, status = 200) {
  global.fetch = async (url, init) => {
    calls.push({url: String(url), init});
    return Response.json(response, {status});
  };
}
function geminiBody(value: unknown, finishReason = "STOP") {
  const text = JSON.stringify(value);
  return {modelVersion: "gemini-4-neon", candidates: [{finishReason, content: {parts: [
    {text: "internal thought", thought: true}, {text: text.slice(0, 10)}, {text: text.slice(10)}
  ]}}]};
}
const creative = {summary: "Tek teklifi test edin.", insights: [{title: "Başlık", action: "İki başlık deneyin.", confidence: 0.6}]};
beforeEach(() => {
  calls = [];
  process.env.ADSEEQ_AI_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "synthetic-gemini-key";
  process.env.OPENAI_API_KEY = "synthetic-openai-key";
  delete process.env.GEMINI_MODEL;
});
afterEach(() => {
  global.fetch = originalFetch;
  for (const key of keys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});
test("public creative analysis chooses Neon over configured OpenAI; sends key only via header", async () => {
  stub(geminiBody(creative));
  assert.deepEqual(await analyzeCreatives("sentetik", []), {...creative, model: "gemini-4-neon"});
  assert.equal(calls.length, 1);
  const req = calls[0];
  assert.equal(req.url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent");
  assert.equal(new Headers(req.init?.headers).get("x-goog-api-key"), "synthetic-gemini-key");
  const body = JSON.parse(String(req.init?.body));
  assert.equal(body.generationConfig.responseMimeType, "application/json");
  assert.deepEqual(body.generationConfig.thinkingConfig, {thinkingLevel: "low"});
  assert.deepEqual(body.generationConfig.responseJsonSchema.required, ["summary", "insights"]);
});
test("internal account insights retain existing input and use Neon", async () => {
  stub(geminiBody(creative));
  assert.equal((await analyzeAccountAds({ ads: [], competitorWinners: [] })).model, "gemini-4-neon");
  assert.equal(calls.length, 1);
});
test("winner analysis retains Turkish result shape, no invented profitability instruction", async () => {
  const data = { verdict: "Test edin", whyItWins: ["Süre", "İlgi"], hook: "Kanca", offer: "Teklif", audience: "Kitle",
    variations: Array.from({length:3}, (_, i) => ({ title: String(i), hook: "k", headline: "b", primaryText: "m", visualIdea: "g", market: "TR" })),
    testPlan: ["A", "B"], landingPageReview: {summary: "Hedef sayfa incelenemedi", strengths: [], weaknesses: [], fixes: []} };
  stub(geminiBody(data));
  const ad = { brand: null, headline: null, primaryText: null, description: null, ctaText: null, landingUrl: null,
    mediaType: "IMAGE", daysRunning: 10, status: "ACTIVE", variantCount: 1, platforms: [], countries: [],
    winnerScore: 15, targetMarket: null, landingPage: null };
  assert.deepEqual(await analyzeWinningAd(ad), {...data, model:"gemini-4-neon"});
  assert.match(String(calls[0].init?.body), /kârlılığı kanıtlamaz/);
});
test("Gemini opt-in with missing key never sends content elsewhere", async () => {
  delete process.env.GEMINI_API_KEY;
  stub(geminiBody(creative));
  await assert.rejects(analyzeCreatives("sentetik", []), /GEMINI_NOT_CONFIGURED/);
  assert.equal(calls.length, 0);
});
test("reject truncated and invalid output without silent provider replacement", async () => {
  stub(geminiBody(creative, "MAX_TOKENS"));
  await assert.rejects(analyzeCreatives("sentetik", []), /GEMINI_INCOMPLETE_RESPONSE/);
  stub(geminiBody({summary: "Eksik", insights: [{title: "x", action: "y", confidence: 1.1}]}));
  await assert.rejects(analyzeCreatives("sentetik", []), /GEMINI_INVALID_RESPONSE/);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(c => c.url.includes("googleapis.com")));
});
test("brief and VOC shared caller select Neon, then allow only local framework fallback", async () => {
  stub(geminiBody({summary:"deneme"}));
  const input = {system:"test", payload:{}, schemaName:"voc",
    schema:{type:"object", properties:{summary:{type:"string"}}, required:["summary"], additionalProperties:false}};
  assert.deepEqual(await callStructuredAi(input), {data:{summary:"deneme"}, model:"gemini-4-neon", provider:"gemini"});
  stub({}, 429);
  assert.equal(await callStructuredAi(input), null);
  assert.equal(calls.length, 2);
});
test("selector off preserves legacy OpenAI path for controlled rollback", async () => {
  delete process.env.ADSEEQ_AI_PROVIDER;
  stub({output_text:JSON.stringify(creative)});
  await analyzeCreatives("sentetik",[]);
  assert.equal(calls[0].url, "https://api.openai.com/v1/responses");
});
