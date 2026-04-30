# 🍜 Integrated Food Delivery & Dine-Out Hospitality Platform

A production-grade MERN stack application featuring food delivery, table reservations, event discovery, real-time tracking, and a gamified review engine.

---

## 📁 Project Structure

```
food-platform/
├── backend/
│   ├── config/         # DB connection
│   ├── controllers/    # Business logic (auth, restaurant, order, review, menu)
│   ├── middleware/     # JWT auth, error handler
│   ├── models/         # Mongoose schemas (User, Restaurant, MenuItem, Order, Review)
│   ├── routes/         # Express route definitions
│   ├── seed/           # Sample data seeder
│   ├── socket/         # Socket.io event handlers
│   ├── server.js       # Entry point
│   └── .env.example
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/ # Navbar, ProtectedRoute, shared UI
│       ├── context/    # AuthContext, CartContext
│       ├── pages/      # All page components
│       ├── services/   # API client (axios), socket client
│       ├── App.js
│       └── index.js
├── docker-compose.yml
├── .github/workflows/ci.yml
└── README.md
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Git

### 1. Clone & Install
```bash
git clone <repo-url>
cd food-platform
npm run install:all
```

### 2. Configure Environment
```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — set MONGO_URI and JWT_SECRET
```

### 3. Seed Database
```bash
cd backend
node seed/seed.js
```

### 4. Run Development Servers
```bash
# From root — runs both backend + frontend concurrently
npm run dev
```

- Backend:  http://localhost:5000
- Frontend: http://localhost:3000

---

## 🐳 Docker Deployment

```bash
cp .env.example .env
# Set MONGO_URI and JWT_SECRET in .env
docker-compose up --build
```

---

## 🔑 Demo Accounts (after seeding)

| Role     | Email                   | Password     |
|----------|-------------------------|--------------|
| Customer | customer@test.com       | password123  |
| Merchant | merchant1@test.com      | password123  |
| Merchant | merchant2@test.com      | password123  |

---

## 📡 Key API Endpoints

### Auth
| Method | Endpoint              | Description        |
|--------|-----------------------|--------------------|
| POST   | /api/auth/register    | Register user      |
| POST   | /api/auth/login       | Login              |
| GET    | /api/auth/me          | Get profile        |

### Restaurants (Geospatial)
| Method | Endpoint                          | Description                   |
|--------|-----------------------------------|-------------------------------|
| GET    | /api/restaurants/nearby?lat=&lng= | Find nearby (2dsphere $geoNear)|
| GET    | /api/restaurants?cuisine=&rating= | List with filters             |
| GET    | /api/restaurants/:id/menu         | Grouped menu by category      |

### Orders
| Method | Endpoint                    | Description             |
|--------|-----------------------------|-------------------------|
| POST   | /api/orders                 | Place new order         |
| GET    | /api/orders/my              | Customer order history  |
| PATCH  | /api/orders/:id/status      | Update order status     |
| GET    | /api/orders/restaurant/stats| Merchant revenue stats  |

### Reviews (Gamified)
| Method | Endpoint                        | Description               |
|--------|---------------------------------|---------------------------|
| POST   | /api/reviews                    | Submit review (earn pts)  |
| GET    | /api/reviews/restaurant/:id     | Restaurant reviews        |
| GET    | /api/reviews/suggestions/:id    | AI-assisted prompts       |

---

## 🔌 Socket.io Events

| Event                   | Direction          | Description                    |
|-------------------------|--------------------|--------------------------------|
| JOIN_ORDER_ROOM         | Client → Server    | Subscribe to order updates     |
| JOIN_RESTAURANT_ROOM    | Client → Server    | Merchant subscribes to orders  |
| ORDER_CREATED           | Server → Merchant  | New order notification         |
| ORDER_UPDATED           | Server → Customer  | Status change notification     |
| COURIER_LOCATION_UPDATE | Courier → Server   | Real GPS position              |
| LOCATION_UPDATE         | Server → Customer  | Live courier coordinates       |
| START_COURIER_SIMULATION| Client → Server    | Demo mode tracking             |

---

## 🗺️ Geospatial Setup (MongoDB 2dsphere)

Restaurant documents use GeoJSON Point:
```json
{
  "location": {
    "type": "Point",
    "coordinates": [78.4867, 17.3850]
  }
}
```

The `2dsphere` index enables `$geoNear` aggregation queries with:
- Distance filtering (`maxDistance` in meters)
- Spherical distance calculation
- Returns `distanceKm` field with each result

---

## 🏅 Gamification Points System

| Action             | Points |
|--------------------|--------|
| 10+ word review    | +5     |
| 30+ word review    | +10    |
| 60+ word review    | +15    |
| 100+ word review   | +20    |
| Adding photo       | +15    |
| Per keyword found  | +2     |

**Badges:** Newbie → Foodie (30) → Critic (100) → Expert (200) → Legend (500)

---

## ⚙️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 18, React Router v6, Axios    |
| Backend     | Node.js, Express.js                 |
| Database    | MongoDB Atlas (2dsphere indexing)   |
| Real-time   | Socket.io                           |
| Auth        | JWT (jsonwebtoken + bcryptjs)       |
| Maps        | Leaflet.js + React-Leaflet          |
| Deployment  | Docker + Docker Compose             |
| CI/CD       | GitHub Actions                      |
