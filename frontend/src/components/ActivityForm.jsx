import { useState } from 'react';

const ACTIVITY_TYPES = ['Call', 'Email', 'Meeting', 'Demo', 'Conference', 'LinkedIn', 'Other'];

export default function ActivityForm({ accountId, contacts = [], deals = [], onSave, onCancel }) {
  const [formData, setFormData] = useState({
    activity_type: 'Call',
    activity_date: new Date().toISOString().split('T')[0],
    contact_id: '',
    deal_id: '',
    subject: '',
    notes: '',
    follow_up_date: '',
    follow_up_task_created: false
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
          <select
            name="activity_type"
            value={formData.activity_type}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            {ACTIVITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
          <input
            type="date"
            name="activity_date"
            value={formData.activity_date}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
      </div>

      {contacts.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
          <select
            name="contact_id"
            value={formData.contact_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">Select contact...</option>
            {contacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      )}

      {deals && deals.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Related Deal</label>
          <select
            name="deal_id"
            value={formData.deal_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          >
            <option value="">Select deal...</option>
            {deals.map(d => <option key={d.id} value={d.id}>{d.deal_name}</option>)}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
        <input
          type="text"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          placeholder="Brief description of the interaction"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={3}
          placeholder="Details, action items, key takeaways..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Follow-up Date</label>
          <input
            type="date"
            name="follow_up_date"
            value={formData.follow_up_date}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
          />
        </div>
        <div>
          <label className="flex items-center gap-2 cursor-pointer py-2">
            <input
              type="checkbox"
              name="follow_up_task_created"
              checked={formData.follow_up_task_created}
              onChange={handleChange}
              disabled={!formData.follow_up_date}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700">Create follow-up task</span>
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
          {saving ? 'Saving...' : 'Log Activity'}
        </button>
      </div>
    </form>
  );
}
