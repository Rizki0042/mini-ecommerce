const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { resetDb, createUser, createProduct, auth } = require('./helpers');

beforeEach(resetDb);
afterAll(() => pool.end());

describe('Checkout', () => {
  test('checkout berhasil mengurangi stok dan mengosongkan keranjang', async () => {
    const admin = await createUser('admin');
    const user = await createUser('user');
    const produk = await createProduct(admin, { price: 10000, stock: 5 });

    await request(app)
      .post('/api/cart')
      .set(auth(user))
      .send({ productId: produk.id, quantity: 2 });

    const res = await request(app).post('/api/orders').set(auth(user));

    expect(res.status).toBe(201);
    expect(res.body.total).toBe(20000);

    const stok = await pool.query('SELECT stock FROM products WHERE id = $1', [produk.id]);
    expect(stok.rows[0].stock).toBe(3);

    const cart = await request(app).get('/api/cart').set(auth(user));
    expect(cart.body.items).toHaveLength(0);
  });

  test('keranjang kosong ditolak 400', async () => {
    const user = await createUser('user');
    const res = await request(app).post('/api/orders').set(auth(user));
    expect(res.status).toBe(400);
  });

  test('stok tidak cukup membatalkan seluruh checkout', async () => {
    const admin = await createUser('admin');
    const user = await createUser('user');
    const a = await createProduct(admin, { name: 'A', stock: 5 });
    const b = await createProduct(admin, { name: 'B', stock: 5 });

    await request(app).post('/api/cart').set(auth(user)).send({ productId: a.id, quantity: 2 });
    await request(app).post('/api/cart').set(auth(user)).send({ productId: b.id, quantity: 3 });

    await pool.query('UPDATE products SET stock = 1 WHERE id = $1', [b.id]);

    const res = await request(app).post('/api/orders').set(auth(user));
    expect(res.status).toBe(409);

    const stokA = await pool.query('SELECT stock FROM products WHERE id = $1', [a.id]);
    expect(stokA.rows[0].stock).toBe(5);

    const orders = await pool.query('SELECT COUNT(*) FROM orders');
    expect(Number(orders.rows[0].count)).toBe(0);

    const cart = await request(app).get('/api/cart').set(auth(user));
    expect(cart.body.items).toHaveLength(2);
  });

  test('dua user berebut stok terakhir: satu berhasil, satu ditolak', async () => {
    const admin = await createUser('admin');
    const u1 = await createUser('user', 'u1@test.com');
    const u2 = await createUser('user', 'u2@test.com');
    const produk = await createProduct(admin, { stock: 1 });

    await request(app).post('/api/cart').set(auth(u1)).send({ productId: produk.id, quantity: 1 });
    await request(app).post('/api/cart').set(auth(u2)).send({ productId: produk.id, quantity: 1 });

    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').set(auth(u1)),
      request(app).post('/api/orders').set(auth(u2)),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([201, 409]);

    const stok = await pool.query('SELECT stock FROM products WHERE id = $1', [produk.id]);
    expect(stok.rows[0].stock).toBe(0);
  });

  test('user tidak bisa melihat order milik user lain', async () => {
    const admin = await createUser('admin');
    const u1 = await createUser('user', 'u1@test.com');
    const u2 = await createUser('user', 'u2@test.com');
    const produk = await createProduct(admin);

    await request(app).post('/api/cart').set(auth(u1)).send({ productId: produk.id, quantity: 1 });
    const order = await request(app).post('/api/orders').set(auth(u1));

    const res = await request(app).get(`/api/orders/${order.body.id}`).set(auth(u2));
    expect(res.status).toBe(404);
  });
});