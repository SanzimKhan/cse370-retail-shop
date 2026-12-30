import { useEffect, useState } from 'react'
import { api } from './api'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Purchases from './pages/Purchases'
import Stock from './pages/Stock'
import NewSale from './pages/NewSale'
import Sales from './pages/Sales'
import Returns from './pages/Returns'
import Expenses from './pages/Expenses'
import Staff from './pages/Staff'

// Menu: which page, its label, and whether only admins can see it
const PAGES = [
  { key: 'newsale', label: 'New Sale', component: NewSale },
  { key: 'sales', label: 'Sales History', component: Sales },
  { key: 'returns', label: 'Returns', component: Returns },
  { key: 'products', label: 'Products', component: Products },
  { key: 'purchases', label: 'Purchases', component: Purchases, adminOnly: true },
  { key: 'stock', label: 'Stock Report', component: Stock },
  { key: 'expenses', label: 'Expenses', component: Expenses },
  { key: 'dashboard', label: 'Dashboard', component: Dashboard, adminOnly: true },
  { key: 'staff', label: 'Staff', component: Staff, adminOnly: true },
]

export default function App() {
  const [user, setUser] = useState(null)      // logged-in staff, or null
  const [checking, setChecking] = useState(true)
  const [page, setPage] = useState('newsale')

  // On first load, ask the backend if we are already logged in
  useEffect(() => {
    api('/me').then(setUser).catch(() => {}).finally(() => setChecking(false))
  }, [])

  async function logout() {
    await api('/logout', 'POST')
    setUser(null)
    setPage('newsale')
  }

  if (checking) return null
  if (!user) return <Login onLogin={setUser} />

  const visible = PAGES.filter((p) => !p.adminOnly || user.role === 'Admin')
  const Current = (visible.find((p) => p.key === page) || visible[0]).component

  return (
    <>
      <header className="topbar">
        <b>Retail Shop</b>
        <span>
          {user.full_name} ({user.role})
          <button onClick={logout}>Log out</button>
        </span>
      </header>
      <nav className="menu">
        {visible.map((p) => (
          <button key={p.key} className={p.key === page ? 'active' : ''} onClick={() => setPage(p.key)}>
            {p.label}
          </button>
        ))}
      </nav>
      <main>
        <Current user={user} />
      </main>
    </>
  )
}
