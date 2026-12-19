const router = require('express').Router();
const { authenticate } = require('../middlewares/auth');
const { checkout, getMyOrders, getOrderById } = require('../controllers/orderController');

router.use(authenticate);

router.post('/', checkout);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;
