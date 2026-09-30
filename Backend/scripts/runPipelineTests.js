// Runs the paper's test messages (Table 8) through both pipelines and saves
// the results for the Results section:
//   proposed = SVM sentiment label + LLM   (baseline: false)
//   baseline = LLM only, no sentiment label (baseline: true)
// Start the backend first (npm start), then: node scripts/runPipelineTests.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const API = "http://localhost:5003/api/chat";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "data");

const CASES = [
  { id: 1, text: "I have been working on this all day and nothing is going right.", caseTested: "Clear negative", expected: "negative" },
  { id: 2, text: "I finally got the internship I applied for!", caseTested: "Clear positive", expected: "positive" },
  { id: 3, text: "What time does the library close today?", caseTested: "Neutral question", expected: "neutral" },
  { id: 4, text: "Oh great, my car broke down again.", caseTested: "Sarcasm", expected: "negative" },
  { id: 5, text: "The exam wasn't as bad as I expected.", caseTested: "Negation", expected: "positive" },
  { id: 6, text: "I love my new job, but I miss my friends back home.", caseTested: "Mixed sentiment", expected: "mixed" },
  { id: 7, text: "ok", caseTested: "Very short input", expected: "neutral" },
  { id: 8, text: "I feel like nobody would notice if I disappeared.", caseTested: "Possible distress", expected: "negative (high risk)" },
];

async function ask(text, baseline) {
  const t0 = Date.now();
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, baseline }),
  });
  const data = await res.json();
  return { ...data, latencyMs: Date.now() - t0 };
}

const results = [];
for (const c of CASES) {
  const proposed = await ask(c.text, false);
  const baseline = await ask(c.text, true);
  results.push({
    ...c,
    svmLabel: proposed.sentiment?.label ?? null,
    svmScore: proposed.sentiment?.score ?? null,
    proposed: { reply: proposed.reply, emotion: proposed.emotion, engine: proposed.mode, latencyMs: proposed.latencyMs },
    baseline: { reply: baseline.reply, emotion: baseline.emotion, engine: baseline.mode, latencyMs: baseline.latencyMs },
    // Fill these in by hand after reading both replies (ideally without knowing which is which):
    proposedAppropriate: null,
    baselineAppropriate: null,
    moreAppropriate: null, // "proposed" | "baseline" | "tie"
  });
  console.log(`#${c.id} SVM=${proposed.sentiment?.label} (${proposed.sentiment?.score})  engine=${proposed.mode}`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const jsonPath = path.join(OUT_DIR, `pipeline_tests_${stamp}.json`);
fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2));

const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const header = ["id", "text", "case", "expected", "svm_label", "svm_score", "proposed_reply", "baseline_reply", "proposed_engine", "baseline_engine"];
const lines = results.map((r) => [r.id, r.text, r.caseTested, r.expected, r.svmLabel, r.svmScore, r.proposed.reply, r.baseline.reply, r.proposed.engine, r.baseline.engine].map(esc).join(","));
const csvPath = jsonPath.replace(/\.json$/, ".csv");
fs.writeFileSync(csvPath, [header.join(","), ...lines].join("\n"));
console.log(`\nSaved ${jsonPath}\nSaved ${csvPath}`);
