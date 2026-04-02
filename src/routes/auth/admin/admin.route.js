const express = require('express');
const { register, login, fetchAllAdmin, forgotPassword, verifyOTP, changePassword, deleteAdmin, updateAdmin, activeOrInActiveAdmin, adminProfile } = require('../../../controller/auth/admin/admin.controller');

const upload = require('../../../middleware/multer.middleware');

const adminRoute = express.Router();

// auth routes register 
adminRoute.post('/register', upload.single('profile_image'), register);

// to login route 
adminRoute.post('/login', login);

// to forget password route 
adminRoute.post('/forgot-password', forgotPassword);

// to verify otp 
adminRoute.post('/verify-otp', verifyOTP);

// change password route 
adminRoute.post('/change-password', changePassword);

// to fetch all admins 
adminRoute.get('/', fetchAllAdmin);

// to soft delete admin 
adminRoute.delete('/', deleteAdmin);

// to update admin 
adminRoute.patch('/', upload.single('profile_image'), updateAdmin);

// active or inactive admin 
adminRoute.put('/:id', activeOrInActiveAdmin);

adminRoute.get('/adminProfile', adminProfile);

module.exports = adminRoute;   