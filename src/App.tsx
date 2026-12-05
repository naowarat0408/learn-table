import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { DashboardPage } from './components/DashboardPage';
import { Layout, type NavTab } from './components/Layout';
import { MasterDataPage } from './components/MasterDataPage';
import { OfferingsPage } from './components/OfferingsPage';
import { PrintTimetablePage } from './components/PrintTimetablePage';
import { SchedulerPage } from './components/SchedulerPage';

const AppContent: React.FC = () => {
  const { loading } = useApp();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        กำลังโหลดข้อมูลระบบจัดตารางสอน...
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} onChangeTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
      {activeTab === 'master-data' && <MasterDataPage />}
      {activeTab === 'offerings' && <OfferingsPage />}
      {activeTab === 'scheduler' && <SchedulerPage />}
      {activeTab === 'print-view' && <PrintTimetablePage />}
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
