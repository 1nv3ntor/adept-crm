import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Activity, Calendar, Building2, User, Phone, Mail, Video, MessageSquare, Users } from 'lucide-react';
import { activities, accounts, contacts } from '../api';
import Modal from '../components/Modal';
import ActivityForm from '../components/ActivityForm';

const ACTIVITY_TYPES = ['Call', 'Email', 'Meeting', 'Demo', 'Conference', 'LinkedIn', 'Other'];

const ACTIVITY_ICONS = {
  'Call': Phone,
  'Email': Mail,
  'Meeting': Users,
  'Demo': Video,
  'Conference': Users,
  'LinkedIn': MessageSquare,
  'Other': Activity
};

const ACTIVITY_COLORS = {
  'Call': 'bg-blue-100 text-blue-600',
  'Email': 'bg-green-100 text-green-600',
  'Meeting': 'bg-purple-100 text-purple-600',
  'Demo': 'bg-orange-100 text-orange-600',
  'Conference': 'bg-pink-100 text-pink-600',
  'LinkedIn': 'bg-sky-100 text-sky-600',
  'Other': 'bg-gray-100 text-gray-600'
};

function formatDate(date) {
  if (!date) return '-';
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Activities() {
  const [activityList, setActivityList] = useState([]);
  const [accountList, setAccountList] = useState([]);
  const [contactList, setContactList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  
  const [filters, setFilters] = useState({
    activity_type: '',
    account_id: '',
    date_from: '',
    date_to: ''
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
      const [activitiesRes, accountsRes] = await Promise.all([
        activities.list({ ...params, limit: 200 }),
        accounts.list({ limit: 500 })
      ]);
      setActivityList(activitiesRes.data);
      setAccountList(accountsRes.data.accounts || accountsRes.data);
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = async (accountId = null) => {
    if (accountId) {
      setSelectedAccount(accountId);
      const { data } = await contacts.list({ account_id: accountId });
      setContactList(data);
    } else {
      setSelectedAccount(null);
      setContactList([]);
    }
    setShowModal(true);
  };

  const handleSaveActivity = async (data) => {
    await activities.create(data);
    setShowModal(false);
    loadData();
  };

  // Group activities by date
  const groupedActivities = activityList.reduce((groups, activity) => {
    const date = activity.activity_date.split('T')[0];
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(activity);
    return groups;
  }, {});

  const sortedDates = Object.keys(groupedActivities).sort((a, b) => new Date(b) - new Date(a));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Activities</h1>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <Plus size={20} />
          Log Activity
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={filters.activity_type}
            onChange={(e) => setFilters(f => ({ ...f, activity_type: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">All Types</option>
            {ACTIVITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={filters.account_id}
            onChange={(e) => setFilters(f => ({ ...f, account_id: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none flex-1 max-w-xs"
          >
            <option value="">All Accounts</option>
            {accountList.map(a => <option key={a.id} value={a.id}>{a.company_name}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => setFilters(f => ({ ...f, date_from: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
              placeholder="From"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => setFilters(f => ({ ...f, date_to: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
              placeholder="To"
            />
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : activityList.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-gray-100">
          <Activity className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No activities found</h3>
          <p className="mt-1 text-sm text-gray-500">Start logging your sales activities</p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedDates.map(date => (
            <div key={date}>
              <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-2">
                <Calendar size={16} />
                {formatDate(date)}
              </h3>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                {groupedActivities[date].map(activity => {
                  const Icon = ACTIVITY_ICONS[activity.activity_type] || Activity;
                  const colorClass = ACTIVITY_COLORS[activity.activity_type] || ACTIVITY_COLORS.Other;
                  
                  return (
                    <div key={activity.id} className="p-4 hover:bg-gray-50">
                      <div className="flex gap-4">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
                          <Icon size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="font-medium text-gray-900">
                                {activity.activity_type}
                                {activity.subject && (
                                  <span className="font-normal text-gray-600">: {activity.subject}</span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                                {activity.account_name && (
                                  <Link 
                                    to={`/accounts/${activity.account_id}`}
                                    className="flex items-center gap-1 hover:text-primary-600"
                                  >
                                    <Building2 size={14} />
                                    {activity.account_name}
                                  </Link>
                                )}
                                {activity.contact_name && (
                                  <span className="flex items-center gap-1">
                                    <User size={14} />
                                    {activity.contact_name}
                                  </span>
                                )}
                                {activity.deal_name && (
                                  <span className="text-primary-600">{activity.deal_name}</span>
                                )}
                              </div>
                            </div>
                            {activity.follow_up_date && (
                              <div className="text-xs text-gray-400 whitespace-nowrap">
                                Follow-up: {formatDate(activity.follow_up_date)}
                              </div>
                            )}
                          </div>
                          {activity.notes && (
                            <p className="mt-2 text-sm text-gray-600 whitespace-pre-wrap">{activity.notes}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Log Activity"
      >
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Account</label>
          <select
            id="activity-account-select"
            value={selectedAccount || ''}
            onChange={async (e) => {
              setSelectedAccount(e.target.value);
              if (e.target.value) {
                const { data } = await contacts.list({ account_id: e.target.value });
                setContactList(data);
              } else {
                setContactList([]);
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">Select account...</option>
            {accountList.map(a => <option key={a.id} value={a.id}>{a.company_name}</option>)}
          </select>
        </div>
        <ActivityForm
          accountId={selectedAccount}
          contacts={contactList}
          onSave={handleSaveActivity}
          onCancel={() => setShowModal(false)}
        />
      </Modal>
    </div>
  );
}
