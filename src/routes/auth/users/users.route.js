const express = require('express');
const { register, login, forgotPassword, verifyOTP, changePassword, fetchAllUsers, deleteUser, updateUser, activeOrInActiveUser, userProfile } = require('../../../controller/auth/users/users.controller');

const usersRoute = express.Router();

// auth routes register and login 
usersRoute.post('/register', register);

// login user auth route 
usersRoute.post('/login', login);

// user forgot password route 
usersRoute.post('/forgot-password', forgotPassword);

// user verify otp route 
usersRoute.post('/verify-OTP', verifyOTP);

// user change password api route 
usersRoute.post('/change-password', changePassword);


// -------------------------------------------------

// fetch all users 
usersRoute.get('/', fetchAllUsers);

// delete a user 
usersRoute.delete('/', deleteUser);

// update user 
usersRoute.patch('/', updateUser);

// adtive or inactive user 
usersRoute.put('/', activeOrInActiveUser);

// user profile 
usersRoute.get('/profile', userProfile);

module.exports = usersRoute;