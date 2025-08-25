const Employee = require('../models/Employee');
const mongoose = require('mongoose');
const fs = require('fs').promises;
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/employees.json');
let isSyncing = false;

// Helper function to get TimeEntry model to avoid circular dependency
function getTimeEntryModel() {
  return mongoose.model('TimeEntry');
}

// Helper function to sync with JSON file
async function syncWithJsonFile() {
    if (isSyncing) return;
    isSyncing = true;
    
    try {
        const employees = await Employee.find({}).populate('team');
        const plainEmployees = employees.map(doc => ({
            _id: doc._id,
            name: doc.name,
            email: doc.email,
            phone: doc.phone,
            department: doc.department,
            role: doc.role,
            status: doc.status,
            isClockedIn: doc.isClockedIn,
            lastCheckIn: doc.lastCheckIn,
            totalHoursWorked: doc.totalHoursWorked,
            team: doc.team
        }));
        
        const currentData = JSON.stringify(plainEmployees, null, 2);
        let existingData = '[]';
        
        try {
            existingData = await fs.readFile(DATA_FILE, 'utf8');
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
        
        if (currentData !== existingData) {
            await fs.writeFile(DATA_FILE, currentData);
            console.log('✅ Successfully synced with JSON file');
        }
    } catch (error) {
        console.error('❌ Error syncing with JSON file:', error.message);
        throw error;
    } finally {
        isSyncing = false;
    }
}

// Get all employees with optional filters
exports.getAllEmployees = async (req, res) => {
    try {
        const { department, status, role, search } = req.query;
        const query = {};
        
        if (department) query.department = department;
        if (status) query.status = status;
        if (role) query.role = role;
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        
        const employees = await Employee.find(query).populate('team');
        res.json(employees);
    } catch (error) {
        console.error('Error getting employees:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get single employee with time entries
exports.getEmployeeById = async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id).populate('team');
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        // Get time entries for this employee
        const TimeEntry = getTimeEntryModel();
        const timeEntries = await TimeEntry.find({ employeeId: employee._id })
            .sort({ checkIn: -1 })
            .limit(10);
            
        res.json({ ...employee.toObject(), timeEntries });
    } catch (error) {
        console.error('Error getting employee:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Create new employee
exports.createEmployee = async (req, res) => {
    try {
        const employee = new Employee(req.body);
        await employee.save();
        await syncWithJsonFile();
        res.status(201).json(employee);
    } catch (error) {
        console.error('Error creating employee:', error);
        res.status(400).json({ message: 'Error creating employee', error: error.message });
    }
};

// Update employee
exports.updateEmployee = async (req, res) => {
    try {
        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        await syncWithJsonFile();
        res.json(employee);
    } catch (error) {
        console.error('Error updating employee:', error);
        res.status(400).json({ message: 'Error updating employee', error: error.message });
    }
};

// Delete employee
exports.deleteEmployee = async (req, res) => {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        // Delete associated time entries
        const TimeEntry = getTimeEntryModel();
        await TimeEntry.deleteMany({ employeeId: employee._id });
        
        await syncWithJsonFile();
        res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
        console.error('Error deleting employee:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Time tracking methods
exports.clockIn = async (req, res) => {
    try {
        const { employeeId, notes, location, ipAddress, deviceInfo } = req.body;
        
        // Check if employee exists
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        // Check if already clocked in
        if (employee.isClockedIn) {
            return res.status(400).json({ message: 'Employee is already clocked in' });
        }
        
        // Create new time entry
        const TimeEntry = getTimeEntryModel();
        const timeEntry = new TimeEntry({
            employeeId: employee._id,
            checkIn: new Date(),
            notes,
            location: location || { type: 'Point', coordinates: [0, 0] },
            ipAddress,
            deviceInfo,
            status: 'Active'
        });
        
        await timeEntry.save();
        
        // Update employee status
        employee.isClockedIn = true;
        employee.lastCheckIn = timeEntry.checkIn;
        await employee.save();
        
        await syncWithJsonFile();
        res.status(201).json(timeEntry);
    } catch (error) {
        console.error('Error clocking in:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.clockOut = async (req, res) => {
    try {
        const { employeeId, notes } = req.body;
        
        // Check if employee exists
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        
        // Check if already clocked out
        if (!employee.isClockedIn) {
            return res.status(400).json({ message: 'Employee is not clocked in' });
        }
        
        // Find active time entry
        const TimeEntry = getTimeEntryModel();
        const timeEntry = await TimeEntry.findOne({
            employeeId: employee._id,
            status: 'Active',
            checkOut: { $exists: false }
        }).sort({ checkIn: -1 });
        
        if (!timeEntry) {
            return res.status(400).json({ message: 'No active time entry found' });
        }
        
        // Update time entry
        timeEntry.checkOut = new Date();
        timeEntry.notes = notes || timeEntry.notes;
        timeEntry.duration = Math.floor((timeEntry.checkOut - timeEntry.checkIn) / (1000 * 60)); // in minutes
        timeEntry.status = 'Completed';
        
        await timeEntry.save();
        
        // Update employee status
        employee.isClockedIn = false;
        employee.totalHoursWorked = (employee.totalHoursWorked || 0) + timeEntry.duration;
        await employee.save();
        
        await syncWithJsonFile();
        res.json(timeEntry);
    } catch (error) {
        console.error('Error clocking out:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get team members for a manager
exports.getTeamMembers = async (req, res) => {
    try {
        const { managerId } = req.params;
        const teamMembers = await Employee.find({ managerId });
        res.json(teamMembers);
    } catch (error) {
        console.error('Error getting team members:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get time entries for an employee
exports.getEmployeeTimeEntries = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { startDate, endDate, limit = 10, page = 1 } = req.query;
        
        const query = { employeeId };
        
        // Add date range filter if provided
        if (startDate || endDate) {
            query.checkIn = {};
            if (startDate) query.checkIn.$gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                query.checkIn.$lte = end;
            }
        }
        
        const TimeEntry = getTimeEntryModel();
        const timeEntries = await TimeEntry.find(query)
            .sort({ checkIn: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));
            
        const total = await TimeEntry.countDocuments(query);
        
        res.json({
            data: timeEntries,
            pagination: {
                total,
                page: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('Error getting time entries:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Initialize JSON file with existing data
exports.initializeJsonFile = async () => {
    try {
        await syncWithJsonFile();
        console.log('JSON file initialized successfully');
    } catch (error) {
        console.error('Error initializing JSON file:', error);
    }
};
