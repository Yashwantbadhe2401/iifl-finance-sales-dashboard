
PRAGMA foreign_keys = ON;

DROP VIEW IF EXISTS vw_sales;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS customers;

CREATE TABLE customers (
    Customer_ID TEXT PRIMARY KEY,
    Customer_Name TEXT NOT NULL,
    Email TEXT NOT NULL,
    City TEXT NOT NULL,
    State TEXT NOT NULL,
    Customer_Segment TEXT NOT NULL,
    Join_Date DATE NOT NULL,
    Acquisition_Channel TEXT NOT NULL
);

CREATE TABLE orders (
    Order_ID TEXT PRIMARY KEY,
    Customer_ID TEXT NOT NULL,
    Order_Date DATE NOT NULL,
    Product_ID TEXT NOT NULL,
    Product_Name TEXT NOT NULL,
    Category TEXT NOT NULL,
    Quantity INTEGER NOT NULL CHECK (Quantity > 0),
    Unit_Price_INR NUMERIC NOT NULL CHECK (Unit_Price_INR >= 0),
    Discount_Rate REAL NOT NULL CHECK (Discount_Rate >= 0 AND Discount_Rate <= 1),
    Net_Amount_INR NUMERIC NOT NULL CHECK (Net_Amount_INR >= 0),
    Payment_Method TEXT NOT NULL,
    Order_Status TEXT NOT NULL,
    FOREIGN KEY (Customer_ID) REFERENCES customers(Customer_ID)
);

CREATE INDEX idx_orders_customer ON orders(Customer_ID);
CREATE INDEX idx_orders_date ON orders(Order_Date);
CREATE INDEX idx_orders_category ON orders(Category);
CREATE INDEX idx_orders_status ON orders(Order_Status);

CREATE VIEW vw_sales AS
SELECT
    o.Order_ID, o.Customer_ID, c.Customer_Name, c.Email, c.City, c.State,
    c.Customer_Segment, c.Join_Date, c.Acquisition_Channel,
    o.Order_Date, o.Product_ID, o.Product_Name, o.Category, o.Quantity,
    o.Unit_Price_INR, o.Discount_Rate, o.Net_Amount_INR,
    o.Payment_Method, o.Order_Status
FROM orders o
INNER JOIN customers c ON c.Customer_ID = o.Customer_ID;
