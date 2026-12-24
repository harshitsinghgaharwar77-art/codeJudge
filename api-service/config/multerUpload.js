const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const safeOriginal = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${file.fieldname}-${safeOriginal}`);
  },
});

const upload = multer({ storage });

const uploadQuestionFiles = upload.fields([
  { name: 'input_file', maxCount: 1 },
  { name: 'solution_file', maxCount: 1 },
]);

module.exports = upload;
module.exports.uploadQuestionFiles = uploadQuestionFiles;
