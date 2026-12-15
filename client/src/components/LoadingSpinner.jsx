import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-3 text-forest-600">
    <Loader2 className="w-8 h-8 animate-spin text-forest-500" />
    <p className="text-sm font-medium text-slate-600">{label}</p>
  </div>
);

export default LoadingSpinner;
