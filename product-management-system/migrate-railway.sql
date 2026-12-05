-- Execute ONLY on an existing laptop database, with the old app stopped.
-- Back up/export first. MySQL DDL commits automatically. Run once only.
-- Check for an existing Products_laptop_backup table before starting.
CREATE TABLE Products_general (
 ProductID INT PRIMARY KEY AUTO_INCREMENT,
 ProductName VARCHAR(100) NOT NULL,
 Category VARCHAR(50) NOT NULL,
 Price DECIMAL(10,2) NOT NULL CHECK (Price > 0),
 Quantity INT NOT NULL CHECK (Quantity >= 0)
);
-- Preserve existing IDs during migration only (not during normal additions).
INSERT INTO Products_general (ProductID, ProductName, Category, Price, Quantity)
SELECT ProductID, ProductName, 'Electronics', Price, Quantity FROM Products;
-- Compare counts; proceed with the next statement ONLY if they match.
SELECT (SELECT COUNT(*) FROM Products) AS original_count,
       (SELECT COUNT(*) FROM Products_general) AS migrated_count;
-- Execute separately after checking counts and records:
-- RENAME TABLE Products TO Products_laptop_backup, Products_general TO Products;
-- Rollback if necessary, with app stopped and after backing up new rows:
-- RENAME TABLE Products TO Products_general_after_migration, Products_laptop_backup TO Products;
