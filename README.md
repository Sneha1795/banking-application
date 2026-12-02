# Banking Application

A full-stack banking application.

## Tech Stack

### Frontend
- Angular 22
- TypeScript
- Angular Material
- SCSS
- Angular Router

### Backend (Planned)
- C#
- ASP.NET Core Web API (.NET 10)
- Entity Framework Core
- SQL Server
- ASP.NET Core Identity + JWT

## Prerequisites

Install the following before running the project:

- Node.js (v24.17.0 or compatible)
- npm
- Git
- Visual Studio Code (recommended)

## Getting Started

### 1. Clone the repository

```bash
git clone <REPOSITORY_URL>
```

### 2. Navigate to the frontend folder

```bash
cd banking-application/frontend
```

### 3. Install dependencies

```bash
npm install
```

This automatically installs Angular, Angular Material, Angular CLI and all other required project dependencies.

### 4. Start the application

```bash
npm start
```

### 5. Open in browser

Visit:

http://localhost:4200/

To stop the development server, press `Ctrl + C` in the terminal.

## Project Structure

```text
banking-application/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── models/
│   │   │   │   └── services/
│   │   │   ├── features/
│   │   │   │   └── dashboard/
│   │   │   ├── layout/
│   │   │   │   └── shell/
│   │   │   ├── app.routes.ts
│   │   │   └── app.config.ts
│   │   └── index.html
│   ├── package.json
│   └── package-lock.json
│
└── README.md
```

## Important Notes

- Run frontend commands from the `frontend` directory.
- Do not run `ng new` again. The Angular project has already been created.
- Angular Material is already installed.
- Do not run `ng add @angular/material` again.
- The frontend currently uses mock data where backend integration has not yet been implemented.