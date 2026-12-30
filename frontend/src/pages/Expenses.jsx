// Owner: Sanzim  -  record shop expenses, filter by month, totals per category
import { useEffect, useState } from 'react'
import { api, taka, todayStr as today } from '../api'
import Message from '../Message'

export default function Expenses({ user }) {
  const [month, setMonth] = useState(today().slice(0, 7)) // 'YYYY-MM'
  const [data, setData] = useState({ expenses: [], by_category: [] })
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ amount: '', expense_date: today(), description: '', cat_id: '' })
  const [newCat, setNewCat] = useState('')
  const [msg, setMsg] = useState({})

  const load = () => api('/expenses?month=' + month).then(setData)
  const loadCats = () => api('/expense-categories').then(setCategories)
  useEffect(() => { loadCats() }, [])
  useEffect(() => { load() }, [month])

  async function add(e) {
    e.preventDefault()
    try {
      await api('/expenses', 'POST', form)
      setForm({ ...form, amount: '', description: '' })
      setMsg({ ok: 'Expense saved' })
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function remove(id) {
    if (!confirm('Delete this expense?')) return
    try {
      await api('/expenses/' + id, 'DELETE')
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function addCategory(e) {
    e.preventDefault()
    try {
      await api('/expense-categories', 'POST', { name: newCat })
      setNewCat('')
      loadCats()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  const total = data.expenses.reduce((sum, x) => sum + x.amount, 0)
  const isAdmin = user.role === 'Admin'

  return (
    <>
      <h1>Expenses</h1>
      <Message msg={msg} />

      <form className="box row" onSubmit={add}>
        <label>Amount <input type="number" step="0.01" value={form.amount} onChange={set('amount')} required /></label>
        <label>Date <input type="date" value={form.expense_date} onChange={set('expense_date')} required /></label>
        <label>Category
          <select value={form.cat_id} onChange={set('cat_id')} required>
            <option value="">-- choose --</option>
            {categories.map((c) => <option key={c.cat_id} value={c.cat_id}>{c.name}</option>)}
          </select>
        </label>
        <label>Description <input value={form.description} onChange={set('description')} /></label>
        <button className="btn">Add expense</button>
      </form>

      {isAdmin && (
        <form className="box row" onSubmit={addCategory}>
          <label>New category <input value={newCat} onChange={(e) => setNewCat(e.target.value)} required /></label>
          <button className="btn plain">Add category</button>
        </form>
      )}

      <div className="row">
        <label>Month <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
        <strong>Total: {taka(total)}</strong>
      </div>

      <table className="report">
        <thead><tr><th>Category</th><th className="num">Total this month</th></tr></thead>
        <tbody>
          {data.by_category.map((c) => (
            <tr key={c.category}><td>{c.category}</td><td className="num">{taka(c.total)}</td></tr>
          ))}
          {data.by_category.length === 0 && <tr><td colSpan="2" className="empty">No expenses</td></tr>}
        </tbody>
      </table>
      <br />

      <div className="scroll"><table>
        <thead><tr><th>Date</th><th>Category</th><th>Description</th><th className="num">Amount</th><th>By</th><th></th></tr></thead>
        <tbody>
          {data.expenses.map((x) => (
            <tr key={x.expense_id}>
              <td>{x.expense_date}</td>
              <td>{x.category}</td>
              <td>{x.description}</td>
              <td className="num">{taka(x.amount)}</td>
              <td>{x.staff_name}</td>
              <td>{isAdmin && <button className="btn small danger" onClick={() => remove(x.expense_id)}>Delete</button>}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  )
}
