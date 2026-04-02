const express = require('express');

const authRoute = express.Router();

authRoute.use('/admin', require('./admin/admin.route'));
authRoute.use('/users', require('./users/users.route'));

module.exports = authRoute;
