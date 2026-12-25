"""Conversational AI Business Assistant engine with strict analytical computation before explanation."""

from typing import Any, Dict, List, Optional

import pandas as pd

from app.ai.insight_generator import generate_insights
from app.ai.llm_client import generate_chat_completion, is_llm_configured
from app.ai.prompt_templates import build_chatbot_prompt
from app.ai.recommendation_engine import generate_recommendations
from app.analytics.anomalies import detect_anomalies
from app.analytics.business_metrics import compute_business_overview
from app.analytics.correlations import compute_correlations
from app.analytics.preprocessing import compute_quality_summary, detect_column_mapping, detect_column_types
from app.analytics.statistics import compute_descriptive_statistics
from app.analytics.trends import compute_trends
from app.forecasting.forecast_engine import run_forecast


def _select_analytical_facts(
    question: str,
    df: pd.DataFrame,
    dataset_name: str,
    col_types: Dict[str, str],
    mapping: Dict[str, Optional[str]],
    date_range: str = "all",
) -> tuple[Dict[str, Any], str]:
    """Classify user intent, invoke corresponding analytics functions, and produce deterministic fallback answer."""
    q = question.lower().strip()

    overview = compute_business_overview(df, col_types, mapping, date_range=date_range)
    kpis = {k["key"]: k for k in overview["kpis"]}
    charts = overview["charts"]

    facts: Dict[str, Any] = {
        "dataset": dataset_name,
        "rows": int(len(df)),
        "kpis": {k["label"]: {"value": k["value"], "change_pct": k["percentage_change"]} for k in overview["kpis"]},
    }

    # Intent routing
    if any(w in q for w in ("predict", "forecast", "next month", "future", "projection")):
        metric = "sales" if "sales" in q else "orders" if "order" in q else "revenue"
        fc = run_forecast(df, metric=metric, horizon_days=30, column_types=col_types, column_mapping=mapping)
        facts["forecast"] = {
            "feasible": fc.get("feasible"),
            "metric": fc.get("metric"),
            "method": fc.get("method"),
            "summary": fc.get("summary"),
            "evaluation": fc.get("evaluation"),
            "reason": fc.get("reason"),
        }
        if fc.get("feasible"):
            s = fc["summary"]
            fallback = (
                f"Based on {fc['observations']} historical observations using {fc['method'].replace('_', ' ').title()}, "
                f"projected {metric} over the next 30 days totals {s['projected_total']:,.2f} "
                f"(averaging {s['projected_period_average']:,.2f} per {fc['frequency']} period, "
                f"{s['expected_change_pct']:+.1f}% vs. recent baseline of {s['recent_period_average']:,.2f})."
            )
        else:
            fallback = fc.get("reason", "Insufficient chronological data to generate a reliable forecast.")
        return facts, fallback

    if any(w in q for w in ("recommend", "action", "should i take", "improve", "what to do", "attention")):
        recs = generate_recommendations(df, dataset_name, col_types, mapping)
        facts["recommendations"] = recs[:4]
        top_lines = [f"- **{r['title']}** ({r['priority']} priority): {r['suggested_action']}" for r in recs[:3]]
        fallback = "Recommended actions grounded in your dataset:\n" + "\n".join(top_lines)
        return facts, fallback

    if any(w in q for w in ("product", "sku", "item")) and any(w in q for w in ("top", "best", "highest", "most", "worst", "low")):
        prods = charts.get("product_performance", [])
        facts["product_performance"] = prods[:5]
        if prods:
            best = prods[0]
            fallback = (
                f"Your top-performing product is **{best['product']}** with {best['revenue']:,.2f} in revenue "
                f"across {best['orders']:,} orders (average {best['avg_value']:,.2f} per order)."
            )
            if len(prods) > 1:
                runner = prods[1]
                fallback += f" Runner-up is **{runner['product']}** at {runner['revenue']:,.2f}."
        else:
            fallback = "No product column was detected in this dataset. You can update column mappings in Dataset Management."
        return facts, fallback

    if any(w in q for w in ("category", "segment", "department")):
        cats = charts.get("sales_by_category", [])
        facts["sales_by_category"] = cats[:6]
        if cats:
            best = cats[0]
            fallback = (
                f"Your leading category is **{best['name']}**, generating {best['value']:,.2f} "
                f"({best['share_pct']}% of total) across {best['orders']:,} orders."
            )
            if len(cats) > 1:
                lowest = cats[-1]
                fallback += f" The lowest-contributing category shown is **{lowest['name']}** ({lowest['share_pct']}%)."
        else:
            fallback = "No category column is currently mapped for this dataset."
        return facts, fallback

    if any(w in q for w in ("why", "decline", "drop", "decrease", "spike", "anomal", "unusual")):
        trends = compute_trends(df, col_types, mapping)
        anomalies = detect_anomalies(df, col_types, mapping)
        facts["trends_summary"] = {
            "direction": trends.get("direction"),
            "overall_growth_pct": trends.get("overall_growth_pct"),
            "recent_periods": trends.get("series", [])[-5:],
        }
        facts["anomalies"] = anomalies
        rev_chg = kpis["total_revenue"].get("percentage_change")
        drops = [a for a in anomalies.get("time_series_anomalies", []) if a["kind"] == "drop"]
        if drops:
            d = drops[0]
            fallback = (
                f"A notable drop occurred on {d['date']} ({d['metric']} = {d['value']:,.2f} vs. average {d['expected_mean']:,.2f}). "
                f"Overall period revenue shift is {rev_chg if rev_chg is not None else 0:+.1f}%."
            )
        elif rev_chg is not None and rev_chg < 0:
            fallback = (
                f"Revenue shifted by {rev_chg:.1f}% across the compared periods. "
                f"Check lower-performing categories or order volume changes in Analytics -> Trends."
            )
        else:
            fallback = (
                f"No severe negative drops were flagged. Overall trend direction is {trends.get('direction', 'stable')} "
                f"with {anomalies.get('total_anomalies', 0)} statistical outlier(s) detected."
            )
        return facts, fallback

    if any(w in q for w in ("trend", "compare", "month", "growth", "season")):
        trends = compute_trends(df, col_types, mapping)
        facts["trends"] = {
            "granularity": trends.get("granularity"),
            "direction": trends.get("direction"),
            "overall_growth_pct": trends.get("overall_growth_pct"),
            "latest_periods": trends.get("series", [])[-6:],
            "day_of_week": trends.get("day_of_week_pattern", []),
        }
        series = trends.get("series", [])
        if len(series) >= 2:
            last_p, prev_p = series[-1], series[-2]
            fallback = (
                f"Latest {trends['granularity']} period ({last_p['period']}) recorded {last_p['value']:,.2f} "
                f"compared to {prev_p['period']} ({prev_p['value']:,.2f}), a {last_p['growth_rate']:+.1f}% change. "
                f"Overall trend direction is **{trends['direction']}**."
            )
        else:
            fallback = "Not enough chronological periods are present to compare multi-period trends."
        return facts, fallback

    if any(w in q for w in ("quality", "missing", "duplicate", "clean")):
        quality = compute_quality_summary(df, col_types)
        facts["quality"] = quality
        fallback = (
            f"Data quality score is **{quality['quality_score']}/100** across {quality['total_rows']:,} rows and "
            f"{quality['total_columns']} columns, with {quality['missing_values_total']:,} missing values and "
            f"{quality['duplicate_rows']:,} duplicate rows."
        )
        return facts, fallback

    if any(w in q for w in ("correlat", "relationship", "stat")):
        corr = compute_correlations(df, col_types)
        stats = compute_descriptive_statistics(df, col_types)
        facts["correlations"] = corr.get("strong_relationships", [])[:5]
        facts["numeric_summary"] = [
            {"column": s["column"], "mean": s["mean"], "median": s["median"], "min": s["min"], "max": s["max"]}
            for s in stats.get("numeric_summary", [])[:5]
        ]
        rels = corr.get("strong_relationships", [])
        if rels:
            r = rels[0]
            fallback = (
                f"Strongest numeric relationship is between **{r['feature_a']}** and **{r['feature_b']}** "
                f"(Pearson r = {r['correlation']:.2f}, {r['strength']} {r['direction']})."
            )
        else:
            fallback = "Computed descriptive statistics across your numeric columns, though fewer than two varying numeric columns exist for correlation."
        return facts, fallback

    # Default: Executive performance summary / Revenue question
    insights = generate_insights(df, dataset_name, col_types, mapping)
    facts["top_categories"] = charts.get("sales_by_category", [])[:3]
    facts["top_products"] = charts.get("product_performance", [])[:3]
    facts["key_insights"] = [i["title"] for i in insights[:3]]

    rev = kpis["total_revenue"]["value"]
    orders = kpis["total_orders"]["value"]
    aov = kpis["average_order_value"]["value"]
    customers = kpis["total_customers"]["value"]
    top_cat = charts["sales_by_category"][0]["name"] if charts.get("sales_by_category") else "N/A"
    top_prod = charts["product_performance"][0]["product"] if charts.get("product_performance") else "N/A"

    fallback = (
        f"Here is the summary for **{dataset_name}** ({len(df):,} records): "
        f"Total Revenue is **{rev:,.2f}** across **{int(orders):,}** orders "
        f"(AOV: **{aov:,.2f}**, Unique Customers: **{int(customers):,}**). "
        f"Top category is **{top_cat}** and leading product is **{top_prod}**."
    )
    return facts, fallback


