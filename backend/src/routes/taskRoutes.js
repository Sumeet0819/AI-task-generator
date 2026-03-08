const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const taskController = require('../controllers/taskController');

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// 20MB limit
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }
});

router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.post('/tasks/generate', upload.single('file'), taskController.generateTasks);

module.exports = router;
