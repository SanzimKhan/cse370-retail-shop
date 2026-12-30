// Green or red message box shown at the top of every page.
// msg is { ok: 'text' } or { error: 'text' }
export default function Message({ msg }) {
  if (msg.error) return <div className="message error">{msg.error}</div>
  if (msg.ok) return <div className="message ok">{msg.ok}</div>
  return null
}
