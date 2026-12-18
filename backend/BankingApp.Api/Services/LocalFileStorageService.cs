namespace BankingApp.Api.Services;

public class LocalFileStorageService : ILocalFileStorageService
{
    private readonly IWebHostEnvironment _environment;

    public LocalFileStorageService(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    public async Task<string> SaveFileAsync(IFormFile file)
    {
        var uploadFolder = Path.Combine(
            _environment.ContentRootPath,
            "Uploads",
            "KYC"
        );

        Directory.CreateDirectory(uploadFolder);

        var extension = Path.GetExtension(file.FileName);
        var uniqueFileName = $"{Guid.NewGuid()}{extension}";

        var filePath = Path.Combine(uploadFolder, uniqueFileName);

        using (var stream = new FileStream(filePath, FileMode.CreateNew))
        {
            await file.CopyToAsync(stream);
        }

        return Path.Combine("Uploads", "KYC", uniqueFileName)
            .Replace("\\", "/");
    }

    public Task DeleteFileAsync(string fileUrl)
    {
        var uploadFolder = Path.GetFullPath(
            Path.Combine(_environment.ContentRootPath, "Uploads", "KYC")
        );

        var filePath = Path.GetFullPath(
            Path.Combine(_environment.ContentRootPath, fileUrl)
        );

        var allowedFolder = uploadFolder + Path.DirectorySeparatorChar;

        if (!filePath.StartsWith(
            allowedFolder,
            StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid file path.");
        }

        if (File.Exists(filePath))
        {
            File.Delete(filePath);
        }

        return Task.CompletedTask;
    }
}