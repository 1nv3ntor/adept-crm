import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Users, Mail, Phone, Building2, Edit2, Trash2 } from 'lucide-react';
import { contacts, accounts } from '../api';
import Modal from '../components/Modal';
import ContactForm from '../components/ContactForm';

const ROLE_TYPES = ['Slot Director', 'VP Operations', 'IT Director', 'CIO', 'GM', 'Other'];

export default function Contacts() {
  const [contactList, setContactList] = useState([]);
  const [accountList, setAccountList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  
  const [filters, setFilters] = useState({
    search: '',
    role_type: '',
    is_decision_maker: '',
    account_id: ''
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
      const [contactsRes, accountsRes] = await Promise.all([
        contacts.list(params),
        accounts.list({ limit: 500 })
      ]);
      setContactList(contactsRes.data);
      setAccountList(accountsRes.data.accounts || accountsRes.data);
    } catch (error) {
      console.error('Failed to load contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveContact = async (data) => {
    if (editingContact) {
      await contacts.update(editingContact.id, data);
    } else {
      await contacts.create(data);
    }
    setShowModal(false);
    setEditingContact(null);
    loadData();
  };

  const handleDeleteContact = async (id) => {
    if (!confirm('Delete this contact?')) return;
    await contacts.delete(id);
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Contacts</h1>
        <button
          onClick={() => { setEditingContact(null); setShowModal(true); }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <Plus size={20} />
          Add Contact
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>
          <select
            value={filters.role_type}
            onChange={(e) => setFilters(f => ({ ...f, role_type: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">All Roles</option>
            {ROLE_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            value={filters.is_decision_maker}
            onChange={(e) => setFilters(f => ({ ...f, is_decision_maker: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">All Contacts</option>
            <option value="true">Decision Makers Only</option>
          </select>
          <select
            value={filters.account_id}
            onChange={(e) => setFilters(f => ({ ...f, account_id: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none max-w-xs"
          >
            <option value="">All Accounts</option>
            {accountList.map(a => <option key={a.id} value={a.id}>{a.company_name}</option>)}
          </select>
        </div>
      </div>

      {/* Contacts Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : contactList.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-gray-100">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No contacts found</h3>
          <p className="mt-1 text-sm text-gray-500">Add your first contact to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contactList.map(contact => (
            <div key={contact.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900 truncate">{contact.name}</h3>
                    {contact.is_decision_maker ? (
                      <span className="px-1.5 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded">DM</span>
                    ) : null}
                  </div>
                  <p className="text-sm text-gray-500">{contact.title || contact.role_type || 'No title'}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => { setEditingContact(contact); setShowModal(true); }}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteContact(contact.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {contact.account_name && (
                <Link 
                  to={`/accounts/${contact.account_id}`}
                  className="mt-3 flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700"
                >
                  <Building2 size={14} />
                  {contact.account_name}
                </Link>
              )}

              <div className="mt-3 space-y-1.5">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600">
                    <Mail size={14} className="text-gray-400" />
                    {contact.email}
                  </a>
                )}
                {contact.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} className="text-gray-400" />
                    {contact.phone}
                  </div>
                )}
              </div>

              {contact.last_contacted_date && (
                <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
                  Last contacted: {new Date(contact.last_contacted_date).toLocaleDateString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingContact(null); }}
        title={editingContact ? 'Edit Contact' : 'New Contact'}
      >
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Account</label>
          <select
            id="account-select"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            defaultValue={editingContact?.account_id || ''}
          >
            <option value="">No account (standalone contact)</option>
            {accountList.map(a => <option key={a.id} value={a.id}>{a.company_name}</option>)}
          </select>
        </div>
        <ContactForm
          contact={editingContact}
          accountId={editingContact?.account_id || document.getElementById('account-select')?.value}
          onSave={(data) => {
            const accountId = document.getElementById('account-select')?.value;
            handleSaveContact({ ...data, account_id: accountId || null });
          }}
          onCancel={() => { setShowModal(false); setEditingContact(null); }}
        />
      </Modal>
    </div>
  );
}
