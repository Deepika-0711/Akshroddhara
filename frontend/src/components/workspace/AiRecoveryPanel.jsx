import React from 'react';
import {
  Sparkles,
  Loader2,
  ShieldAlert,
  AlertTriangle,
  Check,
  X,
  Key,
  Clock,
  Image as ImageIcon,
  History
} from 'lucide-react';

const MAX_SELECTED_TEXT_LENGTH = 200;
const MAX_DAMAGE_NOTE_LENGTH = 500;

const BASIS_LABELS = {
  visual: 'Visual',
  contextual: 'Contextual',
  visual_and_contextual: 'Visual & Contextual'
};

export default function AiRecoveryPanel({
  selectedText,
  selectedConfidence,
  selectedLineNumber,
  contextText,
  damageNote,
  imageMode,
  hasEnhancedImage,
  isRecovering,
  recoveryError,
  recoveryResult,
  acceptedSuggestions = [],
  rejectedSuggestions = [],
  handledSuggestionKeys = new Set(),
  onSelectedTextChange,
  onDamageNoteChange,
  onImageModeChange,
  onRequestRecovery,
  onAcceptSuggestion,
  onRejectSuggestion,
  onDismissResult
}) {
  const trimmedTarget = (selectedText || '').trim();
  const isOverLimit = trimmedTarget.length > MAX_SELECTED_TEXT_LENGTH;
  const isConfigError = recoveryError?.code === 'AI_NOT_CONFIGURED' || recoveryError?.status === 503;
  const isRateLimitError = recoveryError?.code === 'AI_RATE_LIMIT' || recoveryError?.status === 429;
  const isTimeoutError = recoveryError?.code === 'AI_TIMEOUT' || recoveryError?.status === 504;

  const totalHistoryCount = acceptedSuggestions.length + rejectedSuggestions.length;

  return (
    <div
      id="ai-recovery-panel"
      className="bg-parchment-25 rounded-3xl p-6 sm:p-8 manuscript-border shadow-parchment space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-parchment-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center border border-forest-200 shrink-0">
            <Sparkles className="w-5 h-5 text-gold-600" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-charcoal-900">
              AI-Assisted Kannada Text Recovery
            </h3>
            <p className="text-xs text-charcoal-500">
              Click a low-confidence word above or select text, then request unverified AI hypotheses.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold shrink-0">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
          <span>Unverified AI Hypotheses Only</span>
        </span>
      </div>

      {/* Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="recovery-target-input" className="font-semibold text-charcoal-800">
                Uncertain Word / Passage (UTF-8 Kannada)
              </label>
              <span
                className={`font-mono text-[11px] ${
                  isOverLimit ? 'text-red-700 font-semibold' : 'text-charcoal-500'
                }`}
              >
                {trimmedTarget.length} / {MAX_SELECTED_TEXT_LENGTH}
              </span>
            </div>
            <input
              id="recovery-target-input"
              type="text"
              lang="kn"
              value={selectedText}
              onChange={(e) => onSelectedTextChange(e.target.value)}
              disabled={isRecovering}
              placeholder="Click an amber OCR word above or type an unclear word..."
              className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2.5 font-kannada text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700 disabled:opacity-60"
            />
            {(typeof selectedConfidence === 'number' || selectedLineNumber) && (
              <p className="text-[11px] text-amber-800 font-mono">
                {selectedLineNumber ? `Line ${selectedLineNumber}` : 'Selected OCR token'}
                {typeof selectedConfidence === 'number'
                  ? ` • Genuine Tesseract confidence: ${selectedConfidence}%`
                  : ''}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="recovery-damage-note" className="font-semibold text-charcoal-800">
                Physical Damage Observation <span className="text-charcoal-500 font-normal">(optional)</span>
              </label>
              <span className="font-mono text-[11px] text-charcoal-500">
                {(damageNote || '').length} / {MAX_DAMAGE_NOTE_LENGTH}
              </span>
            </div>
            <input
              id="recovery-damage-note"
              type="text"
              maxLength={MAX_DAMAGE_NOTE_LENGTH}
              value={damageNote}
              onChange={(e) => onDamageNoteChange(e.target.value)}
              disabled={isRecovering}
              placeholder="e.g., Faded vowel sign, stone crack across middle glyph, moisture stain..."
              className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3.5 py-2 text-xs text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700 disabled:opacity-60"
            />
          </div>

          {contextText && (
            <div className="rounded-xl bg-parchment-100/70 border border-parchment-200 px-3.5 py-2 text-[11px] text-charcoal-600">
              <span className="font-semibold text-charcoal-700">OCR Context Sent: </span>
              <span className="font-kannada" lang="kn">
                {contextText.length > 180 ? `${contextText.slice(0, 180)}…` : contextText}
              </span>
            </div>
          )}
        </div>

        {/* Image Attachment Mode & Trigger */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 p-4 rounded-2xl bg-parchment-100/80 border border-parchment-200">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-forest-900">
              <ImageIcon className="w-3.5 h-3.5 text-gold-600" />
              <span>Reference Image Sent to AI</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'none', label: 'Text Only', disabled: false },
                { id: 'original', label: 'Original', disabled: false },
                { id: 'enhanced', label: 'Enhanced', disabled: !hasEnhancedImage }
              ].map((opt) => {
                const isActive = imageMode === opt.id && !opt.disabled;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRecovering || opt.disabled}
                    onClick={() => onImageModeChange(opt.id)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                      isActive
                        ? 'bg-forest-800 text-parchment-50 border-gold-500/50'
                        : 'bg-parchment-25 text-charcoal-700 border-parchment-300 hover:bg-parchment-50'
                    } disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-charcoal-500 leading-snug">
              Attaching image pixels helps Gemini examine damaged strokes alongside OCR output. Raw OCR text is never overwritten.
            </p>
          </div>

          <button
            type="button"
            id="request-ai-recovery-button"
            disabled={isRecovering || !trimmedTarget || isOverLimit}
            onClick={onRequestRecovery}
            className="w-full py-3 px-4 rounded-xl bg-forest-800 hover:bg-forest-700 disabled:bg-parchment-200 disabled:text-charcoal-400 disabled:border-parchment-300 text-parchment-50 font-semibold text-xs sm:text-sm border border-gold-500/40 shadow-xs transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed"
          >
            {isRecovering ? (
              <>
                <Loader2 className="w-4 h-4 text-gold-300 animate-spin" />
                <span>Analyzing with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-gold-300" />
                <span>Suggest Possible Readings</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error State (including 503 AI_NOT_CONFIGURED, 429, 504) */}
      {recoveryError && (
        <div
          role="alert"
          className={`rounded-2xl p-4 border text-xs space-y-2.5 ${
            isConfigError
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isConfigError ? (
              <Key className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            ) : isTimeoutError || isRateLimitError ? (
              <Clock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 flex-1">
              <div className="font-semibold flex flex-wrap items-center gap-2">
                <span>
                  {isConfigError
                    ? 'Gemini API Not Configured'
                    : isRateLimitError
                    ? 'Rate Limit Reached'
                    : isTimeoutError
                    ? 'AI Request Timed Out'
                    : 'AI Recovery Request Failed'}
                </span>
                {recoveryError.code && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-parchment-25/80 border border-current/20">
                    {recoveryError.code}
                  </span>
                )}
              </div>
              <p className="leading-relaxed">{recoveryError.message}</p>
            </div>
          </div>

          {isConfigError && Array.isArray(recoveryError.setupGuide?.instructions) && (
            <div className="rounded-xl bg-parchment-25 border border-amber-200 p-3 space-y-1.5 text-[11px] text-charcoal-700">
              <div className="font-semibold text-forest-900">
                Backend Setup Instructions ({recoveryError.setupGuide.recommendedProvider || 'Google Gemini'}):
              </div>
              <ul className="list-disc pl-4 space-y-0.5">
                {recoveryError.setupGuide.instructions.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* AI Recovery Results */}
      {recoveryResult && (
        <div className="rounded-2xl bg-parchment-50 border-2 border-gold-400/80 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-parchment-200">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-serif font-bold text-sm sm:text-base text-forest-900">
                  Proposed Readings for{' '}
                  <span className="font-kannada text-forest-800" lang="kn">
                    &ldquo;{recoveryResult.selectedText}&rdquo;
                  </span>
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                  AI Hypothesis • Unverified
                </span>
              </div>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                {recoveryResult.overallExplanation}
              </p>
            </div>

            <button
              type="button"
              onClick={onDismissResult}
              className="text-[11px] font-semibold text-charcoal-500 hover:text-charcoal-800 underline shrink-0"
            >
              Clear Panel
            </button>
          </div>

          {/* Backend Metadata */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-charcoal-600">
            <span>Provider: {recoveryResult.provider}</span>
            <span>Model: {recoveryResult.model}</span>
            <span>Status: {recoveryResult.status}</span>
            <span>
              Input: {recoveryResult.usedImage ? `${recoveryResult.imageMetadata?.sourceType || 'original'} image + OCR` : 'text-only'}
            </span>
            {typeof recoveryResult.processingTimeMs === 'number' && (
              <span>{recoveryResult.processingTimeMs} ms</span>
            )}
          </div>

          {/* Suggestions Grid */}
          {Array.isArray(recoveryResult.suggestions) && recoveryResult.suggestions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {recoveryResult.suggestions.map((suggestion, idx) => {
                const key = `${recoveryResult.selectedText}::${suggestion.text}::${idx}`;
                const decision = handledSuggestionKeys.get?.(key) || null;
                const basisLabel = BASIS_LABELS[suggestion.basis] || suggestion.basis || 'Contextual';

                return (
                  <div
                    key={key}
                    className={`rounded-xl p-4 border bg-parchment-25 flex flex-col justify-between gap-3 transition-all ${
                      decision === 'accepted'
                        ? 'border-emerald-400 bg-emerald-50/40'
                        : decision === 'rejected'
                        ? 'border-parchment-300 opacity-65'
                        : 'border-parchment-300 hover:border-gold-500/70'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                          {suggestion.label || 'Unverified AI Hypothesis'}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-forest-50 text-forest-800 border border-forest-200">
                          {basisLabel}
                        </span>
                      </div>

                      <div className="font-kannada text-xl font-bold text-forest-900 break-words" lang="kn">
                        {suggestion.text}
                      </div>

                      <p className="text-xs text-charcoal-600 leading-relaxed">
                        {suggestion.explanation}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-parchment-200 flex items-center gap-2">
                      {decision === 'accepted' ? (
                        <span className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Applied to Editable Copy</span>
                        </span>
                      ) : decision === 'rejected' ? (
                        <span className="text-[11px] font-semibold text-charcoal-500 flex items-center gap-1">
                          <X className="w-3.5 h-3.5" />
                          <span>Rejected (Text Preserved)</span>
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onAcceptSuggestion(suggestion, key)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-forest-800 hover:bg-forest-700 text-parchment-50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5 text-gold-300" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectSuggestion(suggestion, key)}
                            className="py-1.5 px-3 rounded-lg bg-parchment-100 hover:bg-red-50 text-charcoal-700 hover:text-red-700 border border-parchment-300 hover:border-red-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-parchment-100 border border-parchment-300 p-4 text-center space-y-1">
              <p className="font-serif font-bold text-sm text-charcoal-900">
                No Reliable Reading Identified
              </p>
              <p className="text-xs text-charcoal-600">
                The passage was marked uninterpretable to avoid fabricated text. Original OCR remains unchanged.
              </p>
            </div>
          )}

          {recoveryResult.disclaimer && (
            <p className="text-[11px] text-amber-900/90 bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
              {recoveryResult.disclaimer}
            </p>
          )}
        </div>
      )}

      {/* Session Review History (Accepted & Rejected Suggestions) */}
      {totalHistoryCount > 0 && (
        <details className="rounded-2xl bg-parchment-100/60 border border-parchment-200 p-4 text-xs">
          <summary className="cursor-pointer font-semibold text-forest-900 select-none flex items-center gap-2">
            <History className="w-4 h-4 text-gold-600" />
            <span>
              Scholar Review Decisions ({acceptedSuggestions.length} accepted • {rejectedSuggestions.length} rejected)
            </span>
          </summary>

          <div className="mt-3 space-y-3 max-h-56 overflow-y-auto pr-1">
            {acceptedSuggestions.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-parchment-25 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="flex items-center gap-2 font-kannada" lang="kn">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-sans font-semibold text-[10px]">
                    Accepted
                  </span>
                  <span className="line-through text-red-700/80">{item.originalSnippet}</span>
                  <span className="text-charcoal-400">→</span>
                  <span className="font-bold text-forest-900">{item.replacementText}</span>
                </div>
                <span className="text-[10px] font-mono text-charcoal-500">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}

            {rejectedSuggestions.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-parchment-25 border border-parchment-300 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="flex items-center gap-2 font-kannada" lang="kn">
                  <span className="px-1.5 py-0.5 rounded bg-parchment-200 text-charcoal-700 font-sans font-semibold text-[10px]">
                    Rejected
                  </span>
                  <span className="text-charcoal-700">{item.originalSnippet}</span>
                  <span className="text-charcoal-400">✕</span>
                  <span className="line-through text-charcoal-500">{item.rejectedText}</span>
                </div>
                <span className="text-[10px] font-mono text-charcoal-500">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
