import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  Download,
  Eye,
  Filter
} from 'lucide-react';
import clsx from 'clsx';
import { AnalysisResult } from '../App';

interface AnalysisResultsProps {
  result: AnalysisResult;
  onBack: () => void;
}

type SeverityFilter = 'all' | 'HIGH' | 'MEDIUM' | 'LOW' | 'COMPLIANT';

export const AnalysisResults: React.FC<AnalysisResultsProps> = ({ result, onBack }) => {
  const [selectedClause, setSelectedClause] = useState<number | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');

  const getSeverityColor = (severity: string) => {
    switch (severity.toUpperCase()) {
      case 'HIGH': return 'text-red-600 bg-red-50 border-red-200';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'LOW': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity.toUpperCase()) {
      case 'HIGH': return AlertTriangle;
      case 'MEDIUM': return Info;
      case 'LOW': return Info;
      default: return CheckCircle;
    }
  };

  const filteredViolations = result.violations.filter(violation => {
    if (severityFilter === 'all') return true;
    return violation.analysis.severity.toUpperCase() === severityFilter;
  });

  // Reset selected clause when filter changes
  useEffect(() => {
    setSelectedClause(null);
  }, [severityFilter]);

  const downloadReport = () => {
    const reportData = {
      document: result.document_info,
      summary: result.summary,
      violations: result.violations.map(v => ({
        clause_id: v.clause_id,
        severity: v.analysis.severity,
        violation_type: v.analysis.violation_type,
        explanation: v.analysis.explanation,
        recommendations: v.analysis.recommendations
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nda-analysis-${result.document_info.filename}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Dashboard</span>
        </button>
        
        <button
          onClick={downloadReport}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>Download Report</span>
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Analysis Results</h1>
            <p className="text-gray-600">{result.document_info.filename}</p>
          </div>
          
          <div className={clsx(
            'px-4 py-2 rounded-full border font-semibold',
            result.summary.overall_risk_level === 'HIGH' ? 'text-red-600 bg-red-50 border-red-200' :
            result.summary.overall_risk_level === 'MEDIUM' ? 'text-yellow-600 bg-yellow-50 border-yellow-200' :
            'text-green-600 bg-green-50 border-green-200'
          )}>
            {result.summary.overall_risk_level} RISK
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{result.summary.total_clauses_analyzed}</div>
            <div className="text-sm text-gray-600">Total Clauses</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{result.summary.violations_summary.high_risk}</div>
            <div className="text-sm text-gray-600">High Risk</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{result.summary.violations_summary.medium_risk}</div>
            <div className="text-sm text-gray-600">Medium Risk</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{result.summary.violations_summary.compliant}</div>
            <div className="text-sm text-gray-600">Compliant</div>
          </div>
        </div>

        {result.summary.requires_legal_review && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <span className="font-semibold text-red-800">Legal Review Required</span>
            </div>
            <p className="text-red-700 mt-1">
              This document contains high-risk violations that require immediate legal attention.
            </p>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4 mb-6">
        <Filter className="w-5 h-5 text-gray-500" />
        <span className="font-medium text-gray-700">Filter by severity:</span>
        
        {(['all', 'HIGH', 'MEDIUM', 'LOW', 'COMPLIANT'] as SeverityFilter[]).map(filter => (
          <button
            key={filter}
            onClick={() => setSeverityFilter(filter)}
            className={clsx(
              'px-3 py-1 rounded-full text-sm font-medium transition-colors',
              severityFilter === filter
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            )}
          >
            {filter === 'all' ? 'All' : filter}
          </button>
        ))}
      </div>

      {/* Violations List */}
      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Clause Analysis ({filteredViolations.length})
          </h2>
          
          {filteredViolations.map((violation, index) => {
            const Icon = getSeverityIcon(violation.analysis.severity);
            
            return (
              <div
                key={violation.clause_id}
                className={clsx(
                  'p-4 rounded-lg border cursor-pointer transition-all duration-200',
                  selectedClause === index
                    ? 'border-blue-300 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                )}
                onClick={() => setSelectedClause(index)}
              >
                <div className="flex items-start space-x-3">
                  <Icon className={clsx('w-5 h-5 mt-0.5', 
                    violation.analysis.severity === 'HIGH' ? 'text-red-500' :
                    violation.analysis.severity === 'MEDIUM' ? 'text-yellow-500' :
                    violation.analysis.severity === 'LOW' ? 'text-blue-500' :
                    'text-green-500'
                  )} />
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900">
                        Clause {violation.clause_id}
                      </span>
                      <span className={clsx(
                        'px-2 py-1 rounded text-xs font-medium border',
                        getSeverityColor(violation.analysis.severity)
                      )}>
                        {violation.analysis.severity}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-700 line-clamp-2">
                      {violation.clause_text}
                    </p>
                    
                    <p className="text-xs text-gray-500 mt-2">
                      {violation.analysis.violation_type} • Confidence: {Math.round(violation.analysis.confidence * 100)}%
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Detailed View */}
        <div className="lg:sticky lg:top-8">
          {selectedClause !== null && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Clause {filteredViolations[selectedClause].clause_id} Details
              </h3>
              
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Full Text</h4>
                  <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                    {filteredViolations[selectedClause].clause_text}
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Analysis</h4>
                  <p className="text-sm text-gray-700">
                    {filteredViolations[selectedClause].analysis.explanation}
                  </p>
                </div>
                
                {filteredViolations[selectedClause].analysis.specific_issues && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Specific Issues</h4>
                    <ul className="text-sm text-gray-700 space-y-1">
                      {filteredViolations[selectedClause].analysis.specific_issues?.map((issue, i) => (
                        <li key={i} className="flex items-start space-x-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span>{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Recommendations</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {filteredViolations[selectedClause].analysis.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                {filteredViolations[selectedClause].similar_clauses.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Similar Approved Clauses</h4>
                    <div className="space-y-2">
                      {filteredViolations[selectedClause].similar_clauses.map((similar, i) => (
                        <div key={i} className="text-sm bg-green-50 p-3 rounded border border-green-200">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-green-800">
                              Similarity: {Math.round(similar.similarity_score * 100)}%
                            </span>
                            <span className="text-xs text-green-600">{similar.filename}</span>
                          </div>
                          <p className="text-green-700">{similar.clause_text.substring(0, 150)}...</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {selectedClause === null && (
            <div className="bg-gray-50 rounded-lg p-8 text-center">
              <Eye className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Select a clause to view detailed analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};