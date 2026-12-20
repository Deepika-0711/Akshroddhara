import React from 'react';
import { ScrollText, Heart, Shield, ExternalLink } from 'lucide-react';

export default function Footer({ onNavigate }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-forest-950 text-parchment-200 border-t border-gold-600/30 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-forest-800">
          
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest-800 border border-gold-500/40 text-gold-300 flex items-center justify-center font-serif font-bold text-xl">
                ಅ
              </div>
              <div>
                <span className="font-serif font-bold text-xl text-parchment-50">
                  ಅಕ್ಷರೋದ್ಧಾರ
                </span>
                <span className="block text-xs uppercase tracking-widest text-gold-400 font-medium">
                  Aksharoddhaara
                </span>
              </div>
            </div>

            <p className="font-kannada text-gold-300 text-sm">
              ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ.
            </p>

            <p className="text-xs sm:text-sm text-parchment-300 leading-relaxed max-w-sm">
              An open digital preservation initiative committed to recovering damaged Kannada historical inscriptions, copper plates, and manuscripts while upholding strict paleographic truth.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-gold-400">
              Navigation
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('landing')}
                  className="hover:text-gold-300 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('landing', 'how-it-works')}
                  className="hover:text-gold-300 transition-colors"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('landing', 'principles')}
                  className="hover:text-gold-300 transition-colors"
                >
                  Preservation Principles
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('landing', 'about')}
                  className="hover:text-gold-300 transition-colors"
                >
                  About the Project
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('workspace')}
                  className="text-gold-300 hover:text-gold-200 font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  <span>Document Workspace</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Preservation & Standards */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-gold-400">
              Ethical Epigraphy
            </h4>
            <div className="p-4 rounded-xl bg-forest-900/80 border border-forest-800 text-xs text-parchment-300 space-y-2">
              <div className="flex items-center gap-2 text-gold-300 font-semibold">
                <Shield className="w-4 h-4 text-gold-400" />
                <span>Zero Hallucination Policy</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Aksharoddhaara never replaces faded historical records with unverified machine generation. All reconstructions require scholarly confirmation.
              </p>
            </div>
            <div className="text-[11px] text-parchment-400">
              Engineered with React 19, Tailwind CSS, Express, and Unicode Kannada typography.
            </div>
          </div>

        </div>

        {/* Bottom copyright line */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-parchment-400 gap-4">
          <div>
            &copy; {currentYear} ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara). Developed for the preservation of Kannada historical heritage.
          </div>
          <div className="flex items-center gap-1">
            <span>Built with care for historical manuscripts</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
