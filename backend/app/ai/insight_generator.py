"""AI-powered business insight generator grounded strictly in computed dataset metrics."""

from datetime import datetime, timezone
import json
from typing import Any, Dict, List, Optional

import pandas as pd

from app.ai.llm_client import generate_chat_completion, is_llm_configured
from app.ai.prompt_templates import build_insight_polish_prompt
from app.analytics.anomalies import detect_anomalies
from app.analytics.business_metrics import compute_business_overview
from app.analytics.correlations import compute_correlations
from app.analytics.preprocessing import compute_quality_summary, detect_column_mapping, detect_column_types
from app.analytics.trends import compute_trends


def generate_insights(
    df: pd.DataFrame,
    dataset_name: str,
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
) -> List[Dict[str, Any]]:
    """Analyze actual business metrics and generate grounded, categorized insights."""
    if df.empty:
        return [
            {
                "title": "Empty Dataset Detected",
                "description": f"The dataset '{dataset_name}' contains 0 rows. Upload populated records to generate business insights.",
                "type": "Warning",
                "priority": "High",
                "evidence": "0 rows detected",
                "related_metric": "Data Quality",
            }
        ]

    col_types = column_types or detect_column_types(df)
    mapping = column_mapping or detect_column_mapping(df, col_types)
    overview = compute_business_overview(df, col_types, mapping, date_range="all")
    trends = compute_trends(df, col_types, mapping)
    anomalies = detect_anomalies(df, col_types, mapping)
    correlations = compute_correlations(df, col_types)
    quality = compute_quality_summary(df, col_types)

    insights: List[Dict[str, Any]] = []
    kpi_map = {k["key"]: k for k in overview["kpis"]}

    # 1. Revenue momentum insight
    rev_kpi = kpi_map.get("total_revenue", {})
    rev_val = rev_kpi.get("value", 0)
    rev_pct = rev_kpi.get("percentage_change")
    if rev_val > 0:
        if rev_pct is not None:
            if rev_pct >= 5:
                insights.append(
                    {
                        "title": "Strong Revenue Expansion",
                        "description": f"Revenue grew by {rev_pct:+.1f}% between the earlier and recent halves of the dataset, reaching {rev_val:,.2f} total across {overview['filtered_rows']:,} records.",
                        "type": "Positive",
                        "priority": "High",
                        "evidence": f"Total Revenue: {rev_val:,.2f} | Period growth: {rev_pct:+.1f}%",
                        "related_metric": "Total Revenue",
                    }
                )
            elif rev_pct <= -5:
                insights.append(
                    {
                        "title": "Revenue Contraction Alert",
                        "description": f"Revenue declined by {rev_pct:.1f}% in the more recent half compared with the earlier period. Total cumulative revenue stands at {rev_val:,.2f}.",
                        "type": "Negative",
                        "priority": "High",
                        "evidence": f"Total Revenue: {rev_val:,.2f} | Period change: {rev_pct:.1f}%",
                        "related_metric": "Total Revenue",
                    }
                )
            else:
                insights.append(
                    {
                        "title": "Steady Revenue Trajectory",
                        "description": f"Revenue remained relatively stable ({rev_pct:+.1f}% period shift) with cumulative revenue of {rev_val:,.2f}.",
                        "type": "Trend",
                        "priority": "Medium",
                        "evidence": f"Total Revenue: {rev_val:,.2f} | Shift: {rev_pct:+.1f}%",
                        "related_metric": "Total Revenue",
                    }
                )

    # 2. Category concentration insight
    categories = overview["charts"].get("sales_by_category", [])
    if categories:
        top_cat = categories[0]
        if top_cat["share_pct"] >= 35:
            insights.append(
                {
                    "title": f"High Revenue Concentration in {top_cat['name']}",
                    "description": f"'{top_cat['name']}' accounts for {top_cat['share_pct']}% of measured output ({top_cat['value']:,.2f} across {top_cat['orders']:,} orders), making it the primary performance driver.",
                    "type": "Opportunity" if top_cat["share_pct"] < 65 else "Warning",
                    "priority": "High",
                    "evidence": f"Category '{top_cat['name']}': {top_cat['share_pct']}% share ({top_cat['value']:,.2f})",
                    "related_metric": "Category Revenue",
                }
            )
        if len(categories) >= 3:
            bottom_cat = categories[-1]
            insights.append(
                {
                    "title": f"Underperforming Segment: {bottom_cat['name']}",
                    "description": f"'{bottom_cat['name']}' contributes only {bottom_cat['share_pct']}% ({bottom_cat['value']:,.2f}) compared with top category '{top_cat['name']}' ({top_cat['share_pct']}%).",
                    "type": "Opportunity",
                    "priority": "Medium",
                    "evidence": f"Lowest ranked category share: {bottom_cat['share_pct']}%",
                    "related_metric": "Category Performance",
                }
            )

    # 3. Top product performance
    products = overview["charts"].get("product_performance", [])
    if products:
        top_prod = products[0]
        insights.append(
            {
                "title": f"Top Performing Product: {top_prod['product']}",
                "description": f"'{top_prod['product']}' generated {top_prod['revenue']:,.2f} across {top_prod['orders']:,} orders with an average transaction value of {top_prod['avg_value']:,.2f}.",
                "type": "Positive",
                "priority": "Medium",
                "evidence": f"Top product revenue: {top_prod['revenue']:,.2f} ({top_prod['orders']} orders)",
                "related_metric": "Product Performance",
            }
        )

    # 4. Trend & Seasonality insight
    if trends.get("available"):
        direction = trends.get("direction", "flat")
        dow = trends.get("day_of_week_pattern", [])
        if dow:
            best_day = max(dow, key=lambda d: d["total"])
            worst_day = min(dow, key=lambda d: d["total"])
            insights.append(
                {
                    "title": f"Peak Activity on {best_day['day']}s",
                    "description": f"Overall {trends['metric_column']} shows an {direction} {trends['granularity']} trend. {best_day['day']} records the highest volume ({best_day['total']:,.2f}), whereas {worst_day['day']} is lowest ({worst_day['total']:,.2f}).",
                    "type": "Trend",
                    "priority": "Medium",
                    "evidence": f"Best day: {best_day['day']} ({best_day['total']:,.2f}) vs {worst_day['day']} ({worst_day['total']:,.2f})",
                    "related_metric": trends["metric_column"],
                }
            )

    # 5. Anomaly & Inventory Alerts
    ts_anomalies = anomalies.get("time_series_anomalies", [])
    if ts_anomalies:
        extreme = max(ts_anomalies, key=lambda a: abs(a["z_score"]))
        insights.append(
            {
                "title": f"Unusual {extreme['kind'].title()} Detected on {extreme['date']}",
                "description": f"{extreme['metric']} reached {extreme['value']:,.2f} on {extreme['date']} (Z-score {extreme['z_score']:+.2f}), deviating significantly from the daily average of {extreme['expected_mean']:,.2f}.",
                "type": "Warning" if extreme["kind"] == "spike" else "Negative",
                "priority": "High",
                "evidence": f"Observed {extreme['value']:,.2f} vs mean {extreme['expected_mean']:,.2f}",
                "related_metric": extreme["metric"],
            }
        )

    low_stock = anomalies.get("low_stock_items", [])
    if low_stock:
        names = ", ".join(item["product"] for item in low_stock[:3])
        insights.append(
            {
                "title": "Potential Inventory Shortage Detected",
                "description": f"{len(low_stock)} item(s) including {names} are operating at or below the low-stock threshold ({low_stock[0]['threshold']}).",
                "type": "Warning",
                "priority": "High",
                "evidence": f"Lowest stock: {low_stock[0]['product']} ({low_stock[0]['stock_level']} units)",
                "related_metric": "Inventory",
            }
        )

    # 6. Correlation insight
    strong_rels = [r for r in correlations.get("strong_relationships", []) if abs(r["correlation"]) >= 0.5]
    if strong_rels:
        top_rel = strong_rels[0]
        insights.append(
            {
                "title": f"{top_rel['strength']} {top_rel['direction']} Correlation: {top_rel['feature_a']} & {top_rel['feature_b']}",
                "description": f"'{top_rel['feature_a']}' and '{top_rel['feature_b']}' exhibit a {top_rel['direction'].lower()} Pearson correlation of {top_rel['correlation']:.2f}.",
                "type": "Trend",
                "priority": "Low",
                "evidence": f"Pearson r = {top_rel['correlation']:.2f}",
                "related_metric": top_rel["feature_a"],
            }
        )

    # 7. Data Quality insight
    if quality["missing_values_total"] > 0 or quality["duplicate_rows"] > 0:
        insights.append(
            {
                "title": f"Data Quality Score: {quality['quality_score']}/100",
                "description": f"Detected {quality['missing_values_total']:,} missing values and {quality['duplicate_rows']:,} duplicate rows. Running preprocessing can improve analytical accuracy.",
                "type": "Warning" if quality["quality_score"] < 85 else "Opportunity",
                "priority": "Medium" if quality["quality_score"] < 85 else "Low",
                "evidence": f"Missing: {quality['missing_values_total']}, Duplicates: {quality['duplicate_rows']}",
                "related_metric": "Data Quality",
            }
        )

    # Optional LLM polish (preserves all computed numbers)
    if is_llm_configured() and insights:
        llm_resp = generate_chat_completion(build_insight_polish_prompt(insights, dataset_name))
        if llm_resp:
            try:
                parsed = json.loads(llm_resp)
                if isinstance(parsed, list):
                    for item in parsed:
                        idx = item.get("index")
                        desc = item.get("description")
                        if isinstance(idx, int) and 0 <= idx < len(insights) and isinstance(desc, str) and desc.strip():
                            insights[idx]["description"] = desc.strip()
            except Exception:
                pass

    now_iso = datetime.now(timezone.utc).isoformat()
    for item in insights:
        item.setdefault("timestamp", now_iso)
    return insights
