import { useState } from 'react';

const COMPANY_TYPES = ['Tribal', 'Commercial', 'Cruise Line', 'Racetrack'];
const ACCOUNT_TIERS = ['Tier 1 Enterprise', 'Tier 2 Strategic', 'Tier 3 Opportunistic'];
const ACCOUNT_STATUSES = ['Prospect', 'Contacted', 'Qualified', 'Negotiating', 'Customer', 'Churned'];
const CMS_OPTIONS = ['Aristocrat Oasis', 'IGT Advantage', 'Konami Synkros', 'Scientific Games', 'Other', 'None'];
const DISPATCH_OPTIONS = ['Manual/Radio', 'Homegrown', 'Competitor XYZ', 'None'];
const OASIS_OPTIONS = ['Yes', 'No', 'Unknown'];

export default function AccountForm({ account, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    company_name: account?.company_name || '',
    company_type: account?.company_type || '',
    num_properties: account?.num_properties || 0,
    total_slot_machines: account?.total_slot_machines || 0,
    current_cms: account?.current_cms || '',
    current_dispatch: account?.current_dispatch || '',
    oasis_customer: account?.oasis_customer || 'Unknown',
    state_province: account?.state_province || '',
    gaming_jurisdiction: account?.gaming_jurisdiction || '',
    estimated_revenue: account?.estimated_revenue || '',
    estimated_acv_potential: account?.estimated_acv_potential || '',
    account_tier: account?.account_tier || '',
    account_status: account?.account_status || 'Prospect',
    website: account?.website || '',
    notes: account?.notes || ''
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await onSave(formData);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Basic Information</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name *
            </label>
            <input
              type="text"
              name="company_name"
              value={formData.company_name}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Type
            </label>
            <select
              name="company_type"
              value={formData.company_type}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Select type...</option>
              {COMPANY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Tier
            </label>
            <select
              name="account_tier"
              value={formData.account_tier}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Select tier...</option>
              {ACCOUNT_TIERS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Status
            </label>
            <select
              name="account_status"
              value={formData.account_status}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              {ACCOUNT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              State/Province
            </label>
            <input
              type="text"
              name="state_province"
              value={formData.state_province}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Gaming Jurisdiction
            </label>
            <input
              type="text"
              name="gaming_jurisdiction"
              value={formData.gaming_jurisdiction}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Website
            </label>
            <input
              type="url"
              name="website"
              value={formData.website}
              onChange={handleChange}
              placeholder="https://"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Gaming Tech */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Gaming Technology</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current CMS
            </label>
            <select
              name="current_cms"
              value={formData.current_cms}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Select CMS...</option>
              {CMS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current Dispatch System
            </label>
            <select
              name="current_dispatch"
              value={formData.current_dispatch}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              <option value="">Select system...</option>
              {DISPATCH_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Oasis Customer
              <span className="ml-1 text-xs text-primary-600">(Key for wedge strategy)</span>
            </label>
            <select
              name="oasis_customer"
              value={formData.oasis_customer}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            >
              {OASIS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Numbers */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Numbers</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              # of Properties
            </label>
            <input
              type="number"
              name="num_properties"
              value={formData.num_properties}
              onChange={handleChange}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Total Slot Machines
            </label>
            <input
              type="number"
              name="total_slot_machines"
              value={formData.total_slot_machines}
              onChange={handleChange}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Est. Annual Gaming Revenue ($)
            </label>
            <input
              type="number"
              name="estimated_revenue"
              value={formData.estimated_revenue}
              onChange={handleChange}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Est. ACV Potential ($)
            </label>
            <input
              type="number"
              name="estimated_acv_potential"
              value={formData.estimated_acv_potential}
              onChange={handleChange}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving...' : (account ? 'Update Account' : 'Create Account')}
        </button>
      </div>
    </form>
  );
}
