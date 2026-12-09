import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { cookiesFrom, createTestContext, pdfPayload, registerUser, type TestContext } from './helpers.js'

let ctx: TestContext

before(async () => {
  ctx = await createTestContext()
})

after(async () => {
  await ctx.app.close()
  await ctx.db.close()
})

beforeEach(async () => {
  await ctx.db.query('truncate table interviews, resumes, refresh_tokens, users cascade')
})

function auth(cookie: string) {
  return { cookie }
}

test('health e rota inexistente', async () => {
  const health = await ctx.app.inject({ method: 'GET', url: '/health' })
  assert.equal(health.statusCode, 200)
  assert.equal(health.json().status, 'ok')

  const missing = await ctx.app.inject({ method: 'GET', url: '/does-not-exist' })
  assert.equal(missing.statusCode, 404)
  assert.equal(missing.json().error.code, 'NOT_FOUND')
})

test('cadastro, sessão, atualização de perfil, refresh e logout', async () => {
  const registered = await registerUser(ctx.app, { name: 'Lucas Almeida', email: 'lucas@example.com' })
  assert.equal(registered.user.email, 'lucas@example.com')
  assert.ok(registered.accessToken.length > 20)
  assert.ok(registered.cookie.includes('ia_refresh='))

  const me = await ctx.app.inject({ method: 'GET', url: '/auth/me', headers: auth(registered.cookie) })
  assert.equal(me.statusCode, 200)
  assert.equal(me.json().user.name, 'Lucas Almeida')

  const bearer = await ctx.app.inject({
    method: 'GET',
    url: '/auth/me',
    headers: { authorization: `Bearer ${registered.accessToken}` },
  })
  assert.equal(bearer.statusCode, 200)

  const patched = await ctx.app.inject({
    method: 'PATCH',
    url: '/users/me',
    headers: auth(registered.cookie),
    payload: { headline: 'Desenvolvedor Full Stack', skills: ['Java', 'React'], phone: '' },
  })
  assert.equal(patched.statusCode, 200)
  assert.deepEqual(patched.json().user.skills, ['Java', 'React'])
  assert.equal(patched.json().user.phone, undefined)

  const duplicate = await ctx.app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { name: 'Outro', email: 'LUCAS@example.com', password: 'senha-segura-123' },
  })
  assert.equal(duplicate.statusCode, 409)

  const wrongLogin = await ctx.app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email: 'lucas@example.com', password: 'senha-errada' },
  })
  assert.equal(wrongLogin.statusCode, 401)

  const login = await ctx.app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email: 'lucas@example.com', password: 'senha-segura-123' },
  })
  assert.equal(login.statusCode, 200)
  const loginCookie = cookiesFrom(login)

  const refresh = await ctx.app.inject({ method: 'POST', url: '/auth/refresh', headers: auth(loginCookie) })
  assert.equal(refresh.statusCode, 200)
  assert.ok(refresh.json().accessToken.length > 20)
  const refreshedCookie = cookiesFrom(refresh)

  const reuse = await ctx.app.inject({ method: 'POST', url: '/auth/refresh', headers: auth(loginCookie) })
  assert.equal(reuse.statusCode, 401)

  const logout = await ctx.app.inject({ method: 'POST', url: '/auth/logout', headers: auth(refreshedCookie) })
  assert.equal(logout.statusCode, 204)

  const afterLogout = await ctx.app.inject({ method: 'POST', url: '/auth/refresh', headers: auth(refreshedCookie) })
  assert.equal(afterLogout.statusCode, 401)

  const unauth = await ctx.app.inject({ method: 'GET', url: '/users/me' })
  assert.equal(unauth.statusCode, 401)
})

test('origem não permitida é bloqueada em requisições mutáveis', async () => {
  const blocked = await ctx.app.inject({
    method: 'POST',
    url: '/auth/login',
    headers: { origin: 'https://evil.example.com' },
    payload: { email: 'a@b.com', password: 'x' },
  })
  assert.equal(blocked.statusCode, 403)
  assert.equal(blocked.json().error.code, 'FORBIDDEN')
})

test('upload de currículo, análise, troca de principal e remoção', async () => {
  const user = await registerUser(ctx.app)

  const multipart = pdfPayload()
  const upload = await ctx.app.inject({
    method: 'POST',
    url: '/resumes',
    headers: { ...auth(user.cookie), 'content-type': multipart.contentType },
    payload: multipart.body,
  })
  assert.equal(upload.statusCode, 201, upload.body)
  const first = upload.json().resume
  assert.equal(first.status, 'processed')
  assert.equal(first.isPrimary, true)
  assert.equal(first.filename, 'curriculo.pdf')
  assert.ok(first.analysis.skills.includes('Spring Boot'))

  const secondMultipart = pdfPayload('----interviewai-second')
  const secondUpload = await ctx.app.inject({
    method: 'POST',
    url: '/resumes?isPrimary=true',
    headers: { ...auth(user.cookie), 'content-type': secondMultipart.contentType },
    payload: secondMultipart.body,
  })
  assert.equal(secondUpload.statusCode, 201, secondUpload.body)
  const second = secondUpload.json().resume
  assert.equal(second.isPrimary, true)

  const list = await ctx.app.inject({ method: 'GET', url: '/resumes', headers: auth(user.cookie) })
  assert.equal(list.statusCode, 200)
  const items = list.json().items as Array<{ id: string; isPrimary: boolean }>
  assert.equal(items.length, 2)
  assert.equal(items.filter((item) => item.isPrimary).length, 1)
  assert.equal(items.find((item) => item.isPrimary)?.id, second.id)

  const analysis = await ctx.app.inject({
    method: 'GET',
    url: `/resumes/${first.id}/analysis`,
    headers: auth(user.cookie),
  })
  assert.equal(analysis.statusCode, 200)
  assert.ok(analysis.json().analysis.summary.includes('Full Stack'))

  const file = await ctx.app.inject({
    method: 'GET',
    url: `/resumes/${first.id}/file`,
    headers: auth(user.cookie),
  })
  assert.equal(file.statusCode, 200)
  assert.equal(file.headers['content-type'], 'application/pdf')

  const invalidMultipart = pdfPayload('----interviewai-invalid')
  const invalidBody = Buffer.from(
    invalidMultipart.body.toString().replace('%PDF-1.4', 'not-a-pdf'),
  )
  const invalid = await ctx.app.inject({
    method: 'POST',
    url: '/resumes',
    headers: { ...auth(user.cookie), 'content-type': invalidMultipart.contentType },
    payload: invalidBody,
  })
  assert.equal(invalid.statusCode, 400)
  assert.equal(invalid.json().error.code, 'VALIDATION_ERROR')

  const other = await registerUser(ctx.app)
  const forbidden = await ctx.app.inject({
    method: 'GET',
    url: `/resumes/${first.id}`,
    headers: auth(other.cookie),
  })
  assert.equal(forbidden.statusCode, 404)

  const removed = await ctx.app.inject({
    method: 'DELETE',
    url: `/resumes/${second.id}`,
    headers: auth(user.cookie),
  })
  assert.equal(removed.statusCode, 204)

  const afterDelete = await ctx.app.inject({ method: 'GET', url: '/resumes', headers: auth(user.cookie) })
  const remaining = afterDelete.json().items as Array<{ id: string; isPrimary: boolean }>
  assert.equal(remaining.length, 1)
  assert.equal(remaining[0]?.id, first.id)
  assert.equal(remaining[0]?.isPrimary, true)
})

test('entrevista completa: início, follow-up, respostas, relatório e dashboard', async () => {
  const user = await registerUser(ctx.app)

  const created = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: {
      jobTitle: 'Desenvolvedor Full Stack Pleno',
      jobDescription: 'Java, Spring Boot e React.',
      area: 'fullstack',
      level: 'mid',
      type: 'mixed',
      duration: 20,
    },
  })
  assert.equal(created.statusCode, 201, created.body)
  const interview = created.json().interview
  assert.equal(interview.status, 'in_progress')
  assert.equal(interview.messages.length, 3)
  assert.equal(interview.currentQuestion.id, 'q1')
  assert.equal(interview.plan.length, 2)

  const other = await registerUser(ctx.app)
  const hidden = await ctx.app.inject({
    method: 'GET',
    url: `/interviews/${interview.id}`,
    headers: auth(other.cookie),
  })
  assert.equal(hidden.statusCode, 404)

  const firstAnswer = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: {
      text: 'Injeção de dependência permite que o container forneça as dependências, reduzindo acoplamento e facilitando testes e manutenção do código.',
    },
  })
  assert.equal(firstAnswer.statusCode, 200, firstAnswer.body)
  const firstBody = firstAnswer.json()
  assert.equal(firstBody.finished, false)
  assert.equal(firstBody.interview.currentQuestion.id, 'q2')
  assert.equal(firstBody.interview.evaluations.length, 1)
  assert.ok(firstBody.evaluation.score > 50)

  const finalAnswer = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: {
      text: 'No projeto DevMetrics eu liderei a migração para microserviços, o que reduziu a latência em 38% e diminuiu falhas em produção.',
    },
  })
  assert.equal(finalAnswer.statusCode, 200, finalAnswer.body)
  const finished = finalAnswer.json()
  assert.equal(finished.finished, true)
  assert.equal(finished.interview.status, 'completed')
  assert.ok(finished.interview.report)
  assert.ok(finished.interview.report.overall > 0)
  assert.equal(finished.reportReady, true)

  const report = await ctx.app.inject({
    method: 'GET',
    url: `/interviews/${interview.id}/report`,
    headers: auth(user.cookie),
  })
  assert.equal(report.statusCode, 200)
  assert.equal(report.json().report.overall, finished.interview.report.overall)

  const finishAgain = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/finish`,
    headers: auth(user.cookie),
  })
  assert.equal(finishAgain.statusCode, 200)
  assert.equal(finishAgain.json().interview.status, 'completed')

  const answerAfterFinish = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: { text: 'Mais uma resposta.' },
  })
  assert.equal(answerAfterFinish.statusCode, 409)

  const history = await ctx.app.inject({
    method: 'GET',
    url: '/history?status=all&page=1&pageSize=10',
    headers: auth(user.cookie),
  })
  assert.equal(history.statusCode, 200)
  assert.equal(history.json().total, 1)
  assert.equal(history.json().items[0].status, 'completed')

  const dashboard = await ctx.app.inject({
    method: 'GET',
    url: '/dashboard/summary',
    headers: auth(user.cookie),
  })
  assert.equal(dashboard.statusCode, 200)
  const summary = dashboard.json()
  assert.equal(summary.stats.completedCount, 1)
  assert.ok(summary.stats.averageScore > 0)
  assert.equal(summary.evolution.length, 1)
  assert.equal(summary.recent.length, 1)
  assert.equal(summary.inProgress, null)
})

test('áudio da pergunta atual retorna WAV e respeita o dono da entrevista', async () => {
  const user = await registerUser(ctx.app)

  const created = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: { area: 'backend', level: 'mid', type: 'technical', duration: 20 },
  })
  assert.equal(created.statusCode, 201)
  const interview = created.json().interview

  const audio = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/speech`,
    headers: auth(user.cookie),
  })
  assert.equal(audio.statusCode, 200, audio.body)
  assert.equal(audio.headers['content-type'], 'audio/wav')
  assert.equal(audio.rawPayload.subarray(0, 4).toString(), 'RIFF')

  const anonymous = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/speech`,
  })
  assert.equal(anonymous.statusCode, 401)

  const other = await registerUser(ctx.app)
  const hidden = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/speech`,
    headers: auth(other.cookie),
  })
  assert.equal(hidden.statusCode, 404)
})

test('follow-up adaptativo quando a resposta é curta', async () => {
  const user = await registerUser(ctx.app)

  const created = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: { area: 'backend', level: 'mid', type: 'technical', duration: 20 },
  })
  const interview = created.json().interview

  const shortAnswer = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: { text: 'Curta' },
  })
  assert.equal(shortAnswer.statusCode, 200, shortAnswer.body)
  assert.equal(shortAnswer.json().finished, false)
  assert.equal(shortAnswer.json().interview.isFollowUp, true)
  assert.equal(shortAnswer.json().interview.currentQuestion.id, 'q1-fu')

  const detailed = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: {
      text: 'Em testes, uso mocks e stubs para isolar o repositório e validar apenas a regra de negócio, com exemplos reais de projetos.',
    },
  })
  assert.equal(detailed.statusCode, 200, detailed.body)
  assert.equal(detailed.json().finished, true)
  assert.equal(detailed.json().interview.status, 'completed')
})

test('encerramento antecipado gera relatório parcial e aparece no dashboard', async () => {
  const user = await registerUser(ctx.app)

  const created = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: { jobTitle: '', area: 'backend', level: 'junior', type: 'technical', duration: 10 },
  })
  assert.equal(created.statusCode, 201)
  const interview = created.json().interview
  assert.equal(interview.jobTitle, 'Vaga em Backend')

  const answer = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/answers`,
    headers: auth(user.cookie),
    payload: { text: 'Uma resposta com contexto suficiente para ser avaliada.' },
  })
  assert.equal(answer.statusCode, 200)
  assert.equal(answer.json().finished, false)

  const finished = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${interview.id}/finish`,
    headers: auth(user.cookie),
  })
  assert.equal(finished.statusCode, 200, finished.body)
  const body = finished.json().interview
  assert.equal(body.status, 'completed')
  assert.equal(body.report.answeredCount, 1)
  assert.equal(body.report.totalQuestions, 2)

  const dashboard = await ctx.app.inject({
    method: 'GET',
    url: '/dashboard/summary',
    headers: auth(user.cookie),
  })
  assert.equal(dashboard.json().stats.completedCount, 1)
  assert.equal(dashboard.json().recent[0].id, interview.id)
})

test('validações de payload e currículo indisponível', async () => {
  const user = await registerUser(ctx.app)

  const invalidInterview = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: { area: 'invalid', level: 'mid', type: 'mixed', duration: 20 },
  })
  assert.equal(invalidInterview.statusCode, 400)

  const invalidResume = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: {
      area: 'backend',
      level: 'mid',
      type: 'mixed',
      duration: 20,
      resumeId: '00000000-0000-4000-8000-000000000000',
    },
  })
  assert.equal(invalidResume.statusCode, 400)

  const created = await ctx.app.inject({
    method: 'POST',
    url: '/interviews',
    headers: auth(user.cookie),
    payload: { area: 'backend', level: 'mid', type: 'mixed', duration: 20 },
  })
  assert.equal(created.statusCode, 201)

  const empty = await ctx.app.inject({
    method: 'POST',
    url: `/interviews/${created.json().interview.id}/answers`,
    headers: auth(user.cookie),
    payload: { text: '   ' },
  })
  assert.equal(empty.statusCode, 400)
})
