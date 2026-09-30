"""
Train Nexi's sentiment classifier and export it for the Node backend.

Same pipeline as the IMDb experiments in the paper:
  TF-IDF (unigrams + bigrams, max_features=50,000, min_df=2) + LinearSVC,
  stratified 80/20 split with random_state=42.

Usage:
  python train_svm.py "path/to/IMDB Dataset.csv"

Writes (next to this script):
  svm_model.json    - vocabulary, idf weights, SVM coefficients (loaded by svmClassifier.js)
  svm_metrics.json  - test-set accuracy, precision, recall, F1 and confusion matrix
  parity_sample.json - 500 test reviews + sklearn decision scores, for checking the JS port
"""
import json, sys, time
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.svm import LinearSVC
from sklearn.metrics import (accuracy_score, precision_recall_fscore_support,
                             confusion_matrix, classification_report)

HERE = Path(__file__).resolve().parent
UNCERTAIN_THRESHOLD = 0.25   # |decision score| below this -> "uncertain"

def load(path):
    df = pd.read_csv(path)
    df = df.rename(columns={"review": "text", "sentiment": "label"})
    df["label"] = df["label"].astype(str).str.strip().map({
        "+": "positive", "-": "negative", "pos": "positive", "neg": "negative",
        "positive": "positive", "negative": "negative"})
    return df.dropna(subset=["text", "label"]).reset_index(drop=True)

def main(csv_path):
    df = load(csv_path)
    print("Dataset:", df.shape, df["label"].value_counts().to_dict())

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["label"], test_size=0.2, random_state=42, stratify=df["label"])

    vec = TfidfVectorizer(ngram_range=(1, 2), max_features=50000, min_df=2)
    Xtr = vec.fit_transform(X_train)
    Xte = vec.transform(X_test)

    clf = LinearSVC()
    t0 = time.time(); clf.fit(Xtr, y_train); train_s = time.time() - t0
    preds = clf.predict(Xte)
    scores = clf.decision_function(Xte)

    acc = accuracy_score(y_test, preds)
    p, r, f1, _ = precision_recall_fscore_support(y_test, preds, average="weighted", zero_division=0)
    labels = ["negative", "positive"]
    cm = confusion_matrix(y_test, preds, labels=labels)
    print(f"Accuracy {acc:.4f}  Precision {p:.4f}  Recall {r:.4f}  F1 {f1:.4f}  (train {train_s:.1f}s)")
    print("Confusion matrix [rows=actual neg,pos; cols=pred neg,pos]:\n", cm)
    print(classification_report(y_test, preds, digits=4))

    low = np.abs(scores) < UNCERTAIN_THRESHOLD
    unc = {"threshold": UNCERTAIN_THRESHOLD,
           "share_of_test_set": float(low.mean()),
           "accuracy_inside_band": float((preds[low] == np.array(y_test)[low]).mean()) if low.any() else None,
           "accuracy_outside_band": float((preds[~low] == np.array(y_test)[~low]).mean())}
    print("Uncertain band:", unc)

    # Export for Node. Positive class = clf.classes_[1]; decision > 0 means that class.
    vocab = {t: int(i) for t, i in vec.vocabulary_.items()}
    model = {
        "format": "nexi-tfidf-linearsvc-v1",
        "ngram_range": [1, 2], "lowercase": True,
        "token_pattern": vec.token_pattern,
        "norm": "l2", "sublinear_tf": False,
        "classes": [str(c) for c in clf.classes_],
        "vocabulary": vocab,
        "idf": [round(float(x), 6) for x in vec.idf_],
        "coef": [round(float(x), 6) for x in clf.coef_[0]],
        "intercept": float(clf.intercept_[0]),
        "uncertain_threshold": UNCERTAIN_THRESHOLD,
    }
    (HERE / "svm_model.json").write_text(json.dumps(model))
    metrics = {"n_train": int(len(X_train)), "n_test": int(len(X_test)),
               "accuracy": acc, "precision_weighted": p, "recall_weighted": r, "f1_weighted": f1,
               "train_seconds": train_s,
               "confusion_matrix": {"labels": labels, "matrix": cm.tolist()},
               "report": classification_report(y_test, preds, output_dict=True),
               "uncertain_band": unc}
    (HERE / "svm_metrics.json").write_text(json.dumps(metrics, indent=2))
    sample = [{"text": t, "score": float(s)} for t, s in zip(list(X_test[:500]), scores[:500])]
    (HERE / "parity_sample.json").write_text(json.dumps(sample))
    print("Saved svm_model.json, svm_metrics.json, parity_sample.json")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit('Usage: python train_svm.py "IMDB Dataset.csv"')
    main(sys.argv[1])
