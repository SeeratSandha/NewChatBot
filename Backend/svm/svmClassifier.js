// Nexi's sentiment classifier: the TF-IDF + LinearSVC model trained in
// train_svm.py, re-implemented for inference in Node so the backend needs
// no Python process at runtime. Mirrors scikit-learn's TfidfVectorizer
// defaults: lowercase, token pattern \b\w\w+\b, unigrams + bigrams,
// raw term counts x smoothed idf, then L2 normalisation.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL_PATH = path.join(__dirname, "svm_model.json");

let model = null;
let loadError = null;
try {
  model = JSON.parse(fs.readFileSync(MODEL_PATH, "utf8"));
  const posIdx = model.classes.indexOf("positive");
  if (posIdx === -1) throw new Error("model has no 'positive' class");
  // LinearSVC's decision score is positive for classes[1].
  model.sign = posIdx === 1 ? 1 : -1;
  model.vocabMap = new Map(Object.entries(model.vocabulary));
  delete model.vocabulary;
  console.log(`🧠 SVM sentiment model loaded (${model.vocabMap.size} features)`);
} catch (err) {
  loadError = err.message;
  console.log(`⚠️ SVM model not loaded (${loadError}) — run Backend/svm/train_svm.py first`);
}

// Python's \w is Unicode-aware; this is the JS equivalent of \b\w\w+\b.
const TOKEN_RE = /[\p{L}\p{M}\p{N}_]{2,}/gu;

function features(text) {
  const tokens = text.toLowerCase().match(TOKEN_RE) || [];
  const counts = new Map();
  const add = (term) => {
    const idx = model.vocabMap.get(term);
    if (idx !== undefined) counts.set(idx, (counts.get(idx) || 0) + 1);
  };
  for (let i = 0; i < tokens.length; i++) {
    add(tokens[i]);
    if (i + 1 < tokens.length) add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return counts;
}

export function isSvmReady() {
  return model !== null;
}

// Returns { label: "positive" | "negative" | "uncertain", score, confidence }
// or null if the model isn't available. score = signed distance from the
// SVM decision boundary (positive = positive sentiment).
export function classifySentiment(text) {
  if (!model || !text) return null;
  const counts = features(text);
  let norm = 0;
  let dot = 0;
  for (const [idx, tf] of counts) {
    const w = tf * model.idf[idx];
    norm += w * w;
    dot += w * model.coef[idx];
  }
  const raw = norm > 0 ? dot / Math.sqrt(norm) + model.intercept : model.intercept;
  const score = model.sign * raw;
  const t = model.uncertain_threshold ?? 0.25;
  const label = Math.abs(score) < t ? "uncertain" : score > 0 ? "positive" : "negative";
  return { label, score: Math.round(score * 1000) / 1000, confidence: counts.size === 0 ? "none" : Math.abs(score) < t ? "low" : "high" };
}
