package com.example.productmanagement.repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.productmanagement.entity.Product;

@org.springframework.stereotype.Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    List<Product> findByPriceGreaterThanEqual(BigDecimal minPrice);

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByQuantityLessThanOrderByQuantityAscProductIdAsc(Integer quantity);

    @Query("SELECT p FROM Product p ORDER BY p.quantity DESC, p.productId ASC")
    List<Product> findTopNByOrderByQuantityDesc(Pageable pageable);
}
