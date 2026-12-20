import React from 'react';
import { UploadCloud, Wand2, FileText, CheckCheck, ArrowRight } from 'lucide-react';

const stages = [
  {
    step: '01',
    title: 'Upload a Document',
    kannadaTitle: 'ದಾಖಲೆ ಅಪ್‌ಲೋಡ್',
    description: 'Provide high-resolution digital photographs or scans of stone inscriptions (ಶಿಲಾಶಾಸನ), copper plates (ತಾಮ್ರಶಾಸನ), or palm-leaf folios (ತಾಳೆಗರಿ) in PNG, JPG, or WEBP formats.',
    icon: UploadCloud,
    highlights: ['Multi-format ingest', 'Up to 15 MB limit', 'Preserves original fidelity']
  },
  {
    step: '02',
    title: 'Enhance Readability',
    kannadaTitle: 'ಸ್ಪಷ್ಟತೆ ವರ್ಧನೆ',
    description: 'Apply non-destructive optical filtering—including illumination leveling, adaptive binarization, and local contrast balancing—to separate weathered Kannada strokes from physical stone grain and stains.',
    icon: Wand2,
    highlights: ['Adaptive binarization', 'Stain suppression', 'Stroke edge recovery']
  },
  {
    step: '03',
    title: 'Extract & Inspect Kannada Text',
    kannadaTitle: 'ಕನ್ನಡ ಪಠ್ಯ ಗ್ರಹಣ',
    description: 'Run specialized historical Kannada OCR to identify characters, conjuncts (ಒತ್ತಕ್ಷರ), and symbols, generating transparent transcription candidates with confidence attribution per glyph.',
    icon: FileText,
    highlights: ['Epigraphical glyph parsing', 'Halegannada & modern rules', 'Per-character confidence']
  },
  {
    step: '04',
    title: 'Review Uncertain Text',
    kannadaTitle: 'ಸಂಶಯಾಸ್ಪದ ಅಕ್ಷರ ಪರಿಶೀಲನೆ',
    description: 'Examine flagged, eroded, or broken characters in a side-by-side review bench. Possible AI reconstructions are explicitly isolated with caution labels, requiring human verification before adoption.',
    icon: CheckCheck,
    highlights: ['Clear AI vs. original split', 'Human-in-the-loop sign-off', 'No synthetic hallucination']
  }
];

export default function HowItWorks({ onOpenWorkspace }) {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-parchment-100/60 border-y border-parchment-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-100 border border-gold-300 text-gold-800 text-xs font-semibold uppercase tracking-wider">
            Step-by-Step Restoration Pipeline
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal-900">
            How Aksharoddhaara Works
          </h2>
          <p className="text-base sm:text-lg text-charcoal-600 font-normal">
            A rigorous, four-stage workflow engineered to assist epigraphists, historians, and language enthusiasts without compromising historical fidelity.
          </p>
        </div>

        {/* 4 Stages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stages.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="relative bg-parchment-25 rounded-2xl p-6 manuscript-border shadow-parchment hover:shadow-parchment-lg transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
              >
                <div>
                  {/* Step Number & Icon Header */}
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-mono text-2xl font-bold text-gold-600/70 group-hover:text-gold-700 transition-colors">
                      {stage.step}
                    </span>
                    <div className="w-12 h-12 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center border border-forest-200/60 group-hover:bg-forest-800 group-hover:text-parchment-50 transition-all duration-300">
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Titles */}
                  <div className="mb-3">
                    <h3 className="text-lg font-bold text-charcoal-900 group-hover:text-forest-900 transition-colors">
                      {stage.title}
                    </h3>
                    <p className="text-xs font-kannada text-gold-700 font-medium">
                      {stage.kannadaTitle}
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-charcoal-600 leading-relaxed mb-6">
                    {stage.description}
                  </p>
                </div>

                {/* Highlights List */}
                <div className="pt-4 border-t border-parchment-200/70 space-y-1.5">
                  {stage.highlights.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-[11px] text-charcoal-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-forest-600 shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Bar */}
        <div className="mt-14 p-6 sm:p-8 rounded-2xl bg-forest-900 text-parchment-50 border border-gold-500/30 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-lg sm:text-xl font-serif font-bold text-parchment-50">
              Ready to test a document in the workspace?
            </h4>
            <p className="text-xs sm:text-sm text-parchment-200">
              Try with your own image or load one of our digitized archival manuscript samples.
            </p>
          </div>
          <button
            onClick={onOpenWorkspace}
            className="shrink-0 px-6 py-3 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-semibold transition-colors flex items-center gap-2 shadow-sm text-sm"
          >
            <span>Open Document Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
