const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

async function resetDb() {
    await pool.query(
        'TRUNCATE order_items, orders, cart_items, products, users RESTART IDENTITY CASCADE'
    );
}

async function createUser(role = 'user', email = `${role}@test.com`) {
    await request(app)
    .post('/api/auth/register')
    .send({
        name: role, email, password: 'rahasia123'
    });

    if (role === 'admin') {
        await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [email]);
    }

    const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'rahasia123'});
    return res.body.token;
}

async function createProduct(adminToken, data = {}) {
    const res = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Kopi', price: 10000, stock: 5, ...data});
    return res.body;
}

const auth = (token) => ({ Authorization: `Bearer ${token}`});

module.exports = { resetDb, createUser, createProduct, auth};