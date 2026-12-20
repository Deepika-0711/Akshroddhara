import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Sparkles, AlertCircle, Info, ShieldAlert, Cpu } from 'lucide-react';
import Dropzone from '../components/workspace/Dropzone';
import ImagePreviewCard from '../components/workspace/ImagePreviewCard';
import WorkspaceActions from '../components/workspace/WorkspaceActions';
import SampleManuscriptPicker from '../components/workspace/SampleManuscriptPicker';
import OcrResultPanel from '../components/workspace/OcrResultPanel';
import { uploadDocumentFile, triggerEnhancement, triggerOcrExtraction } from '../services/api';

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
  const [serverUploadStatus, setServerUploadStatus] = useState(null);
  const enhanceAbortRef = useRef(null);
  const enhanceRequestIdRef = useRef(0);
  const ocrAbortRef = useRef(null);
  const ocrRequestIdRef = useRef(0);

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

  // Clean up object URLs and abort any pending processing on unmount
  useEffect(() => {
    return () => {
      cancelPendingEnhancement();
      cancelPendingOcr();
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Handle file selection (from Dropzone, Browse Files, or Sample Picker)
  const handleFileSelected = async (file) => {
    cancelPendingEnhancement();
    cancelPendingOcr();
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
                />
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
