// Owner: Sanzim  -  monthly profit report (admin only)
import { useEffect, useState } from 'react'
import { api, taka, todayStr } from '../api'

export default function Dashboard() {
  const [month, setMonth] = useState(todayStr().slice(0, 7))
  const [d, setD] = useState(null)

  useEffect(() => { api('/dashboard?month=' + month).then(setD) }, [month])
  if (!d) return null

  const stats = [
    ['Sales', d.sale_count],
    ['Revenue', taka(d.revenue)],
    ['Refunds', taka(d.refunds)],
    ['Cost of goods', taka(d.cogs)],
    ['Expenses', taka(d.expenses)],
    ['Profit', taka(d.profit)],
  ]

  return (
    <>
      <h1>Dashboard</h1>
      <label style={{ marginBottom: 12, width: 180 }}>
        Month <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </label>

      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <div className="label">{label}</div>
            <div className="value" style={label === 'Profit' ? { color: d.profit < 0 ? '#b91c1c' : '#166534' } : {}}>
              {value}
            </div>
          </div>
        ))}
      </div>
      <p><small>Profit = Revenue − Refunds − Cost of goods − Expenses</small></p>

      <h3>Top selling SKUs</h3>
      <table>
        <thead><tr><th>SKU</th><th>Units sold</th><th>Amount</th></tr></thead>
        <tbody>
          {d.top_products.map((p) => (
            <tr key={p.sku}><td>{p.sku}</td><td>{p.units}</td><td>{taka(p.amount)}</td></tr>
          ))}
        </tbody>
      </table>

      <h3>Low stock (5 or fewer)</h3>
      <table>
        <thead><tr><th>SKU</th><th>In stock</th></tr></thead>
        <tbody>
          {d.low_stock.map((p) => (
            <tr key={p.sku} className="low"><td>{p.sku}</td><td>{p.quantity}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
