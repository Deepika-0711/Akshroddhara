import React, { useState, useRef } from 'react';
import { UploadCloud, FileImage, AlertCircle, Sparkles } from 'lucide-react';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const ACCEPTED_EXTENSIONS = '.png, .jpg, .jpeg, .webp';
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export default function Dropzone({ onFileSelected, onError }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const validateAndProcessFile = (file) => {
    if (!file) return;

    // Check format
    if (!ACCEPTED_TYPES.includes(file.type)) {
      onError({
        type: 'error',
        message: `Unsupported file type "${file.type || 'unknown'}". Aksharoddhaara accepts PNG, JPG, JPEG, or WEBP images.`
      });
      return;
    }

    // Check size limit
    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      onError({
        type: 'error',
        message: `File is too large (${sizeMb} MB). The maximum allowed document size is 15 MB.`
      });
      return;
    }

    onFileSelected(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-3xl p-8 sm:p-12 text-center transition-all duration-200 border-2 border-dashed ${
        isDragging
          ? 'border-gold-500 bg-gold-50/60 scale-[1.008]'
          : 'border-parchment-300 hover:border-gold-400/80 bg-parchment-25/70'
      } manuscript-border`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        onChange={handleInputChange}
        className="hidden"
        id="document-upload-input"
        aria-label="Upload Kannada document image"
      />

      <div className="max-w-md mx-auto space-y-4">
        {/* Upload Icon Circle */}
        <div className="w-16 h-16 mx-auto rounded-2xl bg-forest-50 border border-forest-200/80 text-forest-800 flex items-center justify-center shadow-xs">
          <UploadCloud className="w-8 h-8 text-forest-700 animate-pulse" />
        </div>

        {/* Call to action & drop prompt */}
        <div>
          <h3 className="text-lg sm:text-xl font-serif font-bold text-charcoal-900">
            Drag and drop your document here
          </h3>
          <p className="text-xs sm:text-sm text-charcoal-500 mt-1">
            or select an archival file directly from your computer
          </p>
        </div>

        {/* Browse Button */}
        <div>
          <button
            type="button"
            id="browse-files-button"
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-3 rounded-xl bg-forest-800 hover:bg-forest-700 text-parchment-50 font-semibold text-sm shadow-sm transition-all inline-flex items-center gap-2 border border-gold-500/40"
          >
            <FileImage className="w-4 h-4 text-gold-300" />
            <span>Browse Files</span>
          </button>
        </div>

        {/* Accepted Formats & File Limit Metadata */}
        <div className="pt-4 border-t border-parchment-200/80 flex flex-wrap items-center justify-center gap-3 text-xs text-charcoal-500">
          <span className="inline-flex items-center gap-1 font-medium bg-parchment-100 px-2.5 py-1 rounded-md border border-parchment-300">
            Accepted: PNG, JPG, JPEG, WEBP
          </span>
          <span className="inline-flex items-center gap-1 font-medium bg-parchment-100 px-2.5 py-1 rounded-md border border-parchment-300">
            Max File Size: 15 MB
          </span>
        </div>
      </div>
    </div>
  );
}
