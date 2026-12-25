"""Dataset upload, demo loading, preview, cleaning, mapping, download, and deletion endpoints."""

from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.responses import FileResponse

from app.core.dependencies import get_current_user
from app.schemas.dataset import ColumnMappingUpdateRequest, DataCleaningRequest, DatasetRenameRequest
from app.services.dataset_service import (
    clean_dataset,
    create_synthetic_demo_dataset,
    delete_dataset,
    get_dataset_detail,
    get_dataset_doc_or_404,
    get_dataset_preview,
    list_user_datasets,
    rename_dataset,
    update_dataset_mapping,
    upload_and_profile_dataset,
)
from app.utils.file_validation import validate_uploaded_file
from app.utils.response import success_response

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_dataset(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    """Upload and profile a CSV, XLSX, or XLS business dataset."""
    safe_name, file_type, content_bytes = await validate_uploaded_file(file)
    dataset = upload_and_profile_dataset(
        user_id=current_user["id"],
        original_filename=safe_name,
        file_type=file_type,
        content_bytes=content_bytes,
    )
    return success_response(data=dataset, message="Dataset uploaded and profiled successfully.")


@router.post("/demo", status_code=status.HTTP_201_CREATED)
def load_demo_dataset(current_user: dict = Depends(get_current_user)):
    """Create a synthetic DEMO DATA business dataset for the user to explore."""
    dataset = create_synthetic_demo_dataset(current_user["id"])
    return success_response(data=dataset, message="Synthetic demo dataset loaded successfully.")


@router.get("")
def list_datasets(current_user: dict = Depends(get_current_user)):
    """List all datasets belonging to the authenticated user."""
    datasets = list_user_datasets(current_user["id"])
    return success_response(data=datasets, message="Datasets retrieved.")


@router.get("/{dataset_id}")
def get_dataset(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Get detailed metadata and quality summary for a specific dataset."""
    dataset = get_dataset_detail(current_user["id"], dataset_id)
    return success_response(data=dataset, message="Dataset details retrieved.")


@router.get("/{dataset_id}/preview")
def preview_dataset(
    dataset_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    version: str = Query(default="active", pattern="^(active|original)$"),
    current_user: dict = Depends(get_current_user),
):
    """Preview rows and columns of the active or original dataset."""
    preview = get_dataset_preview(current_user["id"], dataset_id, limit=limit, version=version)
    return success_response(data=preview, message="Dataset preview retrieved.")


@router.patch("/{dataset_id}")
def rename(
    dataset_id: str,
    payload: DatasetRenameRequest,
    current_user: dict = Depends(get_current_user),
):
    """Rename a dataset display title."""
    updated = rename_dataset(current_user["id"], dataset_id, payload.name)
    return success_response(data=updated, message="Dataset renamed successfully.")


@router.patch("/{dataset_id}/mapping")
def update_mapping(
    dataset_id: str,
    payload: ColumnMappingUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    """Update semantic business column mappings."""
    updated = update_dataset_mapping(
        current_user["id"],
        dataset_id,
        payload.model_dump(exclude_unset=True),
    )
    return success_response(data=updated, message="Column mapping updated successfully.")


@router.post("/{dataset_id}/clean")
def run_cleaning(
    dataset_id: str,
    payload: DataCleaningRequest,
    current_user: dict = Depends(get_current_user),
):
    """Apply user-approved preprocessing operations into a clean dataset copy."""
    result = clean_dataset(current_user["id"], dataset_id, payload.model_dump())
    return success_response(data=result, message="Dataset cleaned successfully (original preserved).")


@router.get("/{dataset_id}/download")
def download_original(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Download the original uploaded dataset file."""
    doc = get_dataset_doc_or_404(current_user["id"], dataset_id)
    path = Path(doc["storage_location"])
    return FileResponse(
        path=str(path),
        filename=doc.get("original_filename", path.name),
        media_type="application/octet-stream",
    )


@router.delete("/{dataset_id}")
def remove_dataset(dataset_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a dataset and all associated analytics, insights, recommendations, and chat history."""
    delete_dataset(current_user["id"], dataset_id)
    return success_response(message="Dataset deleted successfully.")
