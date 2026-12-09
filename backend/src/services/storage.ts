import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppConfig } from '../config.js'

export interface Storage {
  put(key: string, data: Buffer, contentType: string): Promise<void>
  remove(key: string): Promise<void>
  read(key: string): Promise<Buffer>
  signedUrl(key: string, expiresIn?: number): Promise<string | null>
}

class SupabaseStorage implements Storage {
  private readonly client: SupabaseClient
  private readonly bucket: string
  private bucketChecked = false

  constructor(url: string, serviceRoleKey: string, bucket: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    this.bucket = bucket
  }

  private async ensureBucket(): Promise<void> {
    if (this.bucketChecked) return
    this.bucketChecked = true
    try {
      const { data } = await this.client.storage.getBucket(this.bucket)
      if (!data) {
        await this.client.storage.createBucket(this.bucket, { public: false })
      }
    } catch (error) {
      console.warn('[storage] não foi possível verificar/criar o bucket do Supabase', error)
    }
  }

  async put(key: string, data: Buffer, contentType: string): Promise<void> {
    await this.ensureBucket()
    const { error } = await this.client.storage.from(this.bucket).upload(key, data, {
      contentType,
      upsert: true,
    })
    if (error) throw new Error(`Falha ao enviar arquivo para o Supabase: ${error.message}`)
  }

  async remove(key: string): Promise<void> {
    const { error } = await this.client.storage.from(this.bucket).remove([key])
    if (error) console.warn('[storage] falha ao remover arquivo', error.message)
  }

  async read(key: string): Promise<Buffer> {
    const { data, error } = await this.client.storage.from(this.bucket).download(key)
    if (error || !data) throw new Error(`Falha ao ler arquivo do Supabase: ${error?.message ?? 'arquivo ausente'}`)
    return Buffer.from(await data.arrayBuffer())
  }

  async signedUrl(key: string, expiresIn = 3600): Promise<string | null> {
    const { data, error } = await this.client.storage.from(this.bucket).createSignedUrl(key, expiresIn)
    if (error) {
      console.warn('[storage] falha ao gerar URL assinada', error.message)
      return null
    }
    return data?.signedUrl ?? null
  }
}

class LocalStorage implements Storage {
  private readonly root: string

  constructor(directory: string) {
    this.root = resolve(directory)
  }

  private pathFor(key: string): string {
    const safeKey = key.replace(/\.\./g, '').replace(/^\/+/, '')
    return join(this.root, safeKey)
  }

  async put(key: string, data: Buffer): Promise<void> {
    const path = this.pathFor(key)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, data)
  }

  async remove(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true })
  }

  async read(key: string): Promise<Buffer> {
    return readFile(this.pathFor(key))
  }

  async signedUrl(): Promise<string | null> {
    return null
  }
}

export function createStorage(config: AppConfig): Storage {
  if (config.supabase) {
    return new SupabaseStorage(config.supabase.url, config.supabase.serviceRoleKey, config.supabase.bucket)
  }
  return new LocalStorage(config.storageDir)
}

export class MemoryStorage implements Storage {
  private readonly files = new Map<string, Buffer>()

  async put(key: string, data: Buffer): Promise<void> {
    this.files.set(key, data)
  }

  async remove(key: string): Promise<void> {
    this.files.delete(key)
  }

  async read(key: string): Promise<Buffer> {
    const file = this.files.get(key)
    if (!file) throw new Error('Arquivo não encontrado')
    return file
  }

  async signedUrl(): Promise<string | null> {
    return null
  }
}
