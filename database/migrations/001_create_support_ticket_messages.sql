IF OBJECT_ID(N'dbo.SupportTicketMessages', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SupportTicketMessages (
        MessageId INT IDENTITY(1,1) PRIMARY KEY,
        TicketId INT NOT NULL,
        SenderAgentId INT NOT NULL,
        Message NVARCHAR(MAX) NOT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_SupportTicketMessages_SupportTickets
            FOREIGN KEY (TicketId) REFERENCES dbo.SupportTickets(TicketId) ON DELETE CASCADE,
        CONSTRAINT FK_SupportTicketMessages_Users
            FOREIGN KEY (SenderAgentId) REFERENCES dbo.Users(UserId) ON DELETE NO ACTION
    );
END;
GO
