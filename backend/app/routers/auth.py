"""Authentication endpoints: register, login, logout, current user, profile update."""

from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user
from app.schemas.auth import TokenResponse, UserLoginRequest, UserProfileUpdateRequest, UserRegisterRequest
from app.services.auth_service import login_user, logout_user, register_user, update_user_profile
from app.utils.response import success_response

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=TokenResponse)
def register(payload: UserRegisterRequest):
    """Register a new LiveBoard AI account."""
    return register_user(payload)


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLoginRequest):
    """Authenticate with email and password to receive a JWT access token."""
    return login_user(payload)


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    """Revoke the active JWT token."""
    logout_user(current_user.get("_token_jti"), current_user.get("_token_exp"))
    return success_response(message="Logged out successfully.")


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    safe_user = {k: v for k, v in current_user.items() if not k.startswith("_")}
    return success_response(data=safe_user, message="User profile retrieved.")


@router.patch("/me")
def update_me(payload: UserProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    """Update profile information and preferences for the authenticated user."""
    updated = update_user_profile(current_user["id"], payload)
    return success_response(data=updated, message="Profile updated successfully.")
