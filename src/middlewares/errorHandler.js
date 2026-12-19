const AppError = require('../utils/AppError');

function errorHandler(err, req, res, next) {
    if (err instanceof AppError) {
        return res.status(err.status).json({
            message: err.message
        });
    }
    
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: "Format JSON tidak valid"
        });
    }

    if (err.code === '23505') {
        return res.status(409).json({
            message: "Data sudah ada"
        });
    }

    if (err.code === '23503') {
        return res.status(409).json({
            message: "Data masih dipakai data lain"
        });
    }

    if (err.code === '23514') {
        return res.status(409).json ({
            message: "Data melanggar aturan Database"
        });
    }
    
    console.error(err);
    res.status(500).json({
        message: "Terjadi kesalahan pada server"
    });
}

module.exports = errorHandler;