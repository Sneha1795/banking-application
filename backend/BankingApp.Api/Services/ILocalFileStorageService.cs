namespace BankingApp.Api.Services;

public interface ILocalFileStorageService
{
    Task<string> SaveFileAsync(IFormFile file);

    Task DeleteFileAsync(string fileUrl);
}