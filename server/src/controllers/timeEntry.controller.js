const TimeEntry = require('../models/TimeEntry');
const Employee = require('../models/Employee');
const { validationResult } = require('express-validator');

// Create a new time entry
exports.createTimeEntry = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { employeeId, checkIn, notes, location, ipAddress, deviceInfo } = req.body;
        
        // Check if employee exists
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Check if employee already has an active time entry
        const activeEntry = await TimeEntry.findOne({
            employeeId,
            status: 'Active',
            checkOut: { $exists: false }
        });

        if (activeEntry) {
            return res.status(400).json({ 
                message: 'Employee already has an active time entry',
                activeEntryId: activeEntry._id
            });
        }

        // Create new time entry
        const timeEntry = new TimeEntry({
            employeeId,
            checkIn: checkIn || new Date(),
            notes,
            location: {
                type: 'Point',
                coordinates: location?.coordinates || [0, 0] // [longitude, latitude]
            },
            ipAddress,
            deviceInfo,
            status: 'Active'
        });

        await timeEntry.save();

        // Update employee's clock-in status
        employee.isClockedIn = true;
        employee.lastCheckIn = timeEntry.checkIn;
        await employee.save();

        res.status(201).json({
            message: 'Time entry created successfully',
            timeEntry
        });
    } catch (error) {
        console.error('Error creating time entry:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Update an existing time entry
exports.updateTimeEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const { checkIn, checkOut, notes, status } = req.body;

        const timeEntry = await TimeEntry.findById(id);
        if (!timeEntry) {
            return res.status(404).json({ message: 'Time entry not found' });
        }

        // Update fields if provided
        if (checkIn) timeEntry.checkIn = new Date(checkIn);
        if (checkOut) timeEntry.checkOut = new Date(checkOut);
        if (notes !== undefined) timeEntry.notes = notes;
        if (status) timeEntry.status = status;

        // If checkOut is being set, calculate duration and update status
        if (checkOut) {
            timeEntry.duration = Math.floor((new Date(checkOut) - timeEntry.checkIn) / (1000 * 60)); // in minutes
            timeEntry.status = 'Completed';
            
            // Update employee's clock-in status
            const employee = await Employee.findById(timeEntry.employeeId);
            if (employee) {
                employee.isClockedIn = false;
                await employee.save();
            }
        }

        await timeEntry.save();
        
        // Update employee's total hours worked
        if (employee) {
            await employee.updateTotalHoursWorked();
        }

        res.json({
            message: 'Time entry updated successfully',
            timeEntry
        });
    } catch (error) {
        console.error('Error updating time entry:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get time entry by ID
exports.getTimeEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const timeEntry = await TimeEntry.findById(id).populate('employeeId', 'name email');
        
        if (!timeEntry) {
            return res.status(404).json({ message: 'Time entry not found' });
        }

        res.json(timeEntry);
    } catch (error) {
        console.error('Error getting time entry:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get all time entries with optional filters
exports.getTimeEntries = async (req, res) => {
    try {
        const { employeeId, startDate, endDate, status, page = 1, limit = 10 } = req.query;
        
        const query = {};
        if (employeeId) query.employeeId = employeeId;
        if (status) query.status = status;
        
        // Date range filter
        if (startDate || endDate) {
            query.checkIn = {};
            if (startDate) query.checkIn.$gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                query.checkIn.$lte = end;
            }
        }

        const options = {
            page: parseInt(page, 10),
            limit: parseInt(limit, 10),
            sort: { checkIn: -1 },
            populate: {
                path: 'employeeId',
                select: 'name email department role'
            }
        };

        const timeEntries = await TimeEntry.paginate(query, options);
        
        res.json({
            total: timeEntries.totalDocs,
            page: timeEntries.page,
            totalPages: timeEntries.totalPages,
            data: timeEntries.docs
        });
    } catch (error) {
        console.error('Error getting time entries:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Delete a time entry
exports.deleteTimeEntry = async (req, res) => {
    try {
        const { id } = req.params;
        const timeEntry = await TimeEntry.findByIdAndDelete(id);
        
        if (!timeEntry) {
            return res.status(404).json({ message: 'Time entry not found' });
        }

        // If this was an active time entry, update the employee's status
        if (timeEntry.status === 'Active' && !timeEntry.checkOut) {
            const employee = await Employee.findById(timeEntry.employeeId);
            if (employee) {
                employee.isClockedIn = false;
                await employee.save();
            }
        }

        res.json({ message: 'Time entry deleted successfully' });
    } catch (error) {
        console.error('Error deleting time entry:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get employee's current status (active time entry, total hours, etc.)
exports.getEmployeeStatus = async (req, res) => {
    try {
        const { employeeId } = req.params;
        
        // Get employee
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        // Get active time entry if exists
        const activeEntry = await TimeEntry.findOne({
            employeeId,
            status: 'Active',
            checkOut: { $exists: false }
        }).sort({ checkIn: -1 });

        // Get today's time entries
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todaysEntries = await TimeEntry.find({
            employeeId,
            checkIn: { $gte: today },
            status: 'Completed'
        }).sort({ checkIn: -1 });

        // Calculate today's total minutes worked
        const todaysMinutes = todaysEntries.reduce((total, entry) => total + (entry.duration || 0), 0);

        // Get weekly total
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week (Sunday)
        weekStart.setHours(0, 0, 0, 0);
        
        const weeklyEntries = await TimeEntry.find({
            employeeId,
            checkIn: { $gte: weekStart },
            status: 'Completed'
        });
        
        const weeklyMinutes = weeklyEntries.reduce((total, entry) => total + (entry.duration || 0), 0);

        res.json({
            employee: {
                id: employee._id,
                name: employee.name,
                email: employee.email,
                department: employee.department,
                role: employee.role,
                isClockedIn: employee.isClockedIn,
                lastCheckIn: employee.lastCheckIn,
                totalHoursWorked: employee.totalHoursWorked || 0
            },
            activeTimeEntry: activeEntry,
            todaysMinutes,
            weeklyMinutes,
            lastFiveEntries: await TimeEntry.find({ employeeId })
                .sort({ checkIn: -1 })
                .limit(5)
                .select('checkIn checkOut duration status')
        });
    } catch (error) {
        console.error('Error getting employee status:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get time entries summary (for reports/dashboard)
exports.getTimeSummary = async (req, res) => {
    try {
        const { employeeId, startDate, endDate } = req.query;
        
        const match = {};
        if (employeeId) match.employeeId = employeeId;
        match.status = 'Completed';
        
        // Date range filter
        if (startDate || endDate) {
            match.checkIn = {};
            if (startDate) match.checkIn.$gte = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                match.checkIn.$lte = end;
            }
        }

        const summary = await TimeEntry.aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        year: { $year: '$checkIn' },
                        month: { $month: '$checkIn' },
                        day: { $dayOfMonth: '$checkIn' },
                        employeeId: '$employeeId'
                    },
                    totalMinutes: { $sum: '$duration' },
                    entries: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: 'employees',
                    localField: '_id.employeeId',
                    foreignField: '_id',
                    as: 'employee'
                }
            },
            { $unwind: '$employee' },
            {
                $project: {
                    _id: 0,
                    date: {
                        $dateFromParts: {
                            year: '$_id.year',
                            month: '$_id.month',
                            day: '$_id.day'
                        }
                    },
                    employeeId: '$_id.employeeId',
                    employeeName: { $concat: ['$employee.name'] },
                    totalMinutes: 1,
                    totalHours: { $divide: ['$totalMinutes', 60] },
                    entries: 1
                }
            },
            { $sort: { date: -1 } }
        ]);

        res.json(summary);
    } catch (error) {
        console.error('Error getting time summary:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
