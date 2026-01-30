import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, DollarSign, Calendar, Building2, Filter, X } from 'lucide-react';
import { deals, accounts, contacts } from '../api';
import Modal from '../components/Modal';
import DealForm from '../components/DealForm';

const DEAL_STAGES = [
  { id: 'Lead', color: 'bg-gray-400' },
  { id: 'Discovery', color: 'bg-blue-400' },
  { id: 'Demo Scheduled', color: 'bg-indigo-400' },
  { id: 'Demo Complete', color: 'bg-purple-400' },
  { id: 'Proposal Sent', color: 'bg-pink-400' },
  { id: 'Negotiation', color: 'bg-orange-400' },
  { id: 'Closed Won', color: 'bg-green-500' },
  { id: 'Closed Lost', color: 'bg-red-400' }
];

function formatCurrency(value) {
  if (!value) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(value);
}

function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function DealCard({ deal, onClick }) {
  const products = deal.products ? JSON.parse(deal.products) : [];
  
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 pipeline-card cursor-pointer"
    >
      <div className="font-medium text-gray-900 text-sm mb-1">{deal.deal_name}</div>
      {deal.account_name && (
        <div className="text-xs text-gray-500 flex items-center gap-1 mb-2">
          <Building2 size={12} />
          {deal.account_name}
        </div>
      )}
      
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-green-600">
          {formatCurrency(deal.estimated_acv)}
        </div>
        {deal.expected_close_date && (
          <div className="text-xs text-gray-400 flex items-center gap-1">
            <Calendar size={12} />
            {formatDate(deal.expected_close_date)}
          </div>
        )}
      </div>
      
      {products.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {products.slice(0, 2).map(p => (
            <span key={p} className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
              {p}
            </span>
          ))}
          {products.length > 2 && (
            <span className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-500 rounded">
              +{products.length - 2}
            </span>
          )}
        </div>
      )}
      
      {deal.probability > 0 && (
        <div className="mt-2">
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary-500 transition-all"
              style={{ width: `${deal.probability}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Pipeline() {
  const [pipeline, setPipeline] = useState({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [accountList, setAccountList] = useState([]);
  const [contactList, setContactList] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ product: '', hideClosedLost: false });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [pipelineRes, accountsRes] = await Promise.all([
        deals.pipeline(),
        accounts.list({ limit: 500 })
      ]);
      setPipeline(pipelineRes.data);
      setAccountList(accountsRes.data.accounts || accountsRes.data);
    } catch (error) {
      console.error('Failed to load pipeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    
    if (!destination || (source.droppableId === destination.droppableId && source.index === destination.index)) {
      return;
    }

    const newStage = destination.droppableId;
    
    // Optimistic update
    const updatedPipeline = { ...pipeline };
    const sourceDeal = updatedPipeline[source.droppableId].deals.find(d => d.id === draggableId);
    
    if (sourceDeal) {
      // Remove from source
      updatedPipeline[source.droppableId].deals = updatedPipeline[source.droppableId].deals.filter(d => d.id !== draggableId);
      updatedPipeline[source.droppableId].count--;
      updatedPipeline[source.droppableId].totalValue -= (sourceDeal.estimated_acv || 0);
      
      // Add to destination
      const updatedDeal = { ...sourceDeal, deal_stage: newStage };
      updatedPipeline[newStage].deals.splice(destination.index, 0, updatedDeal);
      updatedPipeline[newStage].count++;
      updatedPipeline[newStage].totalValue += (sourceDeal.estimated_acv || 0);
      
      setPipeline(updatedPipeline);
      
      // Persist to server
      try {
        await deals.updateStage(draggableId, newStage);
      } catch (error) {
        console.error('Failed to update deal stage:', error);
        loadData(); // Reload on error
      }
    }
  };

  const handleOpenDeal = async (deal) => {
    // Load contacts for the deal's account
    if (deal.account_id) {
      const { data } = await contacts.list({ account_id: deal.account_id });
      setContactList(data);
    }
    setEditingDeal(deal);
    setShowModal(true);
  };

  const handleCreateDeal = () => {
    setEditingDeal(null);
    setContactList([]);
    setShowModal(true);
  };

  const handleSaveDeal = async (data) => {
    if (editingDeal) {
      await deals.update(editingDeal.id, data);
    } else {
      await deals.create(data);
    }
    setShowModal(false);
    setEditingDeal(null);
    loadData();
  };

  const handleDeleteDeal = async (id) => {
    if (!confirm('Delete this deal?')) return;
    await deals.delete(id);
    setShowModal(false);
    setEditingDeal(null);
    loadData();
  };

  // Calculate totals
  const totalPipelineValue = DEAL_STAGES
    .filter(s => !['Closed Won', 'Closed Lost'].includes(s.id))
    .reduce((sum, stage) => sum + (pipeline[stage.id]?.totalValue || 0), 0);

  const totalDeals = DEAL_STAGES
    .filter(s => !['Closed Won', 'Closed Lost'].includes(s.id))
    .reduce((sum, stage) => sum + (pipeline[stage.id]?.count || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const displayedStages = filters.hideClosedLost 
    ? DEAL_STAGES.filter(s => s.id !== 'Closed Lost')
    : DEAL_STAGES;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
          <p className="text-sm text-gray-500">
            {totalDeals} deals • {formatCurrency(totalPipelineValue)} total value
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-3 py-2 border rounded-lg ${
              showFilters ? 'border-primary-500 text-primary-600' : 'border-gray-300 text-gray-700'
            }`}
          >
            <Filter size={18} />
            Filters
          </button>
          <button
            onClick={handleCreateDeal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Plus size={20} />
            Add Deal
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.hideClosedLost}
              onChange={(e) => setFilters(f => ({ ...f, hideClosedLost: e.target.checked }))}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Hide Closed Lost</span>
          </label>
        </div>
      )}

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {displayedStages.map(stage => (
            <div key={stage.id} className="flex-shrink-0 w-72">
              <div className="bg-gray-100 rounded-xl p-3">
                {/* Column Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                    <span className="font-medium text-gray-900 text-sm">{stage.id}</span>
                    <span className="px-1.5 py-0.5 text-xs bg-gray-200 text-gray-600 rounded-full">
                      {pipeline[stage.id]?.count || 0}
                    </span>
                  </div>
                </div>
                
                {/* Column Value */}
                <div className="text-sm text-gray-500 mb-3 flex items-center gap-1">
                  <DollarSign size={14} />
                  {formatCurrency(pipeline[stage.id]?.totalValue || 0)}
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={stage.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`space-y-2 min-h-[200px] rounded-lg transition-colors ${
                        snapshot.isDraggingOver ? 'bg-primary-50' : ''
                      }`}
                    >
                      {(pipeline[stage.id]?.deals || []).map((deal, index) => (
                        <Draggable key={deal.id} draggableId={deal.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              style={provided.draggableProps.style}
                              className={snapshot.isDragging ? 'rotate-2' : ''}
                            >
                              <DealCard 
                                deal={deal} 
                                onClick={() => handleOpenDeal(deal)}
                              />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            </div>
          ))}
        </div>
      </DragDropContext>

      {/* Deal Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingDeal(null); }}
        title={editingDeal ? 'Edit Deal' : 'New Deal'}
        size="lg"
      >
        {!editingDeal && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Account</label>
            <select
              id="deal-account-select"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none"
              onChange={async (e) => {
                if (e.target.value) {
                  const { data } = await contacts.list({ account_id: e.target.value });
                  setContactList(data);
                } else {
                  setContactList([]);
                }
              }}
            >
              <option value="">Select account...</option>
              {accountList.map(a => <option key={a.id} value={a.id}>{a.company_name}</option>)}
            </select>
          </div>
        )}
        <DealForm
          deal={editingDeal}
          accountId={editingDeal?.account_id || undefined}
          contacts={contactList}
          onSave={(data) => {
            const accountId = editingDeal?.account_id || document.getElementById('deal-account-select')?.value;
            handleSaveDeal({ ...data, account_id: accountId || null });
          }}
          onCancel={() => { setShowModal(false); setEditingDeal(null); }}
        />
        {editingDeal && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={() => handleDeleteDeal(editingDeal.id)}
              className="text-red-600 hover:text-red-700 text-sm"
            >
              Delete this deal
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
