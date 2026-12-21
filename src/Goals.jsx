import { useState } from 'react'
import { parseD, fmtDate, money } from './lib'

function GoalCard({ g, cur, api }) {
  const [add, setAdd] = useState('')
  const [conf, setConf] = useState(false)
  const [err, setErr] = useState('')
  const pct = Math.min(100, g.target > 0 ? (g.saved / g.target) * 100 : 0)
  const days = g.deadline ? Math.ceil((parseD(g.deadline) - new Date()) / 864e5) : null

  async function addFunds() {
    const a = parseFloat(add)
    if (!(a > 0)) return
    try {
      await api.addFunds(g, a)
      setAdd('')
      setErr('')
    } catch (e) {
      setErr(e.message)
    }
  }
  async function remove() {
    if (!conf) return setConf(true)
    try {
      await api.deleteGoal(g.id)
    } catch (e) {
      setErr(e.message)
    }
  }

  return (
    <div className="goal">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>{g.name}</h3>
        <span className={'num ' + (pct >= 100 ? 'in' : '')} style={{ fontWeight: 600 }}>{Math.round(pct)}%</span>
      </div>
      {g.note && <div className="muted">{g.note}</div>}
      <div className="track"><div className="fill" style={{ width: pct + '%', background: 'var(--in)' }}></div></div>
      <div className="num">{money(g.saved, cur)} <span className="muted">of {money(g.target, cur)}</span></div>
      {g.deadline && (
        <div className="muted">
          Due {fmtDate(g.deadline)}
          {days != null && pct < 100 ? (days >= 0 ? ' · ' + days + ' days left' : ' · overdue') : ''}
        </div>
      )}
      <div className="row">
        <input
          aria-label={'Add to ' + g.name}
          style={{ flex: '1 1 100px', width: 'auto' }}
          type="number" min="0" step="0.01" placeholder="Add amount"
          value={add} onChange={(e) => setAdd(e.target.value)}
        />
        <button className="btn small" onClick={addFunds}>Add</button>
        <button className="btn small danger" onClick={remove}>{conf ? 'Confirm delete' : 'Delete'}</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}

export default function Goals({ data, api }) {
  const cur = data.currency
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [saved, setSaved] = useState('')
  const [deadline, setDeadline] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault()
    const t = parseFloat(target)
    const s = parseFloat(saved || '0')
    if (!name.trim()) return setErr('Give the goal a name.')
    if (!(t > 0)) return setErr('Enter a target amount greater than zero.')
    try {
      await api.addGoal({ name: name.trim(), target: t, saved: s > 0 ? s : 0, deadline: deadline || null, note: note.trim() })
      setName(''); setTarget(''); setSaved(''); setDeadline(''); setNote(''); setErr('')
    } catch (e2) {
      setErr(e2.message)
    }
  }

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={submit} style={{ gap: 14 }}>
        <h2>Set a goal</h2>
        <div className="grid">
          <div className="field"><label htmlFor="gn">Goal</label><input id="gn" placeholder="e.g. Laptop, Rent, Emergency fund" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="gt">Target ({cur})</label><input id="gt" type="number" min="0" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
          <div className="field"><label htmlFor="gs">Saved so far</label><input id="gs" type="number" min="0" step="0.01" value={saved} onChange={(e) => setSaved(e.target.value)} /></div>
          <div className="field"><label htmlFor="gd">Due date (optional)</label><input id="gd" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
        </div>
        <div className="field"><label htmlFor="gnote">What is the money for?</label><input id="gnote" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <div><button className="btn primary">Save goal</button></div>
      </form>
      {data.goals.length === 0 ? (
        <div className="panel empty">No goals yet. Set one above and add to it as you save.</div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          {data.goals.map((g) => <GoalCard key={g.id} g={g} cur={cur} api={api} />)}
        </div>
      )}
    </div>
  )
}
