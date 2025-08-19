from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from typing import List, Dict, Any, Optional
import os
import uuid
from datetime import datetime

from utils.document_parser import DocumentParser
from utils.storage import save_uploaded_file, move_file
from services.vector_store import vector_store
from services.ai_analyzer import ai_analyzer
from core.config import settings

nda_router = APIRouter()

@nda_router.post("/upload/approved")
async def upload_approved_nda(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """Upload and process an approved NDA document"""
    
    # Validate file
    if file.size > settings.max_file_size:
        raise HTTPException(status_code=413, detail="File too large")
    
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in settings.allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported file type")
    
    try:
        # Save file
        file_content = await file.read()
        file_id = str(uuid.uuid4())
        filename = f"{file_id}_{file.filename}"
        file_path = save_uploaded_file(file_content, filename, "approved")
        
        # Process document in background
        background_tasks.add_task(process_approved_document, file_path, file.filename, file_id)
        
        return {
            "message": "Approved NDA uploaded successfully",
            "file_id": file_id,
            "filename": file.filename,
            "status": "processing"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")

@nda_router.post("/analyze")
async def analyze_new_nda(file: UploadFile = File(...)):
    """Analyze a new NDA against approved documents"""
    
    # Validate file
    if file.size > settings.max_file_size:
        raise HTTPException(status_code=413, detail="File too large")
    
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in settings.allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported file type")
    
    try:
        # Save file temporarily
        file_content = await file.read()
        file_id = str(uuid.uuid4())
        filename = f"{file_id}_{file.filename}"
        file_path = save_uploaded_file(file_content, filename, "pending")
        
        # Parse document
        parsed_doc = DocumentParser.parse_document(file_path)
        clauses = DocumentParser.extract_clauses(parsed_doc["content"])
        
        # Analyze each clause
        violations = []
        for clause in clauses:
            # Find similar clauses in approved documents
            similar_clauses = vector_store.search_similar_clauses(clause["text"], k=5)
            
            # Analyze for violations
            analysis = ai_analyzer.analyze_clause_violations(clause["text"], similar_clauses)
            
            violation_data = {
                "clause_id": clause["clause_id"],
                "clause_text": clause["text"],
                "analysis": analysis,
                "similar_clauses": similar_clauses[:3]  # Top 3 for display
            }
            violations.append(violation_data)
        
        # Generate summary report
        document_info = {
            "filename": file.filename,
            "upload_date": datetime.now().isoformat(),
            "file_id": file_id
        }
        
        summary = ai_analyzer.generate_summary_report(
            [v["analysis"] for v in violations], 
            document_info
        )
        
        # Clean up temporary file
        os.remove(file_path)
        
        return {
            "analysis_id": file_id,
            "document_info": document_info,
            "summary": summary,
            "violations": violations,
            "total_clauses": len(clauses)
        }
        
    except Exception as e:
        # Clean up on error
        if 'file_path' in locals() and os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Error analyzing document: {str(e)}")

@nda_router.get("/stats")
async def get_system_stats():
    """Get system statistics"""
    
    try:
        vector_stats = vector_store.get_stats()
        
        # Count files in directories
        approved_dir = os.path.join(settings.upload_dir, "approved")
        approved_count = len([f for f in os.listdir(approved_dir) if os.path.isfile(os.path.join(approved_dir, f))]) if os.path.exists(approved_dir) else 0
        
        return {
            "vector_store": vector_stats,
            "approved_documents": approved_count,
            "system_status": "operational"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stats: {str(e)}")

@nda_router.get("/approved-documents")
async def list_approved_documents():
    """List all approved documents"""
    
    try:
        approved_dir = os.path.join(settings.upload_dir, "approved")
        if not os.path.exists(approved_dir):
            return {"documents": []}
        
        documents = []
        for filename in os.listdir(approved_dir):
            if os.path.isfile(os.path.join(approved_dir, filename)):
                file_path = os.path.join(approved_dir, filename)
                stat = os.stat(file_path)
                
                documents.append({
                    "filename": filename,
                    "upload_date": datetime.fromtimestamp(stat.st_ctime).isoformat(),
                    "file_size": stat.st_size
                })
        
        return {"documents": documents}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error listing documents: {str(e)}")

async def process_approved_document(file_path: str, original_filename: str, file_id: str):
    """Background task to process approved document"""
    
    try:
        # Parse document
        parsed_doc = DocumentParser.parse_document(file_path)
        clauses = DocumentParser.extract_clauses(parsed_doc["content"])
        
        # Add to vector store
        metadata = {
            "file_id": file_id,
            "filename": original_filename,
            "upload_date": datetime.now().isoformat(),
            "document_type": "approved_nda",
            "total_clauses": len(clauses)
        }
        
        vector_store.add_document(parsed_doc["content"], clauses, metadata)
        
        print(f"Successfully processed approved document: {original_filename}")
        
    except Exception as e:
        print(f"Error processing approved document {original_filename}: {str(e)}")