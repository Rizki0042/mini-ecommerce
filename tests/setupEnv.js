require('dotenv').config({ path: '.env.test' });

if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.includes('test')) {
    throw new Error('DATABASE_URL harus mengarah ke database test (nama mengandung "test")');
}