import 'dotenv/config'
import { loadConfig } from '../config.js'
import { createDb } from './index.js'
import { migrate } from './migrate.js'

const config = loadConfig()
const db = createDb(config.databaseUrl, config.databaseSsl)

migrate(db, (message) => console.log(message))
  .then(() => {
    console.log('[migrate] banco atualizado')
  })
  .catch((error) => {
    console.error('[migrate] falhou', error)
    process.exitCode = 1
  })
  .finally(() => db.close())
