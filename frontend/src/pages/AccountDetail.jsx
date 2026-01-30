import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Building2, MapPin, Globe, Cpu, Users, Handshake, Activity,
  ChevronLeft, Edit2, Trash2, Plus, Phone, Mail, User, Calendar
} from 'lucide-react';
import { accounts, properties, contacts, activities, deals } from '../api';
import Modal from '../components/Modal';
import AccountForm from '../components/AccountForm';
import PropertyForm from '../components/PropertyForm';
import ContactForm from '../components/ContactForm';
import ActivityForm from '../components/ActivityForm';
import DealForm from '../components/DealForm';

function formatCurrency(value) {
  if (!value) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(value);
}

function formatDate(date) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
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
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>
      {status}
    </span>
  );
}

function StageBadge({ stage }) {
  const colors = {
    'Lead': 'bg-gray-100 text-gray-700',
    'Discovery': 'bg-blue-100 text-blue-700',
    'Demo Scheduled': 'bg-indigo-100 text-indigo-700',
    'Demo Complete': 'bg-purple-100 text-purple-700',
    'Proposal Sent': 'bg-pink-100 text-pink-700',
    'Negotiation': 'bg-orange-100 text-orange-700',
    'Closed Won': 'bg-green-100 text-green-700',
    'Closed Lost': 'bg-red-100 text-red-700'
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[stage] || 'bg-gray-100'}`}>
      {stage}
    </span>
  );
}

export default function AccountDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [editModal, setEditModal] = useState(false);
  const [propertyModal, setPropertyModal] = useState(false);
  const [contactModal, setContactModal] = useState(false);
  const [activityModal, setActivityModal] = useState(false);
  const [dealModal, setDealModal] = useState(false);
  
  const [editingProperty, setEditingProperty] = useState(null);
  const [editingContact, setEditingContact] = useState(null);

  useEffect(() => {
    loadAccount();
  }, [id]);

  const loadAccount = async () => {
    try {
      setLoading(true);
      const { data } = await accounts.get(id);
      setAccount(data);
    } catch (error) {
      console.error('Failed to load account:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAccount = async (data) => {
    await accounts.update(id, data);
    setEditModal(false);
    loadAccount();
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure? This will delete all related data.')) return;
    await accounts.delete(id);
    navigate('/accounts');
  };

  const handleSaveProperty = async (data) => {
    if (editingProperty) {
      await properties.update(editingProperty.id, data);
    } else {
      await properties.create({ ...data, account_id: id });
    }
    setPropertyModal(false);
    setEditingProperty(null);
    loadAccount();
  };

  const handleDeleteProperty = async (propId) => {
    if (!confirm('Delete this property?')) return;
    await properties.delete(propId);
    loadAccount();
  };

  const handleSaveContact = async (data) => {
    if (editingContact) {
      await contacts.update(editingContact.id, data);
    } else {
      await contacts.create({ ...data, account_id: id });
    }
    setContactModal(false);
    setEditingContact(null);
    loadAccount();
  };

  const handleDeleteContact = async (contactId) => {
    if (!confirm('Delete this contact?')) return;
    await contacts.delete(contactId);
    loadAccount();
  };

  const handleSaveActivity = async (data) => {
    await activities.create({ ...data, account_id: id });
    setActivityModal(false);
    loadAccount();
  };

  const handleSaveDeal = async (data) => {
    await deals.create({ ...data, account_id: id });
    setDealModal(false);
    loadAccount();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Account not found</p>
        <Link to="/accounts" className="text-primary-600 hover:underline mt-2 inline-block">
          Back to Accounts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link 
            to="/accounts" 
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <ChevronLeft size={24} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{account.company_name}</h1>
            <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
              {account.company_type && <span>{account.company_type}</span>}
              {account.state_province && (
                <span className="flex items-center gap-1">
                  <MapPin size={14} />
                  {account.state_province}
                </span>
              )}
              <StatusBadge status={account.account_status} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditModal(true)}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <Edit2 size={20} />
          </button>
          <button
            onClick={handleDeleteAccount}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Slot Machines</div>
          <div className="text-2xl font-bold text-gray-900">
            {account.total_slot_machines?.toLocaleString() || 0}
          </div>
          <div className="text-xs text-gray-400">{account.num_properties || 0} properties</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Current CMS</div>
          <div className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Cpu size={18} className="text-gray-400" />
            {account.current_cms || 'Unknown'}
          </div>
          <div className={`text-xs ${account.oasis_customer === 'Yes' ? 'text-green-600' : 'text-gray-400'}`}>
            Oasis: {account.oasis_customer}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">Est. Revenue</div>
          <div className="text-lg font-semibold text-gray-900">
            {formatCurrency(account.estimated_revenue)}
          </div>
          <div className="text-xs text-gray-400">Annual</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="text-sm text-gray-500">ACV Potential</div>
          <div className="text-lg font-semibold text-green-600">
            {formatCurrency(account.estimated_acv_potential)}
          </div>
          <div className="text-xs text-gray-400">{account.account_tier}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Properties */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Building2 size={18} className="text-gray-400" />
                Properties ({account.properties?.length || 0})
              </h2>
              <button
                onClick={() => { setEditingProperty(null); setPropertyModal(true); }}
                className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
              >
                <Plus size={16} /> Add
              </button>
            </div>
            <div className="p-6">
              {account.properties?.length === 0 ? (
                <p className="text-gray-500 text-sm">No properties added yet</p>
              ) : (
                <div className="space-y-3">
                  {account.properties.map(prop => (
                    <div key={prop.id} className="p-3 bg-gray-50 rounded-lg flex justify-between items-start">
                      <div>
                        <div className="font-medium text-gray-900">{prop.property_name}</div>
                        <div className="text-sm text-gray-500">{prop.address || 'No address'}</div>
                        <div className="text-xs text-gray-400 mt-1">
                          {prop.num_slot_machines} slots • {prop.num_table_games} tables • {prop.property_type}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => { setEditingProperty(prop); setPropertyModal(true); }}
                          className="p-1 text-gray-400 hover:text-gray-600"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteProperty(prop.id)}
                          className="p-1 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Contacts */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Users size={18} className="text-gray-400" />
                Contacts ({account.contacts?.length || 0})
              </h2>
              <button
                onClick={() => { setEditingContact(null); setContactModal(true); }}
                className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
              >
                <Plus size={16} /> Add
              </button>
            </div>
            <div className="p-6">
              {account.contacts?.length === 0 ? (
                <p className="text-gray-500 text-sm">No contacts added yet</p>
              ) : (
                <div className="space-y-3">
                  {account.contacts.map(contact => (
                    <div key={contact.id} className="p-3 bg-gray-50 rounded-lg flex justify-between items-start">
                      <div>
                        <div className="font-medium text-gray-900 flex items-center gap-2">
                          {contact.name}
                          {contact.is_decision_maker && (
                            <span className="px-1.5 py-0.5 text-xs bg-yellow-100 text-yellow-700 rounded">DM</span>
                          )}
                          {contact.is_primary_contact && (
                            <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">Primary</span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">{contact.title} • {contact.role_type}</div>
                        <div className="flex items-center gap-4 text-xs text-gray-400 mt-1">
                          {contact.email && (
                            <a href={`mailto:${contact.email}`} className="flex items-center gap-1 hover:text-primary-600">
                              <Mail size={12} /> {contact.email}
                            </a>
                          )}
                          {contact.phone && (
                            <span className="flex items-center gap-1">
                              <Phone size={12} /> {contact.phone}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => { setEditingContact(contact); setContactModal(true); }}
                          className="p-1 text-gray-400 hover:text-gray-600"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteContact(contact.id)}
                          className="p-1 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Deals */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Handshake size={18} className="text-gray-400" />
                Deals ({account.deals?.length || 0})
              </h2>
              <button
                onClick={() => setDealModal(true)}
                className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
              >
                <Plus size={16} /> Add
              </button>
            </div>
            <div className="p-6">
              {account.deals?.length === 0 ? (
                <p className="text-gray-500 text-sm">No deals yet</p>
              ) : (
                <div className="space-y-3">
                  {account.deals.map(deal => (
                    <Link
                      key={deal.id}
                      to="/pipeline"
                      className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium text-gray-900">{deal.deal_name}</div>
                          <div className="text-sm text-gray-500">
                            {deal.products && JSON.parse(deal.products).join(', ')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-green-600">
                            {formatCurrency(deal.estimated_acv)}
                          </div>
                          <StageBadge stage={deal.deal_stage} />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Info */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">Details</h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-gray-500">Dispatch System</dt>
                <dd className="font-medium text-gray-900">{account.current_dispatch || 'Unknown'}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Gaming Jurisdiction</dt>
                <dd className="font-medium text-gray-900">{account.gaming_jurisdiction || '-'}</dd>
              </div>
              {account.website && (
                <div>
                  <dt className="text-gray-500">Website</dt>
                  <dd>
                    <a 
                      href={account.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:underline flex items-center gap-1"
                    >
                      <Globe size={14} />
                      Visit site
                    </a>
                  </dd>
                </div>
              )}
              {account.notes && (
                <div>
                  <dt className="text-gray-500">Notes</dt>
                  <dd className="text-gray-700 whitespace-pre-wrap">{account.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Activity Timeline */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Activity size={18} className="text-gray-400" />
                Activity
              </h3>
              <button
                onClick={() => setActivityModal(true)}
                className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1"
              >
                <Plus size={16} /> Log
              </button>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto">
              {account.activities?.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">No activities logged</p>
              ) : (
                <div className="space-y-4">
                  {account.activities.map(act => (
                    <div key={act.id} className="relative pl-4 border-l-2 border-gray-200">
                      <div className="absolute -left-1.5 top-1 w-3 h-3 bg-primary-400 rounded-full"></div>
                      <div className="text-xs text-gray-500">{formatDate(act.activity_date)}</div>
                      <div className="text-sm font-medium text-gray-900">{act.activity_type}</div>
                      {act.subject && <div className="text-sm text-gray-600">{act.subject}</div>}
                      {act.notes && <div className="text-xs text-gray-500 mt-1">{act.notes}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Account" size="lg">
        <AccountForm account={account} onSave={handleUpdateAccount} onCancel={() => setEditModal(false)} />
      </Modal>

      <Modal isOpen={propertyModal} onClose={() => { setPropertyModal(false); setEditingProperty(null); }} title={editingProperty ? 'Edit Property' : 'Add Property'}>
        <PropertyForm property={editingProperty} onSave={handleSaveProperty} onCancel={() => { setPropertyModal(false); setEditingProperty(null); }} />
      </Modal>

      <Modal isOpen={contactModal} onClose={() => { setContactModal(false); setEditingContact(null); }} title={editingContact ? 'Edit Contact' : 'Add Contact'}>
        <ContactForm contact={editingContact} accountId={id} onSave={handleSaveContact} onCancel={() => { setContactModal(false); setEditingContact(null); }} />
      </Modal>

      <Modal isOpen={activityModal} onClose={() => setActivityModal(false)} title="Log Activity">
        <ActivityForm accountId={id} contacts={account.contacts} onSave={handleSaveActivity} onCancel={() => setActivityModal(false)} />
      </Modal>

      <Modal isOpen={dealModal} onClose={() => setDealModal(false)} title="New Deal">
        <DealForm accountId={id} contacts={account.contacts} onSave={handleSaveDeal} onCancel={() => setDealModal(false)} />
      </Modal>
    </div>
  );
}
