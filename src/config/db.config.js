const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_DB_URI).then(() => {
    console.log("DB is connected successfully...");
}).catch(err => {
    console.log("DB connection failed...");
    console.log("Error : ", err)
}) 