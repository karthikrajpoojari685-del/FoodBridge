const STATUS_STYLES = {
  // Donation statuses
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  assigned: 'bg-amber-100 text-amber-800 border-amber-200',
  picked_up: 'bg-blue-100 text-blue-800 border-blue-200',
  delivered: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  confirmed: 'bg-forest-100 text-forest-700 border-forest-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  expired: 'bg-red-100 text-red-700 border-red-200',

  // Delivery statuses
  Assigned: 'bg-amber-100 text-amber-800 border-amber-200',
  'Picked Up': 'bg-blue-100 text-blue-800 border-blue-200',
  Delivered: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Confirmed: 'bg-forest-100 text-forest-700 border-forest-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',

  // Verification / Payment / Request
  verified: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
  paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  open: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  fulfilled: 'bg-forest-100 text-forest-700 border-forest-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',

  // Food type
  veg: 'bg-green-50 text-green-700 border-green-300',
  'non-veg': 'bg-orange-50 text-orange-700 border-orange-300'
};

const LABEL_MAP = {
  picked_up: 'Picked Up',
  veg: 'Pure Veg',
  'non-veg': 'Non-Veg'
};

const StatusBadge = ({ status, className = '' }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = LABEL_MAP[status] || String(status || '').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${style} ${className}`}
    >
      {label}
    </span>
  );
};

export default StatusBadge;
