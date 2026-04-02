const multer = require('multer');

const { storage } = require('./storage.middleware');

const upload = multer({ storage });

module.exports = upload;