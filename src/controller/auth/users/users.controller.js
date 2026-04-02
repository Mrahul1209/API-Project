const UserRegistration = require('../../../services/auth/users/user.service')
const { RepeatedMessages } = require("../../../utils/msg");
const { successResponse, errorResponse } = require("../../../utils/response");

const moment = require('moment');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sendEmail } = require("../../../middleware/nodemailer");

const userAuthService = new UserRegistration();

// user registration logic 
module.exports.register = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ email: req.body.email }, true);

        if (user) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.ADMIN_ALREADY_EXISTS));
        }

        req.body.created_at = moment().format('MMMM Do YYYY, h:mm:ss A');
        req.body.updated_at = moment().format('MMMM Do YYYY, h:mm:ss A');

        req.body.password = await bcrypt.hash(req.body.password, 10);

        const newUser = await userAuthService.registration(req.body);

        if (!newUser) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_REGISTRATION_FAILED));
        }

        return res.status(201).json(successResponse(201, false, RepeatedMessages.USER_REGISTRATION_SUCCESS));
    } catch (err) {
        console.log("Error : ", err)
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// admin login logic 
module.exports.login = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ email: req.body.email }, false);

        if (!user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.USER_NOT_FOUND));
        }

        const isMatch = await bcrypt.compare(req.body.password, user.password);

        if (!isMatch) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ADMIN_LOGIN_FAILED))
        }

        const payload = {
            id: user.id
        }

        const token = jwt.sign(payload, process.env.JWT_SECRET_KEY, { expiresIn: '1d' });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.USER_LOGIN_SUCCESS, token));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// forgot password route 
module.exports.forgotPassword = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ email: req.body.email }, false)

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.USER_NOT_FOUND))
        }

        const OTP = Math.floor(100000 + Math.random() * 900000);

        if (Date.now() > user.attempt_expire_time) {
            await userAuthService.updateUser(user.id, { attempt: 0, attempt_expire_time: null })
        }

        if (user.attempt >= 3) {
            return res.status(429).json(errorResponse(429, true, RepeatedMessages.OTP_TOO_MANY_ATTEMPT));
        }

        sendEmail(OTP, user.email);

        user.attempt++;

        const OTP_expire_time = new Date(Date.now() + 1000 * 60 * 2);

        await userAuthService.updateUser(user.id, { OTP, OTP_expire_time, attempt: user.attempt, attempt_expire_time: Date.now() + 1000 * 60 * 60 });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.OTP_SENT_SUCCESS));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// verify otp logic 
module.exports.verifyOTP = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ email: req.body.email }, false);

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        user.verify_OTP_attempt++;

        if (Date.now() > user.verify_OTP_attempt_expire_time) {
            await userAuthService.updateUser(user.id, { verify_OTP_attempt: 0, verify_OTP_attempt_expire_time: null });
        }

        if (user.verify_OTP_attempt > 3) {
            return res.status(429).json(errorResponse(429, true, RepeatedMessages.OTP_TOO_MANY_ATTEMPT))
        }

        if (!req.body.OTP) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.OTP_REQUIRED))
        }

        if (Date.now() > user.OTP_expire_time) {
            return res.status(410).json(errorResponse(410, true, RepeatedMessages.OTP_EXPIRED))
        }

        await userAuthService.updateUser(user.id, { verify_OTP_attempt: user.verify_OTP_attempt, verify_OTP_attempt_expire_time: Date.now() + 1000 * 60 * 60 });

        if (req.body.OTP !== user.OTP) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.OTP_INVALID))
        }

        await userAuthService.updateUser(user.id, { OTP: 0, OTP_expire_time: null });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.OTP_VERIFIED_SUCCESS));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
}

// change password logic
module.exports.changePassword = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ email: req.body.email }, true);

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.USER_NOT_FOUND));
        }

        if (!req.body.new_password) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_PASSWORD_REQUIRED))
        }

        req.body.new_password = await bcrypt.hash(req.body.new_password, 11);

        const updatedPassword = await userAuthService.updateUser(user.id, { password: req.body.new_password });

        if (!updatedPassword) {
            return res.status(500).json(errorResponse(500, true, RepeatedMessages.USER_UPDATION_FAILED))
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_UPDATE_SUCCESS))
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
}

// fetch all admin 
module.exports.fetchAllUsers = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED));
        }

        const allUsers = await userAuthService.fetchAllUser({ isDelete: false, isActive: true });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.USER_FETCH_SUCCESS, allUsers));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// delete a user 
module.exports.deleteUser = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED));
        }

        const user = await userAuthService.findSingle({ _id: req.query.id, isDelete: false, isActive: true }, true);

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.USER_NOT_FOUND));
        }

        const deletedUser = await userAuthService.updateUser(user.id, { isDelete: true, isActive: false });

        if (!deletedUser) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_DELETION_FAILED));
        }

        return res.status(200).json(successResponse(400, false, RepeatedMessages.USER_DELETE_SUCCESS, deletedUser));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    }
}

// update user 
module.exports.updateUser = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED));
        }

        const user = await userAuthService.findSingle({ _id: req.query.id, isDelete: false, isActive: true }, true);

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.USER_NOT_FOUND));
        }

        req.body.updated_at = moment().format('MMMM Do YYYY, h:mm:ss A');

        const updatedUser = await userAuthService.updateUser(user.id, req.body);

        if (!updatedUser) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_UPDATION_FAILED))
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.USER_UPDATE_SUCCESS, updatedUser));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    }
}

// active or inactive user logic 
module.exports.activeOrInActiveUser = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED));
        }

        const user = await userAuthService.findSingle({ _id: req.query.id, isDelete: false }, true);

        if (!user) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.USER_NOT_FOUND));
        }

        const updatedUser = await userAuthService.updateUser(user.id, { isActive: !user.isActive });

        if (!updatedUser) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_UPDATION_FAILED));
        }

        return res.status(200).json(successResponse(200, false, `${updatedUser.first_name} ${updatedUser.last_name} is ${(!user.isActive) ? 'Active' : 'In Active'}`));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// user profile 
module.exports.userProfile = async (req, res) => {
    try {
        const user = await userAuthService.findSingle({ _id: req.query.id }, true);

        if (!user) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.USER_NOT_FOUND));
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.USER_FETCH_SUCCESS, user));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    }
}