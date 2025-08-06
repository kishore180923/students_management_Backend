import Student from '../models/studentModel.js';
import path from 'path';

// ✅ GET all students
export const getStudents = async (req, res) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ CREATE new student
export const createStudent = async (req, res) => {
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
      guardianContact
    } = req.body;

    const photo = req.file ? `/uploads/${req.file.filename}` : '';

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
      photo
    });

    await student.save();
    res.status(201).json(student);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ✅ UPDATE student
export const updateStudent = async (req, res) => {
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

    const photo = req.file ? `/uploads/${req.file.filename}` : undefined;

    const updateData = {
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
    };

    if (photo) {
      updateData.photo = photo;
    }

    const student = await Student.findByIdAndUpdate(id, updateData, { new: true });
    res.status(200).json(student);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ✅ DELETE student
export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    await Student.findByIdAndDelete(id);
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
