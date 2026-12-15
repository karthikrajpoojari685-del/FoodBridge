const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'forest' }) => {
  const iconColors =
    accent === 'orange'
      ? 'bg-accent-50 text-accent-600 border-accent-100'
      : 'bg-forest-50 text-forest-600 border-forest-100';

  return (
    <div className="bg-white rounded-2xl border border-forest-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-forest-800">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl border ${iconColors}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
