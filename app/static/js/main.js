// Finance Tracker - Main JavaScript
// ============================================

// Helper function to format currency (Indian Rupees)
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

// Helper function to format date
function formatDate(date) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(date).toLocaleDateString('en-US', options);
}

// ============================================
// DASHBOARD - Quick Add Transaction
// ============================================
const quickAddForm = document.getElementById('quickAddForm');
if (quickAddForm) {
    quickAddForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const type = document.getElementById('transType').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const description = document.getElementById('description').value;

        // Validate input
        if (!amount || amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        // Create transaction object
        const transaction = {
            id: Date.now(),
            type: type,
            amount: amount,
            category: category,
            description: description || category,
            date: new Date().toISOString().split('T')[0],
            timestamp: new Date()
        };

        // Store in localStorage (will be replaced with backend later)
        const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        transactions.push(transaction);
        localStorage.setItem('transactions', JSON.stringify(transactions));

        // Reset form
        quickAddForm.reset();
        
        // Show success message
        showNotification('Transaction added successfully!', 'success');

        // Refresh dashboard
        updateDashboard();
        updateRecentTransactions();
    });
}

// ============================================
// DASHBOARD - Update Summary Cards
// ============================================
function updateDashboard() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    
    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(trans => {
        if (trans.type === 'income') {
            totalIncome += trans.amount;
        } else {
            totalExpenses += trans.amount;
        }
    });

    const totalBalance = totalIncome - totalExpenses;

    // Update card values
    const totalBalanceEl = document.getElementById('totalBalance');
    const totalIncomeEl = document.getElementById('totalIncome');
    const totalExpensesEl = document.getElementById('totalExpenses');
    const totalSavingsEl = document.getElementById('totalSavings');

    if (totalBalanceEl) totalBalanceEl.textContent = formatCurrency(totalBalance);
    if (totalIncomeEl) totalIncomeEl.textContent = formatCurrency(totalIncome);
    if (totalExpensesEl) totalExpensesEl.textContent = formatCurrency(totalExpenses);
    if (totalSavingsEl) {
        // Calculate from goals
        const goals = JSON.parse(localStorage.getItem('goals')) || [];
        const totalSaved = goals.reduce((sum, g) => sum + (g.current || 0), 0);
        totalSavingsEl.textContent = formatCurrency(totalSaved);
    }
}

// ============================================
// DASHBOARD - Update Recent Transactions
// ============================================
function updateRecentTransactions() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const recentTransEl = document.getElementById('recentTransactions');
    
    if (!recentTransEl) return;

    // Sort by date (newest first) and get last 5
    const recent = transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    if (recent.length === 0) {
        recentTransEl.innerHTML = '<p class="no-data">No transactions yet. Add one to get started!</p>';
        return;
    }

    recentTransEl.innerHTML = recent.map(trans => `
        <div class="transaction-item">
            <div class="transaction-info">
                <div class="transaction-category">${capitalizeFirst(trans.category)}</div>
                <div class="transaction-description">${trans.description}</div>
            </div>
            <div style="text-align: right;">
                <div class="transaction-date">${formatDate(trans.date)}</div>
                <div class="transaction-amount ${trans.type}">
                    ${trans.type === 'income' ? '+' : '-'}${formatCurrency(trans.amount)}
                </div>
            </div>
        </div>
    `).join('');
}

// ============================================
// TRANSACTIONS PAGE - Add Transaction
// ============================================
const addTransactionForm = document.getElementById('addTransactionForm');
if (addTransactionForm) {
    addTransactionForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const type = document.getElementById('formType').value;
        const amount = parseFloat(document.getElementById('formAmount').value);
        const category = document.getElementById('formCategory').value;
        const date = document.getElementById('formDate').value;
        const description = document.getElementById('formDescription').value;

        if (!type || !amount || amount <= 0 || !category || !date) {
            alert('Please fill in all required fields');
            return;
        }

        const transaction = {
            id: Date.now(),
            type: type,
            amount: amount,
            category: category,
            description: description || category,
            date: date
        };

        const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        transactions.push(transaction);
        localStorage.setItem('transactions', JSON.stringify(transactions));

        addTransactionForm.reset();
        showNotification('Transaction added successfully!', 'success');
        updateTransactionsTable();
        updateTransactionsSummary();
    });
}

// ============================================
// TRANSACTIONS PAGE - Display Table
// ============================================
function updateTransactionsTable() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const tableBody = document.getElementById('transactionsTableBody');

    if (!tableBody) return;

    if (transactions.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="no-data">No transactions found. Add one to get started!</td></tr>';
        return;
    }

    // Sort by date (newest first)
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    tableBody.innerHTML = transactions.map(trans => `
        <tr>
            <td>${formatDate(trans.date)}</td>
            <td>${trans.description}</td>
            <td>${capitalizeFirst(trans.category)}</td>
            <td><span class="badge badge-${trans.type}">${capitalizeFirst(trans.type)}</span></td>
            <td class="transaction-amount ${trans.type}">
                ${trans.type === 'income' ? '+' : '-'}${formatCurrency(trans.amount)}
            </td>
            <td>
                <button class="btn btn-small btn-secondary" onclick="editTransaction(${trans.id})">Edit</button>
                <button class="btn btn-small btn-danger" onclick="deleteTransaction(${trans.id})">Delete</button>
            </td>
        </tr>
    `).join('');
}

