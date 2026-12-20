import React from 'react';
import { Landmark, Compass, Award, History } from 'lucide-react';

export default function AboutSection() {
  return (
    <section id="about" className="py-20 md:py-28 bg-parchment-100/70 border-t border-parchment-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Historical context & narrative */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-100 border border-gold-300 text-gold-800 text-xs font-semibold uppercase tracking-wider">
              <History className="w-3.5 h-3.5 text-gold-700" />
              <span>Cultural Heritage & Epigraphical Mission</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal-900 leading-tight">
              Revitalizing Fifteen Centuries of Kannada Epigraphy
            </h2>

            <div className="space-y-4 text-sm sm:text-base text-charcoal-700 leading-relaxed">
              <p>
                From the celebrated 5th-century <strong className="text-forest-900 font-semibold">Halmidi inscription</strong> (ಹಲ್ಮಿಡಿ ಶಾಸನ) through the majestic stone carvings of the <strong className="text-forest-900 font-semibold">Badami Chalukyas</strong>, <strong className="text-forest-900 font-semibold">Gangas</strong>, <strong className="text-forest-900 font-semibold">Rashtrakutas</strong>, <strong className="text-forest-900 font-semibold">Hoysalas</strong>, and <strong className="text-forest-900 font-semibold">Vijayanagara empire</strong>, Karnataka holds one of the world's dense repositories of epigraphical heritage—numbering over 25,000 documented inscriptions.
              </p>
              <p>
                However, time and weathering pose an existential threat. Monsoon rain, lichen growth, human encroachment, and natural erosion blur delicate incisions on stone and decompose fragile palm-leaf folios (ತಾಳೆಗರಿ). Traditional paper estampages (ಇಂಪ್ರೆಷನ್‌ಗಳು) often capture imperfect shadows or introduce subjective bias.
              </p>
              <p>
                <strong className="text-forest-900 font-semibold">ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara)</strong> was created to serve as an accessible, high-precision digital lab bench. By pairing non-destructive image enhancement with script-aware Kannada OCR and transparent AI reconstruction suggestions, we empower researchers to decode lost passages while fiercely protecting epigraphical truth.
              </p>
            </div>

            {/* Historical Timeline Milestone Cards */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-parchment-25 manuscript-border">
                <span className="font-mono text-xs font-bold text-gold-700">c. 450 CE</span>
                <h3 className="font-serif font-bold text-sm text-charcoal-900 mt-1">Halmidi Inscription</h3>
                <p className="text-[11px] text-charcoal-500 mt-0.5">Earliest verified Kannada epigraph in Kadamba script</p>
              </div>
              <div className="p-4 rounded-xl bg-parchment-25 manuscript-border">
                <span className="font-mono text-xs font-bold text-gold-700">6th–12th C. CE</span>
                <h3 className="font-serif font-bold text-sm text-charcoal-900 mt-1">Old Kannada (Halegannada)</h3>
                <p className="text-[11px] text-charcoal-500 mt-0.5">Evolution of rounded letterforms under Chalukyas & Hoysalas</p>
              </div>
              <div className="p-4 rounded-xl bg-parchment-25 manuscript-border">
                <span className="font-mono text-xs font-bold text-gold-700">14th C. Onward</span>
                <h3 className="font-serif font-bold text-sm text-charcoal-900 mt-1">Vijayanagara & Paper Era</h3>
                <p className="text-[11px] text-charcoal-500 mt-0.5">Refined calligraphy across copper plates and palm-leaf manuscripts</p>
              </div>
            </div>
          </div>

          {/* Right Column: Visual Callout Box with Quote */}
          <div className="lg:col-span-5">
            <div className="p-8 rounded-3xl bg-forest-900 text-parchment-50 border border-gold-500/40 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gold-400/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="w-12 h-12 rounded-xl bg-forest-800 text-gold-300 flex items-center justify-center mb-6 border border-gold-500/30">
                <Landmark className="w-6 h-6" />
              </div>

              <blockquote className="font-serif text-lg sm:text-xl italic text-parchment-100 leading-snug mb-6">
                "An inscription is not merely dead stone; it is the living voice of ancestors speaking through chiselled stone across millenniums."
              </blockquote>

              <div className="border-t border-forest-700 pt-4 flex items-center justify-between">
                <div>
                  <div className="font-serif font-bold text-sm text-parchment-50">Dr. B. L. Rice</div>
                  <div className="text-xs text-parchment-300">Pioneer of Epigraphia Carnatica</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-gold-500/20 text-gold-300 flex items-center justify-center font-serif text-sm font-bold">
                  ಇ
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
