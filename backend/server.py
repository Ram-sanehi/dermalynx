from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import base64
import io
from PIL import Image
import cv2
import numpy as np
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import asyncio
import pydantic
from bson import ObjectId

import pydantic
from bson import ObjectId

# Fix numpy types serialization in responses
import numpy as np
from fastapi.encoders import jsonable_encoder

# Custom encoder function for problematic types
def custom_jsonable_encoder(obj):
    if isinstance(obj, ObjectId):
        return str(obj)
    elif isinstance(obj, np.bool_):
        return bool(obj)
    elif isinstance(obj, (np.int64, np.int32)):
        return int(obj)
    elif isinstance(obj, (np.float64, np.float32)):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    return jsonable_encoder(obj)

# Override FastAPI's default encoder
import fastapi.encoders
original_jsonable_encoder = fastapi.encoders.jsonable_encoder
fastapi.encoders.jsonable_encoder = custom_jsonable_encoder

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Get Emergent LLM Key
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY", "sk-emergent-2Dc22E1D490B04d869")

# ==================== MODELS ====================

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    email: str
    name: str

class SkinScan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    image_base64: str
    disease_detected: str
    confidence_score: float
    risk_level: str  # Low, Moderate, High
    heatmap_base64: Optional[str] = None
    scan_date: datetime = Field(default_factory=datetime.utcnow)
    metadata: Optional[Dict[str, Any]] = None

class ScanCreate(BaseModel):
    user_id: str
    image_base64: str

