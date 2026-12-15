# FoodBridge — Rescuing Food. Restoring Hope.

FoodBridge is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) food donation and redistribution platform that connects restaurants with safe, unexpired surplus food to verified NGOs through volunteer delivery partners.

---

## Live Deployment

- **Frontend (Vercel):** https://food-bridge-phi-eight.vercel.app
- **Backend API (Render):** https://foodbridge-82s9.onrender.com
- **API Health Check:** https://foodbridge-82s9.onrender.com/api/health
- **Database:** MongoDB Atlas

> **Note:** The Render backend runs on the free tier and spins down after 15 minutes of inactivity. The first request after an idle period may take 30–50 seconds to wake up.

---

## Table of Contents

1. [Live Deployment](#live-deployment)
2. [Project Overview](#project-overview)
3. [Problem Statement](#problem-statement)
4. [Features](#features)
5. [Technology Stack](#technology-stack)
6. [Architecture](#architecture)
7. [Database Models](#database-models)
8. [API Documentation](#api-documentation)
9. [Installation Instructions](#installation-instructions)
10. [Environment Configuration](#environment-configuration)
11. [How to Run Frontend and Backend](#how-to-run-frontend-and-backend)
12. [Deployment (Vercel, Render & MongoDB Atlas)](#deployment-vercel-render--mongodb-atlas)
13. [Testing Instructions](#testing-instructions)
14. [Seeded Demo Credentials](#seeded-demo-credentials)
15. [Application Views](#application-views)
16. [Known Limitations](#known-limitations)
17. [Future Improvements](#future-improvements)
18. [AI Development Tool Usage – Code0](#ai-development-tool-usage--code0)

---

## Project Overview

FoodBridge coordinates four core user roles—**Restaurants**, **Volunteers**, **NGOs**, and **Administrators**—across an end-to-end surplus food rescue pipeline:

1. **Restaurants** publish surplus meals with strict preparation and consume-before timestamps.
2. **Volunteers** browse unexpired listings, pick a verified NGO recipient, and atomically claim deliveries.
3. **Verified NGOs** submit meal requests, track incoming deliveries, and confirm received food.
4. **Administrators** verify NGOs and restaurants, monitor live impact analytics via Recharts visualizations, configure volunteer compensation formulas, and mark simulated payout records as paid.
5. A **Foundation Contribution Module** allows recording and viewing simulated demonstration contributions.

---

## Problem Statement

Restaurants and food businesses routinely discard safe, edible surplus food at the end of service windows due to logistical friction, liability concerns, and lack of real-time coordination with local shelters. Meanwhile, NGOs struggle with unpredictable supply and lack volunteer courier visibility. FoodBridge solves this by enforcing timestamped food safety checks, preventing duplicate volunteer assignments via atomic database updates, restricting deliveries to admin-verified NGOs, and tracking impact end-to-end.

---

## Features

### Public Landing Page & Foundation Module
- Responsive Forest Green, Light Green, White, and Orange UI (`FoodBridge — Rescuing Food. Restoring Hope.`).
- Live **Platform Impact Statistics** and **Available Food Donations** fetched directly from MongoDB via REST APIs.
- **Foundation Funding Page** (`/foundation`) for recording and auditing simulated demonstration contributions (explicitly labeled as demo-only with no real money transferred).

### Authentication & Role-Based Access Control (RBAC)
- JWT authentication (`Authorization: Bearer <token>`) and `bcryptjs` password hashing.
- Role-protected React routes and Express middleware for `restaurant`, `volunteer`, `ngo`, and `admin`.

### Restaurant Dashboard
- Create, edit (when unassigned), and delete unassigned food donations.
- Supports both image URLs and local image uploads (`multer` to `/uploads`).
- Enforces `consumeBefore > preparationTime` and `consumeBefore > now` so only safe, unexpired food can be listed.
- Live status tracking alongside assigned volunteer and NGO destination details.

### Volunteer Dashboard
- Search donations by keyword and filter by food category.
- View full donation details (restaurant, pickup window, timestamps, quantity, meals).
- **Atomic assignment** (`FoodDonation.findOneAndUpdate`) + partial unique index on `Delivery` to prevent multiple volunteers from claiming the same donation.
- Select only **verified NGOs** as delivery destinations (with open NGO food requests surfaced).
- Live estimated compensation preview using `Base + (Distance km × Per-km Rate)`.
- Status progression (`Assigned` → `Picked Up` → `Delivered`, or `Cancelled` before pickup).

### NGO Dashboard
- Update organization profile (`name`, `organizationName`, `phone`, `address`).
- Browse available donations and submit structured **Food Requests**.
- View incoming deliveries, confirm received food (`POST /api/deliveries/:id/confirm`), and review confirmed history.
- Only verified NGOs can receive assigned deliveries and confirm receipts.

### Admin Dashboard
- Live MongoDB-aggregated KPIs (total users, restaurants, volunteers, NGOs, total/available donations, completed deliveries, meals rescued, and total demo volunteer compensation).
- Interactive **Recharts** visualizations (BarChart for donations/meals by category, PieChart for delivery statuses).
- Approve or reject NGO and Restaurant verification requests.
- View all donations and deliveries.
- Configure compensation formula rates (`baseCompensation`, `perKmRate`) and mark demo compensation records as `paid`.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Context API, Lucide React, Recharts
- **Backend:** Node.js, Express.js, REST APIs, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, `cors`, `dotenv`
- **Database:** MongoDB, Mongoose ODM
- **Testing:** Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server`

---

## Architecture

```
FoodBridge/
├── client/                  # React + Vite + Tailwind CSS SPA (Vercel)
│   ├── src/
│   │   ├── components/      # Reusable Navbar, Footer, StatCard, DonationCard, StatusBadge, ProtectedRoute, AlertMessage, LoadingSpinner
│   │   ├── context/         # AuthContext (JWT session & user state)
│   │   ├── dashboards/      # RestaurantDashboard, VolunteerDashboard, NgoDashboard, AdminDashboard
│   │   ├── hooks/           # useAuth hook
│   │   ├── layouts/         # MainLayout & DashboardLayout
│   │   ├── pages/           # LandingPage, LoginPage, RegisterPage, FoundationPage
│   │   ├── services/        # Axios instance with auth interceptor & error extraction
│   │   └── utils/           # Categories, date formatters, API/image URL helpers, role routing helpers
│   ├── .env.example         # Frontend environment template
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json          # Vercel SPA rewrite rules
│   └── vite.config.js
├── server/                  # Express.js REST API (Render)
│   ├── config/              # MongoDB connection (MONGO_URI or optional in-memory mode)
│   ├── controllers/         # Feature controllers (auth, donation, delivery, ngo, admin, foundation, public)
│   ├── middleware/          # JWT protect, RBAC authorize, multer upload, centralized errorHandler
│   ├── models/              # Mongoose schemas & indexes
│   ├── routes/              # Modular Express routers
│   ├── services/            # Compensation calculation & idempotent generation service
│   ├── tests/               # Supertest + node:test integration suite
│   ├── uploads/             # Local upload directory (.gitkeep tracked; uploaded files ignored)
│   ├── utils/               # AppError, asyncHandler, seed.js
│   ├── .env.example         # Backend environment template
│   ├── app.js               # Express app configuration & CORS
│   ├── package.json
│   └── server.js            # HTTP server entrypoint & graceful shutdown
├── .env.example             # Combined root environment reference
├── .gitignore
├── render.yaml              # Render Blueprint configuration
└── README.md
```

---

## Database Models

1. **User** (`models/User.js`): `name`, `email` (unique), `password` (hashed), `phone`, `role` (`restaurant | volunteer | ngo | admin`), `address`, `organizationName`, `verificationStatus` (`pending | verified | rejected`), timestamps.
2. **FoodDonation** (`models/FoodDonation.js`): `restaurant` (ref `User`), `foodName`, `description`, `category`, `quantity`, `mealsCount`, `foodType` (`veg | non-veg`), `image`, `pickupAddress`, `availablePickupTime`, `preparationTime`, `consumeBefore`, `status` (`available | assigned | picked_up | delivered | confirmed | cancelled | expired`), timestamps.
3. **Delivery** (`models/Delivery.js`): `donation` (ref `FoodDonation`, partial unique index for active statuses), `volunteer` (ref `User`), `ngo` (ref `User`), `distance`, `compensation`, `status` (`Assigned | Picked Up | Delivered | Confirmed | Cancelled`), `pickedUpAt`, `deliveredAt`, `confirmedAt`, timestamps.
4. **FoodRequest** (`models/FoodRequest.js`): `ngo` (ref `User`), `foodCategory`, `requiredMeals`, `description`, `status` (`open | fulfilled | closed`), timestamps.
5. **FoundationContribution** (`models/FoundationContribution.js`): `foundationName`, `amount`, `purpose`, `status` (`Simulated (Demo)`), `isDemoRecord`, timestamps.
6. **Compensation** (`models/Compensation.js`): `volunteer` (ref `User`), `delivery` (ref `Delivery`, unique index), `baseAmount`, `distanceAmount`, `totalAmount`, `paymentStatus` (`pending | paid`), `paidAt`, `isDemoRecord`, timestamps.
7. **PlatformConfig** (`models/PlatformConfig.js`): `key`, `baseCompensation`, `perKmRate`, `updatedBy`, timestamps.

---

## API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register as `restaurant`, `volunteer`, or `ngo` |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Return current logged-in user |

### Public Telemetry (`/api/public`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/public/stats` | Public | Live platform impact metrics from MongoDB |

### Donations (`/api/donations`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/donations` | Restaurant | Create unexpired food donation (JSON or multipart form) |
| `GET` | `/api/donations` | Public | List available unexpired donations with search/category filters |
| `GET` | `/api/donations/mine` | Restaurant | List personal donations with delivery details |
| `GET` | `/api/donations/:id` | Public | View single donation details |
| `PUT` | `/api/donations/:id` | Restaurant | Edit own available donation |
| `DELETE` | `/api/donations/:id` | Restaurant | Delete own unassigned donation |

### Deliveries (`/api/deliveries`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/deliveries/accept/:donationId` | Volunteer | Atomically accept donation for a verified NGO |
| `GET` | `/api/deliveries/my-deliveries` | Volunteer | View assigned deliveries & compensation records |
| `PUT` | `/api/deliveries/:id/status` | Volunteer | Update status (`Picked Up`, `Delivered`, `Cancelled`) |
| `POST` | `/api/deliveries/:id/confirm` | Verified NGO | Confirm receipt & calculate demo compensation |
| `GET` | `/api/deliveries/rates` | Authenticated | View current compensation formula rates |

### NGO (`/api/ngos`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ngos/verified` | Authenticated | List verified NGOs and open food requests |
| `GET` | `/api/ngos/profile` | NGO | Get NGO organization profile |
| `PUT` | `/api/ngos/profile` | NGO | Update NGO organization profile |
| `POST` | `/api/ngos/requests` | NGO | Submit food request |
| `GET` | `/api/ngos/requests` | NGO | List own food requests |
| `PUT` | `/api/ngos/requests/:id` | NGO | Mark request fulfilled/closed |
| `GET` | `/api/ngos/donations` | NGO | View available donations, incoming deliveries, and history |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Admin | Live statistics & Recharts datasets |
| `GET` | `/api/admin/users` | Admin | List all users |
| `PUT` | `/api/admin/users/:id/verify` | Admin | Approve or reject NGO/Restaurant verification |
| `GET` | `/api/admin/donations` | Admin | View all donations |
| `GET` | `/api/admin/deliveries` | Admin | View all deliveries |
| `GET` | `/api/admin/compensation` | Admin | View all demo compensation records |
| `PUT` | `/api/admin/compensation/:id/pay` | Admin | Mark demo compensation record as paid |
| `GET` | `/api/admin/config` | Admin | View compensation rate config |
| `PUT` | `/api/admin/config` | Admin | Update base & per-km compensation rates |

### Foundation (`/api/foundation`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/foundation/contributions` | Public | Record a simulated demonstration contribution |
| `GET` | `/api/foundation/contributions` | Public | List contribution history and total amount |

---

## Installation Instructions

1. **Clone the GitHub repository:**
   ```bash
   git clone https://github.com/karthikrajpoojari685-del/FoodBridge.git
   cd FoodBridge
   ```
2. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   ```
3. **Install frontend dependencies:**
   ```bash
   cd ../client
   npm install
   ```

---

## Environment Configuration

Create `server/.env` and `client/.env` from their dedicated templates:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key variables in `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
USE_IN_MEMORY_DB=false
AUTO_SEED=false
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ALLOW_VERCEL_PREVIEWS=false
DEFAULT_BASE_COMPENSATION=50
DEFAULT_PER_KM_RATE=12
```

Key variables in `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SERVER_ORIGIN=
```

> **Note:** If a local MongoDB instance is not running, you can start the server with `USE_IN_MEMORY_DB=true AUTO_SEED=true` to run with an ephemeral in-memory MongoDB instance pre-loaded with demo data. (On macOS, if AirPlay Receiver occupies port `5000`, set `PORT=5001` in `server/.env` and `VITE_API_URL=http://localhost:5001/api` in `client/.env`.)

---

## How to Run Frontend and Backend

1. **Seed the database (local development with persistent MongoDB):**
   ```bash
   cd server
   npm run seed
   ```
2. **Start the backend server:**
   ```bash
   cd server
   npm run dev
   ```
   *(Or for quick local demo without MongoDB installed: `USE_IN_MEMORY_DB=true AUTO_SEED=true npm start`)*
3. **Start the frontend dev server (in a second terminal):**
   ```bash
   cd client
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.

---

## Deployment (Vercel, Render & MongoDB Atlas)

The repository includes production configuration for:
- **Database (MongoDB Atlas):** Use a dedicated database name (`/foodbridge` in `MONGO_URI`) and allow Render's outbound IPs (`0.0.0.0/0` in Atlas Network Access).
- **Backend (Render):** Defined in [`render.yaml`](render.yaml) (`rootDir: server`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`). Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://food-bridge-phi-eight.vercel.app`, `USE_IN_MEMORY_DB=false`, and `AUTO_SEED=false`.
- **Frontend (Vercel):** Configured via [`client/vercel.json`](client/vercel.json) with SPA fallback rewrites (`/(.*) -> /index.html`). Set **Root Directory** to `client` and environment variable `VITE_API_URL=https://foodbridge-82s9.onrender.com/api`.

---

## Testing Instructions

Run the automated backend integration test suite (`node --test` + `supertest` + `mongodb-memory-server`):

```bash
cd server
npm test
```

The test suite verifies:
- User registration & password hashing (plus blocking admin self-registration)
- Valid login & invalid login rejection
- Role-based authorization across all four roles
- Creating, validating unexpired food, editing, and deleting unassigned donations
- Atomic volunteer acceptance & concurrent duplicate-assignment prevention
- Verified-NGO enforcement & expired-donation rejection
- Delivery status transitions (`Assigned` → `Picked Up` → `Delivered`)
- NGO confirmation, compensation formula calculation, and duplicate-compensation prevention
- Admin verification, rate configuration, demo payout marking, foundation records, and dashboard aggregations

Build the frontend production bundle to verify client compilation:
```bash
cd client
npm run build
```

---

## Seeded Demo Credentials

> [!WARNING]
> **Security Notice (Local Development Only):** Never expose active production admin credentials in public repositories. Keep `AUTO_SEED=false` in production (`render.yaml` sets `AUTO_SEED: "false"` by default), and rotate or remove any seeded admin account password in MongoDB Atlas after initial setup.

Running `npm run seed` locally (or `USE_IN_MEMORY_DB=true AUTO_SEED=true`) creates local test accounts in `server/utils/seed.js`:

| Role | Email | Password (Local Seed Only) | Status |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@foodbridge.org` | *(see `server/utils/seed.js`; rotate in production)* | Verified |
| **Restaurant** | `restaurant@foodbridge.org` | `Password123!` | Verified |
| **Restaurant (Pending)** | `bakery@foodbridge.org` | `Password123!` | Pending |
| **Volunteer** | `volunteer@foodbridge.org` | `Password123!` | Verified |
| **NGO (Verified)** | `ngo@foodbridge.org` | `Password123!` | Verified |
| **NGO (Pending)** | `carengo@foodbridge.org` | `Password123!` | Pending |

> **Tip for Reviewers:** You can also register new `restaurant`, `volunteer`, or `ngo` accounts directly on the live site via `/register` (self-registration of `admin` accounts is intentionally blocked by `POST /api/auth/register`).

---

## Application Views

Live preview available at **https://food-bridge-phi-eight.vercel.app**:

- **Landing Page (`/`):** Hero section, live MongoDB statistics, and available food donations.
- **Foundation Page (`/foundation`):** Simulated funding form and contribution audit history.
- **Restaurant Dashboard (`/dashboard/restaurant`):** Surplus donation creation/edit form and delivery status tracker.
- **Volunteer Dashboard (`/dashboard/volunteer`):** Search/category filters, verified NGO selection, and compensation estimator.
- **NGO Dashboard (`/dashboard/ngo`):** Incoming delivery confirmation and food request management.
- **Admin Dashboard (`/dashboard/admin`):** Recharts analytics, verification queue, and demo compensation ledger.

---

## Known Limitations

- **Simulated Financial Flows:** Volunteer compensation and foundation contributions are demonstration records stored in MongoDB; no real payment gateway or bank payout is integrated.
- **Estimated Distance Input:** Route distance (km) is entered by the volunteer upon accepting a delivery rather than computed automatically via a third-party Maps Directions API.
- **Local File Storage:** Uploaded food images are stored locally under `server/uploads/` rather than an external object store (e.g., S3/Cloudinary).

---

## Future Improvements

- Integrate Google Maps / Mapbox API for automatic restaurant-to-NGO distance calculation and live route tracking.
- Add WebSocket (`Socket.io`) real-time push notifications for new donations and delivery updates.
- Move uploaded images to cloud object storage (S3 or Cloudinary) with automated image resizing.
- Add email/SMS notifications (e.g., SendGrid/Twilio) when NGOs are verified or deliveries are assigned.

---

## AI Development Tool Usage – Code0

> Verified activities performed during local stabilization and cloud deployment of FoodBridge.

### Activity 1: Local Runtime Setup & Vite `fs.strict` Colon-Path Fix
- **Task performed:** Started the FoodBridge frontend (`client/`) and backend (`server/`) locally without a local `mongod` installation, and resolved an HTTP 403 block on `client/index.html`.
- **How Code0 helped:** Diagnosed that macOS `ControlCe` (AirPlay Receiver) occupied port `5000`, configured local `server/.env` (`PORT=5001`, `USE_IN_MEMORY_DB=true`, `AUTO_SEED=true`) and `client/.env`, and traced Vite 7's `outside of Vite serving allow list` error to `isFileLoadingAllowed` rejecting `:` in the workspace folder name (`Project-15:12`), adding `fs: { strict: false }` in `client/vite.config.js`.
- **What was independently verified:** Verified HTTP `200` responses on `http://localhost:5173/`, `http://localhost:5173/src/main.jsx`, and `http://localhost:5001/api/health`.
- **Final result:** Both the React frontend and Express + in-memory MongoDB backend ran cleanly together in local development.

### Activity 2: Production Deployment Hardening for Vercel & Render
- **Task performed:** Audited `client/` and `server/` for production readiness across Vercel, Render, and MongoDB Atlas.
- **How Code0 helped:** Added missing `"vite": "^7.3.8"` to `client/package.json` `devDependencies`, created `client/vercel.json` for SPA route rewrites, added `render.yaml` and split `.env.example` templates, updated `client/src/utils/constants.js` to normalize `VITE_API_URL` and derive `SERVER_ORIGIN` automatically, hardened `server/app.js` with multi-origin CORS normalization and `trust proxy`, enforced `MONGO_URI`/`JWT_SECRET` checks in `NODE_ENV=production`, and added graceful shutdown in `server/server.js`.
- **What was independently verified:** Executed `npm run build` in `client/` (`2085` modules built in ~2s), ran `npm test` (`5/5` integration tests passing in both default and `NODE_ENV=production` modes), and tested production CORS headers and missing-env error guards.
- **Final result:** Both client and server built cleanly and passed all automated API tests under production configuration.

### Activity 3: MongoDB Atlas, GitHub & Cloud Deployment Integration
- **Task performed:** Connected FoodBridge to an existing MongoDB Atlas M0 cluster, published the repository to GitHub, and deployed backend/frontend to Render and Vercel.
- **How Code0 helped:** Configured an isolated `/foodbridge` database URI and dedicated database user permissions on the shared Atlas cluster, diagnosed and resolved the Atlas IP whitelist failure on Render (`0.0.0.0/0` in Network Access), initialized Git with updated `.gitignore` rules excluding `.env*` secrets, and verified live Render API and Vercel frontend deployment steps.
- **What was independently verified:** Verified HTTP `200` on `https://food-bridge-phi-eight.vercel.app`, `https://foodbridge-82s9.onrender.com/api/health`, and `https://foodbridge-82s9.onrender.com/api/public/stats` with `Origin: https://food-bridge-phi-eight.vercel.app` (`access-control-allow-origin` matched).
- **Final result:** FoodBridge is live across Vercel, Render, and MongoDB Atlas with zero secrets committed to Git.
