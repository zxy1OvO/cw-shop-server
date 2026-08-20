const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');

// 注册接口
exports.register = async (req, res) => {
  const { phone, password, name } = req.body;

  // 1. 基础校验
  if (!phone || !password) {
    return res.status(400).json({ code: 400, message: '手机号和密码不能为空' });
  }
  if (password.length < 6) {
    return res.status(400).json({ code: 400, message: '密码长度至少6位' });
  }

  try {
    // 2. 检查手机号是否已被注册
    const existingUser = await prisma.user.findUnique({
      where: { phone },
    });
    if (existingUser) {
      return res.status(400).json({ code: 400, message: '该手机号已注册' });
    }

    // 3. 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. 创建用户（默认昵称用手机号，也可用传参的 name）
    const newUser = await prisma.user.create({
      data: {
        phone,
        password_hash: hashedPassword,
        name: name || phone, // 没传昵称就用手机号
      },
    });

    // 5. 生成 JWT Token
    const token = jwt.sign(
      { userId: newUser.id, phone: newUser.phone },
      process.env.JWT_SECRET,
      { expiresIn: '7d' } // 7天有效期
    );

    // 6. 返回数据（密码字段不要返回）
    res.status(201).json({
      code: 201,
      message: '注册成功',
      data: {
        token,
        user: {
          id: newUser.id,
          phone: newUser.phone,
          name: newUser.name,
          avatar: newUser.avatar,
        },
      },
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 登录接口
exports.login = async (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    return res.status(400).json({ code: 400, message: '手机号和密码不能为空' });
  }

  try {
    // 1. 查找用户
    const user = await prisma.user.findUnique({
      where: { phone },
    });
    if (!user) {
      return res.status(401).json({ code: 401, message: '手机号或密码错误' });
    }

    // 2. 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ code: 401, message: '手机号或密码错误' });
    }

    // 3. 更新最近登录 IP（可以从请求中获取，这里先不获取，后续优化）
    // 注意：由于我们中间件还没拿IP，先忽略，后续加

    // 4. 生成 Token
    const token = jwt.sign(
      { userId: user.id, phone: user.phone },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          avatar: user.avatar,
        },
      },
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};

// 获取当前登录用户信息（需要登录后才能调用，用来验证 Token 是否有效）
exports.getProfile = async (req, res) => {
  try {
    // req.userId 来自 auth 中间件
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        phone: true,
        name: true,
        avatar: true,
        address: true,
        created_at: true,
      },
    });

    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    res.json({
      code: 200,
      message: '获取成功',
      data: user,
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ code: 500, message: '服务器内部错误' });
  }
};