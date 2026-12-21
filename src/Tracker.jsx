import { useEffect, useMemo, useState } from 'react'
import { supabase, run, fetchAll } from './supabase'
import { CURRENCIES } from './lib'
import Overview from './Overview.jsx'
import Ledger from './Ledger.jsx'
import Goals from './Goals.jsx'

const normTx = (t) => ({ ...t, amount: Number(t.amount) })
const normGoal = (g) => ({ ...g, target: Number(g.target), saved: Number(g.saved) })

export default function Tracker({ session }) {
  const uid = session.user.id
  const [data, setData] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const [view, setView] = useState('overview')
  const [adding, setAdding] = useState(false)
  const [pn, setPn] = useState('')
  const [pErr, setPErr] = useState('')

  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        const [profile, pages, cats, tx, goals] = await Promise.all([
          run(supabase.from('profiles').select('*').maybeSingle()),
          fetchAll('pages', 'created_at'),
          fetchAll('categories', 'created_at'),
          fetchAll('transactions', 'tx_date', false),
          fetchAll('goals', 'created_at'),
        ])
        if (live)
          setData({
            username: profile?.username || session.user.email.split('@')[0],
            currency: profile?.currency || 'GH₵',
            pages, cats, tx: tx.map(normTx), goals: goals.map(normGoal),
          })
      } catch (e) {
        if (live) setLoadErr(e.message)
      }
    })()
    return () => { live = false }
  }, [uid])

  const api = useMemo(
    () => ({
      async addTx(row) {
        const r = await run(supabase.from('transactions').insert(row).select().single())
        setData((d) => ({ ...d, tx: [normTx(r), ...d.tx] }))
      },
      async deleteTx(id) {
        await run(supabase.from('transactions').delete().eq('id', id))
        setData((d) => ({ ...d, tx: d.tx.filter((t) => t.id !== id) }))
      },
      async addCategory(name, kind) {
        const r = await run(supabase.from('categories').insert({ name, kind }).select().single())
        setData((d) => ({ ...d, cats: [...d.cats, r] }))
        return r
      },
      async addPage(name) {
        const r = await run(supabase.from('pages').insert({ name }).select().single())
        setData((d) => ({ ...d, pages: [...d.pages, r] }))
        return r
      },
      async deletePage(id) {
        await run(supabase.from('pages').delete().eq('id', id))
        setData((d) => ({ ...d, pages: d.pages.filter((p) => p.id !== id), tx: d.tx.filter((t) => t.page_id !== id) }))
      },
      async addGoal(row) {
        const r = await run(supabase.from('goals').insert(row).select().single())
        setData((d) => ({ ...d, goals: [...d.goals, normGoal(r)] }))
      },
      async addFunds(goal, amount) {
        const saved = Math.round((goal.saved + amount) * 100) / 100
        await run(supabase.from('goals').update({ saved }).eq('id', goal.id))
        setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === goal.id ? { ...g, saved } : g)) }))
      },
      async deleteGoal(id) {
        await run(supabase.from('goals').delete().eq('id', id))
        setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }))
      },
      async setCurrency(currency) {
        setData((d) => ({ ...d, currency }))
        await run(supabase.from('profiles').update({ currency }).eq('user_id', uid))
      },
    }),
    [uid]
  )

  async function addPage(e) {
    e.preventDefault()
    const n = pn.trim()
    if (!n) return setPErr('Type a page name.')
    try {
      const p = await api.addPage(n)
      setPn(''); setPErr(''); setAdding(false); setView(p.id)
    } catch (e2) {
      setPErr(e2.message)
    }
  }

  if (loadErr)
    return (
      <div className="wrap">
        <p className="err" role="alert">Could not load your data: {loadErr}</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </div>
    )
  if (!data) return <div className="wrap"><p className="muted">Loading your records…</p></div>

  const page = data.pages.find((p) => p.id === view)

  return (
    <div className="wrap">
      <div className="top">
        <div className="brand">Kel<span>Finance</span> Tracker</div>
        <div className="who">
          <span className="muted">{data.username}</span>
          <select aria-label="Currency" value={data.currency} onChange={(e) => api.setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="btn small" onClick={() => supabase.auth.signOut()}>Log out</button>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button className={'tab' + (view === 'overview' ? ' on' : '')} onClick={() => setView('overview')}>Overview</button>
        {data.pages.map((p) => (
          <button key={p.id} className={'tab' + (view === p.id ? ' on' : '')} onClick={() => setView(p.id)}>{p.name}</button>
        ))}
        <button className={'tab' + (view === 'goals' ? ' on' : '')} onClick={() => setView('goals')}>Goals</button>
        <button className="tab add" onClick={() => setAdding(!adding)}>+ New page</button>
      </div>
      {adding && (
        <form className="panel row" style={{ marginBottom: 18, alignItems: 'flex-end' }} onSubmit={addPage}>
          <div className="field" style={{ flex: '1 1 200px' }}>
            <label htmlFor="pn">New page name</label>
            <input id="pn" autoFocus placeholder="e.g. Business, Church projects, School fees" value={pn} onChange={(e) => setPn(e.target.value)} />
          </div>
          <button className="btn primary">Create page</button>
          {pErr && <p className="err" role="alert" style={{ flexBasis: '100%' }}>{pErr}</p>}
        </form>
      )}
      {view === 'overview' && <Overview data={data} />}
      {view === 'goals' && <Goals data={data} api={api} />}
      {page && <Ledger key={page.id} page={page} data={data} api={api} onDeletePage={() => setView('overview')} />}
    </div>
  )
}
