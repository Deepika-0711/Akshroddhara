import React from 'react';
import { ArrowRight, Compass, Sparkles, BookOpen, Layers, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function HeroSection({ onOpenWorkspace, onExploreHowItWorks }) {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-16 md:pb-28">
      {/* Subtle background ambient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gold-300/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Headlines & Editorial */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            
            {/* Tagline Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-forest-50 border border-forest-200/80 text-forest-800 text-xs sm:text-sm font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-gold-600" />
              <span className="font-kannada text-base tracking-wide text-forest-900">ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ</span>
              <span className="text-charcoal-400 hidden sm:inline">|</span>
              <span className="hidden sm:inline text-xs text-charcoal-600 font-normal">Digital Kannada Epigraphy Lab</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-extrabold text-charcoal-900 tracking-tight leading-[1.15]">
              Every Faded Letter <br className="hidden sm:inline" />
              <span className="text-forest-800 italic underline decoration-gold-400/60 decoration-wavy decoration-1 underline-offset-8">
                Holds a Story.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-charcoal-700 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              Aksharoddhaara is an ethical digital preservation environment built for historical Kannada manuscripts, palm leaves (ತಾಳೆಗರಿ), and weathered stone inscriptions. We advance document readability through non-destructive image enhancement, specialized epigraphical OCR, and transparent human-reviewed AI glyph reconstructions—keeping historical fact distinct from synthetic speculation.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={onOpenWorkspace}
                id="hero-restore-cta"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-parchment-50 font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2.5 border border-gold-500/40 group"
              >
                <span>Restore a Document</span>
                <ArrowRight className="w-4 h-4 text-gold-300 group-hover:translate-x-1 transition-transform" />
              </button>
              
              <button
                onClick={onExploreHowItWorks}
                id="hero-explore-cta"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-parchment-100 hover:bg-parchment-200 text-charcoal-800 font-medium transition-colors flex items-center justify-center gap-2 border border-parchment-300"
              >
                <Compass className="w-4 h-4 text-forest-700" />
                <span>Explore How It Works</span>
              </button>
            </div>

            {/* Trust & Scholarly Ethos Badges */}
            <div className="pt-6 border-t border-parchment-200/80 grid grid-cols-2 sm:grid-cols-3 gap-4 text-left">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest-700 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-xs font-semibold text-charcoal-800">Non-Destructive</h2>
                  <p className="text-[11px] text-charcoal-500 leading-snug">Original source images remain untouched</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest-700 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-xs font-semibold text-charcoal-800">Strict Provenance</h2>
                  <p className="text-[11px] text-charcoal-500 leading-snug">Clear separation of source vs. AI hypothesis</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 col-span-2 sm:col-span-1">
                <CheckCircle2 className="w-4 h-4 text-forest-700 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-xs font-semibold text-charcoal-800">Kannada Epigraphy</h2>
                  <p className="text-[11px] text-charcoal-500 leading-snug">Halegannada & modern Kannada support</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Visual Composition with Old Kannada Manuscript & Modern Digital Lab */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              {/* Outer decorative card frame with antique gold accent */}
              <div className="p-3 sm:p-4 rounded-3xl bg-parchment-100 manuscript-border shadow-parchment-lg">
                <div className="relative overflow-hidden rounded-2xl bg-charcoal-900 border border-gold-600/30">
                  <img
                    src="/assets/hero-manuscript.jpg"
                    alt="Historical Kannada palm leaf manuscript undergoing spectral conservation analysis in a digital restoration laboratory"
                    className="w-full h-auto object-cover transform hover:scale-[1.02] transition-transform duration-700"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/80 via-transparent to-transparent pointer-events-none" />
                  
                  {/* Overlay laboratory caption card */}
                  <div className="absolute bottom-3 left-3 right-3 p-3 rounded-xl bg-charcoal-900/90 backdrop-blur-md border border-parchment-200/20 text-parchment-50">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono text-gold-400 font-semibold tracking-wider text-[10px]">
                        CONSERVATION PROTOCOL • KND-EPIGRAPHY
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        Spectral Scan Ready
                      </span>
                    </div>
                    <p className="text-xs text-parchment-200 font-serif italic">
                      Halegannada palm-leaf folio (ತಾಳೆಗರಿ) scanned under optical enhancement grid
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating decorative metric badge */}
              <div className="hidden sm:flex absolute -top-5 -left-5 p-3.5 rounded-2xl bg-parchment-25 manuscript-border shadow-parchment items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center font-bold text-lg font-serif">
                  ಕ
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">Epigraphical Era</div>
                  <div className="text-xs font-semibold text-charcoal-900">Kadamba to Hoysala Scripts</div>
                </div>
              </div>

              {/* Floating review assurance badge */}
              <div className="hidden sm:flex absolute -bottom-5 -right-5 p-3.5 rounded-2xl bg-parchment-25 manuscript-border shadow-parchment items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-forest-50 text-forest-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-forest-700" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500">Integrity Principle</div>
                  <div className="text-xs font-semibold text-charcoal-900">Human Scholar Supervised</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
