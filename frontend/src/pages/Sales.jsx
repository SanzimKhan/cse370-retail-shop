// Owner: Mafi  -  list of sales; click one to see the full invoice
import { useEffect, useState } from 'react'
import { api, taka } from '../api'

const STATUS_COLOR = { completed: 'green', partially_returned: 'orange', returned: 'red' }

export default function Sales() {
  const [sales, setSales] = useState([])
  const [invoice, setInvoice] = useState(null)

  useEffect(() => { api('/sales').then(setSales) }, [])

  async function open(no) {
    setInvoice(await api('/sales/' + no))
  }

  return (
    <>
      <h1>Sales History</h1>

      {invoice && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>Invoice #{invoice.invoice_no}</h3>
            <button className="btn small gray" onClick={() => setInvoice(null)}>Close</button>
          </div>
          <p>{invoice.sale_date} · Sold by {invoice.staff_name} · <span className={'badge ' + STATUS_COLOR[invoice.status]}>{invoice.status}</span></p>
          <table>
            <thead><tr><th>SKU</th><th>Size / Color</th><th>Qty</th><th>Returned</th><th>Price</th><th>Subtotal</th></tr></thead>
            <tbody>
              {invoice.items.map((it) => (
                <tr key={it.sku}>
                  <td>{it.sku}</td><td>{it.size} / {it.color}</td><td>{it.quantity}</td>
                  <td>{it.returned_qty}</td><td>{taka(it.unit_price)}</td><td>{taka(it.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Discount: {taka(invoice.discount)} · <strong>Total: {taka(invoice.total)}</strong></p>
          {invoice.payments.map((p, i) => <p key={i}>Paid {taka(p.amount)} by {p.method} on {p.pay_date}</p>)}
        </div>
      )}

      <table>
        <thead><tr><th>Invoice</th><th>Date</th><th>Staff</th><th>Payment</th><th>Discount</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          {sales.map((s) => (
            <tr key={s.invoice_no} onClick={() => open(s.invoice_no)} style={{ cursor: 'pointer' }}>
              <td>#{s.invoice_no}</td>
              <td>{s.sale_date}</td>
              <td>{s.staff_name}</td>
              <td>{s.method}</td>
              <td>{taka(s.discount)}</td>
              <td>{taka(s.total)}</td>
              <td><span className={'badge ' + STATUS_COLOR[s.status]}>{s.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
