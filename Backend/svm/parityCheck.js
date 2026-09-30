// Checks the JS port against scikit-learn: node svm/parityCheck.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { classifySentiment } from "./svmClassifier.js";
const dir = path.dirname(fileURLToPath(import.meta.url));
const sample = JSON.parse(fs.readFileSync(path.join(dir, "parity_sample.json"), "utf8"));
let maxDiff = 0, signMatch = 0;
for (const { text, score } of sample) {
  const js = classifySentiment(text).score;
  maxDiff = Math.max(maxDiff, Math.abs(js - score));
  if (Math.sign(js) === Math.sign(score)) signMatch++;
}
console.log(`Parity: ${signMatch}/${sample.length} same prediction, max score difference ${maxDiff.toFixed(4)}`);
