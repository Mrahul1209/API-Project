const Admin = require("../../../model/admin.model");

module.exports = class AdminRegistration {

    // admin registration logic 
    async registration(body) {
        try {
            return await Admin.create(body);
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    // find single admin logic 
    async findSingle(data, isSelect) {
        try {
            if (!isSelect) {
                return await Admin.findOne(data);
            }
            return await Admin.findOne(data).select('_id first_name last_name email phone isActive created_at updated_at');
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    async fetchAllAdmin(data) {
        try {
            return await Admin.find(data).select('_id first_name last_name email phone');
        } catch (err) {
            console.log("Error : ", err);
        }
    }

    async updateAdmin(id, body) {
        try {
            return await Admin.findByIdAndUpdate(id, body).select('_id first_name last_name email phone profile_image created_at updated_at isActive');
        } catch (err) {
            console.log("Error : ", err);
        }
    }
}