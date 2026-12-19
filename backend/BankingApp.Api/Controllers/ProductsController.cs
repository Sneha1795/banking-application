using System.Text.Json;
using BankingApp.Api.Data;
using BankingApp.Api.DTOs;
using BankingApp.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BankingProductResponse>>> GetProducts()
    {
        var products = await _db.BankingProducts
            .AsNoTracking()
            .Where(product => product.IsActive)
            .OrderBy(product => product.ProductId)
            .ToListAsync();

        return Ok(products.Select(ToResponse).ToList());
    }

    [HttpGet("{productCode}")]
    public async Task<ActionResult<BankingProductResponse>> GetProduct(string productCode)
    {
        var product = await _db.BankingProducts
            .AsNoTracking()
            .SingleOrDefaultAsync(
                item => item.ProductCode == productCode && item.IsActive);

        if (product is null)
        {
            return NotFound(new { message = "Product not found." });
        }

        return Ok(ToResponse(product));
    }

    private static BankingProductResponse ToResponse(BankingProduct product)
    {
        return new BankingProductResponse
        {
            Id = product.ProductCode,
            Name = product.Name,
            Category = product.Category,
            Description = product.Description,
            Icon = product.Icon,
            Features = JsonSerializer.Deserialize<string[]>(product.FeaturesJson) ?? [],
        };
    }
}
