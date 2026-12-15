export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Bakery & Bread',
  'Fruits & Vegetables',
  'Dairy & Beverages',
  'Packaged Food',
  'Other'
];

export const FOUNDATION_PURPOSES = [
  'Volunteer Delivery Compensation Fund',
  'Cold-Chain & Food Packaging',
  'Emergency Community Meal Drives',
  'Platform Operations & Logistics'
];

const normalizeBaseUrl = (url) => {
  if (!url) return '/api';
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname === '/' || parsed.pathname === '') {
        return `${parsed.origin}/api`;
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
};

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);

const deriveServerOrigin = () => {
  if (import.meta.env.VITE_SERVER_ORIGIN) {
    return import.meta.env.VITE_SERVER_ORIGIN.replace(/\/+$/, '');
  }
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return '';
    }
  }
  return '';
};

export const SERVER_ORIGIN = deriveServerOrigin();

export const resolveImageUrl = (imagePath) => {
  if (!imagePath) {
    return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';
  }
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  if (imagePath.startsWith('/uploads')) {
    return `${SERVER_ORIGIN}${imagePath}`;
  }
  return imagePath;
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const toDateTimeLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'restaurant':
      return '/dashboard/restaurant';
    case 'volunteer':
      return '/dashboard/volunteer';
    case 'ngo':
      return '/dashboard/ngo';
    case 'admin':
      return '/dashboard/admin';
    default:
      return '/';
  }
};
