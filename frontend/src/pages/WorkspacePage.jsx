import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Sparkles, AlertCircle, Info, ShieldAlert, Cpu } from 'lucide-react';
import Dropzone from '../components/workspace/Dropzone';
import ImagePreviewCard from '../components/workspace/ImagePreviewCard';
import WorkspaceActions from '../components/workspace/WorkspaceActions';
import SampleManuscriptPicker from '../components/workspace/SampleManuscriptPicker';
import OcrResultPanel from '../components/workspace/OcrResultPanel';
import AiRecoveryPanel from '../components/workspace/AiRecoveryPanel';
import {
  uploadDocumentFile,
  triggerEnhancement,
  triggerOcrExtraction,
  triggerTextRecovery
} from '../services/api';
import {
  extractContextSnippet,
  getLowConfidenceWords,
  applyAcceptedSuggestion,
  recordRejectedSuggestion
} from '../services/recoveryState';

export default function WorkspacePage({ onNavigateHome, onShowToast }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingAction, setProcessingAction] = useState(null);
  const [enhancementMode, setEnhancementMode] = useState('adaptive-binarization');
  const [enhancementIntensity, setEnhancementIntensity] = useState('balanced');
  const [enhancedResult, setEnhancedResult] = useState(null);
  const [ocrSource, setOcrSource] = useState('enhanced');
  const [ocrResult, setOcrResult] = useState(null);
  const [editedOcrText, setEditedOcrText] = useState('');
  const [recoveryTarget, setRecoveryTarget] = useState({
    text: '',
    context: '',
    selectionRange: null,
    confidence: null,
    lineNumber: null
  });
  const [recoveryDamageNote, setRecoveryDamageNote] = useState('');
  const [recoveryImageMode, setRecoveryImageMode] = useState('enhanced');
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState(null);
  const [recoveryResult, setRecoveryResult] = useState(null);
  const [acceptedSuggestions, setAcceptedSuggestions] = useState([]);
  const [rejectedSuggestions, setRejectedSuggestions] = useState([]);
  const [handledSuggestionKeys, setHandledSuggestionKeys] = useState(() => new Map());
  const [serverUploadStatus, setServerUploadStatus] = useState(null);
  const enhanceAbortRef = useRef(null);
  const enhanceRequestIdRef = useRef(0);
  const ocrAbortRef = useRef(null);
  const ocrRequestIdRef = useRef(0);
  const recoveryAbortRef = useRef(null);
  const recoveryRequestIdRef = useRef(0);

  const cancelPendingEnhancement = () => {
    enhanceRequestIdRef.current += 1;
    if (enhanceAbortRef.current) {
      enhanceAbortRef.current.abort();
      enhanceAbortRef.current = null;
    }
  };

  const cancelPendingOcr = () => {
    ocrRequestIdRef.current += 1;
    if (ocrAbortRef.current) {
      ocrAbortRef.current.abort();
      ocrAbortRef.current = null;
    }
  };

  const cancelPendingRecovery = () => {
    recoveryRequestIdRef.current += 1;
    if (recoveryAbortRef.current) {
      recoveryAbortRef.current.abort();
      recoveryAbortRef.current = null;
    }
  };

  const resetRecoveryState = () => {
    cancelPendingRecovery();
    setRecoveryTarget({
      text: '',
      context: '',
      selectionRange: null,
      confidence: null,
      lineNumber: null
    });
    setRecoveryDamageNote('');
    setIsRecovering(false);
    setRecoveryError(null);
    setRecoveryResult(null);
    setAcceptedSuggestions([]);
    setRejectedSuggestions([]);
    setHandledSuggestionKeys(new Map());
  };

  // Clean up object URLs and abort any pending processing on unmount
  useEffect(() => {
    return () => {
      cancelPendingEnhancement();
      cancelPendingOcr();
      cancelPendingRecovery();
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Handle file selection (from Dropzone, Browse Files, or Sample Picker)
  const handleFileSelected = async (file) => {
    cancelPendingEnhancement();
    cancelPendingOcr();
    resetRecoveryState();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setEnhancedResult(null);
    setOcrResult(null);
    setEditedOcrText('');
    setServerUploadStatus(null);
    setIsProcessing(false);
    setProcessingAction(null);

    onShowToast({
      type: 'success',
      message: `Document "${file.name}" loaded successfully.`
    });

    // Optionally verify with backend upload endpoint
    try {
      const result = await uploadDocumentFile(file);
      setServerUploadStatus({
        verified: true,
        data: result
      });
    } catch (err) {
      console.warn('Backend upload verification notice:', err.message);
      // Even if offline, client validation and preview are active
      setServerUploadStatus({
        verified: false,
        warning: 'Backend offline, loaded in client preview mode.'
      });
    }
  };

  // Remove the currently loaded image
  const handleRemoveImage = () => {
    cancelPendingEnhancement();
    cancelPendingOcr();
    resetRecoveryState();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setEnhancedResult(null);
    setOcrResult(null);
    setEditedOcrText('');
    setServerUploadStatus(null);
    setIsProcessing(false);
    setProcessingAction(null);
    onShowToast({
      type: 'info',
      message: 'Document removed from workspace.'
    });
  };

  // Run image enhancement with selected mode and intensity
  const runEnhancement = async (modeOverride = enhancementMode, intensityOverride = enhancementIntensity) => {
    if (!selectedFile) return;

    cancelPendingEnhancement();
    const requestId = enhanceRequestIdRef.current;
    const abortController = new AbortController();
    enhanceAbortRef.current = abortController;

    setIsProcessing(true);
    setProcessingAction('enhance');

    try {
      const response = await triggerEnhancement(selectedFile, {
        mode: modeOverride,
        intensity: intensityOverride,
        signal: abortController.signal
      });
      if (requestId !== enhanceRequestIdRef.current) return;

      setEnhancedResult(response);
      onShowToast({
        type: 'success',
        message: `Image enhanced (${response.mode}, ${response.processingTimeMs} ms).`
      });
    } catch (error) {
      if (error?.name === 'AbortError' || requestId !== enhanceRequestIdRef.current) return;

      onShowToast({
        type: 'error',
        message: error.message || 'Image enhancement failed. Verify the backend server is running.'
      });
    } finally {
      if (requestId === enhanceRequestIdRef.current) {
        enhanceAbortRef.current = null;
        setIsProcessing(false);
        setProcessingAction(null);
      }
    }
  };

  const handleEnhanceClick = () => runEnhancement(enhancementMode, enhancementIntensity);

  const handleModeChange = (newMode, autoReprocess = false) => {
    setEnhancementMode(newMode);
    if (autoReprocess || enhancedResult) {
      runEnhancement(newMode, enhancementIntensity);
    }
  };

  const handleIntensityChange = (newIntensity) => {
    setEnhancementIntensity(newIntensity);
    if (enhancedResult) {
      runEnhancement(enhancementMode, newIntensity);
    }
  };

  // Trigger Extract Kannada Text (Original or Enhanced image)
  const handleExtractClick = async () => {
    if (!selectedFile) return;

    cancelPendingOcr();
    const requestId = ocrRequestIdRef.current;
    const abortController = new AbortController();
    ocrAbortRef.current = abortController;

    setIsProcessing(true);
    setProcessingAction('extract');

    try {
      const useEnhanced = ocrSource === 'enhanced' && Boolean(enhancedResult?.enhancedImage?.dataUrl);
      let inputForOcr = selectedFile;
      let sourceType = 'original';

      if (useEnhanced) {
        const res = await fetch(enhancedResult.enhancedImage.dataUrl, {
          signal: abortController.signal
        });
        inputForOcr = await res.blob();
        sourceType = 'enhanced';
      }

      const response = await triggerOcrExtraction(inputForOcr, {
        sourceType,
        filename: selectedFile.name,
        signal: abortController.signal
      });

      if (requestId !== ocrRequestIdRef.current) return;

      resetRecoveryState();
      setOcrResult(response);
      setEditedOcrText(response.text || '');

      onShowToast({
        type: response.text ? 'success' : 'info',
        message: response.text
          ? `Kannada OCR complete (${response.confidence?.wordCount ?? 0} words in ${response.processingTimeMs} ms).`
          : 'OCR completed, but no readable Kannada text was detected.'
      });
    } catch (error) {
      if (error?.name === 'AbortError' || requestId !== ocrRequestIdRef.current) return;

      onShowToast({
        type: 'error',
        message: error.message || 'Kannada OCR extraction failed. Verify the backend server is running.'
      });
    } finally {
      if (requestId === ocrRequestIdRef.current) {
        ocrAbortRef.current = null;
        setIsProcessing(false);
        setProcessingAction(null);
      }
    }
  };

  // Select a low-confidence word from the immutable Raw OCR Confidence Map
  const handleSelectUncertainWord = ({ text, confidence, lineNumber, lineText }) => {
    const context = (lineText || ocrResult?.text || '').trim().slice(0, 1000);
    setRecoveryTarget({
      text: text || '',
      context,
      selectionRange: null,
      confidence: typeof confidence === 'number' ? confidence : null,
      lineNumber: lineNumber ?? null
    });
    setRecoveryError(null);
    setTimeout(() => {
      document.getElementById('ai-recovery-panel')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }, 60);
  };

  // Select a highlighted passage from the editable transcription textarea
  const handleSelectTextForRecovery = ({ text, selectionRange }) => {
    const context = extractContextSnippet(
      editedOcrText,
      selectionRange?.start,
      selectionRange?.end
    );
    setRecoveryTarget({
      text: text || '',
      context,
      selectionRange: selectionRange || null,
      confidence: null,
      lineNumber: null
    });
    setRecoveryError(null);
    setTimeout(() => {
      document.getElementById('ai-recovery-panel')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }, 60);
  };

  // Request unverified AI recovery hypotheses from POST /api/documents/recover-text
  const handleRequestRecovery = async () => {
    const selectedText = recoveryTarget.text.trim();
    if (!selectedText || !ocrResult) return;

    cancelPendingRecovery();
    const requestId = recoveryRequestIdRef.current;
    const abortController = new AbortController();
    recoveryAbortRef.current = abortController;

    setIsRecovering(true);
    setRecoveryError(null);

    try {
      const hasEnhanced = Boolean(enhancedResult?.enhancedImage?.dataUrl);
      const effectiveImageMode =
        recoveryImageMode === 'enhanced' && !hasEnhanced
          ? 'original'
          : recoveryImageMode;

      let imageFileOrBlob = null;
      let sourceType;
      if (effectiveImageMode === 'enhanced' && hasEnhanced) {
        const res = await fetch(enhancedResult.enhancedImage.dataUrl, {
          signal: abortController.signal
        });
        imageFileOrBlob = await res.blob();
        sourceType = 'enhanced';
      } else if (effectiveImageMode === 'original' && selectedFile) {
        imageFileOrBlob = selectedFile;
        sourceType = 'original';
      }

      const fallbackContext = (ocrResult.text || '').trim().slice(0, 1000);
      const context = (recoveryTarget.context || fallbackContext).trim().slice(0, 1000);
      const lowConfidenceWords = getLowConfidenceWords(ocrResult);

      const result = await triggerTextRecovery({
        selectedText,
        context,
        damageNote: recoveryDamageNote.trim(),
        lowConfidenceWords,
        imageFileOrBlob,
        sourceType,
        filename: selectedFile?.name || 'document.png',
        signal: abortController.signal
      });

      if (requestId !== recoveryRequestIdRef.current) return;

      setRecoveryResult(result);
      setHandledSuggestionKeys(new Map());

      onShowToast({
        type: result.suggestions?.length > 0 ? 'info' : 'warning',
        message:
          result.suggestions?.length > 0
            ? `Received ${result.suggestions.length} unverified AI hypothesis option(s) for review.`
            : 'No reliable reading identified; original OCR text remains unchanged.'
      });
    } catch (error) {
      if (error?.name === 'AbortError' || requestId !== recoveryRequestIdRef.current) return;

      setRecoveryError({
        message: error.message || 'AI recovery request failed.',
        code: error.code || 'RECOVERY_ERROR',
        status: error.status || 0,
        setupGuide: error.setupGuide || null
      });

      onShowToast({
        type: error.code === 'AI_NOT_CONFIGURED' ? 'warning' : 'error',
        message: error.message || 'AI recovery request failed.'
      });
    } finally {
      if (requestId === recoveryRequestIdRef.current) {
        recoveryAbortRef.current = null;
        setIsRecovering(false);
      }
    }
  };

  // Explicit user action: Accept applies ONLY to editedOcrText; ocrResult stays immutable
  const handleAcceptSuggestion = (suggestion, key) => {
    const outcome = applyAcceptedSuggestion({
      originalOcrText: ocrResult?.text || '',
      workingText: editedOcrText,
      selectedText: recoveryResult?.selectedText || recoveryTarget.text,
      selectionRange: recoveryTarget.selectionRange,
      suggestion,
      acceptedSuggestions,
      model: recoveryResult?.model || null,
      usedImage: Boolean(recoveryResult?.usedImage)
    });

    if (!outcome.applied) {
      onShowToast({
        type: 'warning',
        message: 'Could not locate the selected snippet in the editable text. Original OCR remains intact.'
      });
      return;
    }

    setEditedOcrText(outcome.workingText);
    setAcceptedSuggestions(outcome.acceptedSuggestions);
    setHandledSuggestionKeys((prev) => {
      const next = new Map(prev);
      next.set(key, 'accepted');
      return next;
    });
    setRecoveryTarget((prev) => ({ ...prev, selectionRange: null }));

    onShowToast({
      type: 'success',
      message: 'AI hypothesis applied to your editable copy. Original OCR output is unchanged.'
    });
  };

  // Explicit user action: Reject records decision without modifying original or editable text
  const handleRejectSuggestion = (suggestion, key) => {
    const outcome = recordRejectedSuggestion({
      originalOcrText: ocrResult?.text || '',
      workingText: editedOcrText,
      selectedText: recoveryResult?.selectedText || recoveryTarget.text,
      suggestion,
      rejectedSuggestions,
      model: recoveryResult?.model || null,
      usedImage: Boolean(recoveryResult?.usedImage)
    });

    setRejectedSuggestions(outcome.rejectedSuggestions);
    setHandledSuggestionKeys((prev) => {
      const next = new Map(prev);
      next.set(key, 'rejected');
      return next;
    });

    onShowToast({
      type: 'info',
      message: 'Suggestion rejected. Both original OCR and editable text remain unchanged.'
    });
  };

  return (
    <div className="py-10 sm:py-14 min-h-[calc(100vh-160px)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Navigation Breadcrumb & Heading Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-parchment-200">
          <div>
            <button
              onClick={onNavigateHome}
              id="back-to-home-button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-600 hover:text-forest-900 transition-colors mb-2 group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
              <span>Back to Overview</span>
            </button>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal-900">
              Document Restoration Workspace
            </h1>
            <p className="text-sm font-kannada text-gold-700 font-semibold mt-1">
              ದಾಖಲೆ ಸಂರಕ್ಷಣಾ ವೇದಿಕೆ
            </p>
          </div>

          {/* Current Workspace State Badge */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                selectedFile
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-parchment-100 text-charcoal-600 border-parchment-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  selectedFile ? 'bg-emerald-600' : 'bg-charcoal-400'
                }`}
              />
              <span>{selectedFile ? 'Document Ingested' : 'Awaiting Document'}</span>
            </span>
          </div>
        </div>

        {/* Workspace Main Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left / Center: Upload Area or Loaded Image Preview */}
          <div className="lg:col-span-8 space-y-6">
            {!selectedFile ? (
              <div className="space-y-6">
                <Dropzone
                  onFileSelected={handleFileSelected}
                  onError={(err) => onShowToast(err)}
                />
                
                {/* Sample Manuscript Picker for immediate test-driving */}
                <SampleManuscriptPicker
                  onSelectSample={handleFileSelected}
                  onError={onShowToast}
                  isLoading={isProcessing}
                />
              </div>
            ) : (
              <div className="space-y-6">
                <ImagePreviewCard
                  file={selectedFile}
                  previewUrl={previewUrl}
                  onRemove={handleRemoveImage}
                  enhancedResult={enhancedResult}
                  isEnhancing={isProcessing && processingAction === 'enhance'}
                  enhancementMode={enhancementMode}
                  onModeChange={handleModeChange}
                />

                <OcrResultPanel
                  ocrResult={ocrResult}
                  editedText={editedOcrText}
                  onTextChange={setEditedOcrText}
                  onResetText={() => setEditedOcrText(ocrResult?.text || '')}
                  onCopyError={(message) => onShowToast({ type: 'error', message })}
                  selectedRecoveryText={recoveryTarget.text}
                  onSelectUncertainWord={handleSelectUncertainWord}
                  onSelectTextForRecovery={handleSelectTextForRecovery}
                />

                {ocrResult && (
                  <AiRecoveryPanel
                    selectedText={recoveryTarget.text}
                    selectedConfidence={recoveryTarget.confidence}
                    selectedLineNumber={recoveryTarget.lineNumber}
                    contextText={recoveryTarget.context}
                    damageNote={recoveryDamageNote}
                    imageMode={
                      recoveryImageMode === 'enhanced' && !enhancedResult?.enhancedImage?.dataUrl
                        ? 'original'
                        : recoveryImageMode
                    }
                    hasEnhancedImage={Boolean(enhancedResult?.enhancedImage?.dataUrl)}
                    isRecovering={isRecovering}
                    recoveryError={recoveryError}
                    recoveryResult={recoveryResult}
                    acceptedSuggestions={acceptedSuggestions}
                    rejectedSuggestions={rejectedSuggestions}
                    handledSuggestionKeys={handledSuggestionKeys}
                    onSelectedTextChange={(value) => {
                      setRecoveryTarget((prev) => ({
                        ...prev,
                        text: value,
                        selectionRange: null,
                        confidence: null,
                        lineNumber: null
                      }));
                      setRecoveryError(null);
                    }}
                    onDamageNoteChange={setRecoveryDamageNote}
                    onImageModeChange={setRecoveryImageMode}
                    onRequestRecovery={handleRequestRecovery}
                    onAcceptSuggestion={handleAcceptSuggestion}
                    onRejectSuggestion={handleRejectSuggestion}
                    onDismissResult={() => {
                      setRecoveryResult(null);
                      setHandledSuggestionKeys(new Map());
                    }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Right Column: Actions & Restoration Pipeline Controls */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Actions Panel */}
            <WorkspaceActions
              hasFile={!!selectedFile}
              hasEnhanced={Boolean(enhancedResult?.enhancedImage?.dataUrl)}
              isProcessing={isProcessing}
              processingAction={processingAction}
              enhancementMode={enhancementMode}
              enhancementIntensity={enhancementIntensity}
              ocrSource={ocrSource}
              onOcrSourceChange={setOcrSource}
              onModeChange={handleModeChange}
              onIntensityChange={handleIntensityChange}
              onEnhanceClick={handleEnhanceClick}
              onExtractClick={handleExtractClick}
            />

            {/* Archival Preservation Guidelines Card */}
            <div className="bg-parchment-25 rounded-3xl p-6 manuscript-border shadow-parchment space-y-3 text-xs text-charcoal-600">
              <div className="flex items-center gap-2 text-forest-900 font-serif font-bold text-sm">
                <Cpu className="w-4 h-4 text-gold-600" />
                <span>Restoration Integrity Protocol</span>
              </div>
              <p className="leading-relaxed">
                Images are inspected locally in high-fidelity memory buffers. Original pixels are preserved without downsampling loss.
              </p>
              <div className="pt-2 border-t border-parchment-200 text-[11px] text-charcoal-500 space-y-1">
                <div>• Accepted: PNG, JPG, JPEG, WEBP</div>
                <div>• Max Size: 15 MB per single inscription</div>
                <div>• Zero automated synthetic modification</div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
