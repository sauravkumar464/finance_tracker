from flask import Blueprint, render_template, request, jsonify
from app import db
from app.models import Transaction, Budget, SavingsGoal
from datetime import datetime, timedelta
from sqlalchemy import func

main_bp = Blueprint('main', __name__)
transaction_bp = Blueprint('transaction', __name__, url_prefix='/api/transactions')
budget_bp = Blueprint('budget', __name__, url_prefix='/api/budgets')
goal_bp = Blueprint('goal', __name__, url_prefix='/api/goals')
report_bp = Blueprint('report', __name__, url_prefix='/api/reports')

# ==================== MAIN ROUTES ====================

@main_bp.route('/')
def dashboard():
    """Dashboard page"""
    transactions = Transaction.query.all()
    budgets = Budget.query.all()
    goals = SavingsGoal.query.all()
    
    # Calculate totals
    total_income = db.session.query(func.sum(Transaction.amount)).filter(
        Transaction.type == 'income'
    ).scalar() or 0
    
    total_expenses = db.session.query(func.sum(Transaction.amount)).filter(
        Transaction.type == 'expense'
    ).scalar() or 0
    
    return render_template('dashboard.html',
                         transactions=transactions,
                         total_income=total_income,
                         total_expenses=total_expenses)

@main_bp.route('/transactions')
def transactions():
    """Transactions page"""
    page = request.args.get('page', 1, type=int)
    transactions = Transaction.query.order_by(Transaction.date.desc()).paginate(page=page, per_page=20)
    return render_template('transactions.html', transactions=transactions.items)

@main_bp.route('/budget')
def budget():
    """Budget page"""
    budgets = Budget.query.all()
    return render_template('budget.html', budgets=budgets)

@main_bp.route('/goals')
def goals():
    """Savings goals page"""
    goals = SavingsGoal.query.all()
    return render_template('goals.html', goals=goals)

@main_bp.route('/reports')
def reports():
    """Reports page"""
    return render_template('reports.html')

# ==================== TRANSACTION ROUTES ====================

