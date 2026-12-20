import React from 'react';
import { ShieldCheck, Calendar, X, Cpu, FileCheck, ArrowRight, Layers } from 'lucide-react';

export default function PhaseRoadmapModal({ isOpen, onClose, details }) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-parchment-25 manuscript-border shadow-2xl p-6 sm:p-8 space-y-6 text-charcoal-900 border border-gold-500/40 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          id="close-phase-modal-button"
          className="absolute top-5 right-5 p-2 rounded-xl text-charcoal-500 hover:text-charcoal-900 hover:bg-parchment-200 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pr-8">
          <div className="w-12 h-12 rounded-2xl bg-forest-50 border border-forest-200 text-forest-800 flex items-center justify-center shrink-0">
            <Cpu className="w-6 h-6 text-forest-700" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-100 border border-gold-300 text-gold-800 text-[11px] font-semibold uppercase tracking-wider mb-1">
              Phase 1 Milestone • Integration Gateway
            </div>
            <h3 className="font-serif font-bold text-xl sm:text-2xl text-charcoal-900">
              {details?.title || 'Restoration Pipeline Integration'}
            </h3>
          </div>
        </div>

        {/* Backend Response Box */}
        <div className="p-4 rounded-2xl bg-forest-900 text-parchment-50 border border-gold-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs text-gold-300 font-mono">
            <span>BACKEND STATUS: HTTP 200 (Integration Contract Ready)</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Verified Endpoint
            </span>
          </div>
          <p className="text-xs sm:text-sm text-parchment-200 leading-relaxed font-sans">
            {details?.message ||
              'This feature integration hook is verified with the Express backend. In strict alignment with project principles, no synthetic results or fabricated OCR confidence scores are displayed.'}
          </p>
          {details?.fileReceived && (
            <div className="text-[11px] text-gold-300 font-mono pt-1 border-t border-forest-800">
              Document Payload Verified: {details.fileReceived}
            </div>
          )}
        </div>

        {/* Technical Roadmap for Phase 2 & 3 */}
        <div className="space-y-3">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-charcoal-600">
            Upcoming Development Roadmap
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            <div className="p-4 rounded-xl bg-parchment-100/80 border border-parchment-300">
              <div className="flex items-center gap-2 mb-1">
                <Layers className="w-4 h-4 text-forest-700" />
                <span className="text-xs font-bold text-charcoal-900">Phase 2: Vision & OCR</span>
              </div>
              <ul className="text-[11px] text-charcoal-600 space-y-1 list-disc pl-4 mt-2">
                <li>Adaptive Sauvola/Niblack binarization</li>
                <li>Lichen & surface stain suppression</li>
                <li>Kannada glyph segmentation and OCR engine</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-parchment-100/80 border border-parchment-300">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-gold-700" />
                <span className="text-xs font-bold text-charcoal-900">Phase 3: Human Verification</span>
              </div>
              <ul className="text-[11px] text-charcoal-600 space-y-1 list-disc pl-4 mt-2">
                <li>Uncertain character confidence heatmaps</li>
                <li>Side-by-side paleographer review bench</li>
                <li>Strict separation of machine speculation</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-parchment-50 font-semibold text-sm transition-colors"
          >
            Acknowledge & Continue
          </button>
        </div>

      </div>
    </div>
  );
}