function updateTransactionsSummary() {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    
    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(trans => {
        if (trans.type === 'income') {
            totalIncome += trans.amount;
        } else {
            totalExpenses += trans.amount;
        }
    });

    const summaryIncome = document.getElementById('summaryIncome');
    const summaryExpenses = document.getElementById('summaryExpenses');
    const summaryNet = document.getElementById('summaryNet');

    if (summaryIncome) summaryIncome.textContent = formatCurrency(totalIncome);
    if (summaryExpenses) summaryExpenses.textContent = formatCurrency(totalExpenses);
    if (summaryNet) {
        const net = totalIncome - totalExpenses;
        summaryNet.textContent = formatCurrency(net);
        summaryNet.classList.add(net >= 0 ? 'income' : 'expense');
    }
}

// ============================================
// BUDGET PAGE - Add Budget
// ============================================
const addBudgetForm = document.getElementById('addBudgetForm');
if (addBudgetForm) {
    addBudgetForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const category = document.getElementById('budgetCategory').value;
        const amount = parseFloat(document.getElementById('budgetAmount').value);
        const period = document.getElementById('budgetPeriod').value;

        if (!category || !amount || amount <= 0) {
            alert('Please fill in all fields');
            return;
        }

        const budget = {
            id: Date.now(),
            category: category,
            amount: amount,
            period: period
        };

        const budgets = JSON.parse(localStorage.getItem('budgets')) || [];
        budgets.push(budget);
        localStorage.setItem('budgets', JSON.stringify(budgets));

        addBudgetForm.reset();
        showNotification('Budget created successfully!', 'success');
        updateBudgetsDisplay();
    });
}

