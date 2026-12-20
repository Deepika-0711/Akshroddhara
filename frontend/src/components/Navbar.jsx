import React, { useState, useEffect } from 'react';
import { ScrollText, Sparkles, Menu, X, ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import { fetchHealth } from '../services/api';

export default function Navbar({ activePage, setActivePage }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backendHealth, setBackendHealth] = useState({ online: false, checking: true });

  useEffect(() => {
    let isMounted = true;
    fetchHealth()
      .then((data) => {
        if (isMounted) {
          setBackendHealth({
            online: data.status === 'healthy',
            checking: false,
            version: data.version
          });
        }
      })
      .catch(() => {
        if (isMounted) {
          setBackendHealth({ online: false, checking: false });
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleNavClick = (page, sectionId = null) => {
    setActivePage(page);
    setMobileMenuOpen(false);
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
    <header className="sticky top-0 z-50 glass-panel border-b border-parchment-300/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Identity */}
          <button
            onClick={() => handleNavClick('landing')}
            className="flex items-center gap-3.5 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 rounded-lg p-1"
            aria-label="Go to Aksharoddhaara Home"
          >
            <div className="w-12 h-12 rounded-xl bg-forest-800 text-parchment-50 flex items-center justify-center shadow-md border border-gold-500/40 group-hover:bg-forest-700 transition-colors">
              <span className="font-serif font-bold text-2xl text-gold-300">ಅ</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-xl sm:text-2xl text-forest-900 tracking-tight">
                  ಅಕ್ಷರೋದ್ಧಾರ
                </span>
                <span className="text-xs uppercase tracking-widest text-gold-700 font-semibold hidden sm:inline-block border-l border-parchment-300 pl-2">
                  Aksharoddhaara
                </span>
              </div>
              <p className="text-xs text-charcoal-600 font-kannada italic">
                ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2" aria-label="Main Navigation">
            <button
              onClick={() => handleNavClick('landing')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                activePage === 'landing'
                  ? 'text-forest-800 bg-forest-50/80 font-semibold'
                  : 'text-charcoal-700 hover:text-forest-900 hover:bg-parchment-100'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('landing', 'how-it-works')}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-charcoal-700 hover:text-forest-900 hover:bg-parchment-100 transition-colors"
            >
              How It Works
            </button>
            <button
              onClick={() => handleNavClick('landing', 'principles')}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-charcoal-700 hover:text-forest-900 hover:bg-parchment-100 transition-colors"
            >
              Principles
            </button>
            <button
              onClick={() => handleNavClick('landing', 'about')}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-charcoal-700 hover:text-forest-900 hover:bg-parchment-100 transition-colors"
            >
              About
            </button>

            {/* Backend Connectivity Status Indicator */}
            <div 
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-parchment-100 border border-parchment-300 ml-2"
              title={backendHealth.online ? 'Backend Express API is online and healthy' : 'Backend is connecting...'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendHealth.online ? 'bg-emerald-600 animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span className="text-charcoal-600 text-[11px] font-medium">
                {backendHealth.online ? 'API Online' : 'API Connecting'}
              </span>
            </div>
          </nav>

          {/* Action Button */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              onClick={() => handleNavClick('workspace')}
              id="nav-restore-cta"
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all flex items-center gap-2 border ${
                activePage === 'workspace'
                  ? 'bg-forest-900 text-parchment-50 border-gold-500/50 ring-2 ring-gold-400/30'
                  : 'bg-forest-800 text-parchment-50 hover:bg-forest-700 border-gold-600/40 hover:shadow-md'
              }`}
            >
              <ScrollText className="w-4 h-4 text-gold-300" />
              <span>Restore a Document</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => handleNavClick('workspace')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-forest-800 text-parchment-50"
            >
              Workspace
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-charcoal-700 hover:bg-parchment-200 focus:outline-none"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-parchment-200 bg-parchment-50 px-4 pt-3 pb-6 space-y-2">
          <button
            onClick={() => handleNavClick('landing')}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-charcoal-800 hover:bg-parchment-100"
          >
            Home
          </button>
          <button
            onClick={() => handleNavClick('landing', 'how-it-works')}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-charcoal-800 hover:bg-parchment-100"
          >
            How It Works
          </button>
          <button
            onClick={() => handleNavClick('landing', 'principles')}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-charcoal-800 hover:bg-parchment-100"
          >
            Preservation Principles
          </button>
          <button
            onClick={() => handleNavClick('landing', 'about')}
            className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-charcoal-800 hover:bg-parchment-100"
          >
            About
          </button>
          <div className="pt-2">
            <button
              onClick={() => handleNavClick('workspace')}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-forest-800 text-parchment-50 font-semibold"
            >
              <ScrollText className="w-5 h-5 text-gold-300" />
              <span>Restore a Document</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
