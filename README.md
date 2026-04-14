# 📦 StockMaster Pro — Business Inventory Management System

> Full-Stack College Project | React.js + Node.js + MongoDB + JWT Auth

---

## 🧰 Tech Stack

| Layer      | Technology              |
|------------|------------------------|
| Frontend   | React.js 18, React Router v6, Recharts |
| Backend    | Node.js + Express.js   |
| Database   | MongoDB + Mongoose ODM |
| Auth       | JWT (JSON Web Tokens) + bcryptjs |
| Styling    | Custom CSS (dark theme, Sora + JetBrains Mono fonts) |

---

## ✨ Features

### 🔐 Authentication
- Register with business name
- Login with JWT token (stored in localStorage)
- Protected routes (frontend + backend)
- Per-user data isolation (every user sees only their own data)

### 📦 Product / Stock Management
- Add, edit, delete products
- SKU-based tracking
- Category management
- Per-product low stock threshold
- Real-time profit margin calculation
- Stock adjustment (add or set)

### 🛒 Sales
- POS-style cart interface
- Live product search
- Automatic stock deduction on sale
- Customer name, payment method (Cash/Card/UPI/Credit)
- Auto-generated invoice numbers
- Profit tracking per sale

### 📊 Sales Reports
- Monthly / Weekly / Daily views
- Bar chart: Revenue vs Profit
- Pie chart: Revenue distribution by product
- Top 5 selling products
- Summary: Total Revenue, Profit, Transactions, Margin

### ⚠️ Low Stock Alerts
- Auto-detects products below threshold
- Visual stock progress bar
- Urgency levels: Low Stock / Critical / Out of Stock
- One-click restock modal

### 🏠 Dashboard
- Live stats cards
- Revenue + profit area chart (monthly)
- Low stock banner alert
- Recent transactions list

---

## 🗂 Project Structure

```
inventory-system/
├── backend/
│   ├── models/
│   │   ├── User.js         # User schema + password hashing
│   │   ├── Product.js      # Product schema with virtuals
│   │   └── Sale.js         # Sale + SaleItem schemas
│   ├── routes/
│   │   ├── auth.js         # /register, /login, /me
│   │   ├── products.js     # CRUD + stock update
│   │   ├── sales.js        # Record sale + report
│   │   └── dashboard.js    # Stats + recent sales
│   ├── middleware/
│   │   └── auth.js         # JWT verification middleware
│   ├── server.js           # Express app entry point
│   ├── .env.example        # Environment variable template
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── context/
        │   └── AuthContext.js   # JWT auth state + axios config
        ├── components/
        │   └── Layout.js        # Sidebar + navigation
        ├── pages/
        │   ├── LoginPage.js
        │   ├── RegisterPage.js
        │   ├── Dashboard.js     # Stats + charts
        │   ├── Products.js      # Full CRUD table
        │   ├── Sales.js         # POS cart interface
        │   ├── Reports.js       # Charts + top products
        │   └── LowStock.js      # Alert table + restock
        ├── App.js               # Routes + protected routes
        ├── index.js
        ├── index.css            # Complete dark theme styles
        └── package.json
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js v16+
- MongoDB (local or MongoDB Atlas)

### 1. Clone / Extract the project

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set your MONGODB_URI and JWT_SECRET
npm run dev        # starts on port 5000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start          # starts on port 3000
```

### 4. Open in browser
```
http://localhost:3000
```
Register a new account and start using the system!

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login + get JWT |
| GET  | /api/auth/me | Get current user |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/products | List all products |
| POST | /api/products | Add product |
| PUT | /api/products/:id | Update product |
| DELETE | /api/products/:id | Soft delete |
| PATCH | /api/products/:id/stock | Adjust stock |
| GET | /api/products/low-stock | Get low stock items |
| GET | /api/products/categories | Get categories |

### Sales
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/sales | List sales |
| POST | /api/sales | Record new sale |
| GET | /api/sales/report | Get report data |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard/stats | KPI summary |
| GET | /api/dashboard/recent-sales | Last 5 sales |

---

## 🔒 Security Features
- Passwords hashed with bcryptjs (12 salt rounds)
- JWT tokens expire in 7 days
- All API routes protected with `protect` middleware
- User-scoped queries (users can only access their own data)
- Soft delete for products (data preserved)

---

## 📸 Pages Overview

1. **Login / Register** — Clean auth UI with business name
2. **Dashboard** — KPI cards, revenue chart, recent sales
3. **Products** — Full table with search, filter, add/edit/delete
4. **New Sale** — POS-style cart with live search, auto stock deduction
5. **Sales Reports** — Bar + Pie charts, monthly/weekly/daily views
6. **Low Stock Alerts** — Urgency levels, stock bar, restock modal

---

*Built with React.js, Node.js, Express.js, MongoDB, JWT Authentication*