function updateBudgetsDisplay() {
    const budgets = JSON.parse(localStorage.getItem('budgets')) || [];
    const budgetsGrid = document.getElementById('budgetsGrid');

    if (!budgetsGrid) return;

    if (budgets.length === 0) {
        budgetsGrid.innerHTML = '<p class="no-data">No budgets created yet. Create one to get started!</p>';
        return;
    }

    budgetsGrid.innerHTML = budgets.map(budget => {
        const spent = calculateCategorySpent(budget.category);
        const percent = Math.min((spent / budget.amount) * 100, 100);

        return `
            <div class="budget-card">
                <div class="budget-header">
                    <h3>${capitalizeFirst(budget.category)}</h3>
                    <span class="budget-badge">${capitalizeFirst(budget.period)}</span>
                </div>
                <div class="budget-progress">
                    <div class="progress-label">
                        <span>Spent: ${formatCurrency(spent)}</span>
                        <span class="progress-percent">${Math.round(percent)}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percent}%"></div>
                    </div>
                    <div class="progress-info">
                        <span>Limit: ${formatCurrency(budget.amount)}</span>
                        <span class="remaining">Remaining: ${formatCurrency(Math.max(0, budget.amount - spent))}</span>
                    </div>
                </div>
                <div class="budget-actions">
                    <button class="btn btn-small btn-secondary" onclick="editBudget(${budget.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="deleteBudget(${budget.id})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function calculateCategorySpent(category) {
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    return transactions
        .filter(t => t.category === category && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
}

// ============================================
// GOALS PAGE - Add Goal
// ============================================
const addGoalForm = document.getElementById('addGoalForm');
if (addGoalForm) {
    addGoalForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const name = document.getElementById('goalName').value;
        const target = parseFloat(document.getElementById('goalTarget').value);
        const deadline = document.getElementById('goalDeadline').value;
        const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
        const description = document.getElementById('goalDescription').value;

        if (!name || !target || target <= 0 || !deadline) {
            alert('Please fill in all required fields');
            return;
        }

        const goal = {
            id: Date.now(),
            name: name,
            target: target,
            current: current,
            deadline: deadline,
            description: description,
            createdAt: new Date().toISOString()
        };

        const goals = JSON.parse(localStorage.getItem('goals')) || [];
        goals.push(goal);
        localStorage.setItem('goals', JSON.stringify(goals));

        addGoalForm.reset();
        showNotification('Savings goal created successfully!', 'success');
        updateGoalsDisplay();
    });
}

function updateGoalsDisplay() {
    const goals = JSON.parse(localStorage.getItem('goals')) || [];
    const goalsGrid = document.getElementById('goalsGrid');

    if (!goalsGrid) return;

    if (goals.length === 0) {
        goalsGrid.innerHTML = '<p class="no-data">No savings goals created yet. Create one to start saving!</p>';
        return;
    }

    goalsGrid.innerHTML = goals.map(goal => {
        const percent = (goal.current / goal.target) * 100;
        const daysLeft = Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24));
        const status = percent >= 100 ? 'completed' : daysLeft < 30 ? 'urgent' : 'on-track';

        return `
            <div class="goal-card">
                <div class="goal-header">
                    <h3>${goal.name}</h3>
                    <span class="goal-status ${status}">${status === 'completed' ? '✓ Done' : status === 'urgent' ? '⚠ Soon' : 'On Track'}</span>
                </div>
                
                <div class="goal-details">
                    <p class="goal-deadline">Target: ${formatDate(goal.deadline)}</p>
                    <p class="goal-description">${goal.description}</p>
                </div>

                <div class="goal-progress">
                    <div class="progress-label">
                        <span>${formatCurrency(goal.current)} of ${formatCurrency(goal.target)}</span>
                        <span class="progress-percent">${Math.round(percent)}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${Math.min(percent, 100)}%"></div>
                    </div>
                    <div class="progress-info">
                        <span>Remaining: ${formatCurrency(Math.max(0, goal.target - goal.current))}</span>
                        <span>${daysLeft > 0 ? '~$' + Math.round((goal.target - goal.current) / daysLeft) + '/day' : 'Deadline passed'}</span>
                    </div>
                </div>

                <div class="goal-actions">
                    <button class="btn btn-small btn-primary" onclick="addGoalFunds(${goal.id})">Add Funds</button>
                    <button class="btn btn-small btn-secondary" onclick="editGoal(${goal.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="deleteGoal(${goal.id})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function addGoalFunds(goalId) {
    const amount = prompt('Enter amount to add:');
    if (amount && parseFloat(amount) > 0) {
        const goals = JSON.parse(localStorage.getItem('goals')) || [];
        const goal = goals.find(g => g.id === goalId);
        if (goal) {
            goal.current += parseFloat(amount);
            localStorage.setItem('goals', JSON.stringify(goals));
            updateGoalsDisplay();
            showNotification('Funds added successfully!', 'success');
        }
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
        transactions = transactions.filter(t => t.id !== id);
        localStorage.setItem('transactions', JSON.stringify(transactions));
        updateTransactionsTable();
        updateTransactionsSummary();
        updateDashboard();
        updateRecentTransactions();
        showNotification('Transaction deleted successfully!', 'success');
    }
}

function deleteBudget(id) {
    if (confirm('Are you sure you want to delete this budget?')) {
        let budgets = JSON.parse(localStorage.getItem('budgets')) || [];
        budgets = budgets.filter(b => b.id !== id);
        localStorage.setItem('budgets', JSON.stringify(budgets));
        updateBudgetsDisplay();
        showNotification('Budget deleted successfully!', 'success');
    }
}

function deleteGoal(id) {
    if (confirm('Are you sure you want to delete this goal?')) {
        let goals = JSON.parse(localStorage.getItem('goals')) || [];
        goals = goals.filter(g => g.id !== id);
        localStorage.setItem('goals', JSON.stringify(goals));
        updateGoalsDisplay();
        showNotification('Goal deleted successfully!', 'success');
    }
}

function editTransaction(id) {
    alert('Edit functionality will be implemented in the backend version');
}

function editBudget(id) {
    alert('Edit functionality will be implemented in the backend version');
}

function editGoal(id) {
    alert('Edit functionality will be implemented in the backend version');
}

function showNotification(message, type = 'info') {
    // Create a simple notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        padding: 15px 20px;
        border-radius: 4px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Update dashboard on page load
    if (document.getElementById('totalBalance')) {
        updateDashboard();
        updateRecentTransactions();
    }

    // Update transactions table
    if (document.getElementById('transactionsTableBody')) {
        updateTransactionsTable();
        updateTransactionsSummary();
    }

    // Update budgets display
    if (document.getElementById('budgetsGrid')) {
        updateBudgetsDisplay();
    }

    // Update goals display
    if (document.getElementById('goalsGrid')) {
        updateGoalsDisplay();
    }

    // Set today's date as default for forms
    const dateInputs = document.querySelectorAll('input[type="date"]');
    const today = new Date().toISOString().split('T')[0];
    dateInputs.forEach(input => {
        if (!input.value) {
            input.value = today;
        }
    });
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }

    .badge {
        display: inline-block;
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
    }

    .badge-income {
        background-color: rgba(76, 175, 80, 0.2);
        color: #4CAF50;
    }

    .badge-expense {
        background-color: rgba(244, 67, 54, 0.2);
        color: #f44336;
    }

    .transaction-date {
        font-size: 0.85rem;
        color: #666;
        margin-bottom: 0.25rem;
    }
`;
document.head.appendChild(style);
