import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_KEY
)

// Supabase Auth needs an email, so a username becomes username@kelfinance.app.
// No email is ever sent to this address.
export const emailFor = (username) => `${username}@kelfinance.app`

export async function run(query) {
  const { data, error } = await query
  if (error) {
    const e = new Error(error.code === '23505' ? 'That name already exists.' : error.message)
    e.code = error.code
    throw e
  }
  return data
}

// PostgREST returns at most 1000 rows per request, so read in pages.
export async function fetchAll(table, orderCol, ascending = true) {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const batch = await run(
      supabase.from(table).select('*').order(orderCol, { ascending }).range(from, from + 999)
    )
    rows.push(...batch)
    if (batch.length < 1000) break
  }
  return rows
}
