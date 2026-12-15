import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANTS = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-800',
    icon: AlertCircle
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon: CheckCircle2
  },
  info: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: Info
  }
};

const AlertMessage = ({ type = 'error', message, onClose, className = '' }) => {
  if (!message) return null;
  const { container, icon: Icon } = VARIANTS[type] || VARIANTS.info;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${container} ${className}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="flex-1">{message}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="opacity-70 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default AlertMessage;
