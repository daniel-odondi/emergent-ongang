from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt
import secrets
import io
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
import csv

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"

def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None
    role: str = "member"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    phone: Optional[str] = None
    created_at: str

class MemberCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    membership_id: str
    join_date: str

class MemberResponse(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    membership_id: str
    join_date: str
    added_by: str
    created_at: str

class ProjectCreate(BaseModel):
    name: str
    description: str
    target_amount: float
    deadline: str
    status: str = "active"

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: str
    target_amount: float
    deadline: str
    status: str
    created_by: str
    created_at: str
    total_contributions: float = 0.0

class ContributionCreate(BaseModel):
    member_id: str
    project_id: str
    amount: float
    payment_method: str
    reference_code: str
    date: str

class ContributionResponse(BaseModel):
    id: str
    member_id: str
    project_id: str
    amount: float
    payment_method: str
    reference_code: str
    date: str
    recorded_by: str
    created_at: str
    member_name: Optional[str] = None
    project_name: Optional[str] = None

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user: UserRegister, response: Response):
    user.email = user.email.lower()
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user.password)
    user_dict.pop("password")
    user_dict["created_at"] = datetime.now(timezone.utc)
    
    result = await db.users.insert_one(user_dict)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, user.email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(
        id=user_id,
        name=user.name,
        email=user.email,
        role=user.role,
        phone=user.phone,
        created_at=user_dict["created_at"].isoformat()
    )

@api_router.post("/auth/login", response_model=UserResponse)
async def login(credentials: UserLogin, request: Request, response: Response):
    credentials.email = credentials.email.lower()
    
    client_ip = request.client.host
    identifier = f"{client_ip}:{credentials.email}"
    
    login_attempt = await db.login_attempts.find_one({"identifier": identifier})
    if login_attempt and login_attempt.get("failed_attempts", 0) >= 5:
        locked_until = login_attempt.get("locked_until")
        if locked_until and datetime.now(timezone.utc) < locked_until:
            raise HTTPException(status_code=429, detail="Too many failed login attempts. Try again later.")
    
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"failed_attempts": 1},
                "$set": {
                    "locked_until": datetime.now(timezone.utc) + timedelta(minutes=15) if login_attempt and login_attempt.get("failed_attempts", 0) >= 4 else None
                }
            },
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, user["email"])
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(
        id=user_id,
        name=user["name"],
        email=user["email"],
        role=user["role"],
        phone=user.get("phone"),
        created_at=user["created_at"].isoformat()
    )

