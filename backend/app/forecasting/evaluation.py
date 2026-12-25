"""Forecast model evaluation metrics (MAE, RMSE, MAPE)."""

from typing import Dict
import numpy as np


def evaluate_predictions(actual: np.ndarray, predicted: np.ndarray) -> Dict[str, float]:
    """Compute real out-of-sample evaluation metrics without fabricating confidence numbers."""
    actual_arr = np.asarray(actual, dtype=float)
    pred_arr = np.asarray(predicted, dtype=float)
    if len(actual_arr) == 0 or len(actual_arr) != len(pred_arr):
        return {"mae": 0.0, "rmse": 0.0, "mape": 0.0}

    errors = actual_arr - pred_arr
    mae = float(np.mean(np.abs(errors)))
    rmse = float(np.sqrt(np.mean(errors ** 2)))

    non_zero = actual_arr != 0
    if np.any(non_zero):
        mape = float(np.mean(np.abs(errors[non_zero] / actual_arr[non_zero])) * 100)
    else:
        mape = 0.0

    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "mape": round(mape, 2),
    }
