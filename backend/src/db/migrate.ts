import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { Db } from './index.js'

const MIGRATIONS_LOCK_ID = 724_001

async function migrationsDir(): Promise<string> {
  return fileURLToPath(new URL('./migrations', import.meta.url))
}

/**
 * Executa as migrations .sql em ordem alfabética, uma transação por arquivo.
 * Usa advisory lock para evitar concorrência entre instâncias no deploy.
 */
export async function migrate(db: Db, log: (message: string) => void = () => undefined): Promise<void> {
  await db.query(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `)

  await db.query('select pg_advisory_lock($1)', [MIGRATIONS_LOCK_ID])
  try {
    const dir = await migrationsDir()
    const files = (await readdir(dir)).filter((file) => file.endsWith('.sql')).sort()
    const { rows } = await db.query<{ name: string }>('select name from schema_migrations')
    const applied = new Set(rows.map((row) => row.name))

    for (const file of files) {
      if (applied.has(file)) continue
      const sql = await readFile(new URL(`./migrations/${file}`, import.meta.url), 'utf8')
      log(`[migrate] aplicando ${file}`)
      await db.tx(async (client) => {
        await client.query(sql)
        await client.query('insert into schema_migrations (name) values ($1)', [file])
      })
    }
  } finally {
    await db.query('select pg_advisory_unlock($1)', [MIGRATIONS_LOCK_ID]).catch(() => undefined)
  }
}
