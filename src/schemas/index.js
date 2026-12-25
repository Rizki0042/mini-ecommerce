const { z } = require('zod');

const registerSchema = z.object({
    name: z.string().trim().min(1, 'Name wajib diisi').max(100),
    email: z.string().trim().toLowerCase().email('Format email tidak valid'),
    password: z.string().min(6, 'Password minimal 6 karakter').max(72),
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Format email tidak valid'),
    password: z.string().min(1, 'Password wajib diisi'),
});

const productSchema = z.object({
    name: z.string().trim().min(1, 'Name wajib diisi').max(150),
    description: z.string().trim().max(1000).nullish(),
    price: z.number().int('Price harus bilangan bulat').min(0, 'Price tidak boleh negatif'),
    stock: z.number().int('Stock harus bilangan bulat').min(0, 'Stock tidak boleh negatif'),
});

const cartAddSchema = z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().positive(),
});

const cartUpdateSchema = z.object({
    quantity: z.number().int().positive(),
});

module.exports = {
    registerSchema,
    loginSchema,
    productSchema,
    cartAddSchema,
    cartUpdateSchema
}