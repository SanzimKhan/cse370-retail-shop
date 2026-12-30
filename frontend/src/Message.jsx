export default function Message({ msg }) {
  if (msg.error) return <div className="message error">{msg.error}</div>
  if (msg.ok) return <div className="message ok">{msg.ok}</div>
  return null
}
