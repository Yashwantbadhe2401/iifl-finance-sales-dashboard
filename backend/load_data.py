from pathlib import Path
import sqlite3
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = BASE_DIR / "sales.db"
SCHEMA_PATH = BASE_DIR / "sql" / "schema.sql"

def load_database():
    customers = pd.read_excel(DATA_DIR / "customers.xlsx", sheet_name="Customers")
    orders = pd.read_excel(DATA_DIR / "orders.xlsx", sheet_name="Orders")

    required_customer_cols = [
        "Customer_ID", "Customer_Name", "Email", "City", "State",
        "Customer_Segment", "Join_Date", "Acquisition_Channel"
    ]
    required_order_cols = [
        "Order_ID", "Customer_ID", "Order_Date", "Product_ID", "Product_Name",
        "Category", "Quantity", "Unit_Price_INR", "Discount_Rate",
        "Net_Amount_INR", "Payment_Method", "Order_Status"
    ]
    if list(customers.columns) != required_customer_cols:
        raise ValueError(f"Unexpected customer columns: {list(customers.columns)}")
    if list(orders.columns) != required_order_cols:
        raise ValueError(f"Unexpected order columns: {list(orders.columns)}")
    if customers["Customer_ID"].duplicated().any():
        raise ValueError("Duplicate Customer_ID found.")
    if orders["Order_ID"].duplicated().any():
        raise ValueError("Duplicate Order_ID found.")
    unknown = set(orders["Customer_ID"]) - set(customers["Customer_ID"])
    if unknown:
        raise ValueError(f"Orders reference unknown customers: {sorted(unknown)}")
    if customers.isna().any().any() or orders.isna().any().any():
        raise ValueError("Blank values found. Clean source data before loading.")
    cancelled = orders["Order_Status"].str.strip().str.lower().eq("cancelled")
    if (orders.loc[cancelled, "Net_Amount_INR"] != 0).any():
        raise ValueError("Cancelled orders must have zero Net_Amount_INR.")

    customers["Join_Date"] = pd.to_datetime(customers["Join_Date"]).dt.strftime("%Y-%m-%d")
    orders["Order_Date"] = pd.to_datetime(orders["Order_Date"]).dt.strftime("%Y-%m-%d")

    if DB_PATH.exists():
        DB_PATH.unlink()
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        customers.to_sql("customers", conn, if_exists="append", index=False)
        orders.to_sql("orders", conn, if_exists="append", index=False)
        counts = {
            "customers": conn.execute("SELECT COUNT(*) FROM customers").fetchone()[0],
            "orders": conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0],
            "joined_rows": conn.execute("SELECT COUNT(*) FROM vw_sales").fetchone()[0],
            "orphan_orders": conn.execute("""
                SELECT COUNT(*) FROM orders o LEFT JOIN customers c
                ON c.Customer_ID=o.Customer_ID WHERE c.Customer_ID IS NULL
            """).fetchone()[0]
        }
    print("Database created successfully:", DB_PATH)
    print(counts)

if __name__ == "__main__":
    load_database()
