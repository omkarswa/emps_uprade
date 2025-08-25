const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');

// Basic CRUD routes
router.get('/', employeeController.getAllEmployees);
router.post('/', employeeController.createEmployee);
router.get('/:id', employeeController.getEmployeeById);
router.put('/:id', employeeController.updateEmployee);
router.delete('/:id', employeeController.deleteEmployee);

// Time tracking routes
router.post('/:id/clock-in', employeeController.clockIn);
router.post('/:id/clock-out', employeeController.clockOut);
router.get('/:id/time-entries', employeeController.getEmployeeTimeEntries);

// Team management routes
router.get('/team/:managerId', employeeController.getTeamMembers);

module.exports = router;