class MedicalReport(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    scan_id: str
    user_id: str
    disease_name: str
    confidence: float
    summary: str
    symptoms: List[str]
    causes: List[str]
    precautions: List[str]
    lifestyle_recommendations: List[str]
    when_to_consult: str
    risk_level: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class VoiceConversation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    messages: List[Dict[str, str]]  # [{"role": "user/assistant", "content": "..."}]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ConversationMessage(BaseModel):
    user_id: str
    message: str
    conversation_id: Optional[str] = None

# ==================== SKIN DISEASE DETECTION ====================

# Simulated skin disease detection (in production, this would use a trained model)
SKIN_DISEASES = [
    "Acne",
    "Eczema",
    "Psoriasis",
    "Melanoma",
    "Basal Cell Carcinoma",
    "Rosacea",
    "Vitiligo",
    "Contact Dermatitis",
    "Fungal Infection",
    "Seborrheic Keratosis"
]

def validate_skin_image(image_array: np.ndarray) -> Dict[str, Any]:
    """Validate if image is suitable for skin analysis"""
    # Check blur using Laplacian variance
    gray = cv2.cvtColor(image_array, cv2.COLOR_RGB2GRAY)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    is_blurry = laplacian_var < 100
    
    # Check brightness
    brightness = np.mean(image_array)
    is_too_dark = brightness < 50
    is_too_bright = brightness > 200
    
    # Simple skin tone detection (heuristic)
    hsv = cv2.cvtColor(image_array, cv2.COLOR_RGB2HSV)
    lower_skin = np.array([0, 20, 70], dtype=np.uint8)
    upper_skin = np.array([20, 255, 255], dtype=np.uint8)
    skin_mask = cv2.inRange(hsv, lower_skin, upper_skin)
    skin_ratio = np.count_nonzero(skin_mask) / (image_array.shape[0] * image_array.shape[1])
    
    has_skin = skin_ratio > 0.1
    
    return {
        "is_valid": not is_blurry and not is_too_dark and not is_too_bright and has_skin,
        "is_blurry": is_blurry,
        "is_too_dark": is_too_dark,
        "is_too_bright": is_too_bright,
        "has_skin": has_skin,
        "blur_score": float(laplacian_var),
        "brightness": float(brightness),
        "skin_ratio": float(skin_ratio)
    }

def detect_skin_disease(image_base64: str) -> Dict[str, Any]:
    """Detect skin disease from image (simulated with random prediction)"""
    # Decode base64 image
    image_data = base64.b64decode(image_base64.split(',')[1] if ',' in image_base64 else image_base64)
    image = Image.open(io.BytesIO(image_data))
    image_array = np.array(image)
    
    # Validate image
    validation = validate_skin_image(image_array)
    if not validation["is_valid"]:
        return {
            "success": False,
            "validation": validation
        }
    
    # Simulate disease detection (in production, use trained model)
    import random
    random.seed(hash(image_base64) % 1000000)
    
    disease = random.choice(SKIN_DISEASES)
    confidence = random.uniform(0.75, 0.98)
    
    # Determine risk level
    if disease in ["Melanoma", "Basal Cell Carcinoma"]:
        risk_level = "High"
    elif disease in ["Psoriasis", "Eczema", "Rosacea"]:
        risk_level = "Moderate"
    else:
        risk_level = "Low"
    
    # Generate simple heatmap (Grad-CAM simulation)
    heatmap = generate_heatmap(image_array)
    
    return {
        "success": True,
        "disease": disease,
        "confidence": confidence,
        "risk_level": risk_level,
        "heatmap_base64": heatmap,
        "validation": validation
    }

def generate_heatmap(image_array: np.ndarray) -> str:
    """Generate a simulated Grad-CAM heatmap"""
    # Create a simple heatmap (in production, use actual Grad-CAM)
    height, width = image_array.shape[:2]
    
    # Create center-focused heatmap
    y, x = np.ogrid[:height, :width]
    center_y, center_x = height // 2, width // 2
    heatmap = np.exp(-((x - center_x)**2 + (y - center_y)**2) / (2 * (min(height, width) / 4)**2))
    heatmap = (heatmap * 255).astype(np.uint8)
    
    # Apply colormap
    heatmap_colored = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)
    
    # Overlay on original image
    overlay = cv2.addWeighted(image_array, 0.6, heatmap_colored, 0.4, 0)
    
    # Convert to base64
    _, buffer = cv2.imencode('.png', cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
    heatmap_base64 = base64.b64encode(buffer).decode('utf-8')
    
    return f"data:image/png;base64,{heatmap_base64}"

# ==================== MEDICAL REPORT GENERATION ====================

async def generate_medical_report_content(disease: str, confidence: float, risk_level: str) -> Dict[str, Any]:
    """Generate detailed medical report using LLM"""
    
    prompt = f"""You are a medical AI assistant specializing in dermatology. Generate a detailed medical report for the following skin condition:

Disease Detected: {disease}
Confidence Level: {confidence * 100:.1f}%
Risk Level: {risk_level}

Provide a structured medical report in JSON format with the following fields:
- summary: A brief overview of the condition (2-3 sentences)
- symptoms: List of 4-6 common symptoms
- causes: List of 3-5 possible causes
- precautions: List of 5-7 precautionary measures
- lifestyle_recommendations: List of 4-6 lifestyle changes
- when_to_consult: A paragraph explaining when to see a dermatologist

Be professional, clear, and helpful. Focus on patient education.

Respond ONLY with valid JSON."""
    
    try:
        chat_client = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"medical_report_{disease}_{int(confidence*100)}",
            system_message="You are a medical AI assistant. Always respond with valid JSON only."
        ).with_model("openai", "gpt-4o-mini")
        
        user_message = UserMessage(text=prompt)
        content = await chat_client.send_message(user_message)
        
        # Try to extract JSON from response
        if '```json' in content:
            content = content.split('```json')[1].split('```')[0].strip()
        elif '```' in content:
            content = content.split('```')[1].split('```')[0].strip()
        
        report_data = json.loads(content)
        return report_data
    except Exception as e:
        logging.error(f"Error generating medical report: {str(e)}")
        # Fallback to template
        return {
            "summary": f"{disease} is a skin condition that requires medical attention. This AI-generated report provides general information.",
            "symptoms": ["Skin changes", "Discoloration", "Texture changes", "Possible discomfort"],
            "causes": ["Genetic factors", "Environmental triggers", "Immune response"],
            "precautions": ["Keep skin clean", "Avoid irritants", "Use gentle products", "Protect from sun", "Monitor changes"],
            "lifestyle_recommendations": ["Maintain healthy diet", "Stay hydrated", "Reduce stress", "Get adequate sleep"],
            "when_to_consult": "Consult a dermatologist if symptoms persist, worsen, or if you notice rapid changes."
        }

