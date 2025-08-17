 // Database using localStorage
        let employees = JSON.parse(localStorage.getItem('employees')) || [];
        let leaves = JSON.parse(localStorage.getItem('leaves')) || [];

        function saveData() {
            localStorage.setItem('employees', JSON.stringify(employees));
            localStorage.setItem('leaves', JSON.stringify(leaves));
        }

        function addEmployee(name, email, department, joining_date) {
            const today = new Date('2025-08-17'); // Current date as per query
            const joiningDate = new Date(joining_date);
            if (isNaN(joiningDate.getTime())) {
                throw new Error("Invalid joining date.");
            }
            if (joiningDate > today) {
                throw new Error("Joining date cannot be in the future.");
            }
            if (employees.find(e => e.email === email)) {
                throw new Error("Email already exists.");
            }
            const id = employees.length ? Math.max(...employees.map(e => e.id)) + 1 : 1;
            employees.push({ id, name, email, department, joining_date, leave_balance: 20 });
            saveData();
            return { id, name };
        }

        function applyLeave(employee_id, start_date, end_date) {
            const start = new Date(start_date);
            const end = new Date(end_date);
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                throw new Error("Invalid dates.");
            }
            if (end < start) {
                throw new Error("End date cannot be before start date.");
            }
            const emp = employees.find(e => e.id === parseInt(employee_id));
            if (!emp) {
                throw new Error("Employee not found.");
            }
            const joiningDate = new Date(emp.joining_date);
            if (start < joiningDate) {
                throw new Error("Cannot apply for leave before joining date.");
            }
            const leaveDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
            if (leaveDays <= 0) {
                throw new Error("Invalid leave duration.");
            }
            if (leaveDays > emp.leave_balance) {
                throw new Error("Insufficient leave balance.");
            }
            const empLeaves = leaves.filter(l => l.employee_id === parseInt(employee_id) && l.status === 'approved');
            for (let l of empLeaves) {
                const lStart = new Date(l.start_date);
                const lEnd = new Date(l.end_date);
                if (!(end < lStart || start > lEnd)) {
                    throw new Error("Overlapping leave request with existing approved leave.");
                }
            }
            const id = leaves.length ? Math.max(...leaves.map(l => l.id)) + 1 : 1;
            leaves.push({ id, employee_id: parseInt(employee_id), start_date, end_date, status: 'pending' });
            saveData();
            return id;
        }

        function approveRejectLeave(leave_id, action) {
            if (!['approve', 'reject'].includes(action)) {
                throw new Error("Invalid action.");
            }
            const leave = leaves.find(l => l.id === parseInt(leave_id));
            if (!leave) {
                throw new Error("Leave request not found.");
            }
            if (leave.status !== 'pending') {
                throw new Error("Leave request already processed.");
            }
            if (action === 'approve') {
                const emp = employees.find(e => e.id === leave.employee_id);
                const start = new Date(leave.start_date);
                const end = new Date(leave.end_date);
                const leaveDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
                if (leaveDays > emp.leave_balance) {
                    throw new Error("Insufficient leave balance at approval time.");
                }
                emp.leave_balance -= leaveDays;
            }
            leave.status = action + 'd';
            saveData();
        }

        function getLeaveBalance(employee_id) {
            const emp = employees.find(e => e.id === parseInt(employee_id));
            if (!emp) {
                throw new Error("Employee not found.");
            }
            return emp.leave_balance;
        }

        // UI Handlers
        function showResponse(msg) {
            document.getElementById('response').innerText = msg;
            document.getElementById('error').innerText = '';
        }

        function showError(err) {
            document.getElementById('error').innerText = err;
            document.getElementById('response').innerText = '';
        }

        function addEmployeeHandler() {
            try {
                const name = document.getElementById('name').value;
                const email = document.getElementById('email').value;
                const department = document.getElementById('department').value;
                const joining_date = document.getElementById('joining_date').value;
                const { name: addedName } = addEmployee(name, email, department, joining_date);
                showResponse(`Employee ${addedName} added successfully.`);
            } catch (e) {
                showError(e.message);
            }
        }

        function applyLeaveHandler() {
            try {
                const employee_id = document.getElementById('emp_id_apply').value;
                const start_date = document.getElementById('start_date').value;
                const end_date = document.getElementById('end_date').value;
                const id = applyLeave(employee_id, start_date, end_date);
                showResponse(`Leave applied successfully. ID: ${id}`);
            } catch (e) {
                showError(e.message);
            }
        }

        function approveRejectHandler(action) {
            try {
                const leave_id = document.getElementById('leave_id').value;
                approveRejectLeave(leave_id, action);
                showResponse(`Leave ${action}d successfully.`);
            } catch (e) {
                showError(e.message);
            }
        }

        function fetchBalanceHandler() {
            try {
                const employee_id = document.getElementById('emp_id_balance').value;
                const balance = getLeaveBalance(employee_id);
                showResponse(`Leave balance: ${balance} days.`);
            } catch (e) {
                showError(e.message);
            }
        }