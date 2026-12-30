// Owner: Sanzim
import { useState } from 'react'
import { api } from '../api'
import Message from '../Message'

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
    <form className="box login" onSubmit={submit}>
      <h1>Retail Shop Login</h1>
      <Message msg={{ error }} />
      <label>Username <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus /></label>
      <label>Password <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button className="btn">Log in</button>
    </form>
  )
}
