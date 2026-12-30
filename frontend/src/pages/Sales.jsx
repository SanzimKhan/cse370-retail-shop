// Owner: Mafi  -  list of sales; "View" opens the full invoice
import { useEffect, useState } from 'react'
import { api, taka } from '../api'

// 'partially_returned' -> 'partially returned'
const statusText = (s) => s.replace('_', ' ')

export default function Sales() {
  const [sales, setSales] = useState([])
  const [invoice, setInvoice] = useState(null) // the invoice being viewed, or null

  useEffect(() => { api('/sales').then(setSales) }, [])

  async function open(no) {
    setInvoice(await api('/sales/' + no))
    window.scrollTo(0, 0)
  }

  return (
    <>
      <h1>Sales History</h1>

      {invoice && (
        <div className="box">
          <h2>Invoice #{invoice.invoice_no}</h2>
          <p>{invoice.sale_date}, sold by {invoice.staff_name}, status: {statusText(invoice.status)}</p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>SKU</th><th>Size / Color</th><th className="num">Qty</th>
                  <th className="num">Returned</th><th className="num">Price</th><th className="num">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((it) => (
                  <tr key={it.sku}>
                    <td>{it.sku}</td>
                    <td>{it.size} / {it.color}</td>
                    <td className="num">{it.quantity}</td>
                    <td className="num">{it.returned_qty}</td>
                    <td className="num">{taka(it.unit_price)}</td>
                    <td className="num">{taka(it.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Discount: {taka(invoice.discount)}</p>
          <p><b>Total: {taka(invoice.total)}</b></p>
          {invoice.payments.map((p, i) => <p key={i}>Paid {taka(p.amount)} by {p.method}</p>)}
          <button className="btn plain" onClick={() => setInvoice(null)}>Close</button>
        </div>
      )}

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Invoice</th><th>Date</th><th>Staff</th><th>Payment</th>
              <th className="num">Discount</th><th className="num">Total</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.invoice_no}>
                <td>#{s.invoice_no}</td>
                <td>{s.sale_date}</td>
                <td>{s.staff_name}</td>
                <td>{s.method}</td>
                <td className="num">{taka(s.discount)}</td>
                <td className="num">{taka(s.total)}</td>
                <td>{statusText(s.status)}</td>
                <td><button className="btn small plain" onClick={() => open(s.invoice_no)}>View</button></td>
              </tr>
            ))}
            {sales.length === 0 && <tr><td colSpan="8" className="empty">No sales yet</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
