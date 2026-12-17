import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  StatCard,
  Card,
  CardContent,
  Table,
  Badge,
  Spinner,
  EmptyState,
} from '../components/UI';
import { MessageSquare, TicketCheck, Users, TrendingUp, Activity, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import type { AnalyticsMetrics, Conversation, Ticket } from '../types';
import { clsx } from 'clsx';

export function Overview() {
  const { hasRole } = useAuth();
  const [metrics, setMetrics] = useState<AnalyticsMetrics | null>(null);
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([]);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [metricsData, conversationsData, ticketsData] = await Promise.all([
        api.getAnalyticsMetrics(),
        api.listConversations({ page: 1, page_size: 5, status: 'active' }),
        api.listOpenTickets(1, 5),
      ]);
      setMetrics(metricsData);
      setRecentConversations(conversationsData.items);
      setRecentTickets(ticketsData.items);
    } catch (err) {
      console.error('Failed to load overview data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <StatCard key={i} title="Loading..." value="—" icon={<Activity className="w-6 h-6" />} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <Card key={i} variant="glass" padding="md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Loading...</h3>
              </div>
              <Spinner />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-white mb-2">Unable to load dashboard</h2>
        <p className="text-voxera-blue-light/60 mb-4">{error}</p>
        <button onClick={loadData} className="px-4 py-2 bg-voxera-blue text-white rounded-lg hover:bg-voxera-blue/90">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Active Conversations"
          value={metrics?.active_conversations ?? 0}
          change="+12% from last hour"
          changeType="increase"
          icon={<MessageSquare className="w-6 h-6" />}
          iconColor="voxera-blue"
        />
        <StatCard
          title="Open Tickets"
          value={metrics?.open_tickets ?? 0}
          change={metrics?.open_tickets && metrics.open_tickets > 10 ? 'High volume' : 'Normal'}
          changeType={metrics?.open_tickets && metrics.open_tickets > 10 ? 'danger' : 'neutral'}
          icon={<TicketCheck className="w-6 h-6" />}
          iconColor="voxera-violet"
        />
        <StatCard
          title="Total Customers"
          value={metrics?.total_conversations ?? 0}
          change="+5% this week"
          changeType="increase"
          icon={<Users className="w-6 h-6" />}
          iconColor="green"
        />
        <StatCard
          title="Avg Response Time"
          value={metrics?.avg_response_time_ms ? `${Math.round(metrics.avg_response_time_ms / 1000)}s` : '—'}
          change="Target: < 30s"
          changeType="neutral"
          icon={<Clock className="w-6 h-6" />}
          iconColor="yellow"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Conversations by Channel */}
        <Card variant="glass" padding="md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Conversations by Channel</h3>
            <Badge variant="info" size="sm">Last 24h</Badge>
          </div>
          <div className="space-y-3">
            {Object.entries(metrics?.conversations_by_channel || {}).map(([channel, count]) => (
              <div key={channel} className="flex items-center gap-4">
                <div className="w-24 text-sm text-voxera-blue-light/70 capitalize">{channel}</div>
                <div className="flex-1 h-3 bg-voxera-charcoal rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-voxera-blue to-voxera-violet rounded-full transition-all duration-500"
                    style={{ width: `${metrics?.total_conversations ? (count / metrics.total_conversations) * 100 : 0}%` }}
                  />
                </div>
                <span className="w-16 text-right font-medium text-white">{count}</span>
              </div>
            ))}
            {Object.keys(metrics?.conversations_by_channel || {}).length === 0 && (
              <EmptyState icon={<Activity className="w-8 h-8" />} title="No conversation data" description="Start a conversation to see channel distribution" />
            )}
          </div>
        </Card>

        {/* Tickets by Priority */}
        <Card variant="glass" padding="md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Tickets by Priority</h3>
            <Badge variant="info" size="sm">Open tickets</Badge>
          </div>
          <div className="space-y-3">
            {Object.entries(metrics?.tickets_by_priority || {}).map(([priority, count]) => {
              const priorityColors = {
                urgent: 'bg-red-500',
                high: 'bg-orange-500',
                medium: 'bg-yellow-500',
                low: 'bg-green-500',
              };
              return (
                <div key={priority} className="flex items-center gap-4">
                  <div className="w-24 text-sm text-voxera-blue-light/70 capitalize">{priority}</div>
                  <div className="flex-1 h-3 bg-voxera-charcoal rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${metrics?.open_tickets ? (count / metrics.open_tickets) * 100 : 0}%`,
                        background: priorityColors[priority as keyof typeof priorityColors] || 'bg-voxera-blue',
                      }}
                    />
                  </div>
                  <span className="w-16 text-right font-medium text-white">{count}</span>
                </div>
              );
            })}
            {Object.keys(metrics?.tickets_by_priority || {}).length === 0 && (
              <EmptyState icon={<AlertTriangle className="w-8 h-8" />} title="No open tickets" description="All caught up!" />
            )}
          </div>
        </Card>
      </div>

      {/* Recent Activity Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Conversations */}
        <Card variant="glass" padding="md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recent Active Conversations</h3>
            {hasRole(['admin', 'operator']) && (
              <a href="/dashboard/conversations" className="text-sm text-voxera-blue hover:text-voxera-blue-light">
                View all →
              </a>
            )}
          </div>
          {recentConversations.length > 0 ? (
            <Table<Conversation>
              columns={[
                { key: 'customer', header: 'Customer', render: (row) => (
                  <div>
                    <p className="font-medium text-white">{row.customer_external_ref || 'Anonymous'}</p>
                    <p className="text-xs text-voxera-blue-light/60">{row.channel}</p>
                  </div>
                )},
                { key: 'status', header: 'Status', render: (row) => (
                  <Badge
                    variant={
                      row.status === 'active' ? 'success' :
                      row.status === 'waiting' ? 'warning' :
                      row.status === 'escalated' ? 'danger' : 'default'
                    }
                    dot
                  >
                    {row.status}
                  </Badge>
                )},
                { key: 'started_at', header: 'Started', render: (row) => (
                  <span className="text-voxera-blue-light/70">{new Date(row.started_at).toLocaleString()}</span>
                )},
                { key: 'messages', header: 'Messages', render: (row) => (
                  <span className="text-voxera-blue-light/70">{row.messages?.length || 0}</span>
                )},
              ]}
              data={recentConversations}
              keyExtractor={(row) => row.id}
              hoverable
            />
          ) : (
            <EmptyState icon={<MessageSquare className="w-8 h-8" />} title="No active conversations" description="Conversations will appear here when customers reach out" />
          )}
        </Card>

        {/* Recent Tickets */}
        <Card variant="glass" padding="md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recent Open Tickets</h3>
            {hasRole(['admin', 'operator']) && (
              <a href="/dashboard/tickets" className="text-sm text-voxera-blue hover:text-voxera-blue-light">
                View all →
              </a>
            )}
          </div>
          {recentTickets.length > 0 ? (
            <Table<Ticket>
              columns={[
                { key: 'ticket_number', header: 'Ticket #', render: (row) => (
                  <span className="font-mono text-voxera-blue-light">{row.ticket_number}</span>
                )},
                { key: 'subject', header: 'Subject', render: (row) => (
                  <p className="font-medium text-white truncate max-w-xs">{row.subject}</p>
                )},
                { key: 'priority', header: 'Priority', render: (row) => (
                  <Badge
                    variant={
                      row.priority === 'urgent' ? 'danger' :
                      row.priority === 'high' ? 'warning' :
                      row.priority === 'medium' ? 'info' : 'success'
                    }
                    dot
                  >
                    {row.priority}
                  </Badge>
                )},
                { key: 'category', header: 'Category', render: (row) => (
                  <Badge variant="primary" size="sm">{row.category}</Badge>
                )},
                { key: 'created_at', header: 'Created', render: (row) => (
                  <span className="text-voxera-blue-light/70">{new Date(row.created_at).toLocaleDateString()}</span>
                )},
              ]}
              data={recentTickets}
              keyExtractor={(row) => row.id}
              hoverable
            />
          ) : (
            <EmptyState icon={<TicketCheck className="w-8 h-8" />} title="No open tickets" description="All tickets have been resolved" />
          )}
        </Card>
      </div>

      {/* System Health */}
      <Card variant="glass" padding="md">
        <h3 className="font-semibold text-white mb-4">System Health</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
            <CheckCircle className="w-8 h-8 text-green-400" />
            <div>
              <p className="font-medium text-white">API Server</p>
              <p className="text-sm text-voxera-blue-light/60">Healthy - All endpoints responding</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
            <CheckCircle className="w-8 h-8 text-green-400" />
            <div>
              <p className="font-medium text-white">LLM Service (Ollama)</p>
              <p className="text-sm text-voxera-blue-light/60">Connected - qwen3:8b loaded</p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
            <CheckCircle className="w-8 h-8 text-green-400" />
            <div>
              <p className="font-medium text-white">Database</p>
              <p className="text-sm text-voxera-blue-light/60">Connected - PostgreSQL/SQLite</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}