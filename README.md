# GEMS — Gender Equity Management System

<div align="center">

![GEMS Banner](https://img.shields.io/badge/GEMS-Gender%20Equity%20Management%20System-1e40af?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0%20MVP-green?style=for-the-badge)
![Stack](https://img.shields.io/badge/Stack-MERN-yellow?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

**A comprehensive platform for university Gender and Development (GAD) offices to manage sex-disaggregated data, track programs, and generate compliance reports.**

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [User Roles](#user-roles)
- [Compliance](#compliance)
- [Docker Deployment](#docker-deployment)
- [Default Credentials](#default-credentials)

---

## 🎯 Overview

GEMS is an enterprise-grade web application built for university GAD offices. It centralizes:

- **Sex-disaggregated data** for faculty, staff, and students
- **GAD program management** with budget tracking
- **Beneficiary registration** and participation tracking
- **Compliance reporting** for RA 9710 and RA 10173
- **Audit logging** for all system activities
- **Role-based access control** for 5 user levels

---

## ✨ Features

### 🔐 Authentication & Security
- JWT authentication with refresh tokens
- Role-Based Access Control (RBAC) - 5 roles
- Account lockout after failed attempts
- Session timeout & secure cookies
- Password hashing (bcrypt, 12 rounds)
- Helmet security headers
- Rate limiting (200 req/15min, 10 login/15min)
- XSS protection & input sanitization

### 📊 Dashboard
- Real-time KPI cards (faculty, students, programs, beneficiaries)
- Gender distribution pie charts
- 5-year trend analysis (area chart)
- Department/college breakdown (bar chart)
- Program status distribution
- Recent activity feed
- Academic year & college filters

### 👥 Faculty & Staff Management
- Full CRUD with soft delete
- Sex-disaggregated data collection
- CSV import/export (up to 1000 rows)
- Advanced filtering (sex, college, employment type, GAD training)
- Pagination & sorting
- Audit trail for all changes

### 🎓 Student Management
- Full CRUD with privacy controls
- Student anonymization toggle (RA 10173 compliance)
- CSV bulk import (up to 2000 rows)
- Advanced filtering
- GAD activity tracking

### 📚 GAD Program Management
- Program CRUD with approval workflow
- Budget tracking and utilization analytics
- Beneficiary assignment
- Status management (Draft → Proposed → Approved → Ongoing → Completed)
- Compliance classification tagging
- Auto-generated program codes (GAD-YYYY-NNNN)

### ❤️ Beneficiary Management
- Beneficiary CRUD
- Program participation registration
- Event attendance tracking
- CSV import/export
- Demographics analytics

### 📄 Reports
- Sex-disaggregated Faculty Report (CSV/Excel)
- Student Demographics Report (CSV/Excel)
- GAD Budget Utilization Report (CSV/Excel)
- Beneficiary Statistics Report (CSV/Excel)
- **Annual GAD Report** (multi-sheet Excel)
- Filter by college, academic year, sex, etc.

### 📋 Audit Logs
- Complete activity trail
- Login/logout tracking
- CRUD action logging
- Failed login monitoring
- CSV export
- 2-year retention (TTL index)
- IP address & user agent capture

---

## 🛠 Tech Stack

### Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js | 20+ | Runtime |
| Express.js | 4.18 | Web Framework |
| MongoDB | 7.0 | Database |
| Mongoose | 8.0 | ODM |
| JWT | 9.0 | Authentication |
| bcryptjs | 2.4 | Password Hashing |
| Helmet | 7.1 | Security Headers |
| Morgan + Winston | - | Logging |
| Multer | 1.4 | File Upload |
| XLSX | 0.18 | Excel Export |
| fast-csv | 4.3 | CSV Processing |
| Swagger | 6.2 | API Docs |

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.2 | UI Framework |
| Vite | 5.0 | Build Tool |
| TailwindCSS | 3.4 | Styling |
| React Router | 6.21 | Routing |
| Zustand | 4.4 | State Management |
| Axios | 1.6 | HTTP Client |
| React Hook Form | 7.49 | Forms |
| Zod | 3.22 | Validation |
| Recharts | 2.10 | Charts |
| TanStack Table | 8.11 | Data Tables |
| react-hot-toast | 2.4 | Notifications |
| lucide-react | 0.316 | Icons |

---

## 🏗 Architecture

```
gems-sad/
├── backend/                    # Node.js/Express API
│   ├── src/
│   │   ├── config/            # DB & Swagger config
│   │   ├── controllers/       # Request handlers (MVC)
│   │   ├── middleware/        # Auth, RBAC, errors, upload
│   │   ├── models/            # Mongoose schemas
│   │   ├── routes/            # API route definitions
│   │   ├── services/          # Business logic (CSV, reports)
│   │   └── utils/             # Helpers, logger, ApiError
│   ├── seeds/                 # Database seed scripts
│   └── server.js              # Entry point
│
├── frontend/                  # React/Vite SPA
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   └── common/        # Sidebar, Header, Modal, Table...
│   │   ├── layouts/           # MainLayout, AuthLayout
│   │   ├── pages/             # Route-level page components
│   │   ├── services/          # API service layer (Axios)
│   │   ├── store/             # Zustand state (auth, UI)
│   │   └── utils/             # Formatters, cn() helper
│   └── index.html
│
└── docker-compose.yml         # Full stack orchestration
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone & Setup

```bash
git clone https://github.com/your-org/gems-sad.git
cd gems-sad
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets
```

### 3. Seed the Database

```bash
npm run seed
```

This will create sample users, faculty, students, programs, and beneficiaries.

### 4. Start Backend

```bash
npm run dev
# API available at http://localhost:5000
# Swagger docs at http://localhost:5000/api-docs
```

### 5. Frontend Setup

```bash
cd ../frontend
npm install
```

### 6. Start Frontend

```bash
npm run dev
# App available at http://localhost:5173
```

---

## 🔑 Environment Variables

### Backend (`.env`)

```env
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/gems_db

# JWT (IMPORTANT: Change these in production!)
JWT_SECRET=your-super-secret-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-different
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# CORS
CLIENT_URL=http://localhost:5173

# Logging
LOG_LEVEL=info
```

### Frontend (`.env`)

```env
VITE_API_URL=/api/v1
```

---

## 📚 API Documentation

Interactive Swagger UI available at:
```
http://localhost:5000/api-docs
```

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | User login |
| POST | `/api/v1/auth/logout` | User logout |
| GET | `/api/v1/auth/me` | Current user |
| GET | `/api/v1/dashboard/stats` | Dashboard KPIs |
| GET | `/api/v1/faculty` | List faculty |
| POST | `/api/v1/faculty` | Create faculty |
| POST | `/api/v1/faculty/import/csv` | Import CSV |
| GET | `/api/v1/students` | List students |
| PATCH | `/api/v1/students/:id/anonymize` | Toggle anonymize |
| GET | `/api/v1/programs` | List programs |
| PATCH | `/api/v1/programs/:id/approve` | Approve program |
| GET | `/api/v1/reports/annual` | Annual report |
| GET | `/api/v1/audit-logs` | Audit logs |

---

## 👤 User Roles

| Role | Access Level |
|------|-------------|
| **Super Admin** | Full system access, user management |
| **GAD Coordinator** | All data, approve programs, generate reports |
| **Office Encoder** | Create/update faculty, students, beneficiaries |
| **Dean / Admin** | Read access for their college, create programs |
| **Research Viewer** | Read-only analytics and reports |

---

## 🔒 Compliance

| Regulation | Implementation |
|-----------|---------------|
| **RA 10173** (Data Privacy Act) | Student anonymization, data minimization, audit logs, 2-year retention |
| **RA 9710** (Magna Carta of Women) | Sex-disaggregated data collection, GAD program tracking, gender reports |

---

## 🐳 Docker Deployment

```bash
# Development
docker-compose up

# Production (detached)
docker-compose up -d

# With rebuild
docker-compose up --build

# Stop
docker-compose down

# Reset data
docker-compose down -v
```

Access the application:
- Frontend: http://localhost
- API: http://localhost:5000
- Swagger: http://localhost:5000/api-docs

---

## 🔑 Default Credentials

After running `npm run seed`:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | superadmin@gems.edu.ph | Admin@12345 |
| GAD Coordinator | gad@gems.edu.ph | Admin@12345 |
| Office Encoder | encoder@gems.edu.ph | Admin@12345 |
| Dean (CET) | dean.cet@gems.edu.ph | Admin@12345 |
| Research Viewer | researcher@gems.edu.ph | Admin@12345 |

> ⚠️ **Change all passwords before deploying to production!**

---

## 📊 Database Collections

| Collection | Description |
|-----------|-------------|
| `users` | System users with roles |
| `facultystaffs` | Faculty and staff records |
| `students` | Student records with privacy |
| `programs` | GAD programs and projects |
| `beneficiaries` | Program beneficiaries |
| `auditlogs` | System audit trail (2-yr TTL) |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

## 📜 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ for Gender Equity in Higher Education**

*Compliant with Philippine laws RA 9710 and RA 10173*

</div>