def generate_pdf_report(report: MedicalReport, scan: SkinScan) -> bytes:
    """Generate PDF medical report"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    story = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1A237E'),
        spaceAfter=30
    )
    story.append(Paragraph("Dermalynx AI Medical Report", title_style))
    story.append(Spacer(1, 0.2*inch))
    
    # Report details
    data = [
        ['Report ID:', report.id],
        ['Date:', report.created_at.strftime('%Y-%m-%d %H:%M:%S')],
        ['Disease Detected:', report.disease_name],
        ['Confidence:', f"{report.confidence * 100:.1f}%"],
        ['Risk Level:', report.risk_level]
    ]
    
    table = Table(data, colWidths=[2*inch, 4*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#E3F2FD')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))
    story.append(table)
    story.append(Spacer(1, 0.3*inch))
    
    # Summary
    story.append(Paragraph("<b>Summary</b>", styles['Heading2']))
    story.append(Paragraph(report.summary, styles['BodyText']))
    story.append(Spacer(1, 0.2*inch))
    
    # Symptoms
    story.append(Paragraph("<b>Common Symptoms</b>", styles['Heading2']))
    for symptom in report.symptoms:
        story.append(Paragraph(f"• {symptom}", styles['BodyText']))
    story.append(Spacer(1, 0.2*inch))
    
    # Causes
    story.append(Paragraph("<b>Possible Causes</b>", styles['Heading2']))
    for cause in report.causes:
        story.append(Paragraph(f"• {cause}", styles['BodyText']))
    story.append(Spacer(1, 0.2*inch))
    
    # Precautions
    story.append(Paragraph("<b>Precautionary Measures</b>", styles['Heading2']))
    for precaution in report.precautions:
        story.append(Paragraph(f"• {precaution}", styles['BodyText']))
    story.append(Spacer(1, 0.2*inch))
    
    # Lifestyle
    story.append(Paragraph("<b>Lifestyle Recommendations</b>", styles['Heading2']))
    for rec in report.lifestyle_recommendations:
        story.append(Paragraph(f"• {rec}", styles['BodyText']))
    story.append(Spacer(1, 0.2*inch))
    
    # When to consult
    story.append(Paragraph("<b>When to Consult a Dermatologist</b>", styles['Heading2']))
    story.append(Paragraph(report.when_to_consult, styles['BodyText']))
    story.append(Spacer(1, 0.3*inch))
    
    # Disclaimer
    disclaimer_style = ParagraphStyle(
        'Disclaimer',
        parent=styles['BodyText'],
        fontSize=8,
        textColor=colors.grey
    )
    story.append(Paragraph(
        "<b>Disclaimer:</b> This is an AI-generated report for informational purposes only. "
        "It is not a substitute for professional medical advice, diagnosis, or treatment. "
        "Always seek the advice of a qualified healthcare provider.",
        disclaimer_style
    ))
    
    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()

# ==================== VOICE AI ASSISTANT ====================

async def chat_with_dermatologist(message: str, conversation_history: List[Dict[str, str]]) -> str:
    """Chat with AI dermatologist"""
    
    system_prompt = """You are a virtual dermatologist AI assistant. You help patients understand skin conditions, 
provide general guidance, and recommend when to see a real dermatologist. You are empathetic, professional, and clear.

