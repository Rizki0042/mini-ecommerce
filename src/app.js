require("dotenv").config();
const express = require("express");
const pool = require("./config/db");
const errorHandler = require('./middlewares/errorHandler')

const app = express();

app.use(express.json());
const authRoutes = require('./routes/authRoutes');
const { authenticate } = require('./middlewares/auth');

app.use('/api/auth', authRoutes);

app.use('/api/products', require('./routes/productRoutes'));

app.use('/api/cart', require('./routes/cartRoutes'));

app.use('/api/orders', require('./routes/orderRoutes'));




app.get('/api/me', authenticate, (req, res) => {
  res.json({
    user: req.user
  });
});

app.get("/health", async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: "ok", dbTime: result.rows[0].now });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: err.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({
    message: "Endpoint tidak ditemukan"
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server berjalan di port:${PORT}`));
