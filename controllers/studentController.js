import Student from '../models/studentModel.js';
import path from 'path';
import fs from 'fs/promises';
import { config } from '../config/filePath.js';
import archiver from 'archiver';
import { validationResult } from 'express-validator';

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

    const studentData = JSON.stringify(student, null, 2);
    archive.append(studentData, { name: `${student.admissionNumber}_details.json` });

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

// ✅ DOWNLOAD single document
export const downloadDocument = async (req, res) => {
  try {
    const { id, docId } = req.params;
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const document = student.documents.id(docId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const filePath = document.path;
    try {
      await fs.access(filePath);
      res.download(filePath, document.name);
    } catch {
      return res.status(404).json({ message: 'File not found on disk' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error while downloading document', error: error.message });
  }
};
