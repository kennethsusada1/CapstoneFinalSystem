#!/usr/bin/env python3
"""Train and export the LNA Logistic Regression model.

The active application consumes the exported JSON artifact. Synthetic artifacts
are for demos and require LNA_DEMO_MODE=true; production retraining only promotes
validated, non-synthetic, supervisor-reviewed database records. The model
excludes supervisor ratings and derived skill gaps from its predictors because
supervisor ratings define the target.
"""

from __future__ import annotations

import argparse
import csv
import json
import inspect
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score
from competency_rubric import RUBRIC, target_columns


NUMERIC_FEATURES = [
    "employee_assessment",
    "required_level",
    "ipcr_rating",
    "trainings_last_3_years",
    "years_of_service",
    "seniority_level",
]
CATEGORICAL_FEATURES = [
    "role_family",
    "education_level",
    "employment_status",
    "competency_category",
]
TARGET = "training_needed"


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def number(value: str, fallback: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return fallback


def sigmoid(value: np.ndarray | float) -> np.ndarray | float:
    clipped = np.clip(value, -35.0, 35.0)
    return 1.0 / (1.0 + np.exp(-clipped))


def feature_schema(rows: list[dict[str, str]]) -> dict:
    observed_values = {
        field: [float(row[field]) for row in rows if row.get(field, "").strip()]
        for field in NUMERIC_FEATURES
    }
    means = {
        field: float(np.mean(observed_values[field])) if observed_values[field] else 0.0
        for field in NUMERIC_FEATURES
    }
    scales = {}
    for field in NUMERIC_FEATURES:
        values = np.array(observed_values[field] or [means[field]], dtype=float)
        scale = float(np.std(values))
        scales[field] = scale if scale > 1e-9 else 1.0

    categories = {
        field: sorted({row.get(field, "").strip() for row in rows if row.get(field, "").strip()})
        for field in CATEGORICAL_FEATURES
    }
    feature_names = list(NUMERIC_FEATURES)
    for field in CATEGORICAL_FEATURES:
        feature_names.extend(f"{field}={value}" for value in categories[field])

    return {
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "numeric_means": means,
        "numeric_scales": scales,
        "categories": categories,
        "feature_names": feature_names,
    }


def transform(rows: list[dict[str, str]], schema: dict) -> np.ndarray:
    feature_names = schema["feature_names"]
    positions = {name: index for index, name in enumerate(feature_names)}
    matrix = np.zeros((len(rows), len(feature_names)), dtype=float)

    for row_index, row in enumerate(rows):
        for field in NUMERIC_FEATURES:
            value = number(row.get(field, ""), schema["numeric_means"][field])
            matrix[row_index, positions[field]] = (
                value - schema["numeric_means"][field]
            ) / schema["numeric_scales"][field]
        for field in CATEGORICAL_FEATURES:
            value = row.get(field, "").strip()
            if value in schema["categories"][field]:
                matrix[row_index, positions[f"{field}={value}"]] = 1.0

    return matrix


def logistic_estimator():
    # scikit-learn 1.10 uses alpha; older supported releases use inverse C.
    regularization = {'alpha': 1 / 12.5} if 'alpha' in inspect.signature(LogisticRegression).parameters else {'C': 12.5}
    return LogisticRegression(**regularization, solver='lbfgs', max_iter=3000, random_state=42)


def fit(matrix: np.ndarray, labels: np.ndarray) -> tuple[np.ndarray, float]:
    estimator = logistic_estimator()
    estimator.fit(matrix, labels)

    return estimator.coef_[0].astype(float), float(estimator.intercept_[0])


def roc_auc(labels: np.ndarray, probabilities: np.ndarray) -> float | None:
    positives = int(np.sum(labels == 1))
    negatives = int(np.sum(labels == 0))
    if positives == 0 or negatives == 0:
        return None

    return float(roc_auc_score(labels, probabilities))


def metrics(labels: np.ndarray, probabilities: np.ndarray, threshold: float = 0.5) -> dict:
    predictions = (probabilities >= threshold).astype(int)
    true_positive = int(np.sum((predictions == 1) & (labels == 1)))
    true_negative = int(np.sum((predictions == 0) & (labels == 0)))
    false_positive = int(np.sum((predictions == 1) & (labels == 0)))
    false_negative = int(np.sum((predictions == 0) & (labels == 1)))
    precision = true_positive / (true_positive + false_positive) if true_positive + false_positive else 0.0
    recall = true_positive / (true_positive + false_negative) if true_positive + false_negative else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    accuracy = (true_positive + true_negative) / len(labels)
    clipped = np.clip(probabilities, 1e-7, 1 - 1e-7)
    log_loss = float(-np.mean(labels * np.log(clipped) + (1 - labels) * np.log(1 - clipped)))

    return {
        "rows": int(len(labels)),
        "positive_rate": round(float(np.mean(labels)), 4),
        "accuracy": round(accuracy, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "roc_auc": None if roc_auc(labels, probabilities) is None else round(roc_auc(labels, probabilities), 4),
        "log_loss": round(log_loss, 4),
    }


def recommendation_catalog(rows: list[dict[str, str]]) -> dict[str, dict]:
    grouped: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in rows:
        competency = row.get("competency_name", "").strip()
        training = row.get("recommended_training", "").strip()
        if competency and training and training != "No immediate training required":
            grouped[competency.casefold()].append(row)

    catalog = {}
    for competency_key, items in grouped.items():
        names = Counter(item["recommended_training"] for item in items)
        first = items[0]
        catalog[competency_key] = {
            "competency_name": first["competency_name"],
            "competency_category": first.get("competency_category", ""),
            "required_level": round(float(np.mean([number(item.get("required_level")) for item in items])), 2),
            "training_title": names.most_common(1)[0][0],
        }
    return catalog


def train_model(rows: list[dict[str, str]], threshold: float) -> tuple[dict, dict]:
    schema = feature_schema(rows)
    matrix = transform(rows, schema)
    labels = np.array([int(row[TARGET]) for row in rows], dtype=int)
    weights, intercept = fit(matrix, labels)
    return {
        **schema,
        "weights": [round(float(value), 10) for value in weights],
        "intercept": round(float(intercept), 10),
        "threshold": threshold,
    }, metrics(labels, sigmoid(matrix @ weights + intercept), threshold)


def train_competency_classifier(rows, schema):
    labels = np.array([row['training_need_level'] for row in rows])
    expected = {band['training_need_level'] for band in RUBRIC['bands']}
    if set(labels) != expected:
        raise ValueError('Four-band training requires high, moderate, low, and minimal examples in the training years.')
    estimator = logistic_estimator()
    estimator.fit(transform(rows, schema), labels)
    return estimator


def classifier_metrics(estimator, rows, schema):
    actual = [row['training_need_level'] for row in rows]
    predicted = estimator.predict(transform(rows, schema))
    return {'rows': len(rows), 'accuracy': round(float(accuracy_score(actual, predicted)), 4),
            'macro_f1': round(float(f1_score(actual, predicted, average='macro', zero_division=0)), 4)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path, help="Competency-level CSV dataset")
    parser.add_argument("--output", required=True, type=Path, help="Exported model JSON path")
    parser.add_argument("--threshold", type=float, default=0.5)
    parser.add_argument("--model-version", default="lna-logistic-v1")
    parser.add_argument("--data-source", default="synthetic")
    parser.add_argument(
        "--source-records",
        type=int,
        help="Number of source LNA records before competency-level expansion",
    )
    args = parser.parse_args()

    rows = read_rows(args.input)
    for index, row in enumerate(rows, start=2):
        if 'supervisor_assessment' not in row:
            raise ValueError(f'CSV row {index} is missing the supervisor score used to assign competency labels.')
        targets = target_columns(row['supervisor_assessment'])
        if int(row[TARGET]) != targets[TARGET]:
            raise ValueError(f'CSV row {index} has a training-needed label that disagrees with the competency rubric.')
        for key, value in targets.items():
            row[key] = str(value)
    years = sorted({int(row["year"]) for row in rows})
    latest_year = years[-1]
    train_rows = [row for row in rows if int(row["year"]) < latest_year]
    test_rows = [row for row in rows if int(row["year"]) == latest_year]

    validation_model, validation_metrics = train_model(train_rows, args.threshold)
    final_model, training_metrics = train_model(rows, args.threshold)
    validation_classifier = train_competency_classifier(train_rows, validation_model)
    final_classifier = train_competency_classifier(rows, final_model)
    artifact = {
        "model_version": args.model_version,
        "algorithm": "binary logistic regression with L2 regularization",
        "target": TARGET,
        "target_definition": RUBRIC,
        "competency_classification": {
            "target": "training_need_level",
            "algorithm": "multinomial logistic regression with L2 regularization",
            "classes": final_classifier.classes_.tolist(),
            "weights": np.round(final_classifier.coef_, 10).tolist(),
            "intercepts": np.round(final_classifier.intercept_, 10).tolist(),
            "class_counts": dict(Counter(row['training_need_level'] for row in rows)),
        },
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "path": args.input.name,
            "rows": len(rows),
            "years": years,
            "training_rows": len(train_rows),
            "validation_rows": len(test_rows),
            "synthetic": args.data_source not in {"database", "validated"},
            "source": args.data_source if args.data_source in {"database", "validated"} else "synthetic",
        },
        "validation": {
            "train_years": years[:-1],
            "test_years": [latest_year],
            "competency_metrics": classifier_metrics(validation_classifier, test_rows, validation_model),
            "metrics": metrics(
                np.array([int(row[TARGET]) for row in test_rows], dtype=int),
                sigmoid(
                    transform(test_rows, validation_model) @ np.array(validation_model["weights"])
                    + validation_model["intercept"]
                ),
                args.threshold,
            ),
        },
        "training_metrics": training_metrics,
        "feature_schema": final_model,
        "recommendation_catalog": recommendation_catalog(rows),
    }
    if args.source_records is not None:
        artifact["dataset"]["source_records"] = args.source_records

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
    print(json.dumps({"output": str(args.output), "validation": artifact["validation"], "training": training_metrics}, indent=2))


if __name__ == "__main__":
    main()
