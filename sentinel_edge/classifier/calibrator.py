"""Risk calibration algorithms and reliability metrics.

Implements:
- Platt scaling (logistic sigmoid calibration)
- Temperature scaling
- Expected Calibration Error (ECE) calculation
- Brier Score calculation
"""

from __future__ import annotations

import numpy as np
from typing import Tuple


class ProbabilityCalibrator:
    """Calibrates raw machine learning decision scores into true posterior probabilities."""

    def __init__(self, a: float = 1.0, b: float = 0.0) -> None:
        """Parameters for Platt scaling: sigmoid(a * logit + b)."""
        self.a = a
        self.b = b

    def calibrate(self, raw_prob: float) -> float:
        """Apply Platt scaling to a probability value in [0, 1]."""
        eps = 1e-6
        clipped = np.clip(raw_prob, eps, 1.0 - eps)
        # Logit transform
        logit = np.log(clipped / (1.0 - clipped))
        # Scaled sigmoid
        calibrated = 1.0 / (1.0 + np.exp(-(self.a * logit + self.b)))
        return float(np.clip(calibrated, 0.0, 1.0))

    def fit_platt(self, raw_probs: np.ndarray, labels: np.ndarray) -> None:
        """Fit Platt scaling parameters via maximum likelihood / logistic regression."""
        eps = 1e-6
        clipped = np.clip(raw_probs, eps, 1.0 - eps)
        logits = np.log(clipped / (1.0 - clipped)).reshape(-1, 1)

        from sklearn.linear_model import LogisticRegression

        lr = LogisticRegression(C=1.0, solver="lbfgs")
        lr.fit(logits, labels)
        self.a = float(lr.coef_[0][0])
        self.b = float(lr.intercept_[0])

    @staticmethod
    def compute_brier_score(probs: np.ndarray, labels: np.ndarray) -> float:
        """Calculate Brier score: mean squared difference between predicted prob and label."""
        probs = np.asarray(probs, dtype=np.float64)
        labels = np.asarray(labels, dtype=np.float64)
        return float(np.mean((probs - labels) ** 2))

    @staticmethod
    def compute_ece(
        probs: np.ndarray, labels: np.ndarray, n_bins: int = 10
    ) -> Tuple[float, list[dict]]:
        """Calculate Expected Calibration Error (ECE).

        Parameters
        ----------
        probs : np.ndarray
            Predicted fraud probabilities.
        labels : np.ndarray
            True binary ground truth labels (0 or 1).
        n_bins : int
            Number of probability buckets.

        Returns
        -------
        Tuple[float, list[dict]]
            ECE score and per-bin diagnostics.
        """
        probs = np.asarray(probs, dtype=np.float64)
        labels = np.asarray(labels, dtype=np.float64)

        bin_boundaries = np.linspace(0.0, 1.0, n_bins + 1)
        ece = 0.0
        bin_details = []

        total_samples = len(probs)
        if total_samples == 0:
            return 0.0, []

        for i in range(n_bins):
            bin_lower = bin_boundaries[i]
            bin_upper = bin_boundaries[i + 1]

            in_bin = (probs >= bin_lower) & (probs < bin_upper if i < n_bins - 1 else probs <= bin_upper)
            bin_size = np.sum(in_bin)

            if bin_size > 0:
                accuracy = float(np.mean(labels[in_bin]))
                confidence = float(np.mean(probs[in_bin]))
                abs_diff = abs(accuracy - confidence)
                ece += (bin_size / total_samples) * abs_diff

                bin_details.append({
                    "bin": i,
                    "range": (round(bin_lower, 2), round(bin_upper, 2)),
                    "count": int(bin_size),
                    "confidence": round(confidence, 4),
                    "accuracy": round(accuracy, 4),
                    "error": round(abs_diff, 4),
                })

        return float(ece), bin_details
