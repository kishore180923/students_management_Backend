import express from 'express';
import multer from 'multer';
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  downloadStudentData,
  downloadDocument,
} from '../controllers/studentController.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { config } from '../config/filePath.js';

const router = express.Router();

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists for temporary storage
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// File storage settings
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir); // Temporary storage before moving to student folder
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (file.fieldname === 'photo' && !/jpeg|jpg|png|gif/.test(file.mimetype)) {
      return cb(new Error('Photo: Images only!'));
    }
    if (file.fieldname === 'documents' && !/pdf/.test(file.mimetype)) {
      return cb(new Error('Documents: PDF only!'));
    }
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Invalid file type!'));
  },
});

// Routes
router.get('/', getStudents);
router.post('/', upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documents', maxCount: 10 },
]), createStudent);
router.put('/:id', upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'documents', maxCount: 10 },
]), updateStudent);
router.delete('/:id', deleteStudent);
router.get('/:id/download', downloadStudentData);
router.get('/:id/document/:docId', downloadDocument);

export default router;