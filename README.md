# Banking Application & AI Support Portal

A full-stack banking onboarding and customer support platform built with **Angular 22**, **ASP.NET Core (.NET 11)**, **SQL Server (Local / AWS RDS)**, **AWS S3**, and **Groq AI**.

---
# Live Demo 
Try the application here: https://banking-application-bice.vercel.app/


The application provides two role-based portals:

### Customer Portal

New users can register and log in to access the Customer Portal, 
where they can manage their profiles, apply for banking products, 
upload KYC documents, track applications, and raise support tickets.

### Support Agent Portal

To explore the Support Agent Portal, including customer management, 
application processing, KYC verification, and the AI Support Assistant, 
log in using the following demo credentials:

Email: agent@mybank.com
Password: Agent@123

**Note:** New registrations create Customer accounts only. 
Use the above demo credentials to access the Support Agent Portal.
## Features

### Customer Portal
- **Registration & Login:** Secure customer onboarding with password hashing, cookie-based authentication, CSRF protection, and role-based routing.
- **Customer Profile:** View and edit personal and address details.
- **Banking Products & Applications:** Browse banking products (`Savings Account`, `Personal Loan`, `Credit Card`), view product details, and submit applications with automatic profile prefill.
- **KYC Document Upload:** Upload, preview, and download identity documents (`Aadhaar Card`, `PAN Card`, `Passport`, `Driving Licence` up to 5 MB in PDF/JPG/PNG) stored in **AWS S3** (or local storage fallback).
- **Application Tracking & KYC Stage Gate:** 4-stage progress tracking (`Submitted` -> `KYC Pending` -> `In Review` -> `Approved` / `Rejected`). Applications automatically stay before Stage 3 until KYC documents are uploaded and verified.
- **Notifications & Dashboard:** Live dashboard summary cards, unread notification bell indicator, and notifications feed (triggered on registration, missing KYC, verification, and application status updates).
- **Get Help (Support Tickets):** Submit support tickets optionally linked to an application and track ticket status.

### Support Agent Portal (`/agent`)
- **User Management:** View registered customers, onboarding/KYC counts, and activate/deactivate customer accounts.
- **Applications Management:** Filter applications, add remarks, and update status (`In Review`, `Approved`, `Rejected`) with KYC verification enforcement.
- **KYC Review:** Preview/download uploaded customer KYC files and verify or reject them with reasons.
- **AI Support Assistant:** Manage customer support tickets with 4 AI-powered capabilities via **Groq**:
  1. **Ticket Summarization**
  2. **Suggested Response Generation** (with selectable tone: `Empathetic`, `Formal`, `Concise`)
  3. **Sentiment Analysis** (with score)
  4. **Next-Best Actions**

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 22, TypeScript, Angular Material, SCSS, Vitest |
| **Backend** | C#, ASP.NET Core Web API (.NET 11), Entity Framework Core, Cookie Auth + Antiforgery |
| **Database** | Microsoft SQL Server (SQL Server Express locally or AWS RDS) |
| **Cloud Storage** | AWS S3 (`AWSSDK.S3`) with local disk fallback (`Uploads/KYC/`) |
| **AI Integration** | Groq Chat Completions API (`openai/gpt-oss-20b`) |

---

## Prerequisites

