require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 路由模块（现在可以打开了）
app.use('/api/auth', require('./routes/auth'));      // 注册登录
// app.use('/api/users', require('./routes/users'));   // 用户信息（后续）
// app.use('/api/products', require('./routes/products')); // 商品（后续）
// app.use('/api/cart', require('./routes/cart'));     // 购物车（后续）
// app.use('/api/orders', require('./routes/orders')); // 订单（后续）

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});