import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
import WorkspacePage from './pages/WorkspacePage';
import Toast from './components/Toast';

export default function App() {
  const [activePage, setActivePage] = useState('landing');
  const [toast, setToast] = useState(null);

  // Sync title when switching view
  useEffect(() => {
    if (activePage === 'workspace') {
      document.title = 'Document Workspace | ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara)';
    } else {
      document.title = 'ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara) — AI-assisted Kannada Historical Document Restoration';
    }
  }, [activePage]);

  const handleShowToast = ({ message, type = 'info' }) => {
    setToast({ message, type });
  };

  const handleNavigate = (page, sectionId = null) => {
    setActivePage(page);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-parchment-50 text-charcoal-900 selection:bg-gold-200 selection:text-forest-900">
      
      {/* Top Navigation */}
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      {/* Main Page View Switcher */}
      <div className="flex-1">
        {activePage === 'landing' ? (
          <LandingPage
            onOpenWorkspace={() => handleNavigate('workspace')}
          />
        ) : (
          <WorkspacePage
            onNavigateHome={() => handleNavigate('landing')}
            onShowToast={handleShowToast}
          />
        )}
      </div>

      {/* Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* Notification Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

    </div>
  );
}
