const pool = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(400, "ID Tidak Valid!");
  }
  return id;
}

const getProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const offset = (page - 1) * limit;
  const search = `%${req.query.search || ""}%`;

  const result = await pool.query(
    "SELECT * FROM products WHERE name ILIKE $1 ORDER BY id DESC LIMIT $2 OFFSET $3",
    [search, limit, offset],
  );
  const count = await pool.query(
    "SELECT COUNT(*) FROM products WHERE name ILIKE $1",
    [search],
  );
  const total = parseInt(count.rows[0].count);

  res.json({
    data: result.rows,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    throw new AppError(404, "Produk tidak ditemukan");
  }
  res.json(result.rows[0]);
});

const createProduct = asyncHandler(async (req, res) => {
    const { name, description, price, stock } = req.body;
    const result = await pool.query(
        'INSERT INTO products (name, description, price, stock) VALUES ($1, $2, $3, $4) RETURNING *',
        [name, description ?? null, price, stock]
    );
    res.status(201).json(result.rows[0]);
});

const updateProduct = asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { name, description, price, stock } = req.body;
    const result = await pool.query (
        'UPDATE products SET name = $1, description = $2, price = $3, stock = $4 WHERE id = $5 RETURNING *',
        [name, description ?? null, price, stock, id]
    );
    if (result.rowCount === 0) {
        throw new AppError(404, 'Produk tidak ditemukan')
    }
    res.json(result.rows[0]);
});

const deleteProduct = asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
        throw new AppError(404, 'Produk tidak ditemukan')
    };
    res.json({
        message: "Produk berhasil dihapus"
    });
});


module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
