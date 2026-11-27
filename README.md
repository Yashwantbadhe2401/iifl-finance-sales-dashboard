# IIFL Finance – Sales Performance Dashboard

Full-stack assessment project using React + Vite, Python FastAPI, SQLite, Pandas and Recharts. Built from the supplied customer and order Excel workbooks.

## Architecture
React/Vite frontend -> FastAPI REST API -> SQLite relational database.
The API reads from `vw_sales`, an INNER JOIN of `orders` and `customers` on `Customer_ID`.

## Project structure
```text
iifl_sales_dashboard/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py
│   │   └── main.py
│   ├── data/
│   │   ├── customers.xlsx
│   │   └── orders.xlsx
│   ├── sql/schema.sql
│   ├── load_data.py
│   └── requirements.txt
└── frontend/
    ├── src/App.jsx
    ├── src/main.jsx
    ├── src/styles.css
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Requirements
- Python 3.10+
- Node.js 18+
- npm

## Windows setup

### 1. Backend terminal
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python load_data.py
uvicorn app.main:app --reload
```
If using CMD instead of PowerShell, activate with:
```cmd
venv\Scripts\activate.bat
```
Backend: http://127.0.0.1:8000
Swagger docs: http://127.0.0.1:8000/docs
Health check: http://127.0.0.1:8000/api/health

### 2. Frontend terminal (open a second terminal)
```powershell
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

## API endpoints
- `GET /` – API welcome/status
- `GET /api/health` – database connectivity
- `GET /api/filters` – distinct categories, segments, cities, statuses and date bounds
- `GET /api/dashboard` – KPIs and all chart datasets; supports optional query parameters:
  `date_from`, `date_to`, `category`, `segment`, `city`, `status`

Example:
`http://127.0.0.1:8000/api/dashboard?date_from=2026-01-01&date_to=2026-06-30&category=Electronics`

## Database model
- `customers.Customer_ID` – primary key.
- `orders.Order_ID` – primary key.
- `orders.Customer_ID` – NOT NULL foreign key referencing customers.
- One customer has many orders.
- `vw_sales` joins order rows to customer attributes using `Customer_ID`.

## Business rules
- Revenue is `SUM(Net_Amount_INR)`.
- Total orders is `COUNT(DISTINCT Order_ID)`, including cancelled and returned.
- Unique customers is `COUNT(DISTINCT Customer_ID)` in the filtered order rows.
- AOV = total net revenue / distinct non-cancelled orders.
- Cancelled orders stay in order counts and have zero revenue.
- Returned orders stay in the dataset and are identifiable by status.
- All dashboard filters apply to the KPIs and charts.

## Validation on provided files
- 60 customer rows, 240 order rows, 240 joined rows.
- No duplicate customer IDs or order IDs.
- No orphan order customer references.
- 164 Completed, 40 Returned, 36 Cancelled orders.
- Total net revenue: ₹1,159,206.
- Non-cancelled orders: 204.
- AOV: ₹5,682.38.
- 59 distinct customers have at least one order.

## Notes
- SQLite is used for a quick, portable assessment database. The relational schema and SQL view can be migrated to Oracle with dialect and connection changes.
- The dashboard is a local development application; it is not publicly hosted.
- Authentication and deployment were not added because they are not explicit requirements of the assignment and the timebox is short.
