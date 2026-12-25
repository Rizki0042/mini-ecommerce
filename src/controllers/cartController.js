const pool = require("../config/db");

async function getCart(req, res) {
  try {
    const result = await pool.query(
      `SELECT p.id AS product_id, p.name, p.price, c.quantity,
                    p.price * c.quantity AS subtotal
            FROM cart_items c 
            JOIN products p ON p.id = c.product_id
            WHERE c.user_id = $1
            ORDER BY c.id`,
      [req.user.id],
    );
    const total = result.rows.reduce((sum, item) => sum + item.subtotal, 0);
    res.json({
      items: result.rows,
      total,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
}

async function addToCart(req, res) {
  const { productId, quantity } = req.body;

  if (
    !Number.isInteger(productId) ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return res.status(400).json({
      message:
        "ProductId dan Quantity harus bilangan bulat dan Quantity minimal 1",
    });
  }

  try {
    const product = await pool.query(
      "SELECT stock FROM products WHERE id = $1",
      [productId],
    );
    if (product.rowCount === 0) {
      return res.status(404).json({
        message: "Produk tidak ditemukan",
      });
    }
    const existing = await pool.query(
      "SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2",
      [req.user.id, productId],
    );
    const inCart = existing.rowCount ? existing.rows[0].quantity : 0;
    const stock = product.rows[0].stock;

    if (inCart + quantity > stock) {
      return res.status(400).json({
        message: `Stok tidak cukup. Tersedia ${stock}, sudah di keranjang ${inCart}`,
      });
    }

    const result = await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id, product_id)
        DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity RETURNING *`,
      [req.user.id, productId, quantity],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
}

async function updateCartItem(req, res) {
  const productId = Number(req.params.productId);
  const { quantity } = req.body;

  if (
    !Number.isInteger(productId) ||
    productId < 1 ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return res.status(400).json({
      message: "Quantity harus bilangan bulat minimal 1",
    });
  }

  try {
    const product = await pool.query(
      "SELECT stock FROM products WHERE id = $1",
      [productId],
    );
    if (product.rowCount === 0) {
      return res.status(404).json({
        message: "Produk tidak ditemukan",
      });
    }
    if (quantity > product.rows[0].stock) {
      return res.status(400).json({
        message: `Stok tidak cukup. Tersedia ${product.rows[0].stock}`,
      });
    }
    const result = await pool.query(
      "UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3 RETURNING *",
      [quantity, req.user.id, productId],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Produk belum ada di keranjang",
      });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
}
async function removeFromCart(req, res) {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({
      message: "ID produk tidak valid",
    });
  }

  try {
    const result = await pool.query(
      "DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2 RETURNING id",
      [req.user.id, productId],
    );
    res.json({
      message: "Produk dihapus dari keranjang",
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeFromCart }