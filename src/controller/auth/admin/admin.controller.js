const AdminRegistration = require("../../../services/auth/admin/admin.service");
const { RepeatedMessages } = require("../../../utils/msg");
const { successResponse, errorResponse } = require("../../../utils/response");

const moment = require('moment');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sendEmail, sendRegisterAdminMail } = require("../../../middleware/nodemailer");
const cloudinary = require('cloudinary');

const adminRegistration = new AdminRegistration();

// admin registration logic 
module.exports.register = async (req, res) => {
    try {
        const admin = await adminRegistration.findSingle({ email: req.body.email }, true);

        if (admin) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.ADMIN_ALREADY_EXISTS));
        }

        req.body.created_at = moment().format('MMMM Do YYYY, h:mm:ss A');
        req.body.updated_at = moment().format('MMMM Do YYYY, h:mm:ss A');

        const password = req.body.password;
        req.body.password = await bcrypt.hash(req.body.password, 10);

        console.log(req.file);

        req.body.profile_image = req.file.filename;
        req.body.profile_image_url = req.file.path;

        const newAdmin = await adminRegistration.registration(req.body);

        if (!newAdmin) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.ADMIN_REGISTRATION_FAILED));
        }

        sendRegisterAdminMail(req.body.email, password)

        return res.status(201).json(successResponse(201, false, RepeatedMessages.ADMIN_REGISTRATION_SUCCESS));
    } catch (err) {
        console.log("Error : ", err)
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// admin login logic 
module.exports.login = async (req, res) => {
    try {
        const admin = await adminRegistration.findSingle({ email: req.body.email, isDelete: false, isActive: true }, false);

        if (!admin) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        const isMatch = await bcrypt.compare(req.body.password, admin.password);

        if (!isMatch) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ADMIN_LOGIN_FAILED))
        }

        const payload = {
            id: admin.id,
            isAdmin: true,
        }

        const token = jwt.sign(payload, process.env.JWT_SECRET_KEY, { expiresIn: '1d' });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_LOGIN_SUCCESS, token));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// forgot password route 
module.exports.forgotPassword = async (req, res) => {
    try {
        const admin = await adminRegistration.findSingle({ email: req.body.email, isDelete: false, isActive: true }, false)

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND))
        }

        const OTP = Math.floor(100000 + Math.random() * 900000);

        if (Date.now() > admin.attempt_expire_time) {
            await adminRegistration.updateAdmin(admin.id, { attempt: 0, attempt_expire_time: null })
        }

        if (admin.attempt >= 3) {
            return res.status(429).json(errorResponse(429, true, RepeatedMessages.OTP_TOO_MANY_ATTEMPT));
        }

        sendEmail(OTP, admin.email);

        admin.attempt++;

        const OTP_expire_time = new Date(Date.now() + 1000 * 60 * 2);

        await adminRegistration.updateAdmin(admin.id, { OTP, OTP_expire_time, attempt: admin.attempt, attempt_expire_time: Date.now() + 1000 * 60 * 60 });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.OTP_SENT_SUCCESS));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// verify otp logic 
module.exports.verifyOTP = async (req, res) => {
    try {
        const admin = await adminRegistration.findSingle({ email: req.body.email, isDelete: false, isActive: true }, false);

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        admin.verify_OTP_attempt++;

        if (Date.now() > admin.verify_OTP_attempt_expire_time) {
            await adminRegistration.updateAdmin(admin.id, { verify_OTP_attempt: 0, verify_OTP_attempt_expire_time: null });
        }

        if (admin.verify_OTP_attempt > 3) {
            return res.status(429).json(errorResponse(429, true, RepeatedMessages.OTP_TOO_MANY_ATTEMPT))
        }

        if (!req.body.OTP) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.OTP_REQUIRED))
        }

        if (Date.now() > admin.OTP_expire_time) {
            return res.status(410).json(errorResponse(410, true, RepeatedMessages.OTP_EXPIRED))
        }

        await adminRegistration.updateAdmin(admin.id, { verify_OTP_attempt: admin.verify_OTP_attempt, verify_OTP_attempt_expire_time: Date.now() + 1000 * 60 * 60 });

        if (req.body.OTP !== admin.OTP) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.OTP_INVALID))
        }

        await adminRegistration.updateAdmin(admin.id, { OTP: 0, OTP_expire_time: null });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.OTP_VERIFIED_SUCCESS));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
}

// change password logic
module.exports.changePassword = async (req, res) => {
    try {
        const admin = await adminRegistration.findSingle({ email: req.body.email, isDelete: false, isActive: true }, true);

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        if (!req.body.new_password) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.ADMIN_PASSWORD_REQUIRED))
        }

        req.body.new_password = await bcrypt.hash(req.body.new_password, 11);

        const updatedPassword = await adminRegistration.updateAdmin(admin.id, { password: req.body.new_password });

        if (!updatedPassword) {
            return res.status(500).json(errorResponse(500, true, RepeatedMessages.ADMIN_UPDATION_FAILED))
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_UPDATE_SUCCESS))
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
}


// ------------------------------------------------------

// fetch all admin 
module.exports.fetchAllAdmin = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED))
        }

        const allAdmin = await adminRegistration.fetchAllAdmin({ isDelete: false, isActive: true });

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_FETCH_SUCCESS, allAdmin));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// soft delete admin 
module.exports.deleteAdmin = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED))
        }

        const admin = await adminRegistration.findSingle({ _id: req.query.id, isDelete: false, isActive: true }, true);

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        const deletedAdmin = await adminRegistration.updateAdmin(admin.id, { isDelete: true, isActive: false });

        if (!deletedAdmin) {
            return res.status(400).json(errorResponse(400, true, RepeatedMessages.ADMIN_DELETION_FAILED));
        }

        return res.status(200).json((successResponse(200, false, RepeatedMessages.ADMIN_DELETE_SUCCESS, deletedAdmin)));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// update admin 
module.exports.updateAdmin = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED))
        }

        const admin = await adminRegistration.findSingle({ _id: req.query.id, isDelete: false, isActive: true }, true);

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        if (req.file) {
            req.body.profile_image = req.file.filename;
            req.body.profile_image_url = req.file.path;
        }

        req.body.updated_at = moment().format('DD/MM/YY, h:mm:ss A');

        const updatedAdmin = await adminRegistration.updateAdmin(req.query.id, req.body);

        if (req.file) {
            await cloudinary.uploader.destroy(updatedAdmin.profile_image);
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_UPDATE_SUCCESS));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// active or inactive admin 
module.exports.activeOrInActiveAdmin = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED))
        }

        const admin = await adminRegistration.findSingle({ _id: req.params.id, isDelete: false }, true);

        if (!admin) {
            return res.status(404).json(errorResponse(404, true, RepeatedMessages.ADMIN_NOT_FOUND));
        }

        const updatedAdmin = await adminRegistration.updateAdmin(req.params.id, { isActive: !admin.isActive });

        return res.status(200).json(successResponse(200, false, `${updatedAdmin.first_name} ${updatedAdmin.last_name} is ${updatedAdmin.isActive ? 'active' : 'inactive'}`));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};

// admin profile
module.exports.adminProfile = async (req, res) => {
    try {
        if (req.user) {
            return res.status(401).json(errorResponse(401, true, RepeatedMessages.ACCESS_DENIED))
        }

        return res.status(200).json(successResponse(200, false, RepeatedMessages.ADMIN_PROFILE_FETCH_SUCCESS, req.admin));
    } catch (err) {
        console.log(err);
        return res.status(500).json(errorResponse(500, true, RepeatedMessages.INTERNAL_SERVER_ERROR));
    };
};