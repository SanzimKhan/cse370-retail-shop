export async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  let data
  try {
    data = await res.json()
  } catch {
    throw new Error('Backend is not running. Start MySQL in XAMPP, then run "npm run backend".')
  }
  if (!res.ok) throw new Error(data.error || 'Something went wrong')
  return data
}

export const taka = (n) => '৳ ' + Number(n).toFixed(2)

export function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
