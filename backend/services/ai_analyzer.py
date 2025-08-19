import os
from typing import List, Dict, Any
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.schema import HumanMessage, SystemMessage
from core.config import settings
import logging

logger = logging.getLogger(__name__)

class AIAnalyzer:
    def __init__(self):
        if not settings.google_api_key:
            raise ValueError("Google API key not found. Please set GOOGLE_API_KEY in .env file")
        
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=settings.google_api_key,
            temperature=0.1
        )
    
    def analyze_clause_violations(self, new_clause: str, similar_clauses: List[Dict]) -> Dict[str, Any]:
        """Analyze if a clause violates established patterns"""
        
        if not similar_clauses:
            return {
                "violation_type": "NEW_CLAUSE",
                "severity": "MEDIUM",
                "explanation": "This clause has no similar precedent in approved NDAs",
                "recommendations": ["Review this clause carefully as it's novel"],
                "confidence": 0.8
            }
        
        # Prepare context from similar clauses
        similar_context = "\n".join([
            f"Approved Clause {i+1} (similarity: {clause['similarity_score']:.2f}): {clause['clause_text'][:200]}..."
            for i, clause in enumerate(similar_clauses[:3])
        ])
        
        system_message = """You are an expert legal AI assistant specializing in NDA (Non-Disclosure Agreement) analysis. 
        Your task is to identify potential violations or concerning differences between a new clause and established approved clauses.
        
        Analyze the new clause against similar approved clauses and identify:
        1. Severity: HIGH (major legal concerns), MEDIUM (needs review), LOW (minor differences)
        2. Violation type: RESTRICTIVE (more restrictive than approved), PERMISSIVE (less restrictive), AMBIGUOUS (unclear terms), NEW_CLAUSE (no precedent)
        3. Specific concerns and recommendations
        
        Be precise and focus on legal implications, not just textual differences."""
        
        human_message = f"""
        NEW CLAUSE TO ANALYZE:
        {new_clause}
        
        SIMILAR APPROVED CLAUSES:
        {similar_context}
        
        Please provide analysis in the following JSON format:
        {{
            "violation_type": "HIGH|MEDIUM|LOW",
            "severity": "RESTRICTIVE|PERMISSIVE|AMBIGUOUS|NEW_CLAUSE|COMPLIANT",
            "explanation": "Detailed explanation of the concern",
            "specific_issues": ["List of specific issues found"],
            "recommendations": ["List of recommended actions"],
            "confidence": 0.0-1.0
        }}
        """
        
        try:
            messages = [
                SystemMessage(content=system_message),
                HumanMessage(content=human_message)
            ]
            
            response = self.llm.invoke(messages)
            
            # Parse the response (assuming it returns JSON-like structure)
            # For simplicity, we'll create a structured response
            result = self._parse_ai_response(response.content, new_clause, similar_clauses)
            return result
            
        except Exception as e:
            logger.error(f"Error in AI analysis: {str(e)}")
            return {
                "violation_type": "ANALYSIS_ERROR",
                "severity": "UNKNOWN",
                "explanation": f"Failed to analyze clause: {str(e)}",
                "recommendations": ["Manual review required"],
                "confidence": 0.0
            }
    
    def _parse_ai_response(self, response_text: str, new_clause: str, similar_clauses: List[Dict]) -> Dict[str, Any]:
        """Parse AI response and ensure proper structure"""
        try:
            import json
            import re
            
            # Try to extract JSON from response
            json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
            if json_match:
                json_str = json_match.group()
                result = json.loads(json_str)
                
                # Validate and ensure required fields
                required_fields = ["violation_type", "severity", "explanation", "confidence"]
                for field in required_fields:
                    if field not in result:
                        result[field] = "UNKNOWN" if field != "confidence" else 0.5
                
                return result
        except:
            pass
        
        # Fallback: analyze using simple heuristics
        return self._heuristic_analysis(new_clause, similar_clauses, response_text)
    
    def _heuristic_analysis(self, new_clause: str, similar_clauses: List[Dict], ai_response: str) -> Dict[str, Any]:
        """Fallback heuristic analysis when AI parsing fails"""
        
        # Simple keyword-based analysis
        restrictive_keywords = ["shall not", "prohibited", "forbidden", "restricted", "limited"]
        permissive_keywords = ["may", "allowed", "permitted", "optional"]
        
        new_clause_lower = new_clause.lower()
        
        # Count restrictive vs permissive language
        restrictive_count = sum(1 for keyword in restrictive_keywords if keyword in new_clause_lower)
        permissive_count = sum(1 for keyword in permissive_keywords if keyword in new_clause_lower)
        
        # Compare with similar clauses
        avg_similarity = sum(clause['similarity_score'] for clause in similar_clauses) / len(similar_clauses) if similar_clauses else 0
        
        if avg_similarity < 0.6:
            severity = "HIGH"
            violation_type = "NEW_CLAUSE"
        elif restrictive_count > permissive_count + 2:
            severity = "MEDIUM"
            violation_type = "RESTRICTIVE"
        elif permissive_count > restrictive_count + 2:
            severity = "MEDIUM" 
            violation_type = "PERMISSIVE"
        else:
            severity = "LOW"
            violation_type = "COMPLIANT"
        
        return {
            "violation_type": violation_type,
            "severity": severity,
            "explanation": f"Clause analysis based on similarity ({avg_similarity:.2f}) and language patterns. AI response: {ai_response[:200]}...",
            "specific_issues": [f"Similarity score: {avg_similarity:.2f}", f"Restrictive terms: {restrictive_count}", f"Permissive terms: {permissive_count}"],
            "recommendations": ["Consider manual legal review", "Compare with similar approved clauses"],
            "confidence": 0.6 if avg_similarity > 0.7 else 0.4
        }
    
    def generate_summary_report(self, violations: List[Dict], document_info: Dict) -> Dict[str, Any]:
        """Generate a comprehensive summary report"""
        
        high_violations = [v for v in violations if v.get('severity') == 'HIGH']
        medium_violations = [v for v in violations if v.get('severity') == 'MEDIUM']
        low_violations = [v for v in violations if v.get('severity') == 'LOW']
        
        total_clauses = len(violations)
        violation_rate = len([v for v in violations if v.get('severity') in ['HIGH', 'MEDIUM']]) / total_clauses if total_clauses > 0 else 0
        
        overall_risk = "HIGH" if len(high_violations) > 0 else "MEDIUM" if len(medium_violations) > 0 else "LOW"
        
        return {
            "document_name": document_info.get('filename', 'Unknown'),
            "analysis_date": document_info.get('upload_date'),
            "total_clauses_analyzed": total_clauses,
            "violations_summary": {
                "high_risk": len(high_violations),
                "medium_risk": len(medium_violations),
                "low_risk": len(low_violations),
                "compliant": total_clauses - len(high_violations) - len(medium_violations) - len(low_violations)
            },
            "overall_risk_level": overall_risk,
            "violation_rate": round(violation_rate * 100, 2),
            "key_recommendations": [
                "Review all HIGH severity violations immediately",
                "Consider legal counsel for MEDIUM violations",
                "Document any approved deviations"
            ] if high_violations or medium_violations else ["Document appears compliant with approved NDAs"],
            "requires_legal_review": len(high_violations) > 0 or len(medium_violations) > 2
        }

# Global instance
ai_analyzer = AIAnalyzer()