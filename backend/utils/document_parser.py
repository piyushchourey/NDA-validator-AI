import pdfplumber
from docx import Document
import os
from typing import Dict, List
import logging

logger = logging.getLogger(__name__)

class DocumentParser:
    
    @staticmethod
    def parse_pdf(file_path: str) -> Dict[str, any]:
        """Parse PDF document and extract text and metadata"""
        try:
            text_content = ""
            pages = []
            
            with pdfplumber.open(file_path) as pdf:
                for i, page in enumerate(pdf.pages):
                    page_text = page.extract_text() or ""
                    text_content += page_text + "\n\n"
                    pages.append({
                        "page_number": i + 1,
                        "text": page_text
                    })
            
            return {
                "content": text_content.strip(),
                "pages": pages,
                "total_pages": len(pages),
                "file_type": "pdf"
            }
            
        except Exception as e:
            logger.error(f"Error parsing PDF {file_path}: {str(e)}")
            raise ValueError(f"Failed to parse PDF: {str(e)}")
    
    @staticmethod
    def parse_docx(file_path: str) -> Dict[str, any]:
        """Parse DOCX document and extract text and metadata"""
        try:
            doc = Document(file_path)
            paragraphs = []
            full_text = ""
            
            for i, paragraph in enumerate(doc.paragraphs):
                para_text = paragraph.text.strip()
                if para_text:
                    paragraphs.append({
                        "paragraph_number": i + 1,
                        "text": para_text
                    })
                    full_text += para_text + "\n\n"
            
            return {
                "content": full_text.strip(),
                "paragraphs": paragraphs,
                "total_paragraphs": len(paragraphs),
                "file_type": "docx"
            }
            
        except Exception as e:
            logger.error(f"Error parsing DOCX {file_path}: {str(e)}")
            raise ValueError(f"Failed to parse DOCX: {str(e)}")
    
    @staticmethod
    def parse_document(file_path: str) -> Dict[str, any]:
        """Parse document based on file extension"""
        file_ext = os.path.splitext(file_path)[1].lower()
        
        if file_ext == ".pdf":
            return DocumentParser.parse_pdf(file_path)
        elif file_ext in [".docx", ".doc"]:
            return DocumentParser.parse_docx(file_path) 
        else:
            raise ValueError(f"Unsupported file type: {file_ext}")
    
    @staticmethod
    def extract_clauses(content: str) -> List[Dict[str, any]]:
        """Extract potential clauses from document content"""
        # Split content into sentences/clauses
        import re
        
        # Split on periods, but be careful with abbreviations
        sentences = re.split(r'(?<!\w\.\w.)(?<![A-Z][a-z]\.)(?<=\.|\!|\?)\s', content)
        
        clauses = []
        for i, sentence in enumerate(sentences):
            sentence = sentence.strip()
            if len(sentence) > 20:  # Filter out very short sentences
                clauses.append({
                    "clause_id": i + 1,
                    "text": sentence,
                    "word_count": len(sentence.split()),
                    "char_count": len(sentence)
                })
        
        return clauses