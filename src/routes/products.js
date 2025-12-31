const express = require('express');
const router = express.Router();
const productModel = require('../data/products');
const userModel = require('../data/users');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Токен не надано' });

  const user = userModel.verifyToken(token);
  if (!user) return res.status(401).json({ success: false, message: 'Невірний токен' });

  req.user = user;
  next();
};

// GET /api/products
router.get('/', (req, res) => {
  try {
    const result = productModel.getAll(req.query);
    res.json({
      success: true,
      ...result,
      data: result.products
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні продуктів', error: error.message });
  }
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  try {
    const product = productModel.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Продукт не знайдено' });
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні продукту', error: error.message });
  }
});

// POST /api/products
router.post('/', authenticateToken, (req, res) => {
  try {
    const { name, description, price, category, quantity } = req.body;
    if (!name || !description || !price || !category) {
      return res.status(400).json({ success: false, message: 'Заповніть обов\'язкові поля' });
    }
    const newProduct = productModel.create({
      name, description, price: parseFloat(price), category,
      quantity: quantity ? parseInt(quantity) : 0,
      inStock: quantity ? parseInt(quantity) > 0 : false,
      createdBy: req.user.id
    });
    res.status(201).json({ success: true, message: 'Продукт створено', data: newProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при створенні', error: error.message });
  }
});

// PUT /api/products/:id
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const product = productModel.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Продукт не знайдено' });

    if (product.createdBy !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Недостатньо прав' });
    }

    const updatedProduct = productModel.update(req.params.id, req.body);
    res.json({ success: true, message: 'Продукт оновлено', data: updatedProduct });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при оновленні', error: error.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const product = productModel.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Продукт не знайдено' });

    if (product.createdBy !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Недостатньо прав' });
    }

    productModel.delete(req.params.id);
    res.json({ success: true, message: 'Продукт видалено' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при видаленні', error: error.message });
  }
});

// GET /api/products/user/my-products
router.get('/user/my-products', authenticateToken, (req, res) => {
  try {
    const userProducts = productModel.getByUser(req.user.id);
    res.json({ success: true, count: userProducts.length, data: userProducts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка отримання', error: error.message });
  }
});

module.exports = router;