import { useState } from 'react'
import { ymd, fmtDate, money } from './lib'

export default function Ledger({ page, data, api, onDeletePage }) {
  const cur = data.currency
  const [cat, setCat] = useState(() => (data.cats.find((c) => c.name === 'Money spent') || data.cats[0] || {}).id || '')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(ymd(new Date()))
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [newCat, setNewCat] = useState(false)
  const [ncName, setNcName] = useState('')
  const [ncKind, setNcKind] = useState('expense')
  const [confirmId, setConfirmId] = useState(null)
  const [confirmPage, setConfirmPage] = useState(false)

  const catMap = {}
  data.cats.forEach((c) => (catMap[c.id] = c))
  const txs = data.tx
    .filter((t) => t.page_id === page.id)
    .sort((a, b) => b.tx_date.localeCompare(a.tx_date) || b.created_at.localeCompare(a.created_at))
  let inc = 0, exp = 0
  txs.forEach((t) => {
    const c = catMap[t.category_id]
    if (!c) return
    if (c.kind === 'income') inc += t.amount
    else exp += t.amount
  })

  async function guard(fn) {
    setBusy(true)
    try {
      await fn()
      setErr('')
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }

  const addCat = () =>
    guard(async () => {
      const n = ncName.trim()
      if (!n) throw new Error('Type a name for the new category.')
      const created = await api.addCategory(n, ncKind)
      setCat(created.id)
      setNcName('')
      setNewCat(false)
    })

  const add = (e) => {
    e.preventDefault()
    guard(async () => {
      const a = parseFloat(amount)
      if (!(a > 0)) throw new Error('Enter an amount greater than zero.')
      if (!date) throw new Error('Pick a date.')
      if (!cat) throw new Error('Choose a category.')
      await api.addTx({ page_id: page.id, category_id: cat, amount: Math.round(a * 100) / 100, tx_date: date, note: note.trim() })
      setAmount('')
      setNote('')
    })
  }

  const inCats = data.cats.filter((c) => c.kind === 'income')
  const outCats = data.cats.filter((c) => c.kind === 'expense')

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={add} style={{ gap: 14 }}>
        <h2>Add an entry to {page.name}</h2>
        <div className="grid">
          <div className="field">
            <label htmlFor="cat">Category</label>
            <select id="cat" value={cat} onChange={(e) => setCat(e.target.value)}>
              <optgroup label="Money in">{inCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
              <optgroup label="Money out">{outCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor="amt">Amount ({cur})</label>
            <input id="amt" type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="dt">Date</label>
            <input id="dt" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="note">What was it for?</label>
          <input id="note" placeholder="e.g. Transport to work, Sunday offering, November salary" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {newCat && (
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <div className="field" style={{ flex: '1 1 160px' }}>
              <label htmlFor="ncn">New category name</label>
              <input id="ncn" value={ncName} onChange={(e) => setNcName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="nck">Type</label>
              <select id="nck" value={ncKind} onChange={(e) => setNcKind(e.target.value)}>
                <option value="expense">Money out</option>
                <option value="income">Money in</option>
              </select>
            </div>
            <button type="button" className="btn" onClick={addCat} disabled={busy}>Save category</button>
          </div>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row">
          <button className="btn primary" disabled={busy}>Add entry</button>
          <button type="button" className="btn" onClick={() => setNewCat(!newCat)}>{newCat ? 'Cancel new category' : 'New category'}</button>
        </div>
      </form>

      <div className="tiles">
        <div className="tile"><div className="k">Received</div><div className="v in num">{money(inc, cur)}</div></div>
        <div className="tile"><div className="k">Spent and given</div><div className="v out num">{money(exp, cur)}</div></div>
        <div className="tile"><div className="k">Balance</div><div className="v num">{money(inc - exp, cur)}</div></div>
      </div>

      <div className="panel">
        <h2 style={{ marginBottom: 6 }}>Entries</h2>
        {txs.length === 0 ? (
          <div className="empty">Nothing here yet. Add your first entry above.</div>
        ) : (
          txs.map((t) => {
            const c = catMap[t.category_id] || { name: 'Deleted', kind: 'expense' }
            const isIn = c.kind === 'income'
            return (
              <div className="tx" key={t.id}>
                <div>
                  <span className={'chip ' + (isIn ? 'in' : 'out')}>{c.name}</span>
                  <span className="muted">{fmtDate(t.tx_date)}</span>
                </div>
                <div className={'num ' + (isIn ? 'in' : 'out')} style={{ fontWeight: 600 }}>
                  {isIn ? '+' : '−'}{money(t.amount, cur)}
                </div>
                <button
                  className={'btn small' + (confirmId === t.id ? ' danger' : '')}
                  onClick={() => {
                    if (confirmId === t.id) {
                      setConfirmId(null)
                      guard(() => api.deleteTx(t.id))
                    } else setConfirmId(t.id)
                  }}
                >
                  {confirmId === t.id ? 'Confirm' : 'Delete'}
                </button>
                <div className="d">{t.note || <span className="muted">No description</span>}</div>
              </div>
            )
          })
        )}
      </div>

      {!page.is_main && (
        <div>
          <button
            className="btn danger"
            onClick={() => {
              if (confirmPage) guard(async () => { await api.deletePage(page.id); onDeletePage() })
              else setConfirmPage(true)
            }}
          >
            {confirmPage ? `Press again to delete "${page.name}" and its entries` : 'Delete this page and its entries'}
          </button>
        </div>
      )}
    </div>
  )
}
