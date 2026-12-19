const router = require('express').Router();
const { authenticate, requireAdmin } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { productSchema } = require('../schemas')
const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} = require('../controllers/productController');

router.get('/', getProducts);
router.get('/:id', getProductById);

router.post('/', authenticate, requireAdmin ,validate(productSchema), createProduct);
router.put('/:id', authenticate, requireAdmin ,validate(productSchema), updateProduct);
router.delete('/:id',authenticate, requireAdmin, deleteProduct);

module.exports = router;