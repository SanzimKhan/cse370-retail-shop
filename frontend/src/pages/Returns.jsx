// Owner: Mafi  -  find an invoice, choose items to return, refund + restock
import { useEffect, useState } from 'react'
import { api, taka } from '../api'

export default function Returns() {
  const [returns, setReturns] = useState([])
  const [invoiceNo, setInvoiceNo] = useState('')
  const [invoice, setInvoice] = useState(null)
  const [qty, setQty] = useState({}) // sku -> how many to return
  const [msg, setMsg] = useState({})

  const load = () => api('/returns').then(setReturns)
  useEffect(() => { load() }, [])

  async function findInvoice(e) {
    e.preventDefault()
    try {
      setInvoice(await api('/sales/' + invoiceNo))
      setQty({})
      setMsg({})
    } catch (err) {
      setInvoice(null)
      setMsg({ error: err.message })
    }
  }

  async function submitReturn() {
    try {
      const items = Object.entries(qty).map(([sku, quantity]) => ({ sku, quantity }))
      const res = await api('/returns', 'POST', { invoice_no: invoice.invoice_no, items })
      setMsg({ ok: `Return #${res.return_id} saved. Items are back in stock.` })
      setInvoice(null)
      setInvoiceNo('')
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  return (
    <>
      <h1>Returns</h1>
      {msg.error && <div className="error">{msg.error}</div>}
      {msg.ok && <div className="ok">{msg.ok}</div>}

      <form className="card row" onSubmit={findInvoice}>
        <label>Invoice number <input type="number" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} required /></label>
        <button className="btn">Find</button>
      </form>

      {invoice && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Invoice #{invoice.invoice_no} — {invoice.sale_date}</h3>
          <table>
            <thead><tr><th>SKU</th><th>Bought</th><th>Already returned</th><th>Price</th><th>Return now</th></tr></thead>
            <tbody>
              {invoice.items.map((it) => {
                const canReturn = it.quantity - it.returned_qty
                return (
                  <tr key={it.sku}>
                    <td>{it.sku} ({it.size}, {it.color})</td>
                    <td>{it.quantity}</td>
                    <td>{it.returned_qty}</td>
                    <td>{taka(it.unit_price)}</td>
                    <td>
                      <input type="number" min="0" max={canReturn} disabled={canReturn === 0} style={{ width: 70 }}
                        value={qty[it.sku] || 0} onChange={(e) => setQty({ ...qty, [it.sku]: Number(e.target.value) })} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {invoice.discount > 0 && <p><small>This sale had a discount, so the refund is reduced by the same share.</small></p>}
          <button className="btn" style={{ marginTop: 12 }} onClick={submitReturn}>Process return</button>
        </div>
      )}

      <h3>Past returns</h3>
      <table>
        <thead><tr><th>Return</th><th>Invoice</th><th>Date</th><th>Items</th><th>Refund</th><th>Staff</th></tr></thead>
        <tbody>
          {returns.map((r) => (
            <tr key={r.return_id}>
              <td>#{r.return_id}</td>
              <td>#{r.invoice_no}</td>
              <td>{r.return_date}</td>
              <td>{r.items}</td>
              <td>{taka(r.refund_total)}</td>
              <td>{r.staff_name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
