import 'dotenv/config'
import { buildApp } from './app.js'
import { loadConfig } from './config.js'
import { createDb } from './db/index.js'
import { migrate } from './db/migrate.js'
import { createAiClient } from './services/ai-client.js'
import { createStorage } from './services/storage.js'

async function main(): Promise<void> {
  const config = loadConfig()
  const db = createDb(config.databaseUrl, config.databaseSsl)

  if (config.runMigrations) {
    await migrate(db, (message) => console.log(message))
  }

  const app = buildApp({
    config,
    db,
    ai: createAiClient(config),
    storage: createStorage(config),
  })

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'encerrando serviço')
    await app.close().catch(() => undefined)
    await db.close().catch(() => undefined)
    process.exit(0)
  }

  process.once('SIGTERM', () => void shutdown('SIGTERM'))
  process.once('SIGINT', () => void shutdown('SIGINT'))

  await app.listen({ host: config.host, port: config.port })
  app.log.info(
    {
      env: config.nodeEnv,
      storage: config.supabase ? 'supabase' : 'local',
      ai: config.aiServiceUrl,
    },
    'InterviewAI API pronta',
  )
}

main().catch((error) => {
  console.error('Falha ao iniciar a API:', error)
  process.exit(1)
})
