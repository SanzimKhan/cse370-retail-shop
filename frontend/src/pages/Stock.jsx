// Owner: Mahir  -  stock report: in stock = purchased - sold + returned
import { useEffect, useState } from 'react'
import { api } from '../api'

const LOW_STOCK = 5

export default function Stock() {
  const [rows, setRows] = useState([])

  useEffect(() => { api('/stock').then(setRows) }, [])

  return (
    <>
      <h1>Stock Report</h1>
      <p>In stock = Purchased − Sold + Returned. {LOW_STOCK} or fewer is shown as low.</p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>SKU</th><th>Size</th><th>Color</th>
              <th className="num">Purchased</th><th className="num">Sold</th>
              <th className="num">Returned</th><th className="num">In stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.sku}>
                <td>{r.sku}</td>
                <td>{r.size}</td>
                <td>{r.color}</td>
                <td className="num">{r.purchased}</td>
                <td className="num">{r.sold}</td>
                <td className="num">{r.returned}</td>
                <td className={r.in_stock <= LOW_STOCK ? 'num low' : 'num'}>
                  {r.in_stock}{r.in_stock <= LOW_STOCK && ' (low)'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
