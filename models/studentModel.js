import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  admissionNumber: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  mobileNumber: { type: String, required: true },
  department: { type: String, required: true },
  year: { type: String, required: true },
  dob: { type: Date, required: true },
  gender: { type: String, required: true },
  address: { type: String, required: true },
  guardianContact: { type: String, required: true },
  photo: { type: String } // optional
}, { timestamps: true });

const Student = mongoose.model('Student', studentSchema);

export default Student;
