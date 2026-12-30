// Owner: Mafi  -  point of sale: build a cart, apply discount, take payment
import { useEffect, useState } from 'react'
import { api, taka } from '../api'
import Message from '../Message'

export default function NewSale() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([]) // [{ sku, size, color, price, quantity, stock }]
  const [sku, setSku] = useState('')
  const [discount, setDiscount] = useState(0)
  const [method, setMethod] = useState('cash')
  const [msg, setMsg] = useState({})

  const loadProducts = () => api('/products').then(setProducts)
  useEffect(() => { loadProducts() }, [])

  // The cart lives only in React state. No SQL runs until "Complete sale".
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
      <Message msg={msg} />

      <div className="sale">
        <div className="cart">
          <div className="row">
            <label>Product
              <select value={sku} onChange={(e) => setSku(e.target.value)}>
                <option value="">-- choose --</option>
                {products.filter((p) => p.quantity > 0).map((p) => (
                  <option key={p.sku} value={p.sku}>{p.sku} ({p.size}, {p.color}) - {taka(p.selling_price)} - {p.quantity} left</option>
                ))}
              </select>
            </label>
            <button className="btn" onClick={addToCart} disabled={!sku}>Add to cart</button>
          </div>

          <div className="scroll">
            <table>
              <thead>
                <tr><th>SKU</th><th>Size / Color</th><th className="num">Price</th><th>Qty</th><th className="num">Subtotal</th><th></th></tr>
              </thead>
              <tbody>
                {cart.map((c) => (
                  <tr key={c.sku}>
                    <td>{c.sku}</td>
                    <td>{c.size} / {c.color}</td>
                    <td className="num">{taka(c.price)}</td>
                    <td><input className="short" type="number" min="1" max={c.stock} aria-label={'Quantity of ' + c.sku} value={c.quantity} onChange={(e) => setQty(c.sku, e.target.value)} /></td>
                    <td className="num">{taka(c.price * c.quantity)}</td>
                    <td><button className="btn small danger" onClick={() => setCart(cart.filter((x) => x.sku !== c.sku))}>Remove</button></td>
                  </tr>
                ))}
                {cart.length === 0 && <tr><td colSpan="6" className="empty">Cart is empty</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="box bill">
          <h2>Bill</h2>
          <p><span>Subtotal</span> <span>{taka(subtotal)}</span></p>
          <label>Discount (৳)
            <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </label>
          <label>Payment method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="bkash">bKash</option>
            </select>
          </label>
          <p className="total"><span>Total</span> <span>{taka(total)}</span></p>
          <button className="btn" onClick={checkout} disabled={cart.length === 0}>Complete sale</button>
        </div>
      </div>
    </>
  )
}
