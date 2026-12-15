# FoodBridge — Rescuing Food. Restoring Hope.

FoodBridge is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) food donation and redistribution platform that connects restaurants with safe, unexpired surplus food to verified NGOs through volunteer delivery partners.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Problem Statement](#problem-statement)
3. [Features](#features)
4. [Technology Stack](#technology-stack)
5. [Architecture](#architecture)
6. [Database Models](#database-models)
7. [API Documentation](#api-documentation)
8. [Installation Instructions](#installation-instructions)
9. [Environment Configuration](#environment-configuration)
10. [How to Run Frontend and Backend](#how-to-run-frontend-and-backend)
11. [Testing Instructions](#testing-instructions)
12. [Seeded Demo Credentials](#seeded-demo-credentials)
13. [Screenshots](#screenshots)
14. [Known Limitations](#known-limitations)
15. [Future Improvements](#future-improvements)
16. [AI Development Tool Usage – Code0](#ai-development-tool-usage--code0)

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
foodbridge/
├── client/                  # React + Vite + Tailwind CSS SPA
│   └── src/
│       ├── components/      # Reusable Navbar, Footer, StatCard, DonationCard, StatusBadge, ProtectedRoute
│       ├── context/         # AuthContext (JWT session & user state)
│       ├── dashboards/      # RestaurantDashboard, VolunteerDashboard, NgoDashboard, AdminDashboard
│       ├── hooks/           # useAuth hook
│       ├── layouts/         # MainLayout & DashboardLayout
│       ├── pages/           # LandingPage, LoginPage, RegisterPage, FoundationPage
│       ├── services/        # Axios instance with auth interceptor & error extraction
│       └── utils/           # Categories, date formatters, role routing helpers
├── server/                  # Express.js REST API
│   ├── config/              # MongoDB connection (MONGO_URI or optional in-memory mode)
│   ├── controllers/         # Feature controllers (auth, donation, delivery, ngo, admin, foundation, public)
│   ├── middleware/          # JWT protect, RBAC authorize, multer upload, centralized errorHandler
│   ├── models/              # Mongoose schemas & indexes
│   ├── routes/              # Modular Express routers
│   ├── services/            # Compensation calculation & idempotent generation service
│   ├── tests/               # Supertest + node:test integration suite
│   ├── utils/               # AppError, asyncHandler, seed.js
│   ├── app.js               # Express app configuration
│   └── server.js            # HTTP server entrypoint
├── .env.example
├── .gitignore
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

1. **Clone or navigate to the project directory:**
   ```bash
   cd foodbridge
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

Copy `.env.example` into `server/.env`:
```bash
cp .env.example server/.env
```
Key variables in `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
USE_IN_MEMORY_DB=false
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
DEFAULT_BASE_COMPENSATION=50
DEFAULT_PER_KM_RATE=12
```
> **Note:** If a local MongoDB instance is not running, you can start the server with `USE_IN_MEMORY_DB=true AUTO_SEED=true` to run with an ephemeral in-memory MongoDB instance pre-loaded with demo data.

---

## How to Run Frontend and Backend

1. **Seed the database (when using persistent MongoDB):**
   ```bash
   cd foodbridge/server
   npm run seed
   ```
2. **Start the backend server:**
   ```bash
   cd foodbridge/server
   npm run dev
   ```
   *(Or for quick demo without local MongoDB installed: `USE_IN_MEMORY_DB=true AUTO_SEED=true npm start`)*
3. **Start the frontend dev server (in a second terminal):**
   ```bash
   cd foodbridge/client
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.

---

## Testing Instructions

Run the automated backend integration test suite (`node --test` + `supertest` + `mongodb-memory-server`):

```bash
cd foodbridge/server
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
cd foodbridge/client
npm run build
```

---

## Seeded Demo Credentials

Running `npm run seed` (or `AUTO_SEED=true`) creates the following test accounts (all sharing password `Password123!`):

| Role | Email | Password | Status |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@foodbridge.org` | `Password123!` | Verified |
| **Restaurant** | `restaurant@foodbridge.org` | `Password123!` | Verified |
| **Restaurant (Pending)** | `bakery@foodbridge.org` | `Password123!` | Pending |
| **Volunteer** | `volunteer@foodbridge.org` | `Password123!` | Verified |
| **NGO (Verified)** | `ngo@foodbridge.org` | `Password123!` | Verified |
| **NGO (Pending)** | `carengo@foodbridge.org` | `Password123!` | Pending |

---

## Screenshots

*Add application screenshots here after running locally:*
- `Landing Page` — Hero section, live MongoDB statistics, and available donations
- `Restaurant Dashboard` — Surplus donation creation form & status tracker
- `Volunteer Dashboard` — Search/category filters, verified NGO selection & compensation estimator
- `NGO Dashboard` — Incoming delivery confirmation & food request management
- `Admin Dashboard` — Recharts analytics, verification queue & demo compensation ledger
- `Foundation Page` — Simulated funding form and contribution history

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

> Document only actual activities performed with **Code0**. Replace or complete the entries below with your real workflow logs.

### Activity Template (Complete 3–5 Entries)

#### Activity 1
- **Task performed:** *[Describe the specific feature, file, or bug worked on]*
- **How Code0 helped:** *[Explain what Code0 generated, refactored, or suggested]*
- **What was independently verified:** *[State what you manually tested, reviewed, or adjusted]*
- **Final result:** *[Summarize the verified outcome]*

#### Activity 2
- **Task performed:** *[Describe the specific feature, file, or bug worked on]*
- **How Code0 helped:** *[Explain what Code0 generated, refactored, or suggested]*
- **What was independently verified:** *[State what you manually tested, reviewed, or adjusted]*
- **Final result:** *[Summarize the verified outcome]*

#### Activity 3
- **Task performed:** *[Describe the specific feature, file, or bug worked on]*
- **How Code0 helped:** *[Explain what Code0 generated, refactored, or suggested]*
- **What was independently verified:** *[State what you manually tested, reviewed, or adjusted]*
- **Final result:** *[Summarize the verified outcome]*
