const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { resetDb, createUser, auth } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Auth', () => {
  const body = { name: 'Rizki', email: 'rizki@mail.com', password: 'rahasia123' };

  test('register berhasil dan tidak mengembalikan password', async () => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('rizki@mail.com');
    expect(res.body.password).toBeUndefined();
  });

  test('register dengan email yang sama ditolak 409', async () => {
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(409);
  });

  test('register dengan password pendek ditolak 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...body, password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('password');
  });

  test('login berhasil mengembalikan token', async () => {
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: body.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('login dengan password salah ditolak 401', async () => {
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: body.email, password: 'salahbanget' });

    expect(res.status).toBe(401);
  });

  test('/api/me tanpa token ditolak 401', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });

  test('/api/me dengan token valid berhasil', async () => {
    const token = await createUser('user');
    const res = await request(app).get('/api/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('user');
  });
});