import { Clock, MapPin, Utensils, Store } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDateTime, resolveImageUrl } from '../utils/constants';

const DonationCard = ({ donation, actionSlot, onViewDetails }) => {
  const restaurantName =
    donation.restaurant?.organizationName || donation.restaurant?.name || 'Partner Kitchen';

  return (
    <div className="bg-white rounded-2xl border border-forest-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
      <div className="relative h-44 bg-forest-100 overflow-hidden">
        <img
          src={resolveImageUrl(donation.image)}
          alt={donation.foodName}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';
          }}
        />
        <div className="absolute top-3 left-3 flex gap-2">
          <StatusBadge status={donation.foodType} />
          <StatusBadge status={donation.status} />
        </div>
        <div className="absolute bottom-3 right-3 bg-forest-800/90 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
          {donation.mealsCount} meals
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-lg text-forest-800 line-clamp-1">{donation.foodName}</h3>
        </div>
        <p className="text-xs font-medium text-accent-600 mt-0.5">{donation.category}</p>
        <p className="text-sm text-slate-600 mt-2 line-clamp-2 flex-1">{donation.description}</p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <Store className="w-3.5 h-3.5 text-forest-500 shrink-0" />
            <span className="truncate font-medium">{restaurantName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Utensils className="w-3.5 h-3.5 text-forest-500 shrink-0" />
            <span>Quantity: {donation.quantity}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-forest-500 shrink-0" />
            <span className="truncate">{donation.pickupAddress}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-accent-600 shrink-0" />
            <span>Best before: {formatDateTime(donation.consumeBefore)}</span>
          </div>
        </div>

        {(actionSlot || onViewDetails) && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(donation)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-forest-200 text-forest-700 hover:bg-forest-50 transition-colors"
              >
                Details
              </button>
            )}
            <div className="flex-1">{actionSlot}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DonationCard;
