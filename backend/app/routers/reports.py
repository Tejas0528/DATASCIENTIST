"""Business Report generation and download endpoints."""

from fastapi import APIRouter, Depends, status
from fastapi.responses import FileResponse

from app.core.dependencies import get_current_user
from app.schemas.analytics import ReportGenerateRequest
from app.services.report_service import generate_report, get_report_file, list_user_reports
from app.utils.response import success_response

router = APIRouter(prefix="/reports", tags=["Reports"])

MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".csv": "text/csv",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def create_report(payload: ReportGenerateRequest, current_user: dict = Depends(get_current_user)):
    """Generate a downloadable PDF, CSV, or Excel report for a dataset."""
    report = generate_report(
        user_id=current_user["id"],
        dataset_id=payload.dataset_id,
        report_type=payload.report_type,
        fmt=payload.format,
        horizon_days=payload.horizon_days,
    )
    return success_response(data=report, message="Report generated successfully.")


@router.get("")
def list_reports(current_user: dict = Depends(get_current_user)):
    """List all reports belonging to the authenticated user."""
    reports = list_user_reports(current_user["id"])
    return success_response(data=reports, message="Reports retrieved.")


@router.get("/{report_id}/download")
def download_report(report_id: str, current_user: dict = Depends(get_current_user)):
    """Download a previously generated report file (ownership-verified)."""
    path, filename = get_report_file(current_user["id"], report_id)
    media_type = MEDIA_TYPES.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(path=str(path), filename=filename, media_type=media_type)