Key guidelines:
- Ask follow-up questions about symptoms if needed
- Provide educational information about skin conditions
- Always recommend consulting a real dermatologist for diagnosis and treatment
- Be supportive and understanding
- Keep responses concise and actionable
- Use simple, non-medical language when possible"""
    
    try:
        # Create a session ID from conversation history
        session_id = f"derma_chat_{len(conversation_history)}"
        
        chat_client = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_prompt
        ).with_model("openai", "gpt-4o-mini")
        
        user_message = UserMessage(text=message)
        response = await chat_client.send_message(user_message)
        
        return response
    except Exception as e:
        logging.error(f"Error in chat: {str(e)}")
        return "I apologize, but I'm having trouble responding right now. Please try again or consult with a dermatologist directly."

# ==================== API ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Dermalynx AI API", "version": "1.0.0"}

# User routes
@api_router.post("/users", response_model=User)
async def create_user(user: UserCreate):
    user_dict = User(**user.dict()).dict()
    await db.users.insert_one(user_dict)
    return User(**user_dict)

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

# Scan routes
@api_router.post("/scans")
async def create_scan(scan_data: ScanCreate):
    """Process skin scan and detect disease"""
    try:
        # Detect disease
        detection_result = detect_skin_disease(scan_data.image_base64)
        
        if not detection_result["success"]:
            return {
                "success": False,
                "error": "Image validation failed",
                "validation": detection_result["validation"]
            }
        
        # Create scan record
        scan = SkinScan(
            user_id=scan_data.user_id,
            image_base64=scan_data.image_base64,
            disease_detected=detection_result["disease"],
            confidence_score=detection_result["confidence"],
            risk_level=detection_result["risk_level"],
            heatmap_base64=detection_result["heatmap_base64"],
            metadata=detection_result["validation"]
        )
        
        await db.scans.insert_one(scan.dict())
        
        # Generate medical report
        report_content = await generate_medical_report_content(
            detection_result["disease"],
            detection_result["confidence"],
            detection_result["risk_level"]
        )
        
        medical_report = MedicalReport(
            scan_id=scan.id,
            user_id=scan_data.user_id,
            disease_name=detection_result["disease"],
            confidence=detection_result["confidence"],
            risk_level=detection_result["risk_level"],
            **report_content
        )
        
        await db.reports.insert_one(medical_report.dict())
        
        return {
            "success": True,
            "scan": scan.dict(),
            "report": medical_report.dict()
        }
    except Exception as e:
        logging.error(f"Error processing scan: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/scans/user/{user_id}")
async def get_user_scans(user_id: str):
    """Get all scans for a user"""
    scans = await db.scans.find({"user_id": user_id}).sort("scan_date", -1).to_list(100)
    return scans

@api_router.get("/scans/{scan_id}")
async def get_scan(scan_id: str):
    """Get specific scan"""
    scan = await db.scans.find_one({"id": scan_id})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return scan

# Report routes
@api_router.get("/reports/{scan_id}")
async def get_report(scan_id: str):
    """Get medical report for scan"""
    report = await db.reports.find_one({"scan_id": scan_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@api_router.get("/reports/{scan_id}/pdf")
async def download_report_pdf(scan_id: str):
    """Download PDF report"""
    report = await db.reports.find_one({"scan_id": scan_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    scan = await db.scans.find_one({"id": scan_id})
    
    pdf_bytes = generate_pdf_report(MedicalReport(**report), SkinScan(**scan))
    
    # Save temporarily
    pdf_path = f"/tmp/report_{scan_id}.pdf"
    with open(pdf_path, 'wb') as f:
        f.write(pdf_bytes)
    
    return FileResponse(
        pdf_path,
        media_type='application/pdf',
        filename=f"dermalynx_report_{scan_id}.pdf"
    )

# Voice AI routes
@api_router.post("/chat")
async def chat_endpoint(message_data: ConversationMessage):
    """Chat with AI dermatologist"""
    try:
        # Get or create conversation
        if message_data.conversation_id:
            conversation = await db.conversations.find_one({"id": message_data.conversation_id})
            if not conversation:
                raise HTTPException(status_code=404, detail="Conversation not found")
            conversation_obj = VoiceConversation(**conversation)
        else:
            # Create new conversation
            conversation_obj = VoiceConversation(
                user_id=message_data.user_id,
                messages=[]
            )
        
        # Get AI response
        ai_response = await chat_with_dermatologist(message_data.message, conversation_obj.messages)
        
        # Update conversation
        conversation_obj.messages.append({"role": "user", "content": message_data.message})
        conversation_obj.messages.append({"role": "assistant", "content": ai_response})
        conversation_obj.updated_at = datetime.utcnow()
        
        # Save conversation
        await db.conversations.update_one(
            {"id": conversation_obj.id},
            {"$set": conversation_obj.dict()},
            upsert=True
        )
        
        return {
            "success": True,
            "conversation_id": conversation_obj.id,
            "response": ai_response
        }
    except Exception as e:
        logging.error(f"Error in chat: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/conversations/user/{user_id}")
async def get_user_conversations(user_id: str):
    """Get all conversations for a user"""
    conversations = await db.conversations.find({"user_id": user_id}).sort("updated_at", -1).to_list(50)
    return conversations

@api_router.get("/conversations/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get specific conversation"""
    conversation = await db.conversations.find_one({"id": conversation_id})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
