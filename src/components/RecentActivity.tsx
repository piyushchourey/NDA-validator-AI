import React from 'react';
import { Clock, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

interface ActivityItem {
  id: string;
  type: 'upload' | 'analysis' | 'approval';
  title: string;
  description: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error';
}

interface RecentActivityProps {
  activities?: ActivityItem[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ activities = [] }) => {
  const defaultActivities: ActivityItem[] = [
    {
      id: '1',
      type: 'upload',
      title: 'Standard NDA Template v2.1',
      description: 'Approved document uploaded successfully',
      timestamp: '2 hours ago',
      status: 'success'
    },
    {
      id: '2',
      type: 'analysis',
      title: 'Client Agreement Analysis',
      description: '3 violations found, requires review',
      timestamp: '4 hours ago',
      status: 'warning'
    },
    {
      id: '3',
      type: 'upload',
      title: 'Vendor NDA Template',
      description: 'Processing completed',
      timestamp: '1 day ago',
      status: 'success'
    }
  ];

  const displayActivities = activities.length > 0 ? activities : defaultActivities;

  const getIcon = (type: string, status: string) => {
    if (status === 'success') return CheckCircle;
    if (status === 'warning') return AlertTriangle;
    return FileText;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-4">
      {displayActivities.map((activity) => {
        const Icon = getIcon(activity.type, activity.status);
        return (
          <div key={activity.id} className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
            <Icon className={`w-5 h-5 mt-0.5 ${getStatusColor(activity.status)}`} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{activity.title}</p>
              <p className="text-sm text-gray-600">{activity.description}</p>
              <div className="flex items-center mt-1 text-xs text-gray-500">
                <Clock className="w-3 h-3 mr-1" />
                {activity.timestamp}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};