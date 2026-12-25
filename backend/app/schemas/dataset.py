"""Dataset management, cleaning, and mapping schemas."""

from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class DatasetRenameRequest(BaseModel):
    """Rename a dataset display title."""

    name: str = Field(..., min_length=1, max_length=140)


class ColumnMappingUpdateRequest(BaseModel):
    """Update business semantic column mapping."""

    date: Optional[str] = None
    revenue: Optional[str] = None
    sales: Optional[str] = None
    quantity: Optional[str] = None
    unit_price: Optional[str] = None
    order_id: Optional[str] = None
    customer_id: Optional[str] = None
    product: Optional[str] = None
    category: Optional[str] = None
    region: Optional[str] = None
    inventory: Optional[str] = None


class DataCleaningRequest(BaseModel):
    """User-approved data cleaning operations (never overwrites original file)."""

    drop_duplicates: bool = True
    missing_numeric_strategy: str = Field(
        default="median",
        pattern="^(none|drop|mean|median|zero)$",
    )
    missing_categorical_strategy: str = Field(
        default="mode",
        pattern="^(none|drop|mode|unknown)$",
    )
    parse_dates: bool = True
    trim_whitespace: bool = True
    remove_outliers: bool = False
    normalize_numeric: bool = False
    selected_columns: Optional[List[str]] = None
    type_overrides: Optional[Dict[str, str]] = None
