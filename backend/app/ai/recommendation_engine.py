"""Actionable AI business recommendation generator grounded in analytics."""

from typing import Any, Dict, List, Optional

import pandas as pd

from app.analytics.anomalies import detect_anomalies
from app.analytics.business_metrics import compute_business_overview
from app.analytics.preprocessing import compute_quality_summary, detect_column_mapping, detect_column_types
from app.analytics.trends import compute_trends


def generate_recommendations(
    df: pd.DataFrame,
    dataset_name: str,
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
) -> List[Dict[str, Any]]:
    """Generate actionable recommendations based on observed business metrics and anomalies."""
    if df.empty:
        return [
            {
                "title": "Upload Complete Transaction Records",
                "description": f"'{dataset_name}' currently has no rows to evaluate.",
                "category": "Data Readiness",
                "priority": "High",
                "expected_impact": "Enables full KPI, trend, and forecast generation",
                "evidence": "0 rows in dataset",
                "suggested_action": "Upload a populated CSV or Excel file with at least 10 records.",
                "status": "Pending",
            }
        ]

    col_types = column_types or detect_column_types(df)
    mapping = column_mapping or detect_column_mapping(df, col_types)
    overview = compute_business_overview(df, col_types, mapping, date_range="all")
    trends = compute_trends(df, col_types, mapping)
    anomalies = detect_anomalies(df, col_types, mapping)
    quality = compute_quality_summary(df, col_types)

    recs: List[Dict[str, Any]] = []
    kpi_map = {k["key"]: k for k in overview["kpis"]}

    # 1. Restocking / Inventory alert
    low_stock = anomalies.get("low_stock_items", [])
    if low_stock:
        items_str = ", ".join(f"{x['product']} ({x['stock_level']})" for x in low_stock[:3])
        recs.append(
            {
                "title": "Replenish Low-Stock Products",
                "description": f"Inventory levels for {items_str} are below the 15th-percentile threshold ({low_stock[0]['threshold']}).",
                "category": "Inventory Management",
                "priority": "High",
                "expected_impact": "Prevent stockouts and protect near-term order fulfillment",
                "evidence": f"{len(low_stock)} item(s) flagged at or below {low_stock[0]['threshold']} units",
                "suggested_action": "Review supplier lead times and trigger purchase orders for the flagged SKUs.",
                "status": "Pending",
            }
        )

    # 2. Revenue decline investigation
    rev_kpi = kpi_map.get("total_revenue", {})
    if rev_kpi.get("percentage_change") is not None and rev_kpi["percentage_change"] < -3:
        recs.append(
            {
                "title": "Investigate Recent Revenue Decline",
                "description": f"Revenue declined by {rev_kpi['percentage_change']:.1f}% in the second half of the observed timeframe.",
                "category": "Revenue Optimization",
                "priority": "High",
                "expected_impact": "Identify root causes across pricing, order volume, or channel mix",
                "evidence": f"Period-over-period revenue change: {rev_kpi['percentage_change']:.1f}%",
                "suggested_action": "Segment recent orders by category and region to isolate where conversion or average order value dropped.",
                "status": "Pending",
            }
        )

    # 3. High-performing product scaling
    products = overview["charts"].get("product_performance", [])
    if len(products) >= 2:
        top_p = products[0]
        recs.append(
            {
                "title": f"Scale Inventory & Promotion for {top_p['product']}",
                "description": f"'{top_p['product']}' leads product revenue at {top_p['revenue']:,.2f} across {top_p['orders']:,} orders.",
                "category": "Merchandising & Growth",
                "priority": "Medium",
                "expected_impact": "Capture compounding demand from proven high-converting items",
                "evidence": f"Top product average order value: {top_p['avg_value']:,.2f}",
                "suggested_action": "Feature this product in bundle offers or homepage placements and verify safety stock levels.",
                "status": "Pending",
            }
        )

    # 4. Low-performing category boost
    categories = overview["charts"].get("sales_by_category", [])
    if len(categories) >= 3:
        weak_cat = categories[-1]
        top_cat = categories[0]
        if weak_cat["share_pct"] < 15:
            recs.append(
                {
                    "title": f"Re-evaluate Strategy for '{weak_cat['name']}' Category",
                    "description": f"'{weak_cat['name']}' contributes {weak_cat['share_pct']}% of total output compared to '{top_cat['name']}' at {top_cat['share_pct']}%.",
                    "category": "Category Strategy",
                    "priority": "Medium",
                    "expected_impact": "Improve overall category margin and reduce slow-moving catalog drag",
                    "evidence": f"{weak_cat['name']}: {weak_cat['value']:,.2f} ({weak_cat['orders']} orders)",
                    "suggested_action": "Audit pricing, product positioning, or targeted promotions for this segment.",
                    "status": "Pending",
                }
            )

    # 5. Customer retention / AOV improvement
    cust_kpi = kpi_map.get("total_customers", {})
    ord_kpi = kpi_map.get("total_orders", {})
    aov_kpi = kpi_map.get("average_order_value", {})
    if cust_kpi.get("value", 0) > 0 and ord_kpi.get("value", 0) > 0:
        orders_per_customer = ord_kpi["value"] / max(1.0, cust_kpi["value"])
        if orders_per_customer < 1.5:
            recs.append(
                {
                    "title": "Launch Repeat-Purchase Retention Campaign",
                    "description": f"Average order frequency is {orders_per_customer:.2f} orders per customer with an AOV of {aov_kpi.get('value', 0):,.2f}.",
                    "category": "Customer Retention",
                    "priority": "High",
                    "expected_impact": "Lift customer lifetime value through second-order conversion",
                    "evidence": f"{int(ord_kpi['value']):,} orders across {int(cust_kpi['value']):,} unique customers",
                    "suggested_action": "Send post-purchase follow-up offers 14–21 days after initial checkout.",
                    "status": "Pending",
                }
            )
        else:
            recs.append(
                {
                    "title": "Increase Average Order Value via Tiered Bundles",
                    "description": f"Repeat purchase rate is healthy ({orders_per_customer:.2f} orders/customer). Focus on expanding basket size above {aov_kpi.get('value', 0):,.2f}.",
                    "category": "Revenue Optimization",
                    "priority": "Medium",
                    "expected_impact": "Raise revenue per transaction without increasing acquisition spend",
                    "evidence": f"Current AOV: {aov_kpi.get('value', 0):,.2f}",
                    "suggested_action": "Introduce threshold incentives (e.g., 15% above current AOV) or cross-sell bundles.",
                    "status": "Pending",
                }
            )

    # 6. Peak-day scheduling optimization
    if trends.get("available") and trends.get("day_of_week_pattern"):
        dow = trends["day_of_week_pattern"]
        best_day = max(dow, key=lambda d: d["total"])
        recs.append(
            {
                "title": f"Align Campaign Launches with {best_day['day']} Peak Demand",
                "description": f"{best_day['day']} generates the highest {trends['metric_column']} ({best_day['total']:,.2f}).",
                "category": "Operations & Marketing",
                "priority": "Low",
                "expected_impact": "Maximize campaign engagement during peak buying windows",
                "evidence": f"{best_day['day']} accounts for {best_day['orders']} transactions",
                "suggested_action": f"Schedule promotional emails and inventory readiness checks ahead of {best_day['day']}.",
                "status": "Pending",
            }
        )

    # 7. Data hygiene recommendation
    if quality["missing_values_total"] > 0 or quality["duplicate_rows"] > 0:
        recs.append(
            {
                "title": "Run Guided Data Preprocessing",
                "description": f"Dataset has {quality['missing_values_total']} missing cells and {quality['duplicate_rows']} duplicate rows (Quality Score: {quality['quality_score']}/100).",
                "category": "Data Hygiene",
                "priority": "Medium" if quality["quality_score"] < 85 else "Low",
                "expected_impact": "Improve forecast precision and eliminate double-counting in KPIs",
                "evidence": f"Quality Score: {quality['quality_score']}/100",
                "suggested_action": "Open Data Cleaning Panel to remove duplicates and impute missing fields into a clean copy.",
                "status": "Pending",
            }
        )

    return recs
