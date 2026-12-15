const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const donationRoutes = require('./routes/donationRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const ngoRoutes = require('./routes/ngoRoutes');
const adminRoutes = require('./routes/adminRoutes');
const foundationRoutes = require('./routes/foundationRoutes');
const publicRoutes = require('./routes/publicRoutes');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();

app.set('trust proxy', 1);

const normalizeOrigin = (url) => (url ? url.trim().replace(/\/+$/, '') : '');

const getAllowedOrigins = () => {
  const configured = [process.env.CLIENT_URL, process.env.CLIENT_URLS]
    .filter(Boolean)
    .flatMap((value) => value.split(','))
    .map(normalizeOrigin)
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }

  return Array.from(new Set(configured));
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g., Render health checks, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(origin);
      const allowedOrigins = getAllowedOrigins();

      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      if (
        process.env.ALLOW_VERCEL_PREVIEWS === 'true' &&
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)
      ) {
        return callback(null, true);
      }

      return callback(new AppError(`CORS blocked for origin: ${origin}`, 403));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'FoodBridge API is running',
    health: '/api/health'
  });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'FoodBridge API is healthy' });
});

app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/ngos', ngoRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/foundation', foundationRoutes);
app.use('/api/public', publicRoutes);

app.use((req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

module.exports = app;
