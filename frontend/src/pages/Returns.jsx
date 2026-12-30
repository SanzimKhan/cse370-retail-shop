// Owner: Mafi  -  find an invoice, choose items to return, refund + restock
import { useEffect, useState } from 'react'
import { api, taka } from '../api'
import Message from '../Message'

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
      <Message msg={msg} />

      <form className="box row" onSubmit={findInvoice}>
        <label>Invoice number <input type="number" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} required /></label>
        <button className="btn">Find</button>
      </form>

      {invoice && (
        <div className="box">
          <h2>Invoice #{invoice.invoice_no} — {invoice.sale_date}</h2>
          <div className="scroll"><table>
            <thead><tr><th>SKU</th><th className="num">Bought</th><th className="num">Already returned</th><th className="num">Price</th><th>Return now</th></tr></thead>
            <tbody>
              {invoice.items.map((it) => {
                const canReturn = it.quantity - it.returned_qty
                return (
                  <tr key={it.sku}>
                    <td>{it.sku} ({it.size}, {it.color})</td>
                    <td className="num">{it.quantity}</td>
                    <td className="num">{it.returned_qty}</td>
                    <td className="num">{taka(it.unit_price)}</td>
                    <td>
                      <input type="number" min="0" max={canReturn} disabled={canReturn === 0} className="short" aria-label={"Return quantity for " + it.sku}
                        value={qty[it.sku] || 0} onChange={(e) => setQty({ ...qty, [it.sku]: Number(e.target.value) })} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
          {invoice.discount > 0 && <p>This sale had a discount, so the refund is reduced by the same share.</p>}
          <button className="btn" onClick={submitReturn}>Process return</button>
        </div>
      )}

      <h2>Past returns</h2>
      <div className="scroll"><table>
        <thead><tr><th>Return</th><th>Invoice</th><th>Date</th><th className="num">Items</th><th className="num">Refund</th><th>Staff</th></tr></thead>
        <tbody>
          {returns.map((r) => (
            <tr key={r.return_id}>
              <td>#{r.return_id}</td>
              <td>#{r.invoice_no}</td>
              <td>{r.return_date}</td>
              <td className="num">{r.items}</td>
              <td className="num">{taka(r.refund_total)}</td>
              <td>{r.staff_name}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  )
}
