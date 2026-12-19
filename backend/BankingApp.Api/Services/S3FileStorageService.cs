using System.Net;
using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace BankingApp.Api.Services;

public sealed class S3FileStorageService : ILocalFileStorageService, IDisposable
{
    private readonly IAmazonS3 _s3Client;
    private readonly string _bucketName;
    private readonly LocalFileStorageService _localFallback;

    public S3FileStorageService(
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        _bucketName = (configuration["AWS_S3_BUCKET"] ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(_bucketName))
        {
            throw new InvalidOperationException("AWS_S3_BUCKET is not configured.");
        }

        var regionName = (configuration["AWS_REGION"] ?? "ap-south-1").Trim();
        var accessKey = configuration["AWS_ACCESS_KEY_ID"];
        var secretKey = configuration["AWS_SECRET_ACCESS_KEY"];

        var region = RegionEndpoint.GetBySystemName(regionName);
        _s3Client = !string.IsNullOrWhiteSpace(accessKey) && !string.IsNullOrWhiteSpace(secretKey)
            ? new AmazonS3Client(new BasicAWSCredentials(accessKey.Trim(), secretKey.Trim()), region)
            : new AmazonS3Client(region);

        _localFallback = new LocalFileStorageService(environment);
    }

    public async Task<string> SaveFileAsync(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName);
        var key = $"kyc/{Guid.NewGuid()}{extension}";

        await using var stream = file.OpenReadStream();
        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = stream,
            ContentType = file.ContentType
        };

        await _s3Client.PutObjectAsync(request);
        return $"s3://{_bucketName}/{key}";
    }

    public async Task<Stream?> OpenReadAsync(string fileUrl)
    {
        if (!TryParseS3Location(fileUrl, out var bucket, out var key))
        {
            return await _localFallback.OpenReadAsync(fileUrl);
        }

        try
        {
            var response = await _s3Client.GetObjectAsync(new GetObjectRequest
            {
                BucketName = bucket,
                Key = key
            });

            var buffer = new MemoryStream();
            await response.ResponseStream.CopyToAsync(buffer);
            response.Dispose();
            buffer.Position = 0;
            return buffer;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task DeleteFileAsync(string fileUrl)
    {
        if (!TryParseS3Location(fileUrl, out var bucket, out var key))
        {
            await _localFallback.DeleteFileAsync(fileUrl);
            return;
        }

        await _s3Client.DeleteObjectAsync(new DeleteObjectRequest
        {
            BucketName = bucket,
            Key = key
        });
    }

    public void Dispose()
    {
        _s3Client.Dispose();
    }

    private bool TryParseS3Location(string fileUrl, out string bucket, out string key)
    {
        bucket = string.Empty;
        key = string.Empty;

        if (!fileUrl.StartsWith("s3://", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var path = fileUrl["s3://".Length..];
        var slashIndex = path.IndexOf('/');
        if (slashIndex <= 0 || slashIndex == path.Length - 1)
        {
            throw new InvalidOperationException("Invalid S3 file URL.");
        }

        bucket = path[..slashIndex];
        key = path[(slashIndex + 1)..];
        return true;
    }
}
