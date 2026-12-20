import React, { useState, useEffect } from 'react';
import { Trash2, Maximize2, FileText, Download, Loader2, Sparkles } from 'lucide-react';
import { ENHANCEMENT_MODES } from './WorkspaceActions';

export default function ImagePreviewCard({
  file,
  previewUrl,
  onRemove,
  enhancedResult,
  isEnhancing,
  enhancementMode,
  onModeChange
}) {
  const [dimensions, setDimensions] = useState(null);
  const [zoomTarget, setZoomTarget] = useState(null); // { url, label }

  useEffect(() => {
    if (!previewUrl) {
      setDimensions(null);
      return;
    }

    let cancelled = false;
    setDimensions(null);
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setDimensions({
          width: img.naturalWidth,
          height: img.naturalHeight,
          aspectRatio: (img.naturalWidth / img.naturalHeight).toFixed(2)
        });
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setDimensions(null);
      }
    };
    img.src = previewUrl;

    return () => {
      cancelled = true;
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!zoomTarget) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setZoomTarget(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomTarget]);

  // Format file size nicely
  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleDownloadEnhanced = () => {
    if (!enhancedResult?.enhancedImage?.dataUrl) return;
    const baseName = (file?.name || 'document').replace(/\.[^/.]+$/, '');
    const link = document.createElement('a');
    link.href = enhancedResult.enhancedImage.dataUrl;
    link.download = `${baseName}_${enhancedResult.mode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const enhancedUrl = enhancedResult?.enhancedImage?.dataUrl;

  return (
    <div className="bg-parchment-25 rounded-3xl p-6 sm:p-8 manuscript-border shadow-parchment space-y-6">
      
      {/* Top Header with title and actions */}
      <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-parchment-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center border border-forest-200">
            <FileText className="w-5 h-5 text-forest-700" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-charcoal-900 truncate max-w-xs sm:max-w-md">
              {file?.name || 'Selected Document'}
            </h3>
            <p className="text-xs text-charcoal-500 font-mono">
              {enhancedUrl ? 'Original vs. Enhanced comparison active' : 'Ready for conservation assessment'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {enhancedUrl && (
            <button
              onClick={handleDownloadEnhanced}
              id="download-enhanced-button"
              type="button"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-parchment-50 bg-forest-800 hover:bg-forest-700 border border-gold-500/40 transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4 text-gold-300" />
              <span>Download Enhanced</span>
            </button>
          )}

          <button
            onClick={onRemove}
            id="remove-image-button"
            type="button"
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 transition-colors flex items-center gap-1.5"
            aria-label="Remove currently selected document image"
          >
            <Trash2 className="w-4 h-4 text-red-600" />
            <span>Remove Image</span>
          </button>
        </div>
      </div>

      {/* Quick Mode Switcher when enhanced view is active */}
      {enhancedUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-parchment-100/80 border border-parchment-200">
          <div className="flex items-center gap-2 text-xs font-semibold text-forest-900">
            <Sparkles className="w-4 h-4 text-gold-600" />
            <span>Switch Enhancement Mode:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ENHANCEMENT_MODES.map((m) => {
              const isActive = enhancementMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isEnhancing}
                  onClick={() => onModeChange(m.id, true)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                    isActive
                      ? 'bg-forest-800 text-parchment-50 border-gold-500/50'
                      : 'bg-parchment-25 text-charcoal-700 border-parchment-300 hover:bg-parchment-50'
                  } disabled:opacity-60`}
                >
                  {m.label.split(' (')[0]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Image Stage: Single or Side-by-Side */}
      <div className={`grid gap-4 ${enhancedUrl ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {/* Original Image */}
        <div className="space-y-2">
          {enhancedUrl && (
            <div className="flex items-center justify-between text-xs font-semibold text-charcoal-700 px-1">
              <span>Original Source (Immutable)</span>
              <span className="font-mono text-[11px] text-charcoal-500">
                {dimensions ? `${dimensions.width} × ${dimensions.height}` : ''}
              </span>
            </div>
          )}
          <div className="relative rounded-2xl overflow-hidden bg-charcoal-900/90 border border-parchment-300 flex items-center justify-center min-h-[280px] max-h-[480px]">
            <img
              src={previewUrl}
              alt={`Preview of uploaded Kannada manuscript: ${file?.name || 'historical document'}`}
              className="max-h-[460px] w-auto max-w-full object-contain mx-auto select-none"
            />
            <button
              onClick={() => setZoomTarget({ url: previewUrl, label: 'Original Source Document' })}
              className="absolute bottom-3 right-3 p-2 rounded-xl bg-charcoal-900/85 hover:bg-charcoal-900 text-parchment-50 border border-parchment-400/30 backdrop-blur-md text-xs font-medium flex items-center gap-1.5 transition-all shadow-md"
              title="Inspect full-size original image"
            >
              <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
              <span>Inspect</span>
            </button>
          </div>
        </div>

        {/* Enhanced Image (if available) */}
        {enhancedUrl && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-forest-900 px-1">
              <span>Enhanced Layer ({enhancedResult.mode})</span>
              <span className="font-mono text-[11px] text-gold-700">
                {enhancedResult.processingTimeMs} ms
              </span>
            </div>
            <div className="relative rounded-2xl overflow-hidden bg-charcoal-900/90 border border-gold-500/50 flex items-center justify-center min-h-[280px] max-h-[480px]">
              {isEnhancing && (
                <div className="absolute inset-0 z-10 bg-charcoal-950/60 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-parchment-50 text-xs font-medium">
                  <Loader2 className="w-6 h-6 text-gold-300 animate-spin" />
                  <span>Applying {enhancementMode}...</span>
                </div>
              )}
              <img
                src={enhancedUrl}
                alt={`Enhanced Kannada manuscript (${enhancedResult.mode})`}
                className="max-h-[460px] w-auto max-w-full object-contain mx-auto select-none"
              />
              <button
                onClick={() => setZoomTarget({ url: enhancedUrl, label: `Enhanced (${enhancedResult.mode})` })}
                className="absolute bottom-3 right-3 p-2 rounded-xl bg-charcoal-900/85 hover:bg-charcoal-900 text-parchment-50 border border-parchment-400/30 backdrop-blur-md text-xs font-medium flex items-center gap-1.5 transition-all shadow-md"
                title="Inspect full-size enhanced image"
              >
                <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
                <span>Inspect</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Enhancement Telemetry Summary */}
      {enhancedResult && (
        <div className="p-4 rounded-2xl bg-forest-950 text-parchment-100 border border-gold-500/30 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-gold-300 font-mono">
            <span>Mode: {enhancedResult.mode} ({enhancedResult.intensity})</span>
            <span>
              Output: {enhancedResult.metadata?.width} × {enhancedResult.metadata?.height} px •{' '}
              {formatSize(enhancedResult.metadata?.sizeBytes)} • {enhancedResult.processingTimeMs} ms
            </span>
          </div>
          {enhancedResult.metadata?.wasDownscaled && (
            <div className="text-[11px] text-amber-200 font-medium">
              Note: Original ({enhancedResult.metadata.originalWidth} × {enhancedResult.metadata.originalHeight} px) was scaled down for processing stability while preserving your original source file.
            </div>
          )}
          {Array.isArray(enhancedResult.operationsApplied) && enhancedResult.operationsApplied.length > 0 && (
            <ul className="text-[11px] text-parchment-200 list-disc pl-4 space-y-0.5">
              {enhancedResult.operationsApplied.map((op, idx) => (
                <li key={idx}>{op}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Metadata Attributes Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-parchment-100/80 border border-parchment-200">
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
            Dimensions
          </span>
          <span className="text-xs sm:text-sm font-mono font-semibold text-charcoal-900" id="preview-dimensions">
            {dimensions ? `${dimensions.width} × ${dimensions.height} px` : 'Calculating...'}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
            Aspect Ratio
          </span>
          <span className="text-xs sm:text-sm font-mono font-semibold text-charcoal-900">
            {dimensions ? `${dimensions.aspectRatio} : 1` : '—'}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
            File Size
          </span>
          <span className="text-xs sm:text-sm font-mono font-semibold text-charcoal-900" id="preview-file-size">
            {formatSize(file?.size)}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
            Format
          </span>
          <span className="text-xs sm:text-sm font-mono font-semibold text-forest-800 uppercase">
            {file?.type?.replace('image/', '') || 'IMAGE'}
          </span>
        </div>
      </div>

      {/* Fullscreen Zoom Modal */}
      {zoomTarget && (
        <div
          className="fixed inset-0 z-50 bg-charcoal-950/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setZoomTarget(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] overflow-auto rounded-2xl border border-gold-500/40 bg-charcoal-900 p-2">
            <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-lg bg-charcoal-800/90 text-gold-300 text-xs font-semibold">
              {zoomTarget.label}
            </div>
            <button
              onClick={() => setZoomTarget(null)}
              className="absolute top-4 right-4 z-10 px-3 py-1.5 rounded-lg bg-charcoal-800 text-parchment-50 text-xs font-semibold hover:bg-charcoal-700"
            >
              Close [ESC]
            </button>
            <img
              src={zoomTarget.url}
              alt={zoomTarget.label}
              className="max-h-[85vh] w-auto mx-auto object-contain"
            />
          </div>
        </div>
      )}

    </div>
  );
}
