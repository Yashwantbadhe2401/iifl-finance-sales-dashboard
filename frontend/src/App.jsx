import { useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts'
import { Wallet, ShoppingBag, Users, ReceiptText, RefreshCw, TrendingUp } from 'lucide-react'

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
}).format(value || 0)

const COLORS = ['#3157d5', '#13a88a', '#f59e0b', '#8b5cf6', '#e76f51', '#64748b']

function KpiCard({ title, value, note, icon: Icon }) {
  return <div className="kpi-card">
    <div className="kpi-top"><span>{title}</span><span className="kpi-icon"><Icon size={19}/></span></div>
    <div className="kpi-value">{value}</div><div className="kpi-note">{note}</div>
  </div>
}

function ChartCard({ title, children, className='' }) {
  return <section className={`chart-card ${className}`}><div className="chart-title">{title}</div>{children}</section>
}

export default function App() {
  const [options, setOptions] = useState(null)
  const [filters, setFilters] = useState({
    date_from: '', date_to: '', category: '', segment: '', city: '', status: ''
  })
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/filters').then(r => {
      if (!r.ok) throw new Error('Could not load filter options. Is FastAPI running?')
      return r.json()
    }).then(result => {
      setOptions(result)
      setFilters(f => ({...f, date_from: result.min_date, date_to: result.max_date}))
    }).catch(e => setError(e.message))
  }, [])

  useEffect(() => {
    if (!options) return
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value) })
    setLoading(true)
    fetch(`/api/dashboard?${params.toString()}`)
      .then(r => { if (!r.ok) throw new Error('Dashboard API request failed'); return r.json() })
      .then(setData).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [options, filters])

  const update = (key, value) => setFilters(prev => ({...prev, [key]: value}))
  const reset = () => options && setFilters({
    date_from: options.min_date, date_to: options.max_date,
    category: '', segment: '', city: '', status: ''
  })
  const k = data?.kpis
  const hasCharts = useMemo(() => data && (
    data.monthly_revenue.length || data.category_revenue.length ||
    data.segment_revenue.length || data.order_status.length
  ), [data])

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">S</div><div><strong>Sales Intelligence</strong><span>Finance analytics workspace</span></div></div>
      <div className="top-right"><span className="live-dot"></span> Database connected <span className="tag">INR</span></div>
    </header>

    <section className="page-heading">
      <div><div className="eyebrow">FINANCE DEPARTMENT / REPORTING</div><h1>Sales Performance Dashboard</h1>
      <p>Monitor revenue, customer activity and order performance in one place.</p></div>
      <button className="reset-btn" onClick={reset}><RefreshCw size={15}/> Reset filters</button>
    </section>

    {error && <div className="error-banner">{error} — Start the backend using <code>uvicorn app.main:app --reload</code>.</div>}

    <section className="filters">
      <div className="filter-heading"><span>Filter data</span><small>All KPIs and charts update with your selection</small></div>
      <label>Date from<input type="date" value={filters.date_from} onChange={e=>update('date_from',e.target.value)}/></label>
      <label>Date to<input type="date" value={filters.date_to} onChange={e=>update('date_to',e.target.value)}/></label>
      <label>Category<select value={filters.category} onChange={e=>update('category',e.target.value)}><option value="">All categories</option>{options?.categories.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Customer segment<select value={filters.segment} onChange={e=>update('segment',e.target.value)}><option value="">All segments</option>{options?.segments.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>City<select value={filters.city} onChange={e=>update('city',e.target.value)}><option value="">All cities</option>{options?.cities.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Order status<select value={filters.status} onChange={e=>update('status',e.target.value)}><option value="">All statuses</option>{options?.statuses.map(x=><option key={x}>{x}</option>)}</select></label>
    </section>

    {loading && <div className="loading">Updating dashboard…</div>}
    <section className="kpi-grid">
      <KpiCard title="Total net revenue" value={money(k?.total_revenue)} note="Net amount in INR" icon={Wallet}/>
      <KpiCard title="Total orders" value={(k?.total_orders ?? 0).toLocaleString('en-IN')} note="Distinct order IDs" icon={ShoppingBag}/>
      <KpiCard title="Unique customers" value={(k?.unique_customers ?? 0).toLocaleString('en-IN')} note="Customers with matching orders" icon={Users}/>
      <KpiCard title="Average order value" value={money(k?.average_order_value)} note="Revenue / non-cancelled orders" icon={ReceiptText}/>
    </section>

    {hasCharts && <>
      <section className="chart-grid">
        <ChartCard title="Monthly revenue trend">
          <ResponsiveContainer width="100%" height={265}><LineChart data={data.monthly_revenue} margin={{top:10,right:15,left:5,bottom:0}}>
            <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{fontSize:11}}/><YAxis tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} tick={{fontSize:11}}/><Tooltip formatter={v=>money(v)}/>
            <Line type="monotone" dataKey="revenue" stroke="#3157d5" strokeWidth={3} dot={{r:4}} activeDot={{r:6}}/>
          </LineChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Revenue by product category">
          <ResponsiveContainer width="100%" height={265}><BarChart data={data.category_revenue} margin={{top:10,right:10,left:5,bottom:35}}>
            <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="category" interval={0} angle={-18} textAnchor="end" tick={{fontSize:10}}/><YAxis tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} tick={{fontSize:11}}/><Tooltip formatter={v=>money(v)}/>
            <Bar dataKey="revenue" fill="#13a88a" radius={[6,6,0,0]}/>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Revenue by customer segment">
          <ResponsiveContainer width="100%" height={265}><BarChart data={data.segment_revenue} margin={{top:10,right:10,left:5,bottom:10}}>
            <CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="segment" tick={{fontSize:11}}/><YAxis tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} tick={{fontSize:11}}/><Tooltip formatter={v=>money(v)}/>
            <Bar dataKey="revenue" fill="#3157d5" radius={[6,6,0,0]}/>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Order count by status">
          <ResponsiveContainer width="100%" height={265}><PieChart><Pie data={data.order_status} dataKey="orders" nameKey="status" cx="50%" cy="48%" innerRadius={60} outerRadius={92} paddingAngle={3} label={({status,orders})=>`${status}: ${orders}`}>
            {data.order_status.map((entry,i)=><Cell key={entry.status} fill={COLORS[i%COLORS.length]}/>)}
          </Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer>
        </ChartCard>
      </section>
      <ChartCard title="Top five products by net revenue" className="table-card">
        <div className="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Orders</th><th>Net revenue</th></tr></thead>
          <tbody>{data.top_products.map((p,i)=><tr key={`${p.product}-${i}`}><td>{p.product}</td><td>{p.category}</td><td>{p.orders}</td><td>{money(p.revenue)}</td></tr>)}</tbody>
        </table></div>
      </ChartCard>
    </>}
    {!loading && data && !hasCharts && <div className="empty-state">No records match these filters. Try changing your selection.</div>}
    <footer>Sales Intelligence Dashboard · Python FastAPI + React · Source: supplied customer and order workbooks</footer>
  </main>
}
