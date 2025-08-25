// models/Employee.js
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address']
  },
  phone: {
    type: String,
    trim: true
  },
  department: {
    type: String,
    required: true,
    enum: ['Engineering', 'HR', 'Marketing', 'Sales', 'Operations', 'Management'],
    default: 'Operations'
  },
  role: {
    type: String,
    required: true,
    enum: ['CEO', 'Manager', 'Team Lead', 'Developer', 'Designer', 'Other'],
    default: 'Other'
  },
  status: { 
    type: String, 
    enum: ['Active', 'On Leave', 'Inactive'],
    default: 'Active' 
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  managerId: {
    type: Number,
    ref: 'Employee'
  },
  isClockedIn: {
    type: Boolean,
    default: false
  },
  lastCheckIn: {
    type: Date
  },
  totalHoursWorked: {
    type: Number, // in minutes
    default: 0
  },
  team: [{
    type: Number,
    ref: 'Employee'
  }],
  position: {
    type: String,
    trim: true
  },
  salary: {
    type: Number,
    min: 0
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  emergencyContact: {
    name: String,
    relationship: String,
    phone: String
  },
  profilePicture: String,
  skills: [String],
  bio: {
    type: String,
    trim: true
  },
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
    default: 'Prefer not to say'
  },
  workLocation: {
    type: String,
    enum: ['Office', 'Remote', 'Hybrid'],
    default: 'Office'
  },
  employmentType: {
    type: String,
    enum: ['Full-time', 'Part-time', 'Contract', 'Intern'],
    default: 'Full-time'
  },
  documents: [{
    name: String,
    fileUrl: String,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  lastActive: Date,
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false }
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    }
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    select: false
  },
  passwordResetToken: String,
  passwordResetExpires: Date,
  emailVerificationToken: String,
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: String,
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  timezone: {
    type: String,
    default: 'UTC'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
employeeSchema.virtual('fullName').get(function() {
  return this.name;
});

// Virtual for employee's time entries
employeeSchema.virtual('timeEntries', {
  ref: 'TimeEntry',
  localField: '_id',
  foreignField: 'employeeId'
});

// Virtual for team members (if this employee is a manager)
employeeSchema.virtual('teamMembers', {
  ref: 'Employee',
  localField: '_id',
  foreignField: 'managerId'
});

// Method to get today's time entries
employeeSchema.methods.getTodaysTimeEntries = async function() {
  const TimeEntry = mongoose.model('TimeEntry');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return await TimeEntry.find({
    employeeId: this._id,
    checkIn: { $gte: today }
  }).sort({ checkIn: -1 });
};

// Method to get time entries for a date range
employeeSchema.methods.getTimeEntries = async function(startDate, endDate) {
  const TimeEntry = mongoose.model('TimeEntry');
  const query = { employeeId: this._id };
  
  if (startDate || endDate) {
    query.checkIn = {};
    if (startDate) query.checkIn.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.checkIn.$lte = end;
    }
  }
  
  return await TimeEntry.find(query).sort({ checkIn: -1 });
};

// Method to get active time entry
employeeSchema.methods.getActiveTimeEntry = async function() {
  const TimeEntry = mongoose.model('TimeEntry');
  return await TimeEntry.findOne({
    employeeId: this._id,
    status: 'Active',
    checkOut: { $exists: false }
  }).sort({ checkIn: -1 });
};

// Method to update total hours worked
employeeSchema.methods.updateTotalHoursWorked = async function() {
  const TimeEntry = mongoose.model('TimeEntry');
  const result = await TimeEntry.aggregate([
    {
      $match: {
        employeeId: this._id,
        status: 'Completed'
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$duration' }
      }
    }
  ]);
  
  if (result.length > 0) {
    this.totalHoursWorked = result[0].total || 0;
    await this.save();
  }
  
  return this.totalHoursWorked;
};

// Pre-save hook to ensure email is lowercase
employeeSchema.pre('save', function(next) {
  if (this.isModified('email')) {
    this.email = this.email.toLowerCase();
  }
  next();
});

// Indexes
employeeSchema.index({ email: 1 }, { unique: true });
employeeSchema.index({ department: 1 });
employeeSchema.index({ role: 1 });
employeeSchema.index({ status: 1 });
employeeSchema.index({ managerId: 1 });

const Employee = mongoose.model('Employee', employeeSchema);

module.exports = Employee;
