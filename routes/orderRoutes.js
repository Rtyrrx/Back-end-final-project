const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const {
    createOrder,
    getAllOrders,
    getMyOrders,
    getOrder,
    updateOrderStatus,
    deleteOrder,
    cancelOrder
} = require('../controllers/orderController');

const router = express.Router();

router.use(authenticate);

router.route('/')
    .post(createOrder)
    .get(authorize('admin'), getAllOrders);

router.get('/my-orders', getMyOrders);

router.put('/:id/cancel', cancelOrder);

router.route('/:id')
    .get(getOrder)
    .put(authorize('admin'), updateOrderStatus)
    .delete(authorize('admin'), deleteOrder);

module.exports = router;
