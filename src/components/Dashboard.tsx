import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Shield, 
  TrendingUp, 
  Clock,
  Upload,
  Search,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { StatsCard } from './StatsCard';
import { RecentActivity } from './RecentActivity';

type View = 'dashboard' | 'upload-approved' | 'analyze' | 'results';

interface DashboardProps {
  onNavigate: (view: View) => void;
}

interface SystemStats {
  vector_store: {
    total_vectors: number;
    total_documents: number;
    dimension: number;
  };
  approved_documents: number;
  system_status: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemStats();
  }, []);

  const fetchSystemStats = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/v1/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Upload Approved NDA',
      description: 'Add a new reference document to the system',
      icon: Upload,
      color: 'bg-green-500',
      action: () => onNavigate('upload-approved')
    },
    {
      title: 'Analyze New NDA',
      description: 'Validate a document against approved NDAs',
      icon: Search,
      color: 'bg-blue-500',
      action: () => onNavigate('analyze')
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Welcome to NDA Clause Validator</h2>
            <p className="text-blue-100 text-lg">
              AI-powered analysis to ensure your NDAs comply with approved standards
            </p>
          </div>
          <Shield className="w-16 h-16 text-blue-200" />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6">
        {quickActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <button
              key={index}
              onClick={action.action}
              className="bg-white rounded-xl p-6 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 text-left group"
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">{action.title}</h3>
                  <p className="text-gray-600 text-sm">{action.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-4 gap-6">
        <StatsCard
          title="Approved Documents"
          value={stats?.approved_documents || 0}
          icon={FileText}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
        <StatsCard
          title="Total Clauses"
          value={stats?.vector_store.total_vectors || 0}
          icon={Shield}
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <StatsCard
          title="Vector Dimension"
          value={stats?.vector_store.dimension || 0}
          icon={TrendingUp}
          color="text-purple-600"
          bgColor="bg-purple-50"
        />
        <StatsCard
          title="System Status"
          value={stats?.system_status === 'operational' ? 'Online' : 'Offline'}
          icon={stats?.system_status === 'operational' ? CheckCircle : AlertTriangle}
          color={stats?.system_status === 'operational' ? 'text-green-600' : 'text-red-600'}
          bgColor={stats?.system_status === 'operational' ? 'bg-green-50' : 'bg-red-50'}
        />
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Clock className="w-5 h-5" />
            <span>Getting Started</span>
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-gray-900">Upload Approved NDAs</p>
                <p className="text-sm text-gray-600">Start by uploading your approved NDA documents to build the reference database</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-gray-300 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-gray-900">Analyze New Documents</p>
                <p className="text-sm text-gray-600">Once you have reference documents, you can analyze new NDAs for violations</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-2 h-2 bg-gray-300 rounded-full mt-2"></div>
              <div>
                <p className="font-medium text-gray-900">Review Results</p>
                <p className="text-sm text-gray-600">Get detailed analysis with severity ratings and recommendations</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};