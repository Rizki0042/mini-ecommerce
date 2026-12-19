const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function register(req, res)  {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: "Nama, email, dan password harus diisi"
        });
    }
    if (password.length < 6) {
        return res.status(400).json({
            message: "Password minimal 6 karakter"
        });
    }

    try {
        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, role', [name, email, hashed]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                message: "Email sudah terdaftar!"
            });
        }
        res.status(500).json({
            message: err.message
        });
    }
}

async function login(req, res) {
    const { email, password } = req.body;

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];
        const cocok = user && (await bcrypt.compare(password, user.password));

        if (!cocok) {
            return res.status(401).json({
                message: 'Email atau Password salah'
            });
        }
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
             process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );
        res.json({token});
    } catch (err) {
        res.status(500).json({
            message: err.message
        });
    }
};

module.exports = {register, login}