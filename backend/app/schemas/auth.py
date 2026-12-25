"""Authentication and user profile schemas."""

from typing import Any, Dict, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRegisterRequest(BaseModel):
    """Request payload for user registration."""

    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    company: Optional[str] = Field(default="", max_length=120)
    role: Optional[str] = Field(default="Business Analyst", max_length=80)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if not any(ch.isalpha() for ch in v) or not any(ch.isdigit() for ch in v):
            raise ValueError("Password must include at least one letter and one number.")
        return v


class UserLoginRequest(BaseModel):
    """Request payload for user login."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileUpdateRequest(BaseModel):
    """Request payload for updating user profile and preferences."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    company: Optional[str] = Field(default=None, max_length=120)
    role: Optional[str] = Field(default=None, max_length=80)
    preferences: Optional[Dict[str, Any]] = None


class TokenResponse(BaseModel):
    """JWT access token and user metadata response."""

    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]
