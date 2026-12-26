// Owner: Mahir  -  admin orders stock, then marks the order received (stock goes up)
import { Fragment, useEffect, useState } from 'react'
import { api, taka } from '../api'

export default function Purchases() {
  const [purchases, setPurchases] = useState([])
  const [products, setProducts] = useState([])
  const [lines, setLines] = useState([{ sku: '', quantity: 1, unit_cost: '' }])
  const [details, setDetails] = useState({}) // p_id -> items, for the "View" button
  const [msg, setMsg] = useState({})

  const load = () => {
    api('/purchases').then(setPurchases)
    api('/products').then(setProducts) // reload stock numbers too
  }
  useEffect(() => { load() }, [])

  function changeLine(i, field, value) {
    const copy = [...lines]
    copy[i] = { ...copy[i], [field]: value }
    setLines(copy)
  }

  async function create(e) {
    e.preventDefault()
    try {
      const res = await api('/purchases', 'POST', { items: lines })
      setMsg({ ok: `Purchase #${res.p_id} created. Mark it received when the goods arrive.` })
      setLines([{ sku: '', quantity: 1, unit_cost: '' }])
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function receive(p_id) {
    try {
      await api(`/purchases/${p_id}/receive`, 'PUT')
      setMsg({ ok: `Purchase #${p_id} received, stock updated.` })
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function view(p_id) {
    if (details[p_id]) return setDetails({ ...details, [p_id]: null }) // hide again
    const items = await api('/purchases/' + p_id)
    setDetails({ ...details, [p_id]: items })
  }

  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_cost) || 0), 0)

  return (
    <>
      <h1>Purchases</h1>
      {msg.error && <div className="error">{msg.error}</div>}
      {msg.ok && <div className="ok">{msg.ok}</div>}

      <form className="card" onSubmit={create}>
        <h3 style={{ marginTop: 0 }}>New purchase</h3>
        {lines.map((l, i) => (
          <div className="row" key={i} style={{ marginBottom: 8 }}>
            <label>SKU
              <select value={l.sku} onChange={(e) => changeLine(i, 'sku', e.target.value)} required>
                <option value="">-- choose --</option>
                {products.map((p) => <option key={p.sku} value={p.sku}>{p.sku} ({p.size}, {p.color}) - stock {p.quantity}</option>)}
              </select>
            </label>
            <label>Quantity <input type="number" min="1" value={l.quantity} onChange={(e) => changeLine(i, 'quantity', e.target.value)} required /></label>
            <label>Unit cost <input type="number" step="0.01" min="0" value={l.unit_cost} onChange={(e) => changeLine(i, 'unit_cost', e.target.value)} required /></label>
            {lines.length > 1 && (
              <button type="button" className="btn small red" onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove</button>
            )}
          </div>
        ))}
        <div className="row">
          <button type="button" className="btn gray" onClick={() => setLines([...lines, { sku: '', quantity: 1, unit_cost: '' }])}>+ Add line</button>
          <strong style={{ margin: '0 16px' }}>Total: {taka(total)}</strong>
          <button className="btn">Save purchase</button>
        </div>
      </form>

      <table>
        <thead><tr><th>#</th><th>Date</th><th>Items</th><th>Amount</th><th>Admin</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {purchases.map((p) => (
            <Fragment key={p.p_id}>
              <tr>
                <td>{p.p_id}</td>
                <td>{p.purchase_date}</td>
                <td>{p.item_count}</td>
                <td>{taka(p.amount)}</td>
                <td>{p.admin_name}</td>
                <td><span className={'badge ' + (p.status === 'received' ? 'green' : 'orange')}>{p.status}</span></td>
                <td>
                  <button className="btn small gray" onClick={() => view(p.p_id)}>View</button>{' '}
                  {p.status === 'ordered' && <button className="btn small" onClick={() => receive(p.p_id)}>Mark received</button>}
                </td>
              </tr>
              {details[p.p_id] && (
                <tr>
                  <td colSpan="7">
                    {details[p.p_id].map((it) => (
                      <div key={it.sku}>{it.sku} ({it.size}, {it.color}) — {it.quantity} × {taka(it.unit_cost)} = {taka(it.subtotal)}</div>
                    ))}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  )
}
