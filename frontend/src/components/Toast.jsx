import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'info', onClose, duration = 6000 }) {
  useEffect(() => {
    if (duration > 0 && onClose) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  if (!message) return null;

  const typeConfig = {
    error: {
      bg: 'bg-red-50 border-red-300 text-red-900',
      icon: AlertCircle,
      iconColor: 'text-red-600'
    },
    warning: {
      bg: 'bg-amber-50 border-amber-300 text-amber-900',
      icon: AlertCircle,
      iconColor: 'text-amber-600'
    },
    success: {
      bg: 'bg-emerald-50 border-emerald-300 text-emerald-900',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600'
    },
    info: {
      bg: 'bg-forest-50 border-forest-300 text-forest-900',
      icon: Info,
      iconColor: 'text-forest-700'
    }
  };

  const current = typeConfig[type] || typeConfig.info;
  const Icon = current.icon;

  return (
    <div
      role="alert"
      className={`fixed bottom-6 right-6 z-50 max-w-md p-4 rounded-xl shadow-lg border ${current.bg} flex items-start gap-3 transition-all animate-bounce-once`}
    >
      <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${current.iconColor}`} />
      <div className="flex-1 text-xs sm:text-sm font-medium leading-snug">
        {message}
      </div>
      <button
        onClick={onClose}
        className="text-charcoal-400 hover:text-charcoal-700 p-0.5 rounded transition-colors"
        aria-label="Dismiss message"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
