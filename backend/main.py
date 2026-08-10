from database import get_connection
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ai_workflow import app as ai_app
from pdf_reader import extract_text_from_pdf


app = FastAPI(title="AIVOA QMS API")


# React frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ComplaintRequest(BaseModel):
    complaint: str


# Convert AI assessment into risk level
def determine_risk_level(risk_assessment):
    text = str(risk_assessment).lower()

    if "risk level: high" in text or "high risk" in text or "critical" in text:
        return "High"

    if "risk level: low" in text or "low risk" in text:
        return "Low"

    if "risk level: medium" in text or "medium risk" in text or "moderate" in text:
        return "Medium"

    return "Medium"


@app.get("/")
def home():
    return {"message": "AIVOA QMS Backend is running"}


# Text complaint analysis
@app.post("/analyze")
def analyze_complaint(request: ComplaintRequest):

    result = ai_app.invoke({
        "complaint": request.complaint,
        "extracted_info": "",
        "completeness": "",
        "risk_assessment": "",
        "risk_level": ""
    })

    risk_level = result.get(
        "risk_level",
        determine_risk_level(result["risk_assessment"])
    )

    status = "New"

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO complaints
        (
            complaint_text,
            extracted_info,
            completeness,
            risk_assessment,
            source,
            risk_level,
            status
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (
            request.complaint,
            result["extracted_info"],
            result["completeness"],
            result["risk_assessment"],
            "text",
            risk_level,
            status
        )
    )

    conn.commit()
    cursor.close()
    conn.close()

    return {
        "extracted_info": result["extracted_info"],
        "completeness": result["completeness"],
        "risk_assessment": result["risk_assessment"],
        "risk_level": risk_level,
        "status": status
    }


# PDF complaint analysis
@app.post("/analyze-pdf")
async def analyze_pdf(file: UploadFile = File(...)):

    file_bytes = await file.read()

    complaint_text = extract_text_from_pdf(file_bytes)

    if not complaint_text:
        return {
            "error": "Could not extract text from the PDF."
        }

    result = ai_app.invoke({
        "complaint": complaint_text,
        "extracted_info": "",
        "completeness": "",
        "risk_assessment": "",
        "risk_level": ""
    })

    risk_level = result.get(
        "risk_level",
        determine_risk_level(result["risk_assessment"])
    )

    status = "New"

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO complaints
        (
            complaint_text,
            extracted_info,
            completeness,
            risk_assessment,
            source,
            risk_level,
            status
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (
            complaint_text,
            result["extracted_info"],
            result["completeness"],
            result["risk_assessment"],
            "pdf",
            risk_level,
            status
        )
    )

    conn.commit()
    cursor.close()
    conn.close()

    return {
        "extracted_info": result["extracted_info"],
        "completeness": result["completeness"],
        "risk_assessment": result["risk_assessment"],
        "risk_level": risk_level,
        "status": status
    }


# Get complaint history
@app.get("/complaints")
def get_complaints():

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        SELECT
            id,
            complaint_text,
            extracted_info,
            completeness,
            risk_assessment,
            source,
            risk_level,
            status,
            created_at
        FROM complaints
        ORDER BY id DESC
        """
    )

    rows = cursor.fetchall()

    cursor.close()
    conn.close()

    return [
        {
            "id": row[0],
            "complaint_text": row[1],
            "extracted_info": row[2],
            "completeness": row[3],
            "risk_assessment": row[4],
            "source": row[5],
            "risk_level": row[6],
            "status": row[7],
            "created_at": row[8]
        }
        for row in rows
    ]


# Update complaint status
@app.put("/complaints/{complaint_id}/status")
def update_complaint_status(complaint_id: int, status: str):

    allowed_statuses = [
        "New",
        "Under Review",
        "Closed"
    ]

    if status not in allowed_statuses:
        return {
            "error": "Invalid status. Use New, Under Review, or Closed."
        }

    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        UPDATE complaints
        SET status = %s
        WHERE id = %s
        RETURNING id, status
        """,
        (status, complaint_id)
    )

    updated_row = cursor.fetchone()

    conn.commit()
    cursor.close()
    conn.close()

    if not updated_row:
        return {
            "error": "Complaint not found."
        }

    return {
        "id": updated_row[0],
        "status": updated_row[1],
        "message": "Complaint status updated successfully."
    }