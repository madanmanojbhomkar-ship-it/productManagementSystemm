CREATE DATABASE IF NOT EXISTS product_management_db CHARACTER SET utf8mb4;
USE product_management_db;
CREATE TABLE IF NOT EXISTS Products (
 ProductID INT PRIMARY KEY AUTO_INCREMENT,
 ProductName VARCHAR(100) NOT NULL,
 Category VARCHAR(50) NOT NULL,
 Price DECIMAL(10,2) NOT NULL CHECK (Price > 0),
 Quantity INT NOT NULL CHECK (Quantity >= 0)
);
