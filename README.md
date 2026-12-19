# Banking Application

A full-stack banking application with an Angular frontend and an ASP.NET Core API. The backend uses SQL Server for application data and can store KYC documents locally or in Amazon S3.

## Technology

- Frontend: Angular 22, TypeScript, Angular Material
- Backend: ASP.NET Core Web API on .NET 11
- Database: SQL Server with Entity Framework Core
- File storage: Local disk by default, or Amazon S3 when configured

## Prerequisites

- Node.js and npm
- .NET 11 SDK
- SQL Server access (local SQL Server or an AWS RDS for SQL Server instance)
- Git

## Database setup

The database schema is in [`database/schema.sql`](database/schema.sql). For a new AWS RDS SQL Server database:

1. Wait until the RDS instance is **Available**. In its security group, allow inbound TCP port `1433` from your current IP address only. Avoid opening the database to all IP addresses.
2. Connect to the RDS endpoint in SQL Server Management Studio (SSMS) using SQL Server Authentication. Enter the endpoint followed by the port, for example `your-endpoint.rds.amazonaws.com,1433`.
3. In a new SSMS query window connected to the RDS instance, create the application database:

   ```sql
   CREATE DATABASE BankingAppDB;
   GO
   ```

   Skip this command if `BankingAppDB` already exists.

4. Open `database/schema.sql` in SSMS. At the top of that same query window, add and run:

   ```sql
   USE [BankingAppDB];
   GO
   SELECT DB_NAME() AS CurrentDatabase;
   ```

   Confirm the result is `BankingAppDB`. Then execute the entire schema script in that same query window. It creates the tables and seeds the banking products. Run it only once on a new, empty database.

For local SQL Server, create or select a database named `BankingAppDB` and run the same schema script against it.

## Backend configuration and startup

Create `backend/BankingApp.Api/.env` (or update the existing local file) with your database connection and any optional service settings:

```env
ConnectionStrings__DefaultConnection=Server=<RDS-endpoint>,1433;Database=BankingAppDB;User Id=<database-username>;Password=<database-password>;TrustServerCertificate=True;
GROQ_API_KEY=<your-Groq-API-key>
AWS_REGION=<your-AWS-region>
AWS_S3_BUCKET=<your-S3-bucket-name>
AWS_ACCESS_KEY_ID=<your-AWS-access-key>
AWS_SECRET_ACCESS_KEY=<your-AWS-secret-key>
```

Replace placeholders with your own values. Keep the connection string on one line. The Groq and AWS settings are only needed when using those services. AWS credentials can also be supplied through the AWS SDK's standard credential provider chain instead of access-key environment variables.

Start the API from its project directory:

```powershell
cd backend\BankingApp.Api
dotnet restore
dotnet run
```

The API loads `.env` at startup. Restart it after changing configuration. Do not commit `.env` or share its secrets.

### KYC document storage

- If `AWS_S3_BUCKET` is set, KYC documents are stored in that S3 bucket under the `kyc/` prefix. The configured AWS identity needs permission to upload, read, and delete objects in the bucket.
- If `AWS_S3_BUCKET` is not set, documents are stored locally under `backend/BankingApp.Api/Uploads/KYC/`.

## Frontend startup

In a separate terminal:

```powershell
cd frontend
npm install
npm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser. The backend CORS policy is configured for this local frontend origin.

## Project structure

```text
banking-application/
├── backend/
│   └── BankingApp.Api/    ASP.NET Core API
├── database/
│   └── schema.sql         SQL Server tables and seed data
├── frontend/              Angular application
└── README.md
```
