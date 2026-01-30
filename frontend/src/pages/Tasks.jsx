import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CheckSquare, Circle, CheckCircle2, Clock, AlertTriangle, Building2, Calendar, Edit2, Trash2 } from 'lucide-react';
import { tasks, accounts } from '../api';
import Modal from '../components/Modal';
import TaskForm from '../components/TaskForm';

const PRIORITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['To Do', 'In Progress', 'Done'];

const PRIORITY_COLORS = {
  'High': 'text-red-600 bg-red-50',
  'Medium': 'text-yellow-600 bg-yellow-50',
  'Low': 'text-gray-600 bg-gray-50'
};

function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isOverdue(date) {
  if (!date) return false;
  const d = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

export default function Tasks() {
  const [taskList, setTaskList] = useState([]);
  const [accountList, setAccountList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    overdue: ''
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v)
      );
      const [tasksRes, accountsRes] = await Promise.all([
        tasks.list(params),
        accounts.list({ limit: 500 })
      ]);
      setTaskList(tasksRes.data);
      setAccountList(accountsRes.data.accounts || accountsRes.data);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (task) => {
    const newStatus = task.status === 'Done' ? 'To Do' : 'Done';
    await tasks.updateStatus(task.id, newStatus);
    loadData();
  };

  const handleSaveTask = async (data) => {
    if (editingTask) {
      await tasks.update(editingTask.id, data);
    } else {
      await tasks.create(data);
    }
    setShowModal(false);
    setEditingTask(null);
    loadData();
  };

  const handleDeleteTask = async (id) => {
    if (!confirm('Delete this task?')) return;
    await tasks.delete(id);
    loadData();
  };

  // Separate tasks by status
  const todoTasks = taskList.filter(t => t.status === 'To Do');
  const inProgressTasks = taskList.filter(t => t.status === 'In Progress');
  const doneTasks = taskList.filter(t => t.status === 'Done');

  // Stats
  const overdueTasks = taskList.filter(t => t.status !== 'Done' && isOverdue(t.due_date));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          {overdueTasks.length > 0 && (
            <p className="text-sm text-red-600 flex items-center gap-1 mt-1">
              <AlertTriangle size={14} />
              {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}
            </p>
          )}
        </div>
        <button
          onClick={() => { setEditingTask(null); setShowModal(true); }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <Plus size={20} />
          Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-wrap gap-4">
          <select
            value={filters.status}
            onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <label className="flex items-center gap-2 cursor-pointer px-3 py-2">
            <input
              type="checkbox"
              checked={filters.overdue === 'true'}
              onChange={(e) => setFilters(f => ({ ...f, overdue: e.target.checked ? 'true' : '' }))}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Overdue only</span>
          </label>
        </div>
      </div>

      {/* Task Lists */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : taskList.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-gray-100">
          <CheckSquare className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No tasks found</h3>
          <p className="mt-1 text-sm text-gray-500">Create your first task to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* To Do */}
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Circle size={16} className="text-gray-400" />
              To Do ({todoTasks.length})
            </h2>
            <div className="space-y-2">
              {todoTasks.map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  onToggle={() => handleToggleStatus(task)}
                  onEdit={() => { setEditingTask(task); setShowModal(true); }}
                  onDelete={() => handleDeleteTask(task.id)}
                />
              ))}
            </div>
          </div>

          {/* In Progress */}
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock size={16} className="text-blue-500" />
              In Progress ({inProgressTasks.length})
            </h2>
            <div className="space-y-2">
              {inProgressTasks.map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  onToggle={() => handleToggleStatus(task)}
                  onEdit={() => { setEditingTask(task); setShowModal(true); }}
                  onDelete={() => handleDeleteTask(task.id)}
                />
              ))}
            </div>
          </div>

          {/* Done */}
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-500" />
              Done ({doneTasks.length})
            </h2>
            <div className="space-y-2">
              {doneTasks.slice(0, 10).map(task => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  onToggle={() => handleToggleStatus(task)}
                  onEdit={() => { setEditingTask(task); setShowModal(true); }}
                  onDelete={() => handleDeleteTask(task.id)}
                />
              ))}
              {doneTasks.length > 10 && (
                <p className="text-sm text-gray-400 text-center py-2">
                  +{doneTasks.length - 10} more completed
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingTask(null); }}
        title={editingTask ? 'Edit Task' : 'New Task'}
      >
        <TaskForm
          task={editingTask}
          accounts={accountList}
          onSave={handleSaveTask}
          onCancel={() => { setShowModal(false); setEditingTask(null); }}
        />
      </Modal>
    </div>
  );
}

function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const overdue = task.status !== 'Done' && isOverdue(task.due_date);
  
  return (
    <div className={`bg-white rounded-lg p-4 shadow-sm border ${overdue ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}>
      <div className="flex gap-3">
        <button
          onClick={onToggle}
          className={`flex-shrink-0 mt-0.5 ${task.status === 'Done' ? 'text-green-500' : 'text-gray-300 hover:text-primary-500'}`}
        >
          {task.status === 'Done' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={`font-medium ${task.status === 'Done' ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
              {task.title}
            </p>
            <div className="flex-shrink-0 flex gap-1">
              <button onClick={onEdit} className="p-1 text-gray-400 hover:text-gray-600">
                <Edit2 size={14} />
              </button>
              <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-600">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {task.priority && (
              <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${PRIORITY_COLORS[task.priority]}`}>
                {task.priority}
              </span>
            )}
            {task.due_date && (
              <span className={`text-xs flex items-center gap-1 ${overdue ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                <Calendar size={12} />
                {formatDate(task.due_date)}
              </span>
            )}
            {task.account_name && (
              <Link 
                to={`/accounts/${task.account_id}`}
                className="text-xs text-gray-500 hover:text-primary-600 flex items-center gap-1"
              >
                <Building2 size={12} />
                {task.account_name}
              </Link>
            )}
          </div>
          
          {task.notes && (
            <p className="mt-2 text-sm text-gray-500 line-clamp-2">{task.notes}</p>
          )}
        </div>
      </div>
    </div>
  );
}
