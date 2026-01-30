import { useState } from 'react';

const PRODUCTS = ['SlotDispatch', 'GameFinder', 'ProgressiveLink', 'TicketManager', 'Other'];
const DEAL_STAGES = ['Lead', 'Discovery', 'Demo Scheduled', 'Demo Complete', 'Proposal Sent', 'Negotiation', 'Closed Won', 'Closed Lost'];

export default function DealForm({ deal, accountId, contacts = [], onSave, onCancel }) {
  const [formData, setFormData] = useState({
    deal_name: deal?.deal_name || '',
    primary_contact_id: deal?.primary_contact_id || '',
    products: deal?.products ? JSON.parse(deal.products) : [],
    deal_stage: deal?.deal_stage || 'Lead',
    num_machines_in_scope: deal?.num_machines_in_scope || 0,
    estimated_acv: deal?.estimated_acv || '',
    expected_close_date: deal?.expected_close_date || '',
    probability: deal?.probability || 10,
    lost_reason: deal?.lost_reason || '',
    competition: deal?.competition || '',
    notes: deal?.notes || ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleProductToggle = (product) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.includes(product)
        ? prev.products.filter(p => p !== product)
        : [...prev.products, product]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({ ...formData, account_id: accountId });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  // Auto-set probability based on stage
  const stageProbabilities = {
    'Lead': 10, 'Discovery': 20, 'Demo Scheduled': 30, 'Demo Complete': 50,
    'Proposal Sent': 60, 'Negotiation': 75, 'Closed Won': 100, 'Closed Lost': 0
  };

  const handleStageChange = (e) => {
    const stage = e.target.value;
    setFormData(prev => ({
      ...prev,
      deal_stage: stage,
      probability: stageProbabilities[stage] || prev.probability
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Deal Name *</label>
        <input
          type="text"
          name="deal_name"
          value={formData.deal_name}
          onChange={handleChange}
          required
          placeholder="e.g., ABC Casino - SlotDispatch Pilot"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
          <select
            name="deal_stage"
            value={formData.deal_stage}
            onChange={handleStageChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            {DEAL_STAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {contacts.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Primary Contact</label>
            <select
              name="primary_contact_id"
              value={formData.primary_contact_id}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Select contact...</option>
              {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Products</label>
        <div className="flex flex-wrap gap-2">
          {PRODUCTS.map(product => (
            <button
              key={product}
              type="button"
              onClick={() => handleProductToggle(product)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                formData.products.includes(product)
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {product}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1"># Machines in Scope</label>
          <input
            type="number"
            name="num_machines_in_scope"
            value={formData.num_machines_in_scope}
            onChange={handleChange}
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Estimated ACV ($)</label>
          <input
            type="number"
            name="estimated_acv"
            value={formData.estimated_acv}
            onChange={handleChange}
            min="0"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Probability %</label>
          <input
            type="number"
            name="probability"
            value={formData.probability}
            onChange={handleChange}
            min="0"
            max="100"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Expected Close Date</label>
        <input
          type="date"
          name="expected_close_date"
          value={formData.expected_close_date}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Competition</label>
        <input
          type="text"
          name="competition"
          value={formData.competition}
          onChange={handleChange}
          placeholder="Who are we competing against?"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      {formData.deal_stage === 'Closed Lost' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Lost Reason</label>
          <input
            type="text"
            name="lost_reason"
            value={formData.lost_reason}
            onChange={handleChange}
            placeholder="Why did we lose this deal?"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
          {saving ? 'Saving...' : (deal ? 'Update' : 'Create Deal')}
        </button>
      </div>
    </form>
  );
}
