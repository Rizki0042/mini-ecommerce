const router = require('express').Router();
const validate = require('../middlewares/validate');
const { registerSchema, loginSchema } = require('../schemas')
const { register, login } = require('../controllers/authController');

router.post('/register', validate(registerSchema), register);
router.post('/login',validate(loginSchema) , login);

module.exports = router;