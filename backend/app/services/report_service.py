"""Report generation service producing PDF (ReportLab), CSV, and Excel (OpenPyXL) business reports."""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List
import uuid

from bson import ObjectId
from fastapi import HTTPException, status
import pandas as pd
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.analytics.business_metrics import compute_business_overview
from app.analytics.preprocessing import compute_quality_summary
from app.core.config import get_settings
from app.database.collections import get_reports_collection
from app.forecasting.forecast_engine import run_forecast
from app.services.ai_service import get_or_generate_insights, get_or_generate_recommendations
from app.services.dataset_service import get_dataset_doc_or_404, load_dataset_dataframe

REPORT_TITLES = {
    "business_performance": "Executive Business Performance Report",
    "sales": "Sales Performance & Volume Report",
    "revenue": "Revenue Analytics Report",
    "product_analysis": "Product Performance Report",
    "customer_analysis": "Customer Activity & Retention Report",
    "ai_insights": "AI Insights & Strategic Intelligence Report",
    "forecast": "Predictive Demand & Revenue Forecast Report",
}


def _user_reports_dir(user_id: str) -> Path:
    settings = get_settings()
    folder = (settings.reports_path / user_id).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _build_category_chart_drawing(categories: List[Dict[str, Any]]) -> Drawing | None:
    """Render a crisp ReportLab bar chart for top categories inside the PDF."""
    if not categories:
        return None
    top = categories[:6]
    drawing = Drawing(460, 175)
    bc = VerticalBarChart()
    bc.x = 55
    bc.y = 35
    bc.height = 115
    bc.width = 380
    bc.data = [[float(c["value"]) for c in top]]
    bc.strokeColor = colors.HexColor("#CBD5E1")
    bc.valueAxis.valueMin = 0
    bc.categoryAxis.categoryNames = [str(c["name"])[:14] for c in top]
    bc.categoryAxis.labels.boxAnchor = "ne"
    bc.categoryAxis.labels.angle = 20
    bc.categoryAxis.labels.fontSize = 8
    bc.valueAxis.labels.fontSize = 8
    bc.bars[0].fillColor = colors.HexColor("#4F46E5")
    drawing.add(bc)
    return drawing


def _generate_pdf_report(
    file_path: Path,
    report_title: str,
    dataset_doc: Dict[str, Any],
    overview: Dict[str, Any],
    quality: Dict[str, Any],
    insights: List[Dict[str, Any]],
    recommendations: List[Dict[str, Any]],
    forecast: Dict[str, Any],
) -> None:
    """Build a structured 10-section executive PDF report using ReportLab."""
    doc = SimpleDocTemplate(
        str(file_path),
        pagesize=letter,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "LBTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#1E1B4B"),
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        "LBH2",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=colors.HexColor("#4F46E5"),
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "LBBody",
        parent=styles["BodyText"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1E293B"),
    )

    elements: List[Any] = []
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    ds_name = dataset_doc.get("name") or dataset_doc.get("original_filename")

    # 1. Report Title & 2-3. Dataset Details & Generation Date
    elements.append(Paragraph(f"LIVEBOARD AI — {report_title}", title_style))
    elements.append(
        Paragraph(
            f"<b>Dataset:</b> {ds_name} &nbsp;|&nbsp; <b>Rows:</b> {quality['total_rows']:,} &nbsp;|&nbsp; "
            f"<b>Columns:</b> {quality['total_columns']} &nbsp;|&nbsp; <b>Quality Score:</b> {quality['quality_score']}/100",
            body_style,
        )
    )
    elements.append(Paragraph(f"<b>Generated:</b> {now_str}", body_style))
    elements.append(Spacer(1, 12))

    # 4. KPI Summary Table
    elements.append(Paragraph("Executive KPI Summary", h2_style))
    kpi_rows = [["Metric", "Current Value", "Change", "Definition"]]
    for k in overview.get("kpis", []):
        val_str = f"{k['value']:,.2f}"
        if k["format"] == "currency":
            val_str = f"${k['value']:,.2f}"
        elif k["format"] == "percent":
            val_str = f"{k['value']:+.1f}%"
        chg = f"{k['percentage_change']:+.1f}%" if k.get("percentage_change") is not None else "N/A"
        kpi_rows.append([k["label"], val_str, chg, k["explanation"][:48]])

    kpi_table = Table(kpi_rows, colWidths=[1.6 * inch, 1.3 * inch, 0.9 * inch, 3.2 * inch])
    kpi_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4F46E5")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F8FAFC"), colors.white]),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(kpi_table)
    elements.append(Spacer(1, 10))

    # 5-6. Business Analytics & Chart
    cats = overview.get("charts", {}).get("sales_by_category", [])
    if cats:
        elements.append(Paragraph("Category Contribution & Visual Breakdown", h2_style))
        drawing = _build_category_chart_drawing(cats)
        if drawing:
            elements.append(drawing)
            elements.append(Spacer(1, 6))

        cat_rows = [["Category", "Total Value", "Orders", "Share"]]
        for c in cats[:6]:
            cat_rows.append([c["name"], f"${c['value']:,.2f}", str(c["orders"]), f"{c['share_pct']}%"])
        cat_table = Table(cat_rows, colWidths=[2.4 * inch, 1.8 * inch, 1.2 * inch, 1.6 * inch])
        cat_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(cat_table)

    # Top Products
    prods = overview.get("charts", {}).get("product_performance", [])
    if prods:
        elements.append(Paragraph("Top Product Performance", h2_style))
        prod_rows = [["Product", "Revenue", "Orders", "Avg Value"]]
        for p in prods[:6]:
            prod_rows.append([p["product"], f"${p['revenue']:,.2f}", str(p["orders"]), f"${p['avg_value']:,.2f}"])
        prod_table = Table(prod_rows, colWidths=[2.6 * inch, 1.6 * inch, 1.2 * inch, 1.6 * inch])
        prod_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#334155")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(prod_table)

    # 7. AI Insights
    elements.append(Paragraph("AI-Generated Business Insights", h2_style))
    for ins in insights[:6]:
        elements.append(
            Paragraph(
                f"• <b>[{ins['type']} | {ins['priority']}] {ins['title']}:</b> {ins['description']} "
                f"<i>(Evidence: {ins['evidence']})</i>",
                body_style,
            )
        )
        elements.append(Spacer(1, 3))

    # 8. AI Recommendations
    elements.append(Paragraph("Strategic AI Recommendations", h2_style))
    for rec in recommendations[:6]:
        elements.append(
            Paragraph(
                f"• <b>[{rec['priority']} | {rec['category']}] {rec['title']}:</b> {rec['suggested_action']} "
                f"<i>(Expected Impact: {rec['expected_impact']})</i>",
                body_style,
            )
        )
        elements.append(Spacer(1, 3))

    # 9. Forecast Results
    elements.append(Paragraph("Predictive Forecast Summary", h2_style))
    if forecast.get("feasible"):
        elements.append(Paragraph(forecast.get("explanation", ""), body_style))
        ev = forecast.get("evaluation", {})
        if ev.get("mae") is not None:
            elements.append(
                Paragraph(
                    f"<b>Backtest Metrics ({ev.get('holdout_points')} holdout periods):</b> "
                    f"MAE = {ev['mae']}, RMSE = {ev['rmse']}, MAPE = {ev['mape']}%",
                    body_style,
                )
            )
    else:
        elements.append(Paragraph(forecast.get("reason", "Forecast unavailable for this dataset."), body_style))

    # 10. Conclusion
    elements.append(Paragraph("Executive Conclusion", h2_style))
    elements.append(
        Paragraph(
            f"All figures in this report were computed directly from '{ds_name}' ({quality['total_rows']:,} rows). "
            "Focus immediate execution on high-priority recommendations while monitoring forecasted demand trends.",
            body_style,
        )
    )

    doc.build(elements)


def generate_report(
    user_id: str,
    dataset_id: str,
    report_type: str = "business_performance",
    fmt: str = "pdf",
    horizon_days: int = 30,
) -> Dict[str, Any]:
    """Generate and persist a downloadable PDF, CSV, or XLSX report."""
    dataset_doc = get_dataset_doc_or_404(user_id, dataset_id)
    df = load_dataset_dataframe(dataset_doc)
    col_types = dataset_doc.get("column_types")
    col_mapping = dataset_doc.get("column_mapping")

    overview = compute_business_overview(df, col_types, col_mapping, date_range="all")
    quality = compute_quality_summary(df, col_types)
    insights = get_or_generate_insights(user_id, dataset_id)
    recommendations = get_or_generate_recommendations(user_id, dataset_id)
    forecast = run_forecast(df, metric="revenue", horizon_days=horizon_days, column_types=col_types, column_mapping=col_mapping)

    title = REPORT_TITLES.get(report_type, "Business Intelligence Report")
    reports_dir = _user_reports_dir(user_id)
    filename = f"liveboard_{report_type}_{uuid.uuid4().hex[:8]}.{fmt}"
    file_path = reports_dir / filename

    if fmt == "pdf":
        _generate_pdf_report(
            file_path=file_path,
            report_title=title,
            dataset_doc=dataset_doc,
            overview=overview,
            quality=quality,
            insights=insights,
            recommendations=recommendations,
            forecast=forecast,
        )
    elif fmt == "csv":
        if report_type == "ai_insights":
            pd.DataFrame(insights).to_csv(file_path, index=False)
        elif report_type == "forecast" and forecast.get("combined_series"):
            pd.DataFrame(forecast["combined_series"]).to_csv(file_path, index=False)
        elif report_type == "product_analysis" and overview["charts"].get("product_performance"):
            pd.DataFrame(overview["charts"]["product_performance"]).to_csv(file_path, index=False)
        else:
            df.to_csv(file_path, index=False)
    elif fmt == "xlsx":
        with pd.ExcelWriter(file_path, engine="openpyxl") as writer:
            pd.DataFrame(overview["kpis"]).to_excel(writer, sheet_name="KPI Summary", index=False)
            if overview["charts"].get("sales_by_category"):
                pd.DataFrame(overview["charts"]["sales_by_category"]).to_excel(writer, sheet_name="Categories", index=False)
            if overview["charts"].get("product_performance"):
                pd.DataFrame(overview["charts"]["product_performance"]).to_excel(writer, sheet_name="Products", index=False)
            if insights:
                pd.DataFrame(insights).to_excel(writer, sheet_name="AI Insights", index=False)
            if recommendations:
                pd.DataFrame(recommendations).to_excel(writer, sheet_name="Recommendations", index=False)
            if forecast.get("combined_series"):
                pd.DataFrame(forecast["combined_series"]).to_excel(writer, sheet_name="Forecast", index=False)
            df.head(5000).to_excel(writer, sheet_name="Dataset Sample", index=False)

    now_dt = datetime.now(timezone.utc)
    report_doc = {
        "user_id": user_id,
        "dataset_id": dataset_id,
        "dataset_name": dataset_doc.get("name") or dataset_doc.get("original_filename"),
        "report_type": report_type,
        "title": title,
        "format": fmt,
        "filename": filename,
        "file_location": str(file_path),
        "file_size_bytes": file_path.stat().st_size if file_path.exists() else 0,
        "created_at": now_dt,
    }
    res = get_reports_collection().insert_one(report_doc)
    report_doc["_id"] = res.inserted_id
    return _serialize_report(report_doc)


def _serialize_report(doc: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "dataset_id": doc["dataset_id"],
        "dataset_name": doc.get("dataset_name", ""),
        "report_type": doc["report_type"],
        "title": doc.get("title", doc["report_type"]),
        "format": doc.get("format", "pdf"),
        "filename": doc.get("filename", "report.pdf"),
        "file_size_bytes": doc.get("file_size_bytes", 0),
        "created_at": doc["created_at"].isoformat() if doc.get("created_at") else None,
    }


def list_user_reports(user_id: str) -> List[Dict[str, Any]]:
    """Return all reports generated by the authenticated user."""
    docs = list(get_reports_collection().find({"user_id": user_id}).sort("created_at", -1))
    return [_serialize_report(d) for d in docs]


def get_report_file(user_id: str, report_id: str) -> tuple[Path, str]:
    """Verify report ownership and return disk path and download filename."""
    try:
        oid = ObjectId(report_id)
    except Exception:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    doc = get_reports_collection().find_one({"_id": oid, "user_id": user_id})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    path = Path(doc["file_location"])
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report file missing from storage.")
    return path, doc.get("filename", path.name)
