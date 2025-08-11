import Student from '../models/studentModel.js';
import path from 'path';
import fs from 'fs/promises';
import { config } from '../config/filePath.js';
import archiver from 'archiver';
import { validationResult } from 'express-validator';
import PDFDocument from 'pdfkit';


// ✅ GET all students
export const getStudents = async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching students', error: error.message });
  }
};

// ✅ CREATE new student
export const createStudent = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ message: 'Validation failed', errors: errors.array() });
  }

  try {
    const {
      admissionNumber,
      name,
      email,
      mobileNumber,
      department,
      year,
      dob,
      gender,
      address,
      guardianContact,
    } = req.body;

    const existing = await Student.findOne({ admissionNumber });
    if (existing) {
      return res.status(409).json({ message: 'Student with this admission number already exists' });
    }

    const photo = req.files?.photo ? `/uploads/${req.files.photo[0].filename}` : '';
    const documents = req.files?.documents || [];

    const studentFolder = path.join(config.storagePath, admissionNumber, 'documents');
    await fs.mkdir(studentFolder, { recursive: true });

    const documentMetadata = documents.map(file => ({
      name: file.originalname,
      path: path.join(studentFolder, file.filename).replace(/\\/g, '/'),
    }));

    for (const file of documents) {
      const tempPath = file.path;
      const destPath = path.join(studentFolder, file.filename);
      await fs.rename(tempPath, destPath);
    }

    const student = new Student({
      admissionNumber,
      name,
      email,
      mobileNumber,
      department,
      year,
      dob,
      gender,
      address,
      guardianContact,
      photo,
      documents: documentMetadata,
    });

    await student.save();
    res.status(201).json({ message: 'Student created successfully', student });
  } catch (error) {
    res.status(500).json({ message: 'Error while creating student', error: error.message });
  }
};

// ✅ UPDATE student
export const updateStudent = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ message: 'Validation failed', errors: errors.array() });
  }

  try {
    const { id } = req.params;
    const {
      admissionNumber,
      name,
      email,
      mobileNumber,
      department,
      year,
      dob,
      gender,
      address,
      guardianContact,
    } = req.body;

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const photo = req.files?.photo ? `/uploads/${req.files.photo[0].filename}` : undefined;
    const documents = req.files?.documents || [];

    const studentFolder = path.join(config.storagePath, admissionNumber, 'documents');
    await fs.mkdir(studentFolder, { recursive: true });

    const newDocumentMetadata = documents.map(file => ({
      name: file.originalname,
      path: path.join(studentFolder, file.filename).replace(/\\/g, '/'),
    }));

    for (const file of documents) {
      const tempPath = file.path;
      const destPath = path.join(studentFolder, file.filename);
      await fs.rename(tempPath, destPath);
    }

    // Update fields
    student.admissionNumber = admissionNumber;
    student.name = name;
    student.email = email;
    student.mobileNumber = mobileNumber;
    student.department = department;
    student.year = year;
    student.dob = dob;
    student.gender = gender;
    student.address = address;
    student.guardianContact = guardianContact;

    if (photo) {
      student.photo = photo;
    }

    if (documents.length > 0) {
      student.documents.push(...newDocumentMetadata);
    }

    await student.save();
    res.status(200).json({ message: 'Student updated successfully', student });
  } catch (error) {
    res.status(500).json({ message: 'Error while updating student', error: error.message });
  }
};

// ✅ DELETE student
export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const studentFolder = path.join(config.storagePath, student.admissionNumber);
    await fs.rm(studentFolder, { recursive: true, force: true });

    await Student.findByIdAndDelete(id);
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error while deleting student', error: error.message });
  }
};

// ✅ DOWNLOAD all student data + docs as ZIP
// ✅ DOWNLOAD all student data + docs as ZIP (PDF instead) + PHOTO
export const downloadStudentData = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const studentFolder = path.join(config.storagePath, student.admissionNumber, 'documents');
    const archive = archiver('zip', { zlib: { level: 9 } });

    res.attachment(`${student.admissionNumber}_data.zip`);
    archive.pipe(res);

    // ✅ Generate PDF with student details + PHOTO
    const pdfBuffer = await new Promise((resolve, reject) => {
      const doc = new PDFDocument();
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
      doc.on('error', reject);

      doc.fontSize(18).text('Student Details', { underline: true });
      doc.moveDown();

      // ✅ Add student photo if exists
      if (student.photo) {
        try {
          // Ensure correct path (photo is stored as /uploads/... so adjust to local path)
          const photoPath = path.join(process.cwd(), student.photo);
          doc.image(photoPath, {
            fit: [120, 120],
            align: 'center',
            valign: 'center'
          });
          doc.moveDown();
        } catch (err) {
          console.warn(`Photo not found: ${student.photo}`);
        }
      }

      doc.fontSize(12).text(`Admission Number: ${student.admissionNumber}`);
      doc.text(`Name: ${student.name}`);
      doc.text(`Email: ${student.email}`);
      doc.text(`Mobile Number: ${student.mobileNumber}`);
      doc.text(`Department: ${student.department}`);
      doc.text(`Year: ${student.year}`);
      doc.text(`DOB: ${student.dob}`);
      doc.text(`Gender: ${student.gender}`);
      doc.text(`Address: ${student.address}`);
      doc.text(`Guardian Contact: ${student.guardianContact}`);

      doc.end();
    });

    // Add the generated PDF to the zip
    archive.append(pdfBuffer, { name: `${student.admissionNumber}_details.pdf` });

    // ✅ Add documents to the ZIP
    for (const doc of student.documents) {
      const filePath = doc.path;
      try {
        await fs.access(filePath);
        archive.file(filePath, { name: `documents/${doc.name}` });
      } catch (err) {
        console.warn(`Document not found: ${filePath}`);
      }
    }

    await archive.finalize();
  } catch (error) {
    res.status(500).json({ message: 'Error while downloading data', error: error.message });
  }
};


