import { z } from 'zod'

export const areaSchema = z.enum([
  'fullstack',
  'backend',
  'frontend',
  'data',
  'ai',
  'admin',
  'accounting',
  'other',
])

export const levelSchema = z.enum(['intern', 'junior', 'mid', 'senior'])
export const interviewTypeSchema = z.enum(['technical', 'behavioral', 'mixed'])
export const durationSchema = z.union([z.literal(10), z.literal(20), z.literal(30)])

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo.').max(120),
  email: z.email('Informe um e-mail válido.').max(254),
  password: z.string().min(8, 'A senha deve ter ao menos 8 caracteres.').max(128),
})

export const loginSchema = z.object({
  email: z.email('Informe um e-mail válido.').max(254),
  password: z.string().min(1, 'Informe sua senha.').max(128),
})

export const userPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    headline: z.string().trim().max(160),
    location: z.string().trim().max(120),
    bio: z.string().trim().max(2000),
    phone: z.string().trim().max(40),
    linkedin: z.string().trim().max(300),
    github: z.string().trim().max(300),
    website: z.string().trim().max(300),
    skills: z.array(z.string().trim().min(1).max(60)).max(40),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'Nenhum campo para atualizar.' })

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual.'),
  newPassword: z.string().min(8, 'A nova senha deve ter ao menos 8 caracteres.').max(128),
})

export const createInterviewSchema = z.object({
  jobTitle: z.string().trim().max(160).default(''),
  jobDescription: z.string().trim().max(8000).default(''),
  area: areaSchema,
  level: levelSchema,
  type: interviewTypeSchema,
  duration: durationSchema,
  resumeId: z.uuid().optional().nullable(),
})

export const answerSchema = z.object({
  text: z.string().trim().min(1, 'Escreva uma resposta antes de enviar.').max(8000),
})

export const resumePatchSchema = z.object({
  isPrimary: z.boolean(),
})

export const resumeUploadQuerySchema = z.object({
  isPrimary: z.enum(['true', 'false']).optional(),
})

export const listQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  area: z.string().trim().max(40).optional(),
  type: z.string().trim().max(40).optional(),
  status: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

export const idParamsSchema = z.object({
  id: z.uuid('Identificador inválido.'),
})
