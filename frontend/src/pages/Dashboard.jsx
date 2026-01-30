import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  DollarSign, Building2, Users, Handshake, TrendingUp, 
  Calendar, AlertTriangle, Activity, CheckCircle, Target
} from 'lucide-react';
import { dashboard } from '../api';

function formatCurrency(value) {
  if (!value) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

function formatDate(date) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
}

function MetricCard({ icon: Icon, label, value, subValue, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subValue && <p className="text-xs text-gray-400">{subValue}</p>}
        </div>
      </div>
    </div>
  );
}

function PipelineFunnel({ data }) {
  const stages = [
    { name: 'Lead', color: 'bg-gray-400' },
    { name: 'Discovery', color: 'bg-blue-400' },
    { name: 'Demo Scheduled', color: 'bg-indigo-400' },
    { name: 'Demo Complete', color: 'bg-purple-400' },
    { name: 'Proposal Sent', color: 'bg-pink-400' },
    { name: 'Negotiation', color: 'bg-orange-400' }
  ];

  const maxValue = Math.max(...stages.map(s => {
    const stage = data.find(d => d.deal_stage === s.name);
    return stage?.total_value || 0;
  }), 1);

  return (
    <div className="space-y-3">
      {stages.map(stage => {
        const stageData = data.find(d => d.deal_stage === stage.name);
        const value = stageData?.total_value || 0;
        const count = stageData?.count || 0;
        const width = Math.max((value / maxValue) * 100, 5);

        return (
          <div key={stage.name} className="flex items-center gap-3">
            <div className="w-32 text-sm text-gray-600 truncate">{stage.name}</div>
            <div className="flex-1 h-8 bg-gray-100 rounded-lg overflow-hidden">
              <div 
                className={`h-full ${stage.color} flex items-center px-3 text-white text-sm font-medium transition-all duration-500`}
                style={{ width: `${width}%` }}
              >
                {formatCurrency(value)}
              </div>
            </div>
            <div className="w-12 text-sm text-gray-500 text-right">{count}</div>
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const { data } = await dashboard.get();
      setData(data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-gray-500">
        Failed to load dashboard data
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <button 
          onClick={loadDashboard}
          className="text-sm text-primary-600 hover:text-primary-700"
        >
          Refresh
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          icon={DollarSign} 
          label="Total Pipeline" 
          value={formatCurrency(data.metrics.totalPipeline)}
          color="green"
        />
        <MetricCard 
          icon={Building2} 
          label="Accounts" 
          value={data.metrics.totalAccounts}
          subValue={`${data.metrics.oasisCustomers} Oasis customers`}
          color="primary"
        />
        <MetricCard 
          icon={Handshake} 
          label="Open Deals" 
          value={data.metrics.openDeals}
          subValue={`${data.metrics.qualifiedLeads} qualified`}
          color="purple"
        />
        <MetricCard 
          icon={Target} 
          label="Demos This Month" 
          value={data.metrics.demosThisMonth}
          color="yellow"
        />
      </div>

      {/* Pipeline and Closing Deals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Funnel */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-primary-600" />
            Pipeline by Stage
          </h2>
          <PipelineFunnel data={data.pipeline.byStage} />
        </div>

        {/* Closing This Month */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-primary-600" />
            Closing This Month
          </h2>
          {data.closingThisMonth.length === 0 ? (
            <p className="text-gray-500 text-sm">No deals expected to close this month</p>
          ) : (
            <div className="space-y-3">
              {data.closingThisMonth.slice(0, 5).map(deal => (
                <Link 
                  key={deal.id} 
                  to={`/pipeline`}
                  className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{deal.deal_name}</p>
                      <p className="text-sm text-gray-500">{deal.account_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">{formatCurrency(deal.estimated_acv)}</p>
                      <p className="text-xs text-gray-500">{formatDate(deal.expected_close_date)}</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tasks and Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Tasks */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-red-500" />
            Overdue Tasks
            {data.overdueTasks.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-red-100 text-red-600 rounded-full">
                {data.overdueTasks.length}
              </span>
            )}
          </h2>
          {data.overdueTasks.length === 0 ? (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle size={18} />
              <span className="text-sm">No overdue tasks!</span>
            </div>
          ) : (
            <div className="space-y-2">
              {data.overdueTasks.map(task => (
                <Link 
                  key={task.id}
                  to="/tasks"
                  className="block p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{task.title}</p>
                      {task.account_name && (
                        <p className="text-sm text-gray-500">{task.account_name}</p>
                      )}
                    </div>
                    <span className="text-xs text-red-600 font-medium">
                      {formatDate(task.due_date)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity size={20} className="text-primary-600" />
            Recent Activities
          </h2>
          {data.recentActivities.length === 0 ? (
            <p className="text-gray-500 text-sm">No recent activities</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivities.map(activity => (
                <div key={activity.id} className="flex gap-3 items-start">
                  <div className="w-2 h-2 mt-2 rounded-full bg-primary-400"></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">
                      <span className="font-medium">{activity.activity_type}</span>
                      {activity.subject && `: ${activity.subject}`}
                    </p>
                    <p className="text-xs text-gray-500">
                      {activity.account_name || activity.contact_name || 'No account'} • {formatDate(activity.activity_date)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
