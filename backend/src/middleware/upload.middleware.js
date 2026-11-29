const multer = require("multer");
const appError = require("../utils/appError");

const storage = multer.memoryStorage();

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },

  fileFilter: (req, file, cb) => {
        if (!allowedMimeTypes.includes(file.mimetype)) {
            return cb(
                new appError(
                    "Only JPEG, PNG, and WebP images are allowed",
                    400
                )
            );
        }

        cb(null, true);
    },

});

module.exports = upload;