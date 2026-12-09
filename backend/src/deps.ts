import type { AppConfig } from './config.js'
import type { Db } from './db/index.js'
import type { AiClient } from './services/ai-client.js'
import type { Storage } from './services/storage.js'

export interface AppDeps {
  config: AppConfig
  db: Db
  ai: AiClient
  storage: Storage
}
