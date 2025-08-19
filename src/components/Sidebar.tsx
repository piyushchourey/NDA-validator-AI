import React from 'react';
import { 
  LayoutDashboard, 
  Upload, 
  Search, 
  FileText, 
  BarChart3,
  Settings
} from 'lucide-react';
import clsx from 'clsx';

type View = 'dashboard' | 'upload-approved' | 'analyze' | 'results';

interface SidebarProps {
  currentView: View;
  onNavigate: (view: View) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate }) => {
  const menuItems = [
    {
      id: 'dashboard' as View,
      label: 'Dashboard',
      icon: LayoutDashboard,
      description: 'Overview & stats'
    },
    {
      id: 'upload-approved' as View,
      label: 'Upload Approved',
      icon: Upload,
      description: 'Add reference NDAs'
    },
    {
      id: 'analyze' as View,
      label: 'Analyze NDA',
      icon: Search,
      description: 'Validate new document'
    }
  ];

  return (
    <aside className="fixed left-0 top-16 w-64 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-6">
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={clsx(
                  'w-full flex items-center space-x-3 px-3 py-3 rounded-lg text-left transition-colors duration-200',
                  isActive
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <Icon className={clsx('w-5 h-5', isActive ? 'text-blue-700' : 'text-gray-500')} />
                <div>
                  <div className="font-medium">{item.label}</div>
                  <div className="text-xs text-gray-500">{item.description}</div>
                </div>
              </button>
            );
          })}
        </nav>
        
        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Tools
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center space-x-3 px-3 py-2 text-sm text-gray-600">
              <BarChart3 className="w-4 h-4" />
              <span>Analytics</span>
            </div>
            <div className="flex items-center space-x-3 px-3 py-2 text-sm text-gray-600">
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};