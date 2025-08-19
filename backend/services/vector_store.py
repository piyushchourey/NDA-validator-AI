import os
import pickle
import faiss
import numpy as np
import warnings
from typing import List, Dict, Any
from sentence_transformers import SentenceTransformer
from core.config import settings
import logging

# Suppress the specific deprecation warning about encoder_attention_mask
warnings.filterwarnings("ignore", message=".*encoder_attention_mask.*is deprecated.*")

logger = logging.getLogger(__name__)

class VectorStore:
    def __init__(self):
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        self.dimension = 384  # Dimension of all-MiniLM-L6-v2
        self.index = None
        self.documents = []
        self.metadata = []
        self.load_index()
    
    def load_index(self):
        """Load existing FAISS index and metadata"""
        index_path = os.path.join(settings.vector_store_path, "faiss_index.bin")
        metadata_path = os.path.join(settings.vector_store_path, "metadata.pkl")
        documents_path = os.path.join(settings.vector_store_path, "documents.pkl")
        
        try:
            if os.path.exists(index_path):
                self.index = faiss.read_index(index_path)
                logger.info(f"Loaded FAISS index with {self.index.ntotal} vectors")
            else:
                self.index = faiss.IndexFlatIP(self.dimension)
                logger.info("Created new FAISS index")
            
            if os.path.exists(metadata_path):
                with open(metadata_path, 'rb') as f:
                    self.metadata = pickle.load(f)
            
            if os.path.exists(documents_path):
                with open(documents_path, 'rb') as f:
                    self.documents = pickle.load(f)
                    
        except Exception as e:
            logger.error(f"Error loading index: {str(e)}")
            self.index = faiss.IndexFlatIP(self.dimension)
            self.documents = []
            self.metadata = []
    
    def save_index(self):
        """Save FAISS index and metadata to disk"""
        try:
            index_path = os.path.join(settings.vector_store_path, "faiss_index.bin")
            metadata_path = os.path.join(settings.vector_store_path, "metadata.pkl")
            documents_path = os.path.join(settings.vector_store_path, "documents.pkl")
            
            faiss.write_index(self.index, index_path)
            
            with open(metadata_path, 'wb') as f:
                pickle.dump(self.metadata, f)
            
            with open(documents_path, 'wb') as f:
                pickle.dump(self.documents, f)
                
            logger.info("Saved FAISS index and metadata")
            
        except Exception as e:
            logger.error(f"Error saving index: {str(e)}")
            raise
    
    def add_document(self, content: str, clauses: List[Dict], metadata: Dict):
        """Add document and its clauses to the vector store"""
        try:
            # Encode clauses
            clause_texts = [clause['text'] for clause in clauses]
            if not clause_texts:
                return
                
            embeddings = self.model.encode(clause_texts)
            embeddings = embeddings.astype('float32')
            
            # Normalize embeddings for cosine similarity
            faiss.normalize_L2(embeddings)
            
            # Add to index
            self.index.add(embeddings)
            
            # Store metadata for each clause
            for i, clause in enumerate(clauses):
                clause_metadata = {
                    **metadata,
                    "clause_id": clause.get("clause_id", i),
                    "clause_text": clause["text"],
                    "word_count": clause.get("word_count", 0),
                    "char_count": clause.get("char_count", 0)
                }
                self.metadata.append(clause_metadata)
            
            # Store document
            doc_data = {
                "content": content,
                "clauses": clauses,
                "metadata": metadata
            }
            self.documents.append(doc_data)
            
            self.save_index()
            logger.info(f"Added document with {len(clauses)} clauses to vector store")
            
        except Exception as e:
            logger.error(f"Error adding document to vector store: {str(e)}")
            raise
    
    def search_similar_clauses(self, query_text: str, k: int = 5) -> List[Dict]:
        """Search for similar clauses in the vector store"""
        try:
            if self.index.ntotal == 0:
                return []
            
            # Encode query
            query_embedding = self.model.encode([query_text])
            query_embedding = query_embedding.astype('float32')
            
            # Normalize for cosine similarity
            faiss.normalize_L2(query_embedding)
            
            # Search
            scores, indices = self.index.search(query_embedding, min(k, self.index.ntotal))
            
            results = []
            for score, idx in zip(scores[0], indices[0]):
                if idx < len(self.metadata):
                    result = {
                        **self.metadata[idx],
                        "similarity_score": float(score)
                    }
                    results.append(result)
            
            return results
            
        except Exception as e:
            logger.error(f"Error searching similar clauses: {str(e)}")
            return []
    
    def get_stats(self) -> Dict[str, Any]:
        """Get vector store statistics"""
        return {
            "total_vectors": self.index.ntotal if self.index else 0,
            "total_documents": len(self.documents),
            "dimension": self.dimension
        }

# Global instance
vector_store = VectorStore()