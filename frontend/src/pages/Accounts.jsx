import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Building2, MapPin, Cpu, X, ChevronDown } from 'lucide-react';
import { accounts } from '../api';
import Modal from '../components/Modal';
import AccountForm from '../components/AccountForm';

const COMPANY_TYPES = ['Tribal', 'Commercial', 'Cruise Line', 'Racetrack'];
const ACCOUNT_TIERS = ['Tier 1 Enterprise', 'Tier 2 Strategic', 'Tier 3 Opportunistic'];
const ACCOUNT_STATUSES = ['Prospect', 'Contacted', 'Qualified', 'Negotiating', 'Customer', 'Churned'];
const CMS_OPTIONS = ['Aristocrat Oasis', 'IGT Advantage', 'Konami Synkros', 'Scientific Games', 'Other', 'None'];
const OASIS_OPTIONS = ['Yes', 'No', 'Unknown'];

function formatCurrency(value) {
  if (!value) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

function StatusBadge({ status }) {
  const colors = {
    'Prospect': 'bg-gray-100 text-gray-700',
    'Contacted': 'bg-blue-100 text-blue-700',
    'Qualified': 'bg-yellow-100 text-yellow-700',
    'Negotiating': 'bg-purple-100 text-purple-700',
    'Customer': 'bg-green-100 text-green-700',
    'Churned': 'bg-red-100 text-red-700'
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  );
}

function OasisBadge({ value }) {
  const colors = {
    'Yes': 'bg-green-100 text-green-700',
    'No': 'bg-red-100 text-red-700',
    'Unknown': 'bg-gray-100 text-gray-500'
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[value] || colors.Unknown}`}>
      {value}
    </span>
  );
}

export default function Accounts() {
  const [accountList, setAccountList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  
  const [filters, setFilters] = useState({
    search: '',
    company_type: '',
    account_tier: '',
    account_status: '',
    current_cms: '',
    oasis_customer: ''
  });

  useEffect(() => {
    loadAccounts();
  }, [filters]);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const params = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v)
      );
      const { data } = await accounts.list(params);
      setAccountList(data.accounts || data);
    } catch (error) {
      console.error('Failed to load accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = () => {
    setEditingAccount(null);
    setShowModal(true);
  };

  const handleEditAccount = (account) => {
    setEditingAccount(account);
    setShowModal(true);
  };

  const handleSaveAccount = async (data) => {
    try {
      if (editingAccount) {
        await accounts.update(editingAccount.id, data);
      } else {
        await accounts.create(data);
      }
      setShowModal(false);
      loadAccounts();
    } catch (error) {
      console.error('Failed to save account:', error);
      throw error;
    }
  };

  const handleDeleteAccount = async (id) => {
    if (!confirm('Are you sure you want to delete this account? This will also delete related properties.')) {
      return;
    }
    try {
      await accounts.delete(id);
      loadAccounts();
    } catch (error) {
      console.error('Failed to delete account:', error);
    }
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      company_type: '',
      account_tier: '',
      account_status: '',
      current_cms: '',
      oasis_customer: ''
    });
  };

  const activeFilterCount = Object.values(filters).filter(v => v).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Accounts</h1>
        <button
          onClick={handleCreateAccount}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus size={20} />
          Add Account
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search accounts..."
              value={filters.search}
              onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${
              showFilters || activeFilterCount > 0
                ? 'border-primary-500 text-primary-600 bg-primary-50'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Filter size={20} />
            Filters
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 text-xs bg-primary-600 text-white rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Filter dropdowns */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-4 border-t border-gray-100">
            <select
              value={filters.company_type}
              onChange={(e) => setFilters(f => ({ ...f, company_type: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">All Types</option>
              {COMPANY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <select
              value={filters.account_tier}
              onChange={(e) => setFilters(f => ({ ...f, account_tier: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">All Tiers</option>
              {ACCOUNT_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            <select
              value={filters.account_status}
              onChange={(e) => setFilters(f => ({ ...f, account_status: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">All Statuses</option>
              {ACCOUNT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={filters.current_cms}
              onChange={(e) => setFilters(f => ({ ...f, current_cms: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">All CMS</option>
              {CMS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              value={filters.oasis_customer}
              onChange={(e) => setFilters(f => ({ ...f, oasis_customer: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Oasis: Any</option>
              {OASIS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>

            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
              >
                <X size={16} />
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : accountList.length === 0 ? (
          <div className="text-center py-12">
            <Building2 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No accounts found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {activeFilterCount > 0 ? 'Try adjusting your filters' : 'Get started by creating a new account'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type / Tier
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    CMS
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Oasis
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Slots
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ACV Potential
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {accountList.map((account) => (
                  <tr 
                    key={account.id} 
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => window.location.href = `/accounts/${account.id}`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {account.company_name}
                        </div>
                        {account.state_province && (
                          <div className="text-xs text-gray-500 flex items-center gap-1">
                            <MapPin size={12} />
                            {account.state_province}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{account.company_type || '-'}</div>
                      <div className="text-xs text-gray-500">{account.account_tier || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={account.account_status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Cpu size={14} />
                        {account.current_cms || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <OasisBadge value={account.oasis_customer} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {account.total_slot_machines?.toLocaleString() || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                      {formatCurrency(account.estimated_acv_potential)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingAccount ? 'Edit Account' : 'New Account'}
      >
        <AccountForm
          account={editingAccount}
          onSave={handleSaveAccount}
          onCancel={() => setShowModal(false)}
        />
      </Modal>
    </div>
  );
}
