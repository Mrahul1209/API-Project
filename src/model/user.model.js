const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    first_name: {
        type: String,
        required: true
    },
    last_name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        unique: true,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    gender: {
        type: String,
        required: true,
    },
    address: {
        type: String,
        required: true,
    },
    OTP: {
        type: Number,
        default: 0,
    },
    OTP_expire_time: {
        type: Date,
        default: null
    },
    attempt: {
        type: Number,
        default: 0,
    },
    attempt_expire_time: {
        type: Date,
        default: null
    },
    verify_OTP_attempt: {
        type: Number,
        default: 0,
    },
    verify_OTP_attempt_expire_time: {
        type: Date,
        default: null
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    isDelete: {
        type: Boolean,
        default: false,
    },
    created_at: {
        type: String,
    },
    updated_at: {
        type: String,
    }
});

module.exports = mongoose.model('User', userSchema, 'User');