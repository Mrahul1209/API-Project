const User = require("../../../model/user.model");

module.exports = class UserRegistration {

    // User registration logic 
    async registration(body) {
        try {
            return await User.create(body);
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    // find single user logic 
    async findSingle(data, isSelect) {
        try {
            if (!isSelect) {
                return await User.findOne(data);
            }

            return await User.findOne(data).select('_id first_name last_name email phone gender address');
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    // fetch all users 
    async fetchAllUser(data) {
        try {
            return await User.find(data).select('_id first_name last_name email phone gender address');
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    // update user logic 
    async updateUser(id, body) {
        try {
            return await User.findByIdAndUpdate(id, body, { new: true }).select('_id first_name last_name email phone gender address');
        } catch (err) {
            console.log("Error : ", err);
        }
    }
}