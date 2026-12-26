// Owner: Mahir  -  product variants: search, add, edit price, delete
import { useEffect, useState } from 'react'
import { api, taka } from '../api'

const EMPTY = { sku: '', size: '', color: '', selling_price: '' }

export default function Products({ user }) {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null) // sku being edited, or null
  const [msg, setMsg] = useState({})
  const isAdmin = user.role === 'Admin'

  const load = () => api('/products?q=' + encodeURIComponent(search)).then(setProducts)
  useEffect(() => { load() }, [search])

  async function save(e) {
    e.preventDefault()
    try {
      if (editing) await api('/products/' + encodeURIComponent(editing), 'PUT', form)
      else await api('/products', 'POST', form)
      setMsg({ ok: editing ? 'Product updated' : 'Product added' })
      setForm(EMPTY)
      setEditing(null)
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function remove(sku) {
    if (!confirm('Delete ' + sku + '?')) return
    try {
      await api('/products/' + encodeURIComponent(sku), 'DELETE')
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  function startEdit(p) {
    setEditing(p.sku)
    setForm({ sku: p.sku, size: p.size, color: p.color, selling_price: p.selling_price })
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <>
      <h1>Products</h1>
      {msg.error && <div className="error">{msg.error}</div>}
      {msg.ok && <div className="ok">{msg.ok}</div>}

      {isAdmin && (
        <form className="card row" onSubmit={save}>
          <label>SKU <input value={form.sku} onChange={set('sku')} disabled={!!editing} required /></label>
          <label>Size <input value={form.size} onChange={set('size')} required /></label>
          <label>Color <input value={form.color} onChange={set('color')} required /></label>
          <label>Selling price <input type="number" step="0.01" value={form.selling_price} onChange={set('selling_price')} required /></label>
          <button className="btn">{editing ? 'Save changes' : 'Add product'}</button>
          {editing && <button type="button" className="btn gray" onClick={() => { setEditing(null); setForm(EMPTY) }}>Cancel</button>}
        </form>
      )}

      <input placeholder="Search SKU, size or color..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 12, width: 300 }} />

      <table>
        <thead><tr><th>SKU</th><th>Size</th><th>Color</th><th>In stock</th><th>Price</th>{isAdmin && <th></th>}</tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.sku} className={p.low_stock ? 'low' : ''}>
              <td>{p.sku}</td>
              <td>{p.size}</td>
              <td>{p.color}</td>
              <td>{p.quantity} {p.low_stock ? <span className="badge orange">low</span> : null}</td>
              <td>{taka(p.selling_price)}</td>
              {isAdmin && (
                <td>
                  <button className="btn small gray" onClick={() => startEdit(p)}>Edit</button>{' '}
                  <button className="btn small red" onClick={() => remove(p.sku)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
