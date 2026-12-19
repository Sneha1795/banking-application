namespace BankingApp.Api.Services;

public interface ILocalFileStorageService
{
    Task<string> SaveFileAsync(IFormFile file);

    Task<Stream?> OpenReadAsync(string fileUrl);

    Task DeleteFileAsync(string fileUrl);
}
