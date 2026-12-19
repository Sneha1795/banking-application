-- ============================================================
-- Banking Application - SQL Server Database Schema
-- ============================================================
-- Run this script in SQL Server Management Studio (SSMS) or Azure Data Studio.
-- To create a fresh database first, uncomment the lines below:
-- CREATE DATABASE BankingAppDB;
-- GO
-- USE BankingAppDB;
-- GO

-- 1. Users
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(MAX) NOT NULL,
    Phone NVARCHAR(15) NOT NULL,
    Role NVARCHAR(30) NOT NULL DEFAULT 'Customer'
        CHECK (Role IN ('Customer', 'SupportAgent', 'Admin')),
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NULL
);
GO

-- 2. CustomerProfiles (1-to-1 with Users)
CREATE TABLE CustomerProfiles (
    ProfileId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL UNIQUE,
    FirstName NVARCHAR(100) NOT NULL,
    LastName NVARCHAR(100) NOT NULL,
    DateOfBirth DATE NULL,
    Address NVARCHAR(250) NULL,
    City NVARCHAR(100) NULL,
    State NVARCHAR(100) NULL,
    Pincode NVARCHAR(10) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_CustomerProfiles_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE
);
GO

-- 3. BankingProducts
CREATE TABLE BankingProducts (
    ProductId INT IDENTITY(1,1) PRIMARY KEY,
    ProductCode NVARCHAR(50) NOT NULL UNIQUE,
    Name NVARCHAR(100) NOT NULL,
    Category NVARCHAR(50) NOT NULL,
    Description NVARCHAR(500) NOT NULL,
    Icon NVARCHAR(50) NOT NULL,
    FeaturesJson NVARCHAR(MAX) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- 4. Applications
CREATE TABLE Applications (
    ApplicationId INT IDENTITY(1,1) PRIMARY KEY,
    ApplicationNumber NVARCHAR(20) NOT NULL UNIQUE,
    UserId INT NOT NULL,
    ProductId INT NOT NULL,
    EmploymentStatus NVARCHAR(50) NULL,
    MonthlyIncome DECIMAL(18,2) NULL,
    AccountType NVARCHAR(50) NULL,
    LoanAmount DECIMAL(18,2) NULL,
    LoanTenure NVARCHAR(30) NULL,
    LoanPurpose NVARCHAR(200) NULL,
    CardType NVARCHAR(50) NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Submitted'
        CHECK (Status IN ('Submitted', 'KYC Pending', 'In Review', 'Approved', 'Rejected')),
    Remarks NVARCHAR(500) NULL,
    SubmittedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_Applications_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE NO ACTION,
    CONSTRAINT FK_Applications_BankingProducts
        FOREIGN KEY (ProductId) REFERENCES BankingProducts(ProductId) ON DELETE NO ACTION
);
GO

-- 5. KYCDocuments
CREATE TABLE KYCDocuments (
    DocumentId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    ApplicationId INT NULL,
    DocumentType NVARCHAR(50) NOT NULL
        CHECK (DocumentType IN ('Aadhaar Card', 'PAN Card', 'Passport', 'Driving Licence')),
    FileName NVARCHAR(255) NOT NULL,
    FileUrl NVARCHAR(500) NOT NULL,
    ContentType NVARCHAR(100) NOT NULL,
    FileSizeBytes BIGINT NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Pending'
        CHECK (Status IN ('Pending', 'Verified', 'Rejected')),
    RejectionReason NVARCHAR(300) NULL,
    UploadedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    VerifiedAt DATETIME2 NULL,
    CONSTRAINT FK_KYCDocuments_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE NO ACTION,
    CONSTRAINT FK_KYCDocuments_Applications
        FOREIGN KEY (ApplicationId) REFERENCES Applications(ApplicationId) ON DELETE NO ACTION
);
GO

-- 6. Notifications
CREATE TABLE Notifications (
    NotificationId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    ApplicationId INT NULL,
    Title NVARCHAR(150) NOT NULL,
    Message NVARCHAR(500) NOT NULL,
    Type NVARCHAR(30) NOT NULL DEFAULT 'General'
        CHECK (Type IN ('Application', 'KYC', 'General')),
    IsRead BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_Notifications_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE NO ACTION,
    CONSTRAINT FK_Notifications_Applications
        FOREIGN KEY (ApplicationId) REFERENCES Applications(ApplicationId) ON DELETE NO ACTION
);
GO

-- 7. SupportTickets
CREATE TABLE SupportTickets (
    TicketId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    ApplicationId INT NULL,
    AssignedAgentId INT NULL,
    Subject NVARCHAR(200) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Open'
        CHECK (Status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
    Priority NVARCHAR(20) NOT NULL DEFAULT 'Medium'
        CHECK (Priority IN ('Low', 'Medium', 'High')),
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_SupportTickets_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE NO ACTION,
    CONSTRAINT FK_SupportTickets_AssignedAgent
        FOREIGN KEY (AssignedAgentId) REFERENCES Users(UserId) ON DELETE NO ACTION,
    CONSTRAINT FK_SupportTickets_Applications
        FOREIGN KEY (ApplicationId) REFERENCES Applications(ApplicationId) ON DELETE NO ACTION
);
GO

-- 8. SupportTicketMessages
CREATE TABLE SupportTicketMessages (
    MessageId INT IDENTITY(1,1) PRIMARY KEY,
    TicketId INT NOT NULL,
    SenderAgentId INT NOT NULL,
    Message NVARCHAR(MAX) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_SupportTicketMessages_SupportTickets
        FOREIGN KEY (TicketId) REFERENCES SupportTickets(TicketId) ON DELETE CASCADE,
    CONSTRAINT FK_SupportTicketMessages_Users
        FOREIGN KEY (SenderAgentId) REFERENCES Users(UserId) ON DELETE NO ACTION
);
GO

-- 9. AIResponses
CREATE TABLE AIResponses (
    AIResponseId INT IDENTITY(1,1) PRIMARY KEY,
    TicketId INT NOT NULL,
    Summary NVARCHAR(MAX) NOT NULL,
    SuggestedResponse NVARCHAR(MAX) NOT NULL,
    Sentiment NVARCHAR(30) NOT NULL
        CHECK (Sentiment IN ('Positive', 'Neutral', 'Negative')),
    SentimentScore DECIMAL(5,4) NULL,
    NextBestActionsJson NVARCHAR(MAX) NOT NULL,
    ModelUsed NVARCHAR(100) NOT NULL,
    GeneratedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT FK_AIResponses_SupportTickets
        FOREIGN KEY (TicketId) REFERENCES SupportTickets(TicketId) ON DELETE CASCADE
);
GO

-- ============================================================
-- Seed Data: BankingProducts (matches frontend mock products)
-- ============================================================
IF NOT EXISTS (SELECT 1 FROM BankingProducts WHERE ProductCode = 'savings')
INSERT INTO BankingProducts (ProductCode, Name, Category, Description, Icon, FeaturesJson)
VALUES (
    'savings',
    'Savings Account',
    'Deposit Account',
    'A secure account to save your money while earning interest.',
    'savings',
    '["Competitive interest rates","Easy online banking","No complicated paperwork"]'
);

IF NOT EXISTS (SELECT 1 FROM BankingProducts WHERE ProductCode = 'personal-loan')
INSERT INTO BankingProducts (ProductCode, Name, Category, Description, Icon, FeaturesJson)
VALUES (
    'personal-loan',
    'Personal Loan',
    'Loan',
    'Get financial support for your personal needs with flexible repayment options.',
    'payments',
    '["Flexible repayment tenure","Quick application process","Minimal documentation"]'
);

IF NOT EXISTS (SELECT 1 FROM BankingProducts WHERE ProductCode = 'credit-card')
INSERT INTO BankingProducts (ProductCode, Name, Category, Description, Icon, FeaturesJson)
VALUES (
    'credit-card',
    'Credit Card',
    'Credit',
    'Enjoy convenient payments and manage your everyday expenses.',
    'credit_card',
    '["Cashless transactions","Online payment convenience","Transaction tracking"]'
);
GO
