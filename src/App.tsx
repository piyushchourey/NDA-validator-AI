import React, { useState } from 'react';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { AnalysisResults } from './components/AnalysisResults';
import { Dashboard } from './components/Dashboard';
import { Sidebar } from './components/Sidebar';

type View = 'dashboard' | 'upload-approved' | 'analyze' | 'results';

export interface AnalysisResult {
  analysis_id: string;
  document_info: {
    filename: string;
    upload_date: string;
    file_id: string;
  };
  summary: {
    document_name: string;
    total_clauses_analyzed: number;
    violations_summary: {
      high_risk: number;
      medium_risk: number;
      low_risk: number;
      compliant: number;
    };
    overall_risk_level: string;
    violation_rate: number;
    requires_legal_review: boolean;
  };
  violations: Array<{
    clause_id: number;
    clause_text: string;
    analysis: {
      violation_type: string;
      severity: string;
      explanation: string;
      specific_issues?: string[];
      recommendations: string[];
      confidence: number;
    };
    similar_clauses: Array<{
      clause_text: string;
      similarity_score: number;
      filename: string;
    }>;
  }>;
  total_clauses: number;
}

function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setAnalysisResult(result);
    setCurrentView('results');
  };

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentView} />;
      case 'upload-approved':
        return (
          <UploadSection
            mode="approved"
            onSuccess={() => setCurrentView('dashboard')}
          />
        );
      case 'analyze':
        return (
          <UploadSection
            mode="analyze"
            onAnalysisComplete={handleAnalysisComplete}
          />
        );
      case 'results':
        return analysisResult ? (
          <AnalysisResults
            result={analysisResult}
            onBack={() => setCurrentView('dashboard')}
          />
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No analysis results available</p>
          </div>
        );
      default:
        return <Dashboard onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="flex">
        <Sidebar currentView={currentView} onNavigate={setCurrentView} />
        
        <main className="flex-1 ml-64">
          <div className="max-w-7xl mx-auto px-6 py-8">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;