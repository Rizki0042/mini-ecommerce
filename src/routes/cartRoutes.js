const router = require('express').Router();
const { authenticate } = require('../middlewares/auth')
const validate = require('../middlewares/validate');
const { cartAddSchema, cartUpdateSchema } = require('../schemas');
const {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart
} = require('../controllers/cartController');

router.use(authenticate);

router.get('/', getCart);
router.post('/', validate(cartAddSchema), addToCart);
router.put('/:productId',validate(cartUpdateSchema), updateCartItem);
router.delete('/:productId', removeFromCart);

module.exports = router;