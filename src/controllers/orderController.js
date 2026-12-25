const pool = require('../config/db');

async function checkout(req, res) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const cart = await client.query(
            `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
            FROM cart_items c
            JOIN  products p ON p.id = c.product_id
            WHERE c.user_id = $1
            ORDER BY p.id
            FOR UPDATE OF p`,
            [req.user.id]
        );

        if (cart.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                message: "Keranjang kosong"
            });
        }

        for (const item of cart.rows) {
            if (item.quantity > item.stock) {
                await client.query('ROLLBACK');
                return res.status(409).json({
                    message: `Stok ${item.name} tidak cukup. Tersedia ${item.stock}, diminta ${item.quantity}`
                });
            }
        }

        const total = cart.rows.reduce((sum, i) => sum + i.price * i.quantity, 0);

        const order = await client.query(
            'INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING id, total, status, created_at', [req.user.id, total]
        );
        const orderId = order.rows[0].id;

        for (const item of cart.rows) {
            await client.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) VALUES ($1, $2, $3, $4)', [orderId, item.product_id, item.quantity, item.price]
            );
            await client.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.product_id]
            );
        }

        await client.query(
            'DELETE FROM cart_items WHERE user_id = $1', [req.user.id]
        );

        await client.query('COMMIT');
        res.status(201).json(order.rows[0]);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({
            message: err.message
        });
    } finally {
        client.release();
    }
}

async function getMyOrders(req, res) {
    try {
        const result = await pool.query(
            'SELECT id, total, status, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC', [req.user.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
}


async function getOrderById(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            message: "ID tidak valid"
        });
    }

    try {
        const order = await pool.query(
            'SELECT id, total, status, created_at FROM orders WHERE id = $1 AND user_id = $2', [id, req.user.id]
        );
        if (order.rowCount === 0) {
            return res.status(404).json({
                message: "Order tidak ditemukan"
            });
        }

        const items = await pool.query(
            `SELECT oi.product_id, p.name, oi.quantity, oi.price_at_purchase,
                    oi.quantity * oi.price_at_purchase AS subtotal
            FROM order_items oi
            JOIN products p ON p.id = oi.product_id
            WHERE oi.order_id = $1`,
            [id]
        );
        res.json({
            ...order.rows[0],
            items: items.rows
        });
    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
}

module.exports = { checkout, getMyOrders, getOrderById }