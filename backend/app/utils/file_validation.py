"""File upload validation combining extension, size, magic bytes, and structural checks."""

import csv
import io
from pathlib import Path
import re
from typing import Tuple

from fastapi import HTTPException, UploadFile, status
import openpyxl

from app.core.config import get_settings

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}

# Binary magic byte signatures that must never be accepted as CSV text
DISALLOWED_BINARY_SIGNATURES = (
    b"PK\x03\x04",  # ZIP / XLSX
    b"\xD0\xCF\x11\xE0",  # OLE2 / XLS
    b"%PDF",
    b"\x7fELF",
    b"MZ",
    b"\x89PNG",
    b"\xff\xd8\xff",
    b"GIF8",
)


def sanitize_filename(filename: str) -> str:
    """Strip path segments and unsafe characters from an uploaded filename."""
    base = Path(filename or "dataset").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    return cleaned or "dataset.csv"


def _validate_csv_bytes(content: bytes) -> None:
    """Verify CSV content is valid text without null bytes or binary magic headers."""
    if not content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded CSV file is empty.",
        )
    if b"\x00" in content[:4096]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid CSV file: binary content detected.",
        )
    for sig in DISALLOWED_BINARY_SIGNATURES:
        if content.startswith(sig):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File signature does not match CSV format.",
            )
    decoded = None
    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            decoded = content.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    if decoded is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file could not be decoded as valid text.",
        )
    sample = decoded[:8192]
    try:
        reader = csv.reader(io.StringIO(sample))
        rows = [row for _, row in zip(range(3), reader)]
        if not rows or not any(cell.strip() for cell in rows[0]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV file does not contain a valid header row.",
            )
    except csv.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Malformed CSV structure: {exc}",
        )


def _validate_xlsx_bytes(content: bytes) -> None:
    """Verify XLSX magic bytes (ZIP container) and workbook readability."""
    if not (content.startswith(b"PK\x03\x04") or content.startswith(b"PK\x05\x06")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File signature does not match a valid XLSX workbook.",
        )
    try:
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        if not wb.sheetnames:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="XLSX workbook contains no sheets.",
            )
        wb.close()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid or corrupted XLSX workbook: {exc}",
        )


def _validate_xls_bytes(content: bytes) -> None:
    """Verify legacy XLS OLE2 compound document signature."""
    if not content.startswith(b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File signature does not match a valid XLS workbook.",
        )


async def validate_uploaded_file(file: UploadFile) -> Tuple[str, str, bytes]:
    """
    Validate file extension, size, and actual binary signature/structure.
    Returns (safe_filename, file_type, content_bytes).
    """
    settings = get_settings()
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file provided.",
        )

    safe_name = sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Only CSV, XLSX, and XLS files are allowed.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.MAX_UPLOAD_SIZE_MB} MB upload limit.",
        )

    if ext == ".csv":
        _validate_csv_bytes(content)
    elif ext == ".xlsx":
        _validate_xlsx_bytes(content)
    elif ext == ".xls":
        _validate_xls_bytes(content)

    return safe_name, ext.lstrip("."), content