def answer_business_question(
    df: pd.DataFrame,
    dataset_name: str,
    question: str,
    history: List[Dict[str, str]],
    column_types: Optional[Dict[str, str]] = None,
    column_mapping: Optional[Dict[str, Optional[str]]] = None,
    date_range: str = "all",
) -> Dict[str, Any]:
    """Execute the full conversational BI pipeline: compute exact facts -> LLM explanation or deterministic fallback."""
    if df.empty:
        return {
            "answer": f"The dataset '{dataset_name}' is empty. Please upload records before asking analytical questions.",
            "mode": "analytical_engine",
            "metrics_used": {},
            "suggested_followups": ["Upload a new CSV/Excel dataset", "Load the synthetic demo dataset"],
        }

    col_types = column_types or detect_column_types(df)
    mapping = column_mapping or detect_column_mapping(df, col_types)

    facts, fallback_answer = _select_analytical_facts(
        question=question,
        df=df,
        dataset_name=dataset_name,
        col_types=col_types,
        mapping=mapping,
        date_range=date_range,
    )

    mode = "analytical_engine"
    final_answer = fallback_answer

    if is_llm_configured():
        prompt_msgs = build_chatbot_prompt(dataset_name, question, facts, history)
        llm_reply = generate_chat_completion(prompt_msgs)
        if llm_reply:
            final_answer = llm_reply
            mode = "llm"

    followups = [
        "Which product has the highest sales?",
        "What is my best-performing category?",
        "Predict next month's revenue",
        "What actions should I take?",
    ]
    return {
        "answer": final_answer,
        "mode": mode,
        "metrics_used": facts.get("kpis", {}),
        "suggested_followups": [f for f in followups if f.lower() not in question.lower()][:3],
    }
