FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY backend/BankingApp.Api/BankingApp.Api.csproj backend/BankingApp.Api/
RUN dotnet restore backend/BankingApp.Api/BankingApp.Api.csproj

COPY . .
WORKDIR /src/backend/BankingApp.Api
RUN dotnet publish BankingApp.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_HTTP_PORTS=10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "BankingApp.Api.dll"]
