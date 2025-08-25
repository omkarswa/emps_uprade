const mongoose = require('mongoose');

const timeEntrySchema = new mongoose.Schema({
    employeeId: {
        type: Number,
        ref: 'Employee',
        required: true,
        index: true
    },
    checkIn: {
        type: Date,
        required: true,
        default: Date.now
    },
    checkOut: {
        type: Date
    },
    duration: {
        type: Number, // in minutes
        default: 0
    },
    status: {
        type: String,
        enum: ['Active', 'Completed', 'Missed'],
        default: 'Active'
    },
    notes: {
        type: String,
        trim: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: true
        }
    },
    ipAddress: {
        type: String,
        trim: true
    },
    deviceInfo: {
        type: String,
        trim: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index for geospatial queries
timeEntrySchema.index({ location: '2dsphere' });

// Pre-save hook to calculate duration when checking out
timeEntrySchema.pre('save', function(next) {
    if (this.isModified('checkOut') && this.checkOut) {
        const durationMs = this.checkOut - this.checkIn;
        this.duration = Math.floor(durationMs / (1000 * 60)); // Convert to minutes
        this.status = 'Completed';
    }
    next();
});

// Virtual for formatted check-in time
timeEntrySchema.virtual('formattedCheckIn').get(function() {
    return this.checkIn?.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
});

// Virtual for formatted check-out time
timeEntrySchema.virtual('formattedCheckOut').get(function() {
    if (!this.checkOut) return 'N/A';
    return this.checkOut.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
});

// Virtual for formatted duration
timeEntrySchema.virtual('formattedDuration').get(function() {
    if (!this.duration) return 'N/A';
    
    const hours = Math.floor(this.duration / 60);
    const minutes = this.duration % 60;
    
    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
});

// Static method to find active time entry for an employee
timeEntrySchema.statics.findActiveEntry = async function(employeeId) {
    return this.findOne({
        employeeId,
        status: 'Active',
        checkOut: { $exists: false }
    }).sort({ checkIn: -1 });
};

const TimeEntry = mongoose.model('TimeEntry', timeEntrySchema);

module.exports = TimeEntry;
