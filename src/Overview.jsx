import { useState } from 'react'
import { PERIODS, RANGE_LABEL, buckets, keyFor, money, compact, niceMax } from './lib'

function Chart({ rows, cur, hover, setHover }) {
  const W = 480, H = 240, L = 40, R = 8, T = 10, B = 28
  const pw = W - L - R, ph = H - T - B
  const max = niceMax(Math.max(0, ...rows.map((r) => Math.max(r.inc, r.exp))))
  const slot = pw / rows.length
  const bw = Math.min(16, slot * 0.36)
  const y0 = T + ph
  const hy = (v) => (v / max) * ph
  const bar = (x, h) => {
    if (h <= 0) return ''
    const r = Math.min(3, h, bw / 2)
    return `M${x},${y0} V${y0 - h + r} Q${x},${y0 - h} ${x + r},${y0 - h} H${x + bw - r} Q${x + bw},${y0 - h} ${x + bw},${y0 - h + r} V${y0} Z`
  }
  const r = rows[hover]
  return (
    <div>
      <div className="row" style={{ marginBottom: 6 }}>
        <div className="legend">
          <span><i className="sw" style={{ background: 'var(--in)' }}></i>Income</span>
          <span><i className="sw" style={{ background: 'var(--out)' }}></i>Spent</span>
        </div>
      </div>
      <div className="readout num" aria-live="polite">
        {r && (
          <>
            {r.long}: <span className="in">{money(r.inc, cur)} in</span> ·{' '}
            <span className="out">{money(r.exp, cur)} out</span> · {money(r.inc - r.exp, cur)} net
          </>
        )}
      </div>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Income and spending by period">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={y0 - ph * f} y2={y0 - ph * f} stroke="var(--line)" strokeWidth="1" />
            <text x={L - 6} y={y0 - ph * f + 4} textAnchor="end">{compact(max * f)}</text>
          </g>
        ))}
        {rows.map((row, i) => {
          const cx = L + slot * (i + 0.5)
          return (
            <g key={row.key}>
              {i === hover && <rect x={L + slot * i} y={T} width={slot} height={ph} fill="var(--track)" opacity=".6" rx="4" />}
              <path d={bar(cx - bw - 1, hy(row.inc))} fill="var(--in)" />
              <path d={bar(cx + 1, hy(row.exp))} fill="var(--out)" />
              <text x={cx} y={H - 8} textAnchor="middle">{row.label}</text>
              <rect
                x={L + slot * i} y={T} width={slot} height={ph + B} fill="transparent"
                onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} onTouchStart={() => setHover(i)}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function Breakdown({ title, items, total, color, cur }) {
  const max = Math.max(1, ...items.map((i) => i.total))
  return (
    <div>
      <h3 style={{ marginBottom: 10 }}>{title}</h3>
      {items.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>Nothing recorded in this range.</p>
      ) : (
        <div className="bk">
          {items.map((i) => (
            <div className="bk-row" key={i.name}>
              <span className="nm" title={i.name}>{i.name}</span>
              <div className="track"><div className="fill" style={{ width: (i.total / max) * 100 + '%', background: color }}></div></div>
              <span className="num">{money(i.total, cur)} <span className="muted">{Math.round((i.total / total) * 100)}%</span></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Overview({ data }) {
  const [period, setPeriod] = useState('month')
  const [pageF, setPageF] = useState('all')
  const [hover, setHover] = useState(null)
  const cur = data.currency
  const bks = buckets(period, new Date())
  const idx = {}
  bks.forEach((b, i) => (idx[b.key] = i))
  const rows = bks.map((b) => ({ ...b, inc: 0, exp: 0 }))
  const catMap = {}
  data.cats.forEach((c) => (catMap[c.id] = c))
  const byCat = { income: {}, expense: {} }
  let count = 0
  data.tx.forEach((t) => {
    if (pageF !== 'all' && t.page_id !== pageF) return
    const i = idx[keyFor(period, t.tx_date)]
    const c = catMap[t.category_id]
    if (i == null || !c) return
    count++
    if (c.kind === 'income') rows[i].inc += t.amount
    else rows[i].exp += t.amount
    byCat[c.kind][c.name] = (byCat[c.kind][c.name] || 0) + t.amount
  })
  const inc = rows.reduce((s, r) => s + r.inc, 0)
  const exp = rows.reduce((s, r) => s + r.exp, 0)
  const list = (k) => Object.entries(byCat[k]).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)
  const h = hover == null ? rows.length - 1 : Math.min(hover, rows.length - 1)
  const rate = inc > 0 ? Math.round(((inc - exp) / inc) * 100) : null

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="seg" role="group" aria-label="Period">
          {Object.entries(PERIODS).map(([k, v]) => (
            <button key={k} className={period === k ? 'on' : ''} onClick={() => { setPeriod(k); setHover(null) }}>{v}</button>
          ))}
        </div>
        <div className="row">
          <label htmlFor="pf" className="muted">Page</label>
          <select id="pf" style={{ width: 'auto' }} value={pageF} onChange={(e) => setPageF(e.target.value)}>
            <option value="all">All pages</option>
            {data.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>
      <div className="tiles">
        <div className="tile"><div className="k">Received</div><div className="v in num">{money(inc, cur)}</div></div>
        <div className="tile"><div className="k">Spent and given</div><div className="v out num">{money(exp, cur)}</div></div>
        <div className="tile">
          <div className="k">Left over</div>
          <div className="v num">{money(inc - exp, cur)}</div>
          <div className="muted">{rate == null ? 'No income yet' : rate + '% of income kept'}</div>
        </div>
      </div>
      <div className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <h2>{RANGE_LABEL[period]}</h2>
          <span className="muted">{count} {count === 1 ? 'entry' : 'entries'}</span>
        </div>
        <Chart rows={rows} cur={cur} hover={h} setHover={setHover} />
        {count === 0 && <p className="muted" style={{ margin: '8px 0 0' }}>No entries in this range yet. Open a page and add your first one.</p>}
        <details style={{ marginTop: 12 }}>
          <summary>Show as table</summary>
          <div className="scroll" style={{ marginTop: 8 }}>
            <table className="num">
              <thead><tr><th>Period</th><th>Received</th><th>Spent</th><th>Net</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}><td>{r.long}</td><td>{money(r.inc, cur)}</td><td>{money(r.exp, cur)}</td><td>{money(r.inc - r.exp, cur)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <div className="panel two">
        <Breakdown title="Where money went" items={list('expense')} total={exp || 1} color="var(--out)" cur={cur} />
        <Breakdown title="Where money came from" items={list('income')} total={inc || 1} color="var(--in)" cur={cur} />
      </div>
    </div>
  )
}
