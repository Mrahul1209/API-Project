const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');

const route = express.Router();

route.use('/auth', require('./auth/auth.route'));

// middle ware for admin and users 
route.use(authMiddleware);

// admin route and users route
route.use('/admin', require('./auth/admin/admin.route'));
route.use('/users', require('./auth/users/users.route'));



module.exports = route; 