"""Shared, score-based competency labels. These labels are never predictors."""

import json
import math
from pathlib import Path

RUBRIC = json.loads((Path(__file__).resolve().parents[1] / 'resources/models/competency_rubric.json').read_text(encoding='utf-8'))


def classify_rating(value):
    try:
        score = float(value)
    except (TypeError, ValueError):
        return None
    if isinstance(value, bool) or not math.isfinite(score) or not 0 <= score <= 4:
        return None
    return next({**band, 'score': score} for band in reversed(RUBRIC['bands']) if score >= band['minimum'])


def target_columns(score):
    band = classify_rating(score)
    if band is None:
        raise ValueError('A training label requires a valid supervisor rating from 0 to 4.')
    return {
        'supervisor_assessment': score,
        'competency_level': band['competency_level'],
        'competency_percentage_min': band['percentage_min'],
        'competency_percentage_max': band['percentage_max'],
        'training_need_level': band['training_need_level'],
        'training_needed': int(band['requires_training']),
    }
