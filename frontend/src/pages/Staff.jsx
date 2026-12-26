// Owner: Sanzim  -  admin adds staff (Admin or Cashier) and can deactivate them
import { useEffect, useState } from 'react'
import { api } from '../api'

const EMPTY = { username: '', full_name: '', password: '', role: 'Cashier' }

export default function Staff({ user }) {
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [msg, setMsg] = useState({})

  const load = () => api('/staff').then(setStaff)
  useEffect(() => { load() }, [])

  async function add(e) {
    e.preventDefault()
    try {
      await api('/staff', 'POST', form)
      setForm(EMPTY)
      setMsg({ ok: 'Staff added' })
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  async function toggle(id) {
    try {
      await api(`/staff/${id}/status`, 'PUT')
      load()
    } catch (err) {
      setMsg({ error: err.message })
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <>
      <h1>Staff</h1>
      {msg.error && <div className="error">{msg.error}</div>}
      {msg.ok && <div className="ok">{msg.ok}</div>}

      <form className="card row" onSubmit={add}>
        <label>Username <input value={form.username} onChange={set('username')} required /></label>
        <label>Full name <input value={form.full_name} onChange={set('full_name')} required /></label>
        <label>Password <input type="password" value={form.password} onChange={set('password')} required /></label>
        <label>Role
          <select value={form.role} onChange={set('role')}>
            <option>Cashier</option>
            <option>Admin</option>
          </select>
        </label>
        <button className="btn">Add staff</button>
      </form>

      <table>
        <thead><tr><th>ID</th><th>Username</th><th>Name</th><th>Role</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s.staff_id}>
              <td>{s.staff_id}</td>
              <td>{s.username}</td>
              <td>{s.full_name}</td>
              <td>{s.role_name}</td>
              <td><span className={'badge ' + (s.status === 'active' ? 'green' : 'red')}>{s.status}</span></td>
              <td>
                {s.staff_id !== user.staff_id && (
                  <button className="btn small gray" onClick={() => toggle(s.staff_id)}>
                    {s.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
