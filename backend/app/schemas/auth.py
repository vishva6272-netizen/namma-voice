from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from app.models.enums import UserRole

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: int
    full_name: str
    email: str

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    exp: Optional[int] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, description="Password must be at least 6 characters")
    full_name: str = Field(min_length=2)
    phone: Optional[str] = None
    role: UserRole = UserRole.CITIZEN
    locality: Optional[str] = "Chennai"

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6)

class PasswordResetRequest(BaseModel):
    email: EmailStr

