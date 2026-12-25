"""Dynamic business KPI, chart series, and diagnostic analytics calculations."""

from datetime import timedelta
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

from app.analytics.preprocessing import coerce_dataframe_types, detect_column_mapping, detect_column_types


def _filter_by_date_range(
    df: pd.DataFrame,
    date_col: Optional[str],
    date_range: str = "all",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Tuple[pd.DataFrame, Optional[pd.DataFrame], str]:
    """
    Slice dataframe into current period and comparable previous period.
    Returns (current_df, previous_df, period_label).
    """
    if not date_col or date_col not in df.columns:
        return df, None, "All Records"

    valid = df[df[date_col].notna()].copy()
    if valid.empty:
        return df, None, "All Records"

    max_dt = valid[date_col].max()
    min_dt = valid[date_col].min()

    days_map = {"7d": 7, "30d": 30, "90d": 90, "12m": 365}

    if date_range == "custom" and start_date and end_date:
        try:
            s_dt = pd.to_datetime(start_date)
            e_dt = pd.to_datetime(end_date)
            cur = valid[(valid[date_col] >= s_dt) & (valid[date_col] <= e_dt)]
            span = max(1, (e_dt - s_dt).days + 1)
            prev_end = s_dt - timedelta(days=1)
            prev_start = prev_end - timedelta(days=span - 1)
            prev = valid[(valid[date_col] >= prev_start) & (valid[date_col] <= prev_end)]
            return cur, prev, f"{s_dt.strftime('%Y-%m-%d')} to {e_dt.strftime('%Y-%m-%d')}"
        except Exception:
            return valid, None, "All Records"

    if date_range in days_map:
        days = days_map[date_range]
        cutoff = max_dt - timedelta(days=days - 1)
        cur = valid[valid[date_col] >= cutoff]
        prev_end = cutoff - timedelta(days=1)
        prev_start = prev_end - timedelta(days=days - 1)
        prev = valid[(valid[date_col] >= prev_start) & (valid[date_col] <= prev_end)]
        return cur, prev, f"Last {days} days"

    # For "all", split dataset in half chronologically for previous-period comparison
    total_span = (max_dt - min_dt).days
    if total_span >= 2:
        midpoint = min_dt + timedelta(days=total_span // 2)
        cur_half = valid[valid[date_col] > midpoint]
        prev_half = valid[valid[date_col] <= midpoint]
        return valid, prev_half if not prev_half.empty else None, "All Time (2nd half vs 1st half trend)"

    return valid, None, "All Records"


def _compute_period_kpis(
    df: pd.DataFrame,
    mapping: Dict[str, Optional[str]],
) -> Dict[str, float]:
    """Calculate core business KPIs for a given DataFrame slice."""
    if df.empty:
        return {
            "total_revenue": 0.0,
            "total_sales": 0.0,
            "total_orders": 0.0,
            "total_customers": 0.0,
            "average_order_value": 0.0,
        }

    rev_col = mapping.get("revenue")
    sales_col = mapping.get("sales")
    qty_col = mapping.get("quantity")
    unit_price_col = mapping.get("unit_price")
    order_col = mapping.get("order_id")
    cust_col = mapping.get("customer_id")

    if rev_col and rev_col in df.columns:
        total_revenue = float(df[rev_col].fillna(0).sum())
    elif qty_col and unit_price_col and qty_col in df.columns and unit_price_col in df.columns:
        total_revenue = float((df[qty_col].fillna(0) * df[unit_price_col].fillna(0)).sum())
    else:
        total_revenue = 0.0

    if qty_col and qty_col in df.columns:
        total_sales = float(df[qty_col].fillna(0).sum())
    elif sales_col and sales_col in df.columns:
        total_sales = float(df[sales_col].fillna(0).sum())
    else:
        total_sales = float(len(df))

    if order_col and order_col in df.columns:
        total_orders = float(df[order_col].dropna().nunique())
    else:
        total_orders = float(len(df))

    if cust_col and cust_col in df.columns:
        total_customers = float(df[cust_col].dropna().nunique())
    else:
        total_customers = 0.0

    aov = total_revenue / total_orders if total_orders > 0 else 0.0

    return {
        "total_revenue": round(total_revenue, 2),
        "total_sales": round(total_sales, 2),
        "total_orders": round(total_orders, 2),
        "total_customers": round(total_customers, 2),
        "average_order_value": round(aov, 2),
    }


def _pct_change(current: float, previous: Optional[float]) -> Optional[float]:
    if previous is None or previous == 0:
        return None
    return round(((current - previous) / abs(previous)) * 100, 2)


def compute_business_overview(
    df: pd.DataFrame,
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
    date_range: str = "all",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    """Compute complete dashboard KPIs, time series, category breakdowns, product rankings, and activity heatmap."""
    col_types = column_types or detect_column_types(df)
    coerced = coerce_dataframe_types(df, col_types)
    mapping = column_mapping or detect_column_mapping(coerced, col_types)

    date_col = mapping.get("date")
    rev_col = mapping.get("revenue") or mapping.get("sales")
    qty_col = mapping.get("quantity")
    cat_col = mapping.get("category")
    prod_col = mapping.get("product")
    cust_col = mapping.get("customer_id")
    order_col = mapping.get("order_id")
    region_col = mapping.get("region")

    # Derive revenue series if only quantity & unit_price exist
    if not rev_col and qty_col and mapping.get("unit_price"):
        coerced["_derived_revenue"] = coerced[qty_col].fillna(0) * coerced[mapping["unit_price"]].fillna(0)
        rev_col = "_derived_revenue"
        mapping = {**mapping, "revenue": rev_col}

    cur_df, prev_df, period_label = _filter_by_date_range(coerced, date_col, date_range, start_date, end_date)
    cur_kpis = _compute_period_kpis(cur_df, mapping)

    # For "all", compare second half vs first half for growth badge, while displaying full-dataset totals
    if date_range == "all" and date_col and date_col in cur_df.columns and not cur_df[date_col].dropna().empty:
        valid_dates = cur_df[cur_df[date_col].notna()].sort_values(date_col)
        mid = len(valid_dates) // 2
        if mid > 0:
            first_half = _compute_period_kpis(valid_dates.iloc[:mid], mapping)
            second_half = _compute_period_kpis(valid_dates.iloc[mid:], mapping)
            prev_for_pct = first_half
            comp_for_pct = second_half
        else:
            prev_for_pct = None
            comp_for_pct = cur_kpis
    else:
        prev_for_pct = _compute_period_kpis(prev_df, mapping) if prev_df is not None and not prev_df.empty else None
        comp_for_pct = cur_kpis

    rev_change = _pct_change(comp_for_pct["total_revenue"], prev_for_pct["total_revenue"] if prev_for_pct else None)
    sales_change = _pct_change(comp_for_pct["total_sales"], prev_for_pct["total_sales"] if prev_for_pct else None)
    orders_change = _pct_change(comp_for_pct["total_orders"], prev_for_pct["total_orders"] if prev_for_pct else None)
    cust_change = _pct_change(comp_for_pct["total_customers"], prev_for_pct["total_customers"] if prev_for_pct else None)
    aov_change = _pct_change(comp_for_pct["average_order_value"], prev_for_pct["average_order_value"] if prev_for_pct else None)

    business_growth = rev_change if rev_change is not None else (sales_change if sales_change is not None else 0.0)

    def _trend(pct: Optional[float]) -> str:
        if pct is None or pct == 0:
            return "neutral"
        return "up" if pct > 0 else "down"

    kpis = [
        {
            "key": "total_revenue",
            "label": "Total Revenue",
            "value": cur_kpis["total_revenue"],
            "previous_value": prev_for_pct["total_revenue"] if prev_for_pct else None,
            "percentage_change": rev_change,
            "trend": _trend(rev_change),
            "format": "currency",
            "explanation": f"Sum of {rev_col or 'revenue'} across selected period",
        },
        {
            "key": "total_sales",
            "label": "Total Sales",
            "value": cur_kpis["total_sales"],
            "previous_value": prev_for_pct["total_sales"] if prev_for_pct else None,
            "percentage_change": sales_change,
            "trend": _trend(sales_change),
            "format": "number",
            "explanation": f"Total units/volume from {qty_col or mapping.get('sales') or 'records'}",
        },
        {
            "key": "total_orders",
            "label": "Total Orders",
            "value": cur_kpis["total_orders"],
            "previous_value": prev_for_pct["total_orders"] if prev_for_pct else None,
            "percentage_change": orders_change,
            "trend": _trend(orders_change),
            "format": "number",
            "explanation": f"Unique orders via {order_col or 'row count'}",
        },
        {
            "key": "total_customers",
            "label": "Total Customers",
            "value": cur_kpis["total_customers"],
            "previous_value": prev_for_pct["total_customers"] if prev_for_pct else None,
            "percentage_change": cust_change,
            "trend": _trend(cust_change),
            "format": "number",
            "explanation": f"Unique customers via {cust_col}" if cust_col else "No customer column mapped",
        },
        {
            "key": "average_order_value",
            "label": "Average Order Value",
            "value": cur_kpis["average_order_value"],
            "previous_value": prev_for_pct["average_order_value"] if prev_for_pct else None,
            "percentage_change": aov_change,
            "trend": _trend(aov_change),
            "format": "currency",
            "explanation": "Total revenue divided by total orders",
        },
        {
            "key": "business_growth",
            "label": "Business Growth",
            "value": business_growth,
            "previous_value": 0.0,
            "percentage_change": business_growth,
            "trend": _trend(business_growth),
            "format": "percent",
            "explanation": "Period-over-period revenue momentum",
        },
    ]

    # 1. Revenue & Orders & Customer Growth Over Time
    revenue_over_time: List[Dict[str, Any]] = []
    customer_growth: List[Dict[str, Any]] = []
    order_distribution: List[Dict[str, Any]] = []
    activity_heatmap: List[Dict[str, Any]] = []

    if date_col and date_col in cur_df.columns and not cur_df[date_col].dropna().empty:
        ts = cur_df[cur_df[date_col].notna()].copy()
        span = (ts[date_col].max() - ts[date_col].min()).days
        freq = "D" if span <= 60 else "W" if span <= 180 else "ME"
        fmt = "%Y-%m-%d" if freq in ("D", "W") else "%Y-%m"

        ts["_period"] = ts[date_col].dt.to_period(freq[0]).dt.to_timestamp()
        agg_dict: Dict[str, Any] = {}
        if rev_col and rev_col in ts.columns:
            agg_dict["revenue"] = (rev_col, "sum")
        if qty_col and qty_col in ts.columns:
            agg_dict["sales"] = (qty_col, "sum")
        if order_col and order_col in ts.columns:
            agg_dict["orders"] = (order_col, "nunique")
        else:
            agg_dict["orders"] = (date_col, "count")
        if cust_col and cust_col in ts.columns:
            agg_dict["customers"] = (cust_col, "nunique")

        grouped = ts.groupby("_period").agg(**agg_dict).sort_index()
        for idx, r in grouped.iterrows():
            p_label = idx.strftime(fmt)
            revenue_over_time.append(
                {
                    "period": p_label,
                    "revenue": round(float(r.get("revenue", 0.0)), 2),
                    "sales": round(float(r.get("sales", r.get("orders", 0.0))), 2),
                    "orders": int(r.get("orders", 0)),
                }
            )
            customer_growth.append(
                {
                    "period": p_label,
                    "customers": int(r.get("customers", r.get("orders", 0))),
                    "orders": int(r.get("orders", 0)),
                }
            )

        # Activity Heatmap: Day of week x Month/Week bucket
        ts["day_name"] = ts[date_col].dt.day_name().str[:3]
        ts["month_label"] = ts[date_col].dt.strftime("%b %y") if span > 45 else ts[date_col].dt.strftime("W%W")
        heat_metric = rev_col if rev_col and rev_col in ts.columns else None
        if heat_metric:
            piv = ts.pivot_table(index="day_name", columns="month_label", values=heat_metric, aggfunc="sum", fill_value=0)
        else:
            piv = ts.pivot_table(index="day_name", columns="month_label", values=date_col, aggfunc="count", fill_value=0)

        day_order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        piv = piv.reindex([d for d in day_order if d in piv.index])
        cols_limited = list(piv.columns)[-8:]
        for day_name in piv.index:
            for col_name in cols_limited:
                activity_heatmap.append(
                    {
                        "day": str(day_name),
                        "bucket": str(col_name),
                        "value": round(float(piv.loc[day_name, col_name]), 2),
                    }
                )

    # Order value distribution (bins)
    if rev_col and rev_col in cur_df.columns:
        rev_series = cur_df[rev_col].dropna()
        if len(rev_series) >= 5:
            counts, edges = np.histogram(rev_series, bins=6)
            order_distribution = [
                {
                    "range": f"{round(float(edges[i]), 0):.0f}-{round(float(edges[i + 1]), 0):.0f}",
                    "count": int(counts[i]),
                }
                for i in range(len(counts))
            ]

    # 2. Sales by Category
    sales_by_category: List[Dict[str, Any]] = []
    if cat_col and cat_col in cur_df.columns:
        val_col = rev_col or qty_col
        if val_col and val_col in cur_df.columns:
            cat_grp = cur_df.groupby(cat_col)[val_col].agg(["sum", "count"]).sort_values("sum", ascending=False).head(10)
            total_cat_val = float(cat_grp["sum"].sum()) or 1.0
            sales_by_category = [
                {
                    "name": str(idx),
                    "value": round(float(r["sum"]), 2),
                    "orders": int(r["count"]),
                    "share_pct": round((float(r["sum"]) / total_cat_val) * 100, 1),
                }
                for idx, r in cat_grp.iterrows()
            ]
        else:
            vc = cur_df[cat_col].value_counts().head(10)
            total_cnt = int(vc.sum()) or 1
            sales_by_category = [
                {
                    "name": str(idx),
                    "value": int(cnt),
                    "orders": int(cnt),
                    "share_pct": round((int(cnt) / total_cnt) * 100, 1),
                }
                for idx, cnt in vc.items()
            ]

    # 3. Product Performance
    product_performance: List[Dict[str, Any]] = []
    if prod_col and prod_col in cur_df.columns:
        val_col = rev_col or qty_col
        if val_col and val_col in cur_df.columns:
            p_agg = cur_df.groupby(prod_col)[val_col].agg(["sum", "count", "mean"]).sort_values("sum", ascending=False).head(10)
            product_performance = [
                {
                    "product": str(idx),
                    "revenue": round(float(r["sum"]), 2),
                    "orders": int(r["count"]),
                    "avg_value": round(float(r["mean"]), 2),
                }
                for idx, r in p_agg.iterrows()
            ]

    # 4. Regional Performance (if region mapped)
    regional_performance: List[Dict[str, Any]] = []
    if region_col and region_col in cur_df.columns:
        val_col = rev_col or qty_col
        if val_col and val_col in cur_df.columns:
            r_agg = cur_df.groupby(region_col)[val_col].agg(["sum", "count"]).sort_values("sum", ascending=False).head(8)
            regional_performance = [
                {"region": str(idx), "revenue": round(float(r["sum"]), 2), "orders": int(r["count"])}
                for idx, r in r_agg.iterrows()
            ]

    return {
        "period_label": period_label,
        "date_range": date_range,
        "filtered_rows": int(len(cur_df)),
        "column_mapping": mapping,
        "kpis": kpis,
        "charts": {
            "revenue_over_time": revenue_over_time,
            "sales_by_category": sales_by_category,
            "product_performance": product_performance,
            "customer_growth": customer_growth,
            "order_distribution": order_distribution,
            "activity_heatmap": activity_heatmap,
            "regional_performance": regional_performance,
        },
    }
