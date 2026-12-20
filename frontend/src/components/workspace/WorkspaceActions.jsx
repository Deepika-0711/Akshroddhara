import React from 'react';
import { Wand2, FileText, Loader2, Sparkles, SlidersHorizontal } from 'lucide-react';

export const ENHANCEMENT_MODES = [
  {
    id: 'adaptive-binarization',
    label: 'Adaptive Binarization (Sauvola)',
    description: 'Best for uneven stone/palm-leaf lighting & faded ink'
  },
  {
    id: 'contrast-enhancement',
    label: 'Contrast Enhancement (CLAHE)',
    description: 'Local adaptive histogram equalization + stroke sharpening'
  },
  {
    id: 'high-contrast',
    label: 'High-Contrast Stretch',
    description: 'Linear contrast boost & gamma calibration'
  },
  {
    id: 'de-noised-grayscale',
    label: 'De-noised Grayscale',
    description: 'Speckle noise reduction preserving natural stone texture'
  }
];

const INTENSITIES = [
  { id: 'mild', label: 'Mild' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'strong', label: 'Strong' }
];

export default function WorkspaceActions({
  hasFile,
  hasEnhanced,
  isProcessing,
  processingAction,
  enhancementMode,
  enhancementIntensity,
  ocrSource,
  onOcrSourceChange,
  onModeChange,
  onIntensityChange,
  onEnhanceClick,
  onExtractClick
}) {
  return (
    <div className="bg-parchment-25 rounded-3xl p-6 sm:p-8 manuscript-border shadow-parchment space-y-6">
      
      <div>
        <h3 className="font-serif font-bold text-lg text-charcoal-900">
          Conservation Actions
        </h3>
        <p className="text-xs sm:text-sm text-charcoal-600 mt-0.5">
          Process the loaded document using our ethical restoration pipeline.
        </p>
      </div>

      {/* Enhancement Parameters */}
      <div className="space-y-4 p-4 rounded-2xl bg-parchment-100/70 border border-parchment-200">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-900">
          <SlidersHorizontal className="w-3.5 h-3.5 text-gold-600" />
          <span>Enhancement Configuration</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="enhancement-mode-select"
            className="block text-xs font-semibold text-charcoal-700"
          >
            Restoration Mode
          </label>
          <select
            id="enhancement-mode-select"
            value={enhancementMode}
            onChange={(e) => onModeChange(e.target.value)}
            disabled={isProcessing}
            className="w-full rounded-xl border border-parchment-300 bg-parchment-25 px-3 py-2 text-xs font-medium text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700 disabled:opacity-60"
          >
            {ENHANCEMENT_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-charcoal-500">
            {ENHANCEMENT_MODES.find((m) => m.id === enhancementMode)?.description}
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-charcoal-700">
            Filter Intensity
          </span>
          <div className="grid grid-cols-3 gap-2">
            {INTENSITIES.map((item) => {
              const active = enhancementIntensity === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onIntensityChange(item.id)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-forest-800 text-parchment-50 border-gold-500/50 shadow-xs'
                      : 'bg-parchment-25 text-charcoal-700 border-parchment-300 hover:bg-parchment-100'
                  } disabled:opacity-60`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action Buttons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        
        {/* Enhance Image Button */}
        <button
          type="button"
          id="enhance-image-button"
          disabled={!hasFile || isProcessing}
          onClick={onEnhanceClick}
          className={`px-5 py-4 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-3 border ${
            !hasFile
              ? 'bg-parchment-200/80 text-charcoal-400 border-parchment-300 cursor-not-allowed opacity-60'
              : isProcessing && processingAction === 'enhance'
              ? 'bg-forest-800 text-parchment-50 border-forest-700 opacity-90'
              : 'bg-forest-800 hover:bg-forest-700 text-parchment-50 border-gold-500/40 shadow-sm hover:shadow-md'
          }`}
          aria-label="Enhance document image readability"
        >
          {isProcessing && processingAction === 'enhance' ? (
            <>
              <Loader2 className="w-5 h-5 text-gold-300 animate-spin" />
              <span>Enhancing Image...</span>
            </>
          ) : (
            <>
              <Wand2 className={`w-5 h-5 ${hasFile ? 'text-gold-300' : 'text-charcoal-400'}`} />
              <div className="text-left">
                <div className="leading-tight">Enhance Image</div>
                <div className={`text-[11px] font-normal ${hasFile ? 'text-parchment-300' : 'text-charcoal-400'}`}>
                  Non-destructive optical filtering
                </div>
              </div>
            </>
          )}
        </button>

        {/* OCR Source Toggle (when enhanced image exists) */}
        {hasEnhanced && (
          <div className="space-y-1.5 p-3 rounded-2xl bg-parchment-100/70 border border-parchment-200">
            <span className="block text-xs font-semibold text-charcoal-700">
              OCR Input Image
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'enhanced', label: 'Enhanced Image' },
                { id: 'original', label: 'Original Source' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onOcrSourceChange(opt.id)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all ${
                    ocrSource === opt.id
                      ? 'bg-gold-600 text-forest-950 border-gold-500 shadow-xs'
                      : 'bg-parchment-25 text-charcoal-700 border-parchment-300 hover:bg-parchment-100'
                  } disabled:opacity-60`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Extract Kannada Text Button */}
        <button
          type="button"
          id="extract-text-button"
          disabled={!hasFile || isProcessing}
          onClick={onExtractClick}
          className={`px-5 py-4 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-3 border ${
            !hasFile
              ? 'bg-parchment-200/80 text-charcoal-400 border-parchment-300 cursor-not-allowed opacity-60'
              : isProcessing && processingAction === 'extract'
              ? 'bg-gold-700 text-parchment-50 border-gold-600 opacity-90'
              : 'bg-gold-600 hover:bg-gold-500 text-forest-950 border-gold-400 shadow-sm hover:shadow-md'
          }`}
          aria-label="Extract Kannada text with OCR"
        >
          {isProcessing && processingAction === 'extract' ? (
            <>
              <Loader2 className="w-5 h-5 text-forest-950 animate-spin" />
              <span>Extracting Kannada Text...</span>
            </>
          ) : (
            <>
              <FileText className={`w-5 h-5 ${hasFile ? 'text-forest-950' : 'text-charcoal-400'}`} />
              <div className="text-left">
                <div className="leading-tight">Extract Kannada Text</div>
                <div className={`text-[11px] font-normal ${hasFile ? 'text-forest-900/80' : 'text-charcoal-400'}`}>
                  Tesseract Kannada OCR (kan)
                </div>
              </div>
            </>
          )}
        </button>

      </div>

      {/* Pipeline Status Notice */}
      <div className="p-4 rounded-2xl bg-parchment-100/90 border border-parchment-300 flex items-start gap-3 text-xs text-charcoal-600">
        <Sparkles className="w-4 h-4 text-gold-600 mt-0.5 shrink-0" />
        <div className="leading-relaxed">
          <strong className="text-charcoal-800 font-semibold">Active Pipeline: </strong>
          Image enhancement and Kannada OCR (Tesseract.js <code className="font-mono">kan</code>) are live. AI-assisted text recovery and scholarly history are scheduled for the next phase.
        </div>
      </div>

    </div>
  );
}