- [.NET SDK 11](https://dotnet.microsoft.com/) (or compatible)
- [Node.js](https://nodejs.org/) (v24.17.0 or compatible) & npm
- SQL Server Express + SSMS (or an **AWS RDS SQL Server Express** instance)
- Git

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Sneha1795/banking-application.git
cd banking-application
```

### 2. Set Up the Database

Create a database named `BankingAppDB` in SQL Server (local `localhost\SQLEXPRESS` or AWS RDS) and execute [`database/schema.sql`](database/schema.sql).

This creates all 8 tables (`Users`, `CustomerProfiles`, `BankingProducts`, `Applications`, `KYCDocuments`, `Notifications`, `SupportTickets`, `AIResponses`) and seeds the 3 banking products.

### 3. Configure Backend Environment Variables

Create `backend/BankingApp.Api/.env` *(this file is gitignored)*:

```env
# Required for Support Agent AI features
GROQ_API_KEY=your_groq_api_key_here

# Optional: Override appsettings.json to use AWS RDS instead of local SQLEXPRESS
ConnectionStrings__DefaultConnection=Server=<your-rds-endpoint>,1433;Database=BankingAppDB;User Id=admin;Password=<your-password>;TrustServerCertificate=True;

# Optional: Configure AWS S3 for KYC document storage (falls back to local storage if omitted)
AWS_REGION=ap-south-1
AWS_S3_BUCKET=your-s3-bucket-name
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
```

> If `ConnectionStrings__DefaultConnection` is omitted, the backend uses `Server=localhost\SQLEXPRESS;Database=BankingAppDB;Trusted_Connection=True;TrustServerCertificate=True;` from `appsettings.json`.

### 4. Run the Backend API

```bash
cd backend/BankingApp.Api
dotnet restore
dotnet run
```

The API listens on **`http://localhost:5092`** (HTTPS: `https://localhost:7127`).

### 5. Run the Frontend App

Open a second terminal:

```bash
cd frontend
npm install
npm start
```

Open **`http://localhost:4200/`** in your browser.

---

## Default Seeded Support Agent Account

On startup, `DatabaseSeeder` automatically creates a default Support Agent account if none exists in `Users`:

| Role | Email | Password |
|---|---|---|
| `SupportAgent` | `agent@mybank.com` | `Agent@123` |

- Logging in as a **Customer** redirects to `/dashboard`.
- Logging in as a **SupportAgent** redirects to `/agent`.

---

## Running Tests

### Frontend Unit Tests (Vitest)
```bash
cd frontend
npx ng test --watch=false
```

### Backend Unit Tests (xUnit)
```bash
cd backend/BankingApp.Api.Tests
dotnet test
```

---

## API Endpoints Overview

| Area | Controller | Key Endpoints |
|---|---|---|
| **Auth** | `AuthController` | `GET /api/auth/csrf-token`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` |
| **Profile** | `ProfileController` | `GET /api/profile`, `PUT /api/profile` |
| **Products** | `ProductsController` | `GET /api/products`, `GET /api/products/{productCode}` |
| **Applications** | `ApplicationsController` | `POST /api/Applications`, `GET /api/Applications/my`, `GET /api/Applications`, `PUT /api/Applications/{id}/status` |
| **KYC** | `KycDocumentsController` | `POST /api/KycDocuments/upload`, `GET /api/KycDocuments`, `GET /api/KycDocuments/user/{userId}`, `GET /api/KycDocuments/{id}/file`, `PUT /api/KycDocuments/{id}/status` |
| **Notifications** | `NotificationsController` | `GET /api/Notifications/user/{userId}`, `PUT /api/Notifications/user/{userId}/{id}/read` |
| **Users (Agent)** | `UsersController` | `GET /api/Users`, `PUT /api/Users/{userId}/status` |
| **Support Tickets** | `SupportTicketsController` | `POST /api/SupportTickets`, `GET /api/SupportTickets/user/{userId}`, `GET /api/SupportTickets`, `GET /api/SupportTickets/{id}`, `PUT /api/SupportTickets/{id}/assign`, `PUT /api/SupportTickets/{id}/status` |
| **AI Assistant (Agent)** | `SupportTicketAiController` | `POST /api/SupportTickets/{id}/ai/analyze`, `/summarize`, `/suggested-response`, `/sentiment`, `/next-best-actions` |

---

## Project Structure

```text
banking-application/
├── backend/
│   ├── BankingApp.Api/
│   │   ├── Controllers/          # Auth, Profile, Products, Applications, KYC, Notifications, Users, SupportTickets, AI
│   │   ├── Data/                 # AppDbContext & DatabaseSeeder
│   │   ├── DTOs/                 # Request/Response models
│   │   ├── Models/               # EF Core entities matching schema.sql
│   │   ├── Services/             # Local/S3 file storage & Groq AI services
│   │   ├── appsettings.json
│   │   └── Program.cs
│   └── BankingApp.Api.Tests/     # Backend unit tests
├── database/
│   └── schema.sql                # SQL Server tables & seed products
├── frontend/
│   └── src/app/
│       ├── core/                 # Auth/role guards & HTTP API services
│       ├── features/
│       │   ├── auth/             # Login & Register
│       │   ├── dashboard/        # Customer dashboard
│       │   ├── profile/          # Customer profile
│       │   ├── products/         # Product list, details & application form
│       │   ├── kyc/              # Customer KYC upload
│       │   ├── tracking/         # Application status tracker
│       │   ├── notifications/    # Customer notifications
│       │   ├── support/          # Customer Get Help (ticket submission)
│       │   └── agent/            # Support Agent workspace (Users, Applications, KYC, Tickets + AI)
│       └── layout/               # Customer Shell & AgentShell
└── README.md
```
