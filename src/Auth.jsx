import { useState } from 'react'
import { supabase } from './supabase'

const CONFIRM_HELP =
  'Account created. Log in with your email and password.'

export default function Auth() {
  const [mode, setMode] = useState('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setErr('')
    const u = name.trim().toLowerCase()
    const emailValue = email.trim().toLowerCase()
    if (mode === 'signup') {
      if (u.length < 3) return setErr('Username needs at least 3 characters.')
      if (!/^[a-z0-9][a-z0-9_.-]*$/.test(u))
        return setErr('Start with a letter or number, then use letters, numbers, dots, dashes or underscores.')
    }
    if (!/^\S+@\S+\.\S+$/.test(emailValue)) return setErr('Enter a valid email address.')
    if (mode === 'signup') {
      if (pw.length < 6) return setErr('Password needs at least 6 characters.')
      if (pw !== pw2) return setErr('The two passwords do not match.')
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: emailValue,
          password: pw,
          options: { data: { username: u } },
        })
        if (error) {
          if (/registered|exists/i.test(error.message)) setErr('That account already exists. Log in instead.')
          else if (/rate limit|over_email_send/i.test(error.message)) setErr('Account creation is temporarily limited. Please wait a few minutes and try again.')
          else setErr(error.message)
        } else if (!data.session) setErr(CONFIRM_HELP)
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: emailValue, password: pw })
        if (error) {
          if (/not confirmed/i.test(error.message)) setErr(CONFIRM_HELP)
          else if (/invalid/i.test(error.message)) setErr('Username or password is wrong.')
          else setErr(error.message)
        }
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth wrap">
      <div className="hero" style={{ marginBottom: 6 }}>
        Kel<span style={{ color: 'var(--accent)' }}>Finance</span>
      </div>
      <p className="muted" style={{ margin: '0 0 18px' }}>
        Know where your money came from and where it went.
      </p>
      <form className="panel" onSubmit={submit}>
        <div className="seg" style={{ alignSelf: 'flex-start' }}>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setErr('') }}>
            Create account
          </button>
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setErr('') }}>
            Log in
          </button>
        </div>
        {mode === 'signup' && (
          <div className="field">
            <label htmlFor="u">Username</label>
            <input id="u" autoComplete="username" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="p">Password</label>
          <input
            id="p"
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </div>
        {mode === 'signup' && (
          <div className="field">
            <label htmlFor="p2">Confirm password</label>
            <input id="p2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </div>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>
          {mode === 'signup' ? 'Create account' : 'Log in'}
        </button>
        <p className="muted" style={{ margin: 0, fontSize: 12 }}>
          Your records are saved to your account and available on any device you log in from.
        </p>
      </form>
    </div>
  )
}
