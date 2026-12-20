import React from 'react';
import { Sparkles, FileImage } from 'lucide-react';

const SAMPLES = [
  {
    id: 'chalukya-stone',
    title: 'Chalukya Stone Epigraph',
    subtitle: 'Hangal Inscription (7th–8th C. CE)',
    description: 'Weathered stone slab with engraved early Old Kannada characters and natural surface fissures.',
    imagePath: '/samples/chalukya-stone-epigraph.jpg',
    filename: 'chalukya_stone_epigraph_7th_c.jpg'
  },
  {
    id: 'halegannada-paper',
    title: 'Halegannada Paper Folio',
    subtitle: 'Archival Folio No. 34A (17th C.)',
    description: 'Aged handmade manuscript folio with organic ink fading, moisture margins, and edge decay.',
    imagePath: '/samples/halegannada-paper-manuscript.jpg',
    filename: 'halegannada_mss_folio_34a.jpg'
  }
];

export default function SampleManuscriptPicker({ onSelectSample, onError, isLoading }) {
  const loadSample = async (sample) => {
    try {
      const response = await fetch(sample.imagePath);
      if (!response.ok) {
        throw new Error(`Failed to load specimen (${response.status})`);
      }
      const blob = await response.blob();
      const file = new File([blob], sample.filename, { type: blob.type || 'image/jpeg' });
      onSelectSample(file);
    } catch (error) {
      console.error('Failed to load sample manuscript:', error);
      if (onError) {
        onError({
          type: 'error',
          message: `Could not load sample "${sample.title}". Please try uploading a file directly.`
        });
      }
    }
  };

  return (
    <div className="bg-parchment-100/90 rounded-2xl p-6 manuscript-border shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-gold-600" />
          <h4 className="font-serif font-bold text-sm text-charcoal-900">
            Or test with archival manuscript specimens
          </h4>
        </div>
        <span className="text-[11px] text-charcoal-500 font-medium">
          Instant testing samples
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SAMPLES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={isLoading}
            onClick={() => loadSample(sample)}
            className="flex items-start gap-3 p-3.5 rounded-xl bg-parchment-25 hover:bg-parchment-50 border border-parchment-300 hover:border-gold-500/60 transition-all text-left group focus:outline-none focus:ring-2 focus:ring-forest-700"
          >
            <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-charcoal-800 border border-parchment-300">
              <img
                src={sample.imagePath}
                alt={sample.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                loading="lazy"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-serif font-bold text-xs text-charcoal-900 group-hover:text-forest-900 truncate">
                {sample.title}
              </div>
              <div className="text-[11px] text-gold-700 font-medium truncate">
                {sample.subtitle}
              </div>
              <p className="text-[10px] text-charcoal-500 mt-1 line-clamp-2 leading-tight">
                {sample.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
