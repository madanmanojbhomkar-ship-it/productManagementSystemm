package com.example.productmanagement.service;

import java.math.BigDecimal;
import java.util.List;

import com.example.productmanagement.dto.ProductDTO;

public interface ProductService {
    ProductDTO addProduct(ProductDTO productDTO);
    List<ProductDTO> getAllProducts();
    ProductDTO getProductById(Integer productId);
    ProductDTO updateProduct(Integer productId, ProductDTO productDTO);
    void deleteProduct(Integer productId);
    List<ProductDTO> getProductsByMinimumPrice(BigDecimal minPrice);
    List<ProductDTO> getProductsByCategory(String category);
    List<ProductDTO> getLowStockProducts();
    List<ProductDTO> getTopStockProducts(int limit);
}
