const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { resetDb, createUser, createProduct, auth } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Produk', () => {
  const produk = { name: 'Kopi Arabika', description: '250g', price: 45000, stock: 20 };

  test('tanpa token ditolak 401', async () => {
    const res = await request(app).post('/api/products').send(produk);
    expect(res.status).toBe(401);
  });

  test('user biasa ditolak 403', async () => {
    const token = await createUser('user');
    const res = await request(app).post('/api/products').set(auth(token)).send(produk);
    expect(res.status).toBe(403);
  });

  test('admin berhasil membuat produk', async () => {
    const token = await createUser('admin');
    const res = await request(app).post('/api/products').set(auth(token)).send(produk);

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Kopi Arabika');
  });

  test('harga bukan angka ditolak 400', async () => {
    const token = await createUser('admin');
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .send({ ...produk, price: 'abc' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('price');
  });

  test('daftar produk bisa dilihat tanpa login dan mendukung search', async () => {
    const token = await createUser('admin');
    await createProduct(token, { name: 'Kopi Arabika' });
    await createProduct(token, { name: 'Teh Hijau' });

    const semua = await request(app).get('/api/products');
    expect(semua.status).toBe(200);
    expect(semua.body.total).toBe(2);

    const cari = await request(app).get('/api/products?search=kopi');
    expect(cari.body.data).toHaveLength(1);
    expect(cari.body.data[0].name).toBe('Kopi Arabika');
  });

  test('produk yang tidak ada mengembalikan 404', async () => {
    const res = await request(app).get('/api/products/999');
    expect(res.status).toBe(404);
  });
});