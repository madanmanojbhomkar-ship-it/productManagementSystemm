package com.example.productmanagement.service.impl;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.example.productmanagement.dto.ProductDTO;
import com.example.productmanagement.entity.Product;
import com.example.productmanagement.exception.ResourceNotFoundException;
import com.example.productmanagement.repository.ProductRepository;
import com.example.productmanagement.service.ProductService;

@Service
public class ProductServiceImpl implements ProductService {

    private static final java.util.Set<String> CATEGORIES = java.util.Set.of("Electronics", "Computer Accessories", "Stationery", "Furniture", "Home Appliances", "Clothing", "Groceries", "Sports", "Books", "Beauty and Personal Care", "Toys", "Others");
    private static final int LOW_STOCK_THRESHOLD = 10;
    private final ProductRepository productRepository;

    public ProductServiceImpl(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public ProductDTO addProduct(ProductDTO dto) {
        validateBusinessRules(dto);
        Product product = toEntity(dto);
        return toDTO(productRepository.save(product));
    }

    @Override
    public List<ProductDTO> getAllProducts() {
        return productRepository.findAll().stream().map(this::toDTO).toList();
    }

    @Override
    public ProductDTO getProductById(Integer productId) {
        return toDTO(findProduct(productId));
    }

    @Override
    public ProductDTO updateProduct(Integer productId, ProductDTO dto) {
        validateBusinessRules(dto);
        Product product = findProduct(productId);
        product.setProductName(dto.getProductName().trim());
        product.setCategory(dto.getCategory().trim());
        product.setPrice(dto.getPrice());
        product.setQuantity(dto.getQuantity());

        return toDTO(productRepository.save(product));
    }

    @Override
    public void deleteProduct(Integer productId) {
        Product product = findProduct(productId);
        productRepository.delete(product);
    }

    @Override
    public List<ProductDTO> getProductsByMinimumPrice(BigDecimal minPrice) {
        if (minPrice == null || minPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("minPrice must be 0 or greater");
        }
        return productRepository.findByPriceGreaterThanEqual(minPrice)
                .stream().map(this::toDTO).toList();
    }

    @Override
    public List<ProductDTO> getProductsByCategory(String category) {
        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException("category is required");
        }
        return productRepository.findByCategoryIgnoreCase(category.trim())
                .stream().map(this::toDTO).toList();
    }

    @Override
    public List<ProductDTO> getTopStockProducts(int limit) {
        if (limit < 1 || limit > 100) {
            throw new IllegalArgumentException("limit must be between 1 and 100");
        }
        return productRepository.findTopNByOrderByQuantityDesc(PageRequest.of(0, limit))
                .stream().map(this::toDTO).toList();
    }

    @Override
    public List<ProductDTO> getLowStockProducts() {
        return productRepository.findByQuantityLessThanOrderByQuantityAscProductIdAsc(LOW_STOCK_THRESHOLD).stream().map(this::toDTO).toList();
    }

    private Product findProduct(Integer productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + productId));
    }

    private void validateBusinessRules(ProductDTO dto) {
        if (dto.getProductName() == null || dto.getProductName().isBlank() || dto.getProductName().length() > 100 || !dto.getProductName().matches("[A-Za-z0-9 ]+")) throw new IllegalArgumentException("Invalid product name");
        if (!CATEGORIES.contains(dto.getCategory() == null ? "" : dto.getCategory().trim())) throw new IllegalArgumentException("Select a valid category");
        if (dto.getPrice() == null || dto.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be greater than 0.00");
        }
        if (dto.getPrice().compareTo(new BigDecimal("99999999.99")) > 0 || dto.getPrice().stripTrailingZeros().scale() > 2) throw new IllegalArgumentException("Price must fit DECIMAL(10,2)");
        if (dto.getQuantity() == null || dto.getQuantity() < 0) {
            throw new IllegalArgumentException("Quantity must be 0 or greater");
        }
    }

    private Product toEntity(ProductDTO dto) {
        Product product = new Product();
        product.setProductName(dto.getProductName().trim());
        product.setCategory(dto.getCategory().trim());
        product.setPrice(dto.getPrice());
        product.setQuantity(dto.getQuantity());

        return product;
    }

    private ProductDTO toDTO(Product product) {
        ProductDTO dto = new ProductDTO();
        dto.setProductId(product.getProductId());
        dto.setProductName(product.getProductName());
        dto.setCategory(product.getCategory());
        dto.setPrice(product.getPrice());
        dto.setQuantity(product.getQuantity());

        dto.setLowStock(product.getQuantity() < LOW_STOCK_THRESHOLD);
        return dto;
    }
}
