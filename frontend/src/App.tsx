import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './components/AuthPage';
import { Layout, type NavTab } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { CropsView } from './components/CropsView';
import { KnowledgeView } from './components/KnowledgeView';
import { ScansView } from './components/ScansView';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Loading KrishiSetu...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'crops' && <CropsView />}
      {activeTab === 'knowledge' && <KnowledgeView />}
      {activeTab === 'scans' && <ScansView />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
