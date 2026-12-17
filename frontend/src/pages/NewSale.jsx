// Owner: Mafi  -  point of sale: build a cart, apply discount, take payment
import { useEffect, useState } from 'react'
import { api, taka } from '../api'

export default function NewSale() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([]) // [{ sku, size, color, price, quantity, stock }]
  const [sku, setSku] = useState('')
  const [discount, setDiscount] = useState(0)
  const [method, setMethod] = useState('cash')
  const [msg, setMsg] = useState({})

  const loadProducts = () => api('/products').then(setProducts)
  useEffect(() => { loadProducts() }, [])

  function addToCart() {
    const p = products.find((x) => x.sku === sku)
    if (!p) return
    const existing = cart.find((c) => c.sku === sku)
    if (existing) {
      setCart(cart.map((c) => (c.sku === sku ? { ...c, quantity: c.quantity + 1 } : c)))
    } else {
      setCart([...cart, { sku: p.sku, size: p.size, color: p.color, price: p.selling_price, quantity: 1, stock: p.quantity }])
    }
    setSku('')
  }

  function setQty(skuToChange, qty) {
    setCart(cart.map((c) => (c.sku === skuToChange ? { ...c, quantity: Number(qty) } : c)))
  }

  async function checkout() {
    try {
      const res = await api('/sales', 'POST', {
        items: cart.map((c) => ({ sku: c.sku, quantity: c.quantity })),
        discount,
        method,
      })
      setMsg({ ok: `Sale complete. Invoice #${res.invoice_no}, total ${taka(res.total)}` })
      setCart([])
      setDiscount(0)
      loadProducts() // stock numbers changed
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  const subtotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0)
  const total = subtotal - (Number(discount) || 0)

  return (
    <>
      <h1>New Sale</h1>
      {msg.error && <div className="error">{msg.error}</div>}
      {msg.ok && <div className="ok">{msg.ok}</div>}

      <div className="card row">
        <label>Product
          <select value={sku} onChange={(e) => setSku(e.target.value)} style={{ minWidth: 280 }}>
            <option value="">-- choose --</option>
            {products.filter((p) => p.quantity > 0).map((p) => (
              <option key={p.sku} value={p.sku}>{p.sku} ({p.size}, {p.color}) — {taka(p.selling_price)} — {p.quantity} left</option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={addToCart} disabled={!sku}>Add to cart</button>
      </div>

      <table>
        <thead><tr><th>SKU</th><th>Size / Color</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>
        <tbody>
          {cart.map((c) => (
            <tr key={c.sku}>
              <td>{c.sku}</td>
              <td>{c.size} / {c.color}</td>
              <td>{taka(c.price)}</td>
              <td><input type="number" min="1" max={c.stock} value={c.quantity} onChange={(e) => setQty(c.sku, e.target.value)} style={{ width: 70 }} /></td>
              <td>{taka(c.price * c.quantity)}</td>
              <td><button className="btn small red" onClick={() => setCart(cart.filter((x) => x.sku !== c.sku))}>Remove</button></td>
            </tr>
          ))}
          {cart.length === 0 && <tr><td colSpan="6">Cart is empty</td></tr>}
        </tbody>
      </table>

      <div className="card row" style={{ marginTop: 16 }}>
        <div>Subtotal: <strong>{taka(subtotal)}</strong></div>
        <label>Discount <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} style={{ width: 100 }} /></label>
        <label>Payment
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="bkash">bKash</option>
          </select>
        </label>
        <div style={{ fontSize: 18 }}>Total: <strong>{taka(total)}</strong></div>
        <button className="btn" onClick={checkout} disabled={cart.length === 0}>Complete sale</button>
      </div>
    </>
  )
}
