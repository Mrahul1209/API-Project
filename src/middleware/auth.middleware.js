const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/response');
const { RepeatedMessages } = require('../utils/msg');
const AdminRegistration = require('../services/auth/admin/admin.service');
const UserRegistration = require('../services/auth/users/user.service');

const adminAuthService = new AdminRegistration();
const usersAuthService = new UserRegistration();

module.exports.authMiddleware = async (req, res, next) => {
    let token = req.headers.authorization;

    if (!token) {
        return res.status(401).json(errorResponse(401, true, RepeatedMessages.TOKEN_REQUIRED));
    }

    token = token.slice(7, token.length);

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

        let data;

        if (decoded.isAdmin) {
            data = await adminAuthService.findSingle({ _id: decoded.id, isDelete: false, isActive: true }, true);

            req.admin = data;
        }
        else {
            data = await usersAuthService.findSingle({ _id: decoded.id, isDelete: false, isActive: true }, true);

            req.user = data;
        }

        if (!data) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.TOKEN_INVALID))
        }

        next();
    } catch (err) {
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.TOKEN_INVALID));
    }
} 