const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { resetDb, createUser, createProduct, auth } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Error handling', () => {
  test('endpoint yang tidak ada mengembalikan 404 JSON', async () => {
    const res = await request(app).get('/api/ngawur');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Endpoint tidak ditemukan');
  });

  test('ID bukan angka ditolak 400', async () => {
    const res = await request(app).get('/api/products/abc');
    expect(res.status).toBe(400);
  });

  test('JSON rusak ditolak 400', async () => {
    const admin = await createUser('admin');
    const res = await request(app)
      .post('/api/products')
      .set(auth(admin))
      .set('Content-Type', 'application/json')
      .send('{"name": "Kopi');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Format JSON tidak valid');
  });

  test('produk yang pernah dipesan tidak bisa dihapus (409)', async () => {
    const admin = await createUser('admin');
    const user = await createUser('user');
    const produk = await createProduct(admin);

    await request(app)
      .post('/api/cart')
      .set(auth(user))
      .send({ productId: produk.id, quantity: 1 });
    await request(app).post('/api/orders').set(auth(user));

    const res = await request(app)
      .delete(`/api/products/${produk.id}`)
      .set(auth(admin));

    expect(res.status).toBe(409);
  });
});