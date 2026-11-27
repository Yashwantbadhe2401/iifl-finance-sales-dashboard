from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
from .database import get_connection

app = FastAPI(
    title="IIFL Sales Dashboard API",
    description="Sales analytics API built with FastAPI and SQLite.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def build_where(date_from, date_to, category, segment, city, status):
    clauses, params = [], []
    if date_from:
        clauses.append("Order_Date >= ?"); params.append(date_from)
    if date_to:
        clauses.append("Order_Date <= ?"); params.append(date_to)
    if category:
        clauses.append("Category = ?"); params.append(category)
    if segment:
        clauses.append("Customer_Segment = ?"); params.append(segment)
    if city:
        clauses.append("City = ?"); params.append(city)
    if status:
        clauses.append("Order_Status = ?"); params.append(status)
    return (" WHERE " + " AND ".join(clauses) if clauses else ""), params

@app.get("/")
def root():
    return {"message": "IIFL Sales Dashboard API is running", "docs": "/docs"}

@app.get("/api/health")
def health():
    try:
        with get_connection() as conn:
            conn.execute("SELECT 1").fetchone()
        return {"status": "healthy", "database": "connected"}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.get("/api/filters")
def filters():
    try:
        with get_connection() as conn:
            result = {}
            for key, column in {
                "categories": "Category",
                "segments": "Customer_Segment",
                "cities": "City",
                "statuses": "Order_Status"
            }.items():
                result[key] = [r[0] for r in conn.execute(
                    f"SELECT DISTINCT {column} FROM vw_sales ORDER BY {column}"
                ).fetchall()]
            bounds = conn.execute(
                "SELECT MIN(Order_Date), MAX(Order_Date) FROM vw_sales"
            ).fetchone()
            result["min_date"], result["max_date"] = bounds[0], bounds[1]
            return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to load filters: {exc}")

@app.get("/api/dashboard")
def dashboard(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    segment: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
):
    where, params = build_where(date_from, date_to, category, segment, city, status)
    try:
        with get_connection() as conn:
            kpi = conn.execute(f"""
                SELECT
                    COALESCE(SUM(Net_Amount_INR), 0) AS total_revenue,
                    COUNT(DISTINCT Order_ID) AS total_orders,
                    COUNT(DISTINCT Customer_ID) AS unique_customers,
                    COUNT(DISTINCT CASE WHEN lower(Order_Status) <> 'cancelled'
                                        THEN Order_ID END) AS non_cancelled_orders
                FROM vw_sales {where}
            """, params).fetchone()
            revenue = float(kpi["total_revenue"] or 0)
            denominator = int(kpi["non_cancelled_orders"] or 0)
            aov = revenue / denominator if denominator else 0

            def rows(query, query_params=params):
                return [dict(r) for r in conn.execute(query, query_params).fetchall()]

            monthly = rows(f"""
                SELECT strftime('%Y-%m', Order_Date) AS month,
                       SUM(Net_Amount_INR) AS revenue
                FROM vw_sales {where}
                GROUP BY strftime('%Y-%m', Order_Date)
                ORDER BY month
            """)
            category_data = rows(f"""
                SELECT Category AS category, SUM(Net_Amount_INR) AS revenue
                FROM vw_sales {where}
                GROUP BY Category ORDER BY revenue DESC
            """)
            segment_data = rows(f"""
                SELECT Customer_Segment AS segment, SUM(Net_Amount_INR) AS revenue
                FROM vw_sales {where}
                GROUP BY Customer_Segment ORDER BY revenue DESC
            """)
            status_data = rows(f"""
                SELECT Order_Status AS status, COUNT(DISTINCT Order_ID) AS orders
                FROM vw_sales {where}
                GROUP BY Order_Status ORDER BY orders DESC
            """)
            top_products = rows(f"""
                SELECT Product_Name AS product, Category AS category,
                       SUM(Net_Amount_INR) AS revenue,
                       COUNT(DISTINCT Order_ID) AS orders
                FROM vw_sales {where}
                GROUP BY Product_ID, Product_Name, Category
                ORDER BY revenue DESC LIMIT 5
            """)
            return {
                "kpis": {
                    "total_revenue": round(revenue, 2),
                    "total_orders": int(kpi["total_orders"]),
                    "unique_customers": int(kpi["unique_customers"]),
                    "average_order_value": round(aov, 2),
                    "non_cancelled_orders": denominator
                },
                "monthly_revenue": monthly,
                "category_revenue": category_data,
                "segment_revenue": segment_data,
                "order_status": status_data,
                "top_products": top_products
            }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Dashboard query failed: {exc}")