@transaction_bp.route('', methods=['POST'])
def create_transaction():
    """Create a new transaction"""
    data = request.get_json()
    
    try:
        transaction = Transaction(
            type=data['type'],
            amount=float(data['amount']),
            category=data['category'],
            description=data.get('description', ''),
            date=datetime.strptime(data['date'], '%Y-%m-%d').date()
        )
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({'success': True, 'id': transaction.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@transaction_bp.route('', methods=['GET'])
def get_transactions():
    """Get all transactions"""
    trans_type = request.args.get('type')
    category = request.args.get('category')
    
    query = Transaction.query
    if trans_type:
        query = query.filter_by(type=trans_type)
    if category:
        query = query.filter_by(category=category)
    
    transactions = query.order_by(Transaction.date.desc()).all()
    return jsonify([t.to_dict() for t in transactions])

@transaction_bp.route('/<int:id>', methods=['GET'])
def get_transaction(id):
    """Get a specific transaction"""
    transaction = Transaction.query.get_or_404(id)
    return jsonify(transaction.to_dict())

@transaction_bp.route('/<int:id>', methods=['PUT'])
def update_transaction(id):
    """Update a transaction"""
    transaction = Transaction.query.get_or_404(id)
    data = request.get_json()
    
    try:
        if 'type' in data:
            transaction.type = data['type']
        if 'amount' in data:
            transaction.amount = float(data['amount'])
        if 'category' in data:
            transaction.category = data['category']
        if 'description' in data:
            transaction.description = data['description']
        if 'date' in data:
            transaction.date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@transaction_bp.route('/<int:id>', methods=['DELETE'])
def delete_transaction(id):
    """Delete a transaction"""
    transaction = Transaction.query.get_or_404(id)
    db.session.delete(transaction)
    db.session.commit()
    return jsonify({'success': True})

# ==================== BUDGET ROUTES ====================

@budget_bp.route('', methods=['POST'])
def create_budget():
    """Create a new budget"""
    data = request.get_json()
    
    try:
        budget = Budget(
            category=data['category'],
            amount=float(data['amount']),
            period=data.get('period', 'monthly')
        )
        db.session.add(budget)
        db.session.commit()
        
        return jsonify({'success': True, 'id': budget.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@budget_bp.route('', methods=['GET'])
def get_budgets():
    """Get all budgets"""
    budgets = Budget.query.all()
    return jsonify([b.to_dict() for b in budgets])

@budget_bp.route('/<int:id>', methods=['DELETE'])
def delete_budget(id):
    """Delete a budget"""
    budget = Budget.query.get_or_404(id)
    db.session.delete(budget)
    db.session.commit()
    return jsonify({'success': True})

# ==================== SAVINGS GOAL ROUTES ====================

@goal_bp.route('', methods=['POST'])
def create_goal():
    """Create a new savings goal"""
    data = request.get_json()
    
    try:
        goal = SavingsGoal(
            name=data['name'],
            target_amount=float(data['target']),
            current_amount=float(data.get('current', 0)),
            deadline=datetime.strptime(data['deadline'], '%Y-%m-%d').date(),
            description=data.get('description', '')
        )
        db.session.add(goal)
        db.session.commit()
        
        return jsonify({'success': True, 'id': goal.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@goal_bp.route('', methods=['GET'])
def get_goals():
    """Get all savings goals"""
    goals = SavingsGoal.query.all()
    return jsonify([g.to_dict() for g in goals])

@goal_bp.route('/<int:id>/add-funds', methods=['POST'])
def add_goal_funds(id):
    """Add funds to a savings goal"""
    goal = SavingsGoal.query.get_or_404(id)
    data = request.get_json()
    
    try:
        amount = float(data['amount'])
        goal.current_amount += amount
        db.session.commit()
        return jsonify({'success': True, 'current': goal.current_amount})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@goal_bp.route('/<int:id>', methods=['DELETE'])
def delete_goal(id):
    """Delete a savings goal"""
    goal = SavingsGoal.query.get_or_404(id)
    db.session.delete(goal)
    db.session.commit()
    return jsonify({'success': True})

# ==================== REPORTS ROUTES ====================

@report_bp.route('/summary', methods=['GET'])
def get_summary():
    """Get financial summary"""
    period = request.args.get('period', 'month')
    
    # Get date range
    if period == 'month':
        start_date = datetime.now().replace(day=1).date()
    elif period == 'quarter':
        month = datetime.now().month
        quarter_start = ((month - 1) // 3) * 3 + 1
        start_date = datetime.now().replace(month=quarter_start, day=1).date()
    else:  # year
        start_date = datetime.now().replace(month=1, day=1).date()
    
    # Get transactions in period
    transactions = Transaction.query.filter(Transaction.date >= start_date).all()
    
    total_income = sum(t.amount for t in transactions if t.type == 'income')
    total_expenses = sum(t.amount for t in transactions if t.type == 'expense')
    
    # Category breakdown
    category_data = {}
    for trans in transactions:
        if trans.type == 'expense':
            if trans.category not in category_data:
                category_data[trans.category] = 0
            category_data[trans.category] += trans.amount
    
    return jsonify({
        'total_income': total_income,
        'total_expenses': total_expenses,
        'net_savings': total_income - total_expenses,
        'savings_rate': ((total_income - total_expenses) / total_income * 100) if total_income > 0 else 0,
        'categories': category_data
    })

@report_bp.route('/trends', methods=['GET'])
def get_trends():
    """Get financial trends"""
    months = []
    income_data = []
    expense_data = []
    
    for i in range(6, -1, -1):
        date = datetime.now() - timedelta(days=30*i)
        month_start = date.replace(day=1)
        month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        
        income = db.session.query(func.sum(Transaction.amount)).filter(
            Transaction.type == 'income',
            Transaction.date >= month_start.date(),
            Transaction.date <= month_end.date()
        ).scalar() or 0
        
        expenses = db.session.query(func.sum(Transaction.amount)).filter(
            Transaction.type == 'expense',
            Transaction.date >= month_start.date(),
            Transaction.date <= month_end.date()
        ).scalar() or 0
        
        months.append(month_start.strftime('%b'))
        income_data.append(float(income))
        expense_data.append(float(expenses))
    
    return jsonify({
        'months': months,
        'income': income_data,
        'expenses': expense_data
    })
