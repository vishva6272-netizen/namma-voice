from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.user import User, UserProfile
from app.models.enums import UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, Token, PasswordChangeRequest, PasswordResetRequest
from app.schemas.user import UserOut, UserWithProfile, UserProfileUpdate
from app.services.auth_service import get_current_user
from app.services.audit_service import log_audit

router = APIRouter()

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    # Check if user already exists
    existing = db.query(User).filter(User.email == req.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    # Prevent self-assigning ADMIN or MODERATOR via public registration
    assigned_role = req.role
    if assigned_role in [UserRole.ADMIN, UserRole.MODERATOR]:
        assigned_role = UserRole.CITIZEN

    user = User(
        email=req.email.lower(),
        hashed_password=get_password_hash(req.password),
        full_name=req.full_name,
        phone=req.phone,
        role=assigned_role,
        is_active=True
    )
    db.add(user)
    db.flush()

    profile = UserProfile(
        user_id=user.id,
        locality=req.locality or "Chennai",
        city="Chennai",
        state="Tamil Nadu",
        preferred_language="en"
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    log_audit(db=db, action="USER_REGISTER", actor_id=user.id, target_type="USER", target_id=user.id)

    access_token = create_access_token(subject=user.id)
    return Token(
        access_token=access_token,
        role=user.role,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email
    )

@router.post("/login", response_model=Token)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated."
        )

    log_audit(db=db, action="USER_LOGIN", actor_id=user.id, target_type="USER", target_id=user.id)

    access_token = create_access_token(subject=user.id)
    return Token(
        access_token=access_token,
        role=user.role,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email
    )

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {"message": "Successfully logged out"}

@router.get("/me", response_model=UserWithProfile)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/profile", response_model=UserWithProfile)
def update_profile(
    req: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    if req.bio is not None:
        profile.bio = req.bio
    if req.locality is not None:
        profile.locality = req.locality
    if req.city is not None:
        profile.city = req.city
    if req.state is not None:
        profile.state = req.state
    if req.preferred_language is not None:
        profile.preferred_language = req.preferred_language
    if req.avatar_url is not None:
        profile.avatar_url = req.avatar_url

    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/change-password")
def change_password(
    req: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(req.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password incorrect.")

    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    log_audit(db=db, action="PASSWORD_CHANGE", actor_id=current_user.id, target_type="USER", target_id=current_user.id)
    return {"message": "Password changed successfully"}

@router.post("/reset-password")
def reset_password(req: PasswordResetRequest, db: Session = Depends(get_db)):
    # Safe workflow: Never reveal whether the email exists
    return {"message": "If this email is registered in NAMMA VOICE, password reset instructions have been dispatched."}

