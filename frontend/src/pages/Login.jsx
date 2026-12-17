// Owner: Sanzim
import { useState } from 'react'
import { api } from '../api'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    try {
      const user = await api('/login', 'POST', { username, password })
      onLogin(user)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="card login" onSubmit={submit}>
      <h1>Retail Shop Login</h1>
      {error && <div className="error">{error}</div>}
      <label>Username <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus /></label>
      <br />
      <label>Password <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <br />
      <button className="btn" style={{ width: '100%' }}>Log in</button>
    </form>
  )
}