@api_router.post("/auth/logout")
async def logout(response: Response, current_user: dict = Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["_id"],
        name=current_user["name"],
        email=current_user["email"],
        role=current_user["role"],
        phone=current_user.get("phone"),
        created_at=current_user["created_at"].isoformat()
    )

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        access_token = create_access_token(str(user["_id"]), user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    user = await db.users.find_one({"email": request.email.lower()})
    if not user:
        return {"message": "If the email exists, a reset link has been sent"}
    
    token = secrets.token_urlsafe(32)
    await db.password_reset_tokens.insert_one({
        "token": token,
        "email": request.email.lower(),
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
        "used": False
    })
    
    reset_link = f"https://member-tracker-ksh.preview.emergentagent.com/reset-password?token={token}"
    print(f"Password reset link: {reset_link}")
    
    return {"message": "If the email exists, a reset link has been sent"}

@api_router.post("/auth/reset-password")
async def reset_password(request: ResetPasswordRequest):
    reset_doc = await db.password_reset_tokens.find_one({"token": request.token})
    if not reset_doc or reset_doc.get("used") or reset_doc["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    await db.users.update_one(
        {"email": reset_doc["email"]},
        {"$set": {"password_hash": hash_password(request.new_password)}}
    )
    
    await db.password_reset_tokens.update_one(
        {"token": request.token},
        {"$set": {"used": True}}
    )
    
    return {"message": "Password reset successfully"}

@api_router.post("/members", response_model=MemberResponse)
async def create_member(member: MemberCreate, current_user: dict = Depends(get_current_user)):
    member.email = member.email.lower()
    existing = await db.members.find_one({"email": member.email})
    if existing:
        raise HTTPException(status_code=400, detail="Member with this email already exists")
    
    member_dict = member.model_dump()
    member_dict["id"] = secrets.token_urlsafe(12)  # Generate unique ID
    member_dict["added_by"] = current_user["_id"]
    member_dict["created_at"] = datetime.now(timezone.utc)
    
    await db.members.insert_one(member_dict)
    member_dict["created_at"] = member_dict["created_at"].isoformat()
    
    return MemberResponse(**member_dict)

@api_router.get("/members", response_model=List[MemberResponse])
async def get_members(search: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
            {"membership_id": {"$regex": search, "$options": "i"}}
        ]
    
    members = await db.members.find(query).to_list(1000)
    result = []
    for member in members:
        # Handle legacy members without id field
        if "id" not in member:
            member["id"] = str(member["_id"])
        member.pop("_id", None)  # Remove MongoDB _id
        member["created_at"] = member["created_at"].isoformat() if isinstance(member["created_at"], datetime) else member["created_at"]
        result.append(member)
    
    return result

@api_router.get("/members/{member_id}", response_model=MemberResponse)
async def get_member(member_id: str, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    member["created_at"] = member["created_at"].isoformat() if isinstance(member["created_at"], datetime) else member["created_at"]
    return MemberResponse(**member)

@api_router.put("/members/{member_id}", response_model=MemberResponse)
async def update_member(member_id: str, member: MemberCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.members.find_one({"id": member_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Member not found")
    
    member_dict = member.model_dump()
    await db.members.update_one({"id": member_id}, {"$set": member_dict})
    
    existing.update(member_dict)
    existing["created_at"] = existing["created_at"].isoformat() if isinstance(existing["created_at"], datetime) else existing["created_at"]
    return MemberResponse(**existing)

@api_router.delete("/members/{member_id}")
async def delete_member(member_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "treasurer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.members.delete_one({"id": member_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    return {"message": "Member deleted successfully"}

@api_router.post("/projects", response_model=ProjectResponse)
async def create_project(project: ProjectCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "treasurer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    project_dict = project.model_dump()
    project_dict["id"] = secrets.token_urlsafe(8)
    project_dict["created_by"] = current_user["_id"]
    project_dict["created_at"] = datetime.now(timezone.utc)
    
    await db.projects.insert_one(project_dict)
    project_dict["created_at"] = project_dict["created_at"].isoformat()
    project_dict["total_contributions"] = 0.0
    
    return ProjectResponse(**project_dict)

@api_router.get("/projects", response_model=List[ProjectResponse])
async def get_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    
    for project in projects:
        pipeline = [
            {"$match": {"project_id": project["id"]}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.contributions.aggregate(pipeline).to_list(1)
        project["total_contributions"] = result[0]["total"] if result else 0.0
        project["created_at"] = project["created_at"].isoformat() if isinstance(project["created_at"], datetime) else project["created_at"]
    
    return projects

@api_router.get("/projects/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    pipeline = [
        {"$match": {"project_id": project_id}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.contributions.aggregate(pipeline).to_list(1)
    project["total_contributions"] = result[0]["total"] if result else 0.0
    project["created_at"] = project["created_at"].isoformat() if isinstance(project["created_at"], datetime) else project["created_at"]
    
    return ProjectResponse(**project)

@api_router.put("/projects/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: str, project: ProjectCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "treasurer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    existing = await db.projects.find_one({"id": project_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")
    
    project_dict = project.model_dump()
    await db.projects.update_one({"id": project_id}, {"$set": project_dict})
    
    existing.update(project_dict)
    pipeline = [
        {"$match": {"project_id": project_id}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.contributions.aggregate(pipeline).to_list(1)
    existing["total_contributions"] = result[0]["total"] if result else 0.0
    existing["created_at"] = existing["created_at"].isoformat() if isinstance(existing["created_at"], datetime) else existing["created_at"]
    
    return ProjectResponse(**existing)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete projects")
    result = await db.projects.delete_one({"id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted successfully"}

@api_router.post("/contributions", response_model=ContributionResponse)
async def create_contribution(contribution: ContributionCreate, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": contribution.member_id})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    
    project = await db.projects.find_one({"id": contribution.project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    contribution_dict = contribution.model_dump()
    contribution_dict["id"] = secrets.token_urlsafe(12)
    contribution_dict["recorded_by"] = current_user["_id"]
    contribution_dict["created_at"] = datetime.now(timezone.utc)
    
    await db.contributions.insert_one(contribution_dict)
    contribution_dict["created_at"] = contribution_dict["created_at"].isoformat()
    contribution_dict["member_name"] = member["name"]
    contribution_dict["project_name"] = project["name"]
    
    return ContributionResponse(**contribution_dict)

@api_router.get("/contributions", response_model=List[ContributionResponse])
async def get_contributions(member_id: Optional[str] = None, project_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if member_id:
        query["member_id"] = member_id
    if project_id:
        query["project_id"] = project_id
    
    contributions = await db.contributions.find(query, {"_id": 0}).to_list(1000)
    
    for contribution in contributions:
        member = await db.members.find_one({"id": contribution["member_id"]}, {"name": 1})
        project = await db.projects.find_one({"id": contribution["project_id"]}, {"name": 1})
        contribution["member_name"] = member["name"] if member else "Unknown"
        contribution["project_name"] = project["name"] if project else "Unknown"
        contribution["created_at"] = contribution["created_at"].isoformat() if isinstance(contribution["created_at"], datetime) else contribution["created_at"]
    
    return contributions

@api_router.put("/contributions/{contribution_id}", response_model=ContributionResponse)
async def update_contribution(contribution_id: str, contribution: ContributionCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "treasurer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    existing = await db.contributions.find_one({"id": contribution_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Contribution not found")
    
    contribution_dict = contribution.model_dump()
    await db.contributions.update_one({"id": contribution_id}, {"$set": contribution_dict})
    
    existing.update(contribution_dict)
    member = await db.members.find_one({"id": existing["member_id"]}, {"name": 1})
    project = await db.projects.find_one({"id": existing["project_id"]}, {"name": 1})
    existing["member_name"] = member["name"] if member else "Unknown"
    existing["project_name"] = project["name"] if project else "Unknown"
    existing["created_at"] = existing["created_at"].isoformat() if isinstance(existing["created_at"], datetime) else existing["created_at"]
    
    return ContributionResponse(**existing)

@api_router.delete("/contributions/{contribution_id}")
async def delete_contribution(contribution_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "treasurer"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.contributions.delete_one({"id": contribution_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contribution not found")
    return {"message": "Contribution deleted successfully"}

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_members = await db.members.count_documents({})
    total_projects = await db.projects.count_documents({})
    
    pipeline = [{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]
    result = await db.contributions.aggregate(pipeline).to_list(1)
    total_funds = result[0]["total"] if result else 0.0
    
    total_contributions = await db.contributions.count_documents({})
    
    return {
        "total_members": total_members,
        "total_projects": total_projects,
        "total_funds": total_funds,
        "total_contributions": total_contributions
    }

@api_router.get("/dashboard/top-contributors")
async def get_top_contributors(current_user: dict = Depends(get_current_user)):
    pipeline = [
        {"$group": {"_id": "$member_id", "total": {"$sum": "$amount"}}},
        {"$sort": {"total": -1}},
        {"$limit": 10}
    ]
    
    results = await db.contributions.aggregate(pipeline).to_list(10)
    
    contributors = []
    for result in results:
        member = await db.members.find_one({"id": result["_id"]}, {"name": 1, "email": 1})
        if member:
            contributors.append({
                "member_id": result["_id"],
                "member_name": member["name"],
                "member_email": member["email"],
                "total_contributed": result["total"]
            })
    
    return contributors

@api_router.get("/dashboard/project-contributions")
async def get_project_contributions(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({}, {"_id": 0, "id": 1, "name": 1, "target_amount": 1}).to_list(1000)
    
    project_data = []
    for project in projects:
        pipeline = [
            {"$match": {"project_id": project["id"]}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.contributions.aggregate(pipeline).to_list(1)
        total = result[0]["total"] if result else 0.0
        
        project_data.append({
            "project_id": project["id"],
            "project_name": project["name"],
            "target_amount": project["target_amount"],
            "total_contributed": total,
            "percentage": (total / project["target_amount"] * 100) if project["target_amount"] > 0 else 0
        })
    
    return project_data

@api_router.get("/reports/members-csv")
async def export_members_csv(current_user: dict = Depends(get_current_user)):
    members = await db.members.find({}, {"_id": 0}).to_list(1000)
    
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["id", "name", "email", "phone", "membership_id", "join_date", "added_by", "created_at"])
    writer.writeheader()
    
    for member in members:
        member["created_at"] = member["created_at"].isoformat() if isinstance(member["created_at"], datetime) else member["created_at"]
        writer.writerow(member)
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=members.csv"}
    )

@api_router.get("/reports/contributions-csv")
async def export_contributions_csv(current_user: dict = Depends(get_current_user)):
    contributions = await db.contributions.find({}, {"_id": 0}).to_list(1000)
    
    for contribution in contributions:
        member = await db.members.find_one({"id": contribution["member_id"]}, {"name": 1})
        project = await db.projects.find_one({"id": contribution["project_id"]}, {"name": 1})
        contribution["member_name"] = member["name"] if member else "Unknown"
        contribution["project_name"] = project["name"] if project else "Unknown"
        contribution["created_at"] = contribution["created_at"].isoformat() if isinstance(contribution["created_at"], datetime) else contribution["created_at"]
    
    output = io.StringIO()
    if contributions:
        writer = csv.DictWriter(output, fieldnames=list(contributions[0].keys()))
        writer.writeheader()
        writer.writerows(contributions)
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=contributions.csv"}
    )

@api_router.get("/reports/financial-summary-pdf")
async def export_financial_summary_pdf(current_user: dict = Depends(get_current_user)):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    elements = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#2A4D3B'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    elements.append(Paragraph("Ong'ang' Alumni and Friends", title_style))
    elements.append(Paragraph("Financial Summary Report", styles['Heading2']))
    elements.append(Spacer(1, 0.3*inch))
    
    total_members = await db.members.count_documents({})
    total_projects = await db.projects.count_documents({})
    pipeline = [{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]
    result = await db.contributions.aggregate(pipeline).to_list(1)
    total_funds = result[0]["total"] if result else 0.0
    
    summary_data = [
        ["Metric", "Value"],
        ["Total Members", str(total_members)],
        ["Total Projects", str(total_projects)],
        ["Total Funds Raised", f"Ksh {total_funds:,.2f}"]
    ]
    
    summary_table = Table(summary_data, colWidths=[3*inch, 3*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2A4D3B')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    elements.append(summary_table)
    elements.append(Spacer(1, 0.5*inch))
    
    elements.append(Paragraph("Project Contributions", styles['Heading3']))
    elements.append(Spacer(1, 0.2*inch))
    
    projects = await db.projects.find({}, {"_id": 0, "id": 1, "name": 1, "target_amount": 1}).to_list(1000)
    project_data = [["Project Name", "Target Amount", "Contributed", "Percentage"]]
    
    for project in projects:
        pipeline = [
            {"$match": {"project_id": project["id"]}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.contributions.aggregate(pipeline).to_list(1)
        total = result[0]["total"] if result else 0.0
        percentage = (total / project["target_amount"] * 100) if project["target_amount"] > 0 else 0
        
        project_data.append([
            project["name"],
            f"Ksh {project['target_amount']:,.2f}",
            f"Ksh {total:,.2f}",
            f"{percentage:.1f}%"
        ])
    
    if len(project_data) > 1:
        project_table = Table(project_data, colWidths=[2*inch, 1.5*inch, 1.5*inch, 1*inch])
        project_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#D47A6A')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.lightgrey),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        elements.append(project_table)
    
    doc.build(elements)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=financial_summary.pdf"}
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.members.create_index("email", unique=True)
    
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@ongangalumni.org")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "phone": "+254700000000",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info(f"Admin password updated")
    
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write(f"- Role: admin\n\n")
        f.write("## Auth Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")
        f.write("- POST /api/auth/refresh\n")
        f.write("- POST /api/auth/forgot-password\n")
        f.write("- POST /api/auth/reset-password\n")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()