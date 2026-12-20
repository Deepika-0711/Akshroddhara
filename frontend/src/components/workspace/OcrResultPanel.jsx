import React, { useState } from 'react';
import { FileText, Copy, Check, RotateCcw, AlertTriangle, Gauge, Sparkles } from 'lucide-react';

export default function OcrResultPanel({
  ocrResult,
  editedText,
  onTextChange,
  onResetText,
  onCopyError,
  selectedRecoveryText = '',
  onSelectUncertainWord,
  onSelectTextForRecovery
}) {
  const [copied, setCopied] = useState(false);
  const [highlightedSelection, setHighlightedSelection] = useState(null);

  if (!ocrResult) return null;

  const overallConfidence = ocrResult.confidence?.overall;
  const threshold = ocrResult.confidence?.threshold ?? 60;
  const wordCount = ocrResult.confidence?.wordCount ?? 0;
  const lowConfCount = ocrResult.confidence?.lowConfidenceWordCount ?? 0;
  const isModified = editedText !== (ocrResult.text || '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      if (onCopyError) {
        onCopyError('Could not copy text to clipboard. Please select and copy manually.');
      }
    }
  };

  const handleTextareaSelect = (e) => {
    const start = e.target.selectionStart;
    const end = e.target.selectionEnd;
    if (start !== end) {
      const text = e.target.value.slice(start, end).trim();
      if (text.length > 0) {
        setHighlightedSelection({ text, start, end });
        return;
      }
    }
    setHighlightedSelection(null);
  };

  const handleSendHighlightedSelection = () => {
    if (!highlightedSelection || !onSelectTextForRecovery) return;
    onSelectTextForRecovery({
      text: highlightedSelection.text,
      selectionRange: {
        start: highlightedSelection.start,
        end: highlightedSelection.end
      }
    });
  };

  return (
    <div className="bg-parchment-25 rounded-3xl p-6 sm:p-8 manuscript-border shadow-parchment space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-parchment-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-100 text-forest-900 flex items-center justify-center border border-gold-300">
            <FileText className="w-5 h-5 text-forest-800" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-charcoal-900">
              Extracted Kannada Transcription
            </h3>
            <p className="text-xs text-charcoal-500 font-mono">
              Engine: {ocrResult.engine} ({ocrResult.language}) • Source: {ocrResult.sourceType} •{' '}
              {ocrResult.processingTimeMs} ms
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isModified && (
            <button
              type="button"
              onClick={onResetText}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-charcoal-700 bg-parchment-100 hover:bg-parchment-200 border border-parchment-300 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Raw OCR</span>
            </button>
          )}
          <button
            type="button"
            id="copy-ocr-text-button"
            onClick={handleCopy}
            disabled={!editedText}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-parchment-50 bg-forest-800 hover:bg-forest-700 border border-gold-500/40 transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-gold-300" />
                <span>Copy Text</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Genuine Confidence Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-parchment-100/80 border border-parchment-200 text-xs">
        <div className="flex items-center gap-2.5">
          <Gauge className="w-4 h-4 text-forest-700 shrink-0" />
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-charcoal-500 font-bold">
              Mean OCR Confidence
            </span>
            <span className="font-mono font-semibold text-charcoal-900">
              {typeof overallConfidence === 'number' ? `${overallConfidence}%` : 'Unavailable'}
            </span>
          </div>
        </div>

        <div>
          <span className="block text-[11px] uppercase tracking-wider text-charcoal-500 font-bold">
            Detected Words / Lines
          </span>
          <span className="font-mono font-semibold text-charcoal-900">
            {wordCount} words • {ocrResult.confidence?.lineCount ?? 0} lines
          </span>
        </div>

        <div className="flex items-center gap-2">
          {lowConfCount > 0 && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-charcoal-500 font-bold">
              Low-Confidence Words (&lt;{threshold}%)
            </span>
            <span className="font-mono font-semibold text-amber-800">
              {lowConfCount} flagged for review
            </span>
          </div>
        </div>
      </div>

      {/* Editable Kannada Unicode Textarea */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label htmlFor="ocr-editable-textarea" className="font-semibold text-charcoal-800">
            Kannada Unicode Output (UTF-8 — Editable)
          </label>
          <div className="flex items-center gap-2">
            {highlightedSelection && onSelectTextForRecovery && (
              <button
                type="button"
                id="send-selection-to-recovery-button"
                onClick={handleSendHighlightedSelection}
                className="px-2.5 py-1 rounded-lg bg-forest-50 hover:bg-forest-100 text-forest-900 border border-forest-200 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
              >
                <Sparkles className="w-3 h-3 text-gold-600" />
                <span>Recover Selection</span>
              </button>
            )}
            {isModified && (
              <span className="text-[11px] font-medium text-gold-700">
                Edited by scholar
              </span>
            )}
          </div>
        </div>
        <textarea
          id="ocr-editable-textarea"
          lang="kn"
          rows={8}
          value={editedText}
          onChange={(e) => {
            onTextChange(e.target.value);
            setHighlightedSelection(null);
          }}
          onSelect={handleTextareaSelect}
          placeholder="No Kannada text was detected in this image."
          className="w-full rounded-2xl border border-parchment-300 bg-parchment-50 p-4 font-kannada text-base leading-relaxed text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700"
        />
      </div>

      {/* Word-Level Confidence Map (Immutable Raw OCR Reference) */}
      {Array.isArray(ocrResult.lines) && ocrResult.lines.some((line) => Array.isArray(line.words) && line.words.length > 0) && (
        <div className="rounded-2xl bg-parchment-100/70 border border-parchment-200 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-forest-900">
              Raw OCR Confidence Map (Unmodified)
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-emerald-800">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-300" />
                <span>Clear (≥{threshold}%)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-900">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-400" />
                <span>Review (&lt;{threshold}%) — Click to recover</span>
              </span>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 font-kannada text-sm leading-relaxed" lang="kn">
            {ocrResult.lines.map((line) => (
              <div key={line.lineNumber} className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-mono text-[10px] text-charcoal-400 select-none mr-1">
                  L{line.lineNumber}
                </span>
                {(line.words || []).map((word, wIdx) => {
                  const hasConf = typeof word.confidence === 'number';
                  const isLow = hasConf && word.confidence < threshold;
                  const isSelected = selectedRecoveryText && selectedRecoveryText.trim() === word.text.trim();

                  if (isLow && onSelectUncertainWord) {
                    return (
                      <button
                        key={`${line.lineNumber}-${wIdx}`}
                        type="button"
                        onClick={() =>
                          onSelectUncertainWord({
                            text: word.text,
                            confidence: word.confidence,
                            lineNumber: line.lineNumber,
                            lineText: line.text
                          })
                        }
                        title={`Tesseract confidence: ${word.confidence}% — Click to select for AI recovery`}
                        aria-label={`Select uncertain word ${word.text} (${word.confidence}% confidence) for AI recovery`}
                        className={`px-1.5 py-0.5 rounded border text-amber-950 bg-amber-100/90 hover:bg-amber-200 border-amber-400 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest-700 ${
                          isSelected ? 'ring-2 ring-forest-700 border-forest-700' : ''
                        }`}
                      >
                        {word.text}
                      </button>
                    );
                  }

                  return (
                    <span
                      key={`${line.lineNumber}-${wIdx}`}
                      title={hasConf ? `Tesseract confidence: ${word.confidence}%` : 'Confidence unavailable'}
                      className={`px-1.5 py-0.5 rounded border text-charcoal-900 ${
                        isLow
                          ? 'bg-amber-100/90 border-amber-400 text-amber-950'
                          : hasConf
                          ? 'bg-emerald-50/90 border-emerald-200'
                          : 'bg-parchment-25 border-parchment-300'
                      }`}
                    >
                      {word.text}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Per-Line Confidence Breakdown */}
      {Array.isArray(ocrResult.lines) && ocrResult.lines.length > 0 && (
        <details className="rounded-2xl bg-parchment-100/60 border border-parchment-200 p-4 text-xs">
          <summary className="cursor-pointer font-semibold text-forest-900 select-none">
            Line-by-Line OCR Confidence Breakdown ({ocrResult.lines.length} lines)
          </summary>
          <div className="mt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
            {ocrResult.lines.map((line) => (
              <div
                key={line.lineNumber}
                className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-parchment-25 border border-parchment-200"
              >
                <span className="font-mono text-[11px] text-charcoal-500 shrink-0 pt-0.5">
                  L{line.lineNumber}
                </span>
                <span className="flex-1 font-kannada text-sm text-charcoal-900 break-words" lang="kn">
                  {line.text}
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold shrink-0 px-2 py-0.5 rounded-md ${
                    typeof line.confidence === 'number' && line.confidence < 60
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {typeof line.confidence === 'number' ? `${line.confidence}%` : 'N/A'}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
