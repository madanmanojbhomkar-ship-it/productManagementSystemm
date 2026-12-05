-- Local migration: first execute database.sql. Back up the old database first.
-- Run ONCE, before sample data, in MySQL Workbench. Original rows and specs remain untouched.
-- Review invalid records before importing; do not silently discard them.
SELECT ProductID, ProductName, Price, Quantity FROM laptop_inventory_db.Products
WHERE ProductName NOT REGEXP '^[A-Za-z0-9 ]+$' OR TRIM(ProductName) = '' OR Price <= 0 OR Quantity < 0;
-- Correct any invalid records in a staging copy before proceeding.
START TRANSACTION;
INSERT INTO product_management_db.Products (ProductName, Category, Price, Quantity)
SELECT ProductName, 'Electronics', Price, Quantity FROM laptop_inventory_db.Products
ORDER BY ProductID;
COMMIT;
-- New IDs are generated. Original IDs remain in laptop_inventory_db.
