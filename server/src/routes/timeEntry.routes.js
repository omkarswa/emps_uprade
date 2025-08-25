const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const timeEntryController = require('../controllers/timeEntry.controller');

// Middleware to validate ID
const validateId = [
    param('id').isNumeric().withMessage('ID must be a number'),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        next();
    }
];

// Create a new time entry
router.post(
    '/',
    [
        body('employeeId').isNumeric().withMessage('Employee ID must be a number'),
        body('checkIn').optional().isISO8601().withMessage('Invalid date format'),
        body('location.coordinates')
            .optional()
            .isArray({ min: 2, max: 2 })
            .withMessage('Location must be an array of [longitude, latitude]'),
        body('ipAddress').optional().isIP().withMessage('Invalid IP address'),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            next();
        }
    ],
    timeEntryController.createTimeEntry
);

// Get all time entries with optional filters
router.get(
    '/',
    [
        query('employeeId').optional().isNumeric().withMessage('Employee ID must be a number'),
        query('startDate').optional().isISO8601().withMessage('Invalid start date format'),
        query('endDate').optional().isISO8601().withMessage('Invalid end date format'),
        query('status').optional().isIn(['Active', 'Completed', 'Missed']).withMessage('Invalid status'),
        query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            next();
        }
    ],
    timeEntryController.getTimeEntries
);

// Get a specific time entry by ID
router.get(
    '/:id',
    validateId,
    timeEntryController.getTimeEntry
);

// Update a time entry
router.put(
    '/:id',
    [
        ...validateId,
        body('checkIn').optional().isISO8601().withMessage('Invalid check-in date format'),
        body('checkOut').optional().isISO8601().withMessage('Invalid check-out date format'),
        body('status').optional().isIn(['Active', 'Completed', 'Missed']).withMessage('Invalid status'),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            next();
        }
    ],
    timeEntryController.updateTimeEntry
);

// Delete a time entry
router.delete(
    '/:id',
    validateId,
    timeEntryController.deleteTimeEntry
);

// Get employee's current status (active time entry, totals, etc.)
router.get(
    '/employee/:employeeId/status',
    [
        param('employeeId').isNumeric().withMessage('Employee ID must be a number'),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            next();
        }
    ],
    timeEntryController.getEmployeeStatus
);

// Get time entries summary (for reports/dashboard)
router.get(
    '/summary',
    [
        query('employeeId').optional().isNumeric().withMessage('Employee ID must be a number'),
        query('startDate').optional().isISO8601().withMessage('Invalid start date format'),
        query('endDate').optional().isISO8601().withMessage('Invalid end date format'),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            next();
        }
    ],
    timeEntryController.getTimeSummary
);

module.exports = router;
