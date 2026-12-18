import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import type { NextFunction, Request, Response } from 'express'
import type { Server } from 'node:http'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { AppModule } from '../src/app.module.js'
import { isBookable, slotsForDay } from '../src/bookings/slots.js'
import { configure } from '../src/configure.js'
import { PrismaService } from '../src/prisma.service.js'

// The real app against a real SQLite file. Only the visitor's address is changeable, so
// that the rate limit does not count all tests as one visitor.
let app: INestApplication<Server>
let prisma: PrismaService
let visitor = 0

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile()
  app = module.createNestApplication()
  app.use((req: Request, _res: Response, next: NextFunction) => {
    Object.defineProperty(req, 'ip', { value: `10.0.0.${visitor}` })
    next()
  })
  await configure(app).init()
  prisma = app.get(PrismaService)
})

beforeEach(async () => {
  visitor += 1
  await prisma.user.deleteMany()
})

afterAll(() => app.close())

const password = 'a long password'

async function signUp(email: string) {
  const agent = request.agent(app.getHttpServer())
  await agent.post('/api/auth/register').send({ email, name: 'Test Person', password }).expect(201)
  return agent
}

/** Free slots on the next working days. */
function nextSlots() {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() + (i + 1) * 864e5).toISOString().slice(0, 10))
  return days.flatMap(slotsForDay).filter((slot) => isBookable(slot))
}

describe('accounts', () => {
  it('signs up, stays signed in, signs out and signs in again', async () => {
    const asha = await signUp('  Asha@Example.com ')
    const me = await asha.get('/api/auth/me').expect(200)
    expect(me.body).toEqual({ id: expect.any(Number), name: 'Test Person', email: 'asha@example.com' })

    await asha.post('/api/auth/logout').expect(204)
    await asha.get('/api/auth/me').expect(401)

    await asha.post('/api/auth/login').send({ email: 'ASHA@example.com', password }).expect(200)
    await asha.get('/api/auth/me').expect(200)
  })

  it('keeps the session where scripts and other sites cannot use it', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'a@example.com', name: 'Asha', password })
    const cookie = String(response.headers['set-cookie'])
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(JSON.stringify(response.body)).not.toMatch(/password|hash|token/i)
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await signUp('a@example.com')
    const login = (body: object) => request(app.getHttpServer()).post('/api/auth/login').send(body).expect(401)
    const wrong = await login({ email: 'a@example.com', password: 'another password' })
    const unknown = await login({ email: 'nobody@example.com', password })
    expect(wrong.body).toEqual(unknown.body)
  })

  it('refuses a second account with the same email', async () => {
    await signUp('a@example.com')
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'A@example.com', name: 'Asha', password })
      .expect(409)
  })

  it.each([
    ['a short password', { email: 'a@example.com', name: 'Asha', password: 'short' }],
    ['a bad email', { email: 'nope', name: 'Asha', password }],
    ['a field that does not exist', { email: 'a@example.com', name: 'Asha', password, role: 'admin' }],
  ])('refuses %s', async (_, body) => {
    await request(app.getHttpServer()).post('/api/auth/register').send(body).expect(400)
  })

  it('stops password guessing after ten tries a minute', async () => {
    const guess = () =>
      request(app.getHttpServer()).post('/api/auth/login').send({ email: 'a@example.com', password: 'short' })
    const results = []
    for (let i = 0; i < 11; i++) results.push((await guess()).status)
    expect(results.slice(0, 10)).not.toContain(429)
    expect(results[10]).toBe(429)
  })
})

describe('bookings', () => {
  it('needs a session', async () => {
    const server = app.getHttpServer()
    await request(server).get('/api/slots?date=2026-12-21').expect(401)
    await request(server).get('/api/bookings').expect(401)
    await request(server).post('/api/bookings').send({}).expect(401)
    await request(server).delete('/api/bookings/1').expect(401)
    await request(server).get('/api/bookings').set('Cookie', 'session=made-up').expect(401)
  })

  it('gives a time to exactly one person when many ask at the same moment', async () => {
    const people = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((name) => signUp(`${name}@example.com`)))
    const [slot] = nextSlots()
    const answers = await Promise.all(people.map((person) => person.post('/api/bookings').send({ startsAt: slot })))
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409, 409, 409, 409])
    expect(await prisma.booking.count()).toBe(1)
  })

  it('shows others that a time is taken, but not by whom', async () => {
    const [asha, ravi] = [await signUp('a@example.com'), await signUp('r@example.com')]
    const [slot] = nextSlots()
    await asha.post('/api/bookings').send({ startsAt: slot, note: 'Private note' }).expect(201)

    const url = `/api/slots?date=${slot.toISOString().slice(0, 10)}`
    const find = async (person: typeof asha) =>
      (await person.get(url).expect(200)).body.find((s: { startsAt: string }) => s.startsAt === slot.toISOString())
    expect(await find(asha)).toEqual({ startsAt: slot.toISOString(), status: 'mine' })
    expect(await find(ravi)).toEqual({ startsAt: slot.toISOString(), status: 'unavailable' })
    expect((await ravi.get('/api/bookings')).body).toEqual([])
  })

  it('lets only the owner cancel, and frees the time', async () => {
    const [asha, ravi] = [await signUp('a@example.com'), await signUp('r@example.com')]
    const [slot] = nextSlots()
    const { body } = await asha.post('/api/bookings').send({ startsAt: slot }).expect(201)

    await ravi.delete(`/api/bookings/${body.id}`).expect(404)
    await asha.delete(`/api/bookings/${body.id}`).expect(204)
    await ravi.post('/api/bookings').send({ startsAt: slot }).expect(201)
  })

  it('refuses times that are not real slots', async () => {
    const asha = await signUp('a@example.com')
    const [slot] = nextSlots()
    for (const startsAt of ['not a date', '2020-01-06T04:30:00Z', new Date(slot.getTime() + 60_000).toISOString()]) {
      await asha.post('/api/bookings').send({ startsAt }).expect(400)
    }
    await asha.get('/api/slots?date=2026-02-30').expect(400)
  })
})
