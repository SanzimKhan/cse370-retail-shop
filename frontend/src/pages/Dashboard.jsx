// Owner: Sanzim  -  monthly profit report (admin only)
import { useEffect, useState } from 'react'
import { api, taka, todayStr } from '../api'

export default function Dashboard() {
  const [month, setMonth] = useState(todayStr().slice(0, 7))
  const [d, setD] = useState(null)

  useEffect(() => { api('/dashboard?month=' + month).then(setD) }, [month])
  if (!d) return null

  return (
    <>
      <h1>Dashboard</h1>
      <div className="row">
        <label>Month <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
      </div>

      <h2>Profit for the month ({d.sale_count} sales)</h2>
      <table className="report">
        <tbody>
          <tr><td>Revenue</td><td className="num">{taka(d.revenue)}</td></tr>
          <tr><td>− Refunds</td><td className="num">{taka(d.refunds)}</td></tr>
          <tr><td>− Cost of goods</td><td className="num">{taka(d.cogs)}</td></tr>
          <tr><td>− Expenses</td><td className="num">{taka(d.expenses)}</td></tr>
          <tr className="profit"><td>= Profit</td><td className={d.profit < 0 ? 'num low' : 'num'}>{taka(d.profit)}</td></tr>
        </tbody>
      </table>
      <br />

      <h2>Top 5 selling products</h2>
      <table className="report">
        <thead><tr><th>SKU</th><th className="num">Units sold</th><th className="num">Amount</th></tr></thead>
        <tbody>
          {d.top_products.map((p) => (
            <tr key={p.sku}><td>{p.sku}</td><td className="num">{p.units}</td><td className="num">{taka(p.amount)}</td></tr>
          ))}
          {d.top_products.length === 0 && <tr><td colSpan="3" className="empty">No sales this month</td></tr>}
        </tbody>
      </table>
      <br />

      <h2>Low stock (5 or fewer)</h2>
      <table className="report">
        <thead><tr><th>SKU</th><th className="num">In stock</th></tr></thead>
        <tbody>
          {d.low_stock.map((p) => (
            <tr key={p.sku}><td>{p.sku}</td><td className="num">{p.quantity}</td></tr>
          ))}
          {d.low_stock.length === 0 && <tr><td colSpan="2" className="empty">Nothing is low</td></tr>}
        </tbody>
      </table>
    </>
  )
}
