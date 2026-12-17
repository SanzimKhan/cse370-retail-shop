// One small helper every page uses to talk to the Flask backend.
// Example:  const products = await api('/products')
//           await api('/sales', 'POST', { items: [...] })
export async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Something went wrong')
  return data
}

export const taka = (n) => '৳ ' + Number(n).toFixed(2)

// Today's date as 'YYYY-MM-DD' in the computer's own timezone
export function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
