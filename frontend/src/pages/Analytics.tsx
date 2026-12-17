import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Select,
  Spinner,
  Badge,
  StatCard,
  Tabs,
  DropdownMenu,
} from '../components/UI';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Users,
  MessageSquare,
  Ticket,
  Brain,
  Mic,
  Volume2,
  Download,
  Calendar,
  ChevronDown,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { AnalyticsMetrics, TimeSeriesData } from '../types';
import { clsx } from 'clsx';

const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1'];

export function Analytics() {
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<AnalyticsMetrics | null>(null);
  const [timeSeries, setTimeSeries] = useState<Record<string, TimeSeriesData[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [exporting, setExporting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const [metricsData, conversationsTS, ticketsTS, voiceTS, ragTS] = await Promise.all([
        api.getAnalytics(dateRange),
        api.getTimeSeries('conversations', dateRange),
        api.getTimeSeries('tickets', dateRange),
        api.getTimeSeries('voice', dateRange),
        api.getTimeSeries('rag', dateRange),
      ]);
      setMetrics(metricsData);
      setTimeSeries({
        conversations: conversationsTS,
        tickets: ticketsTS,
        voice: voiceTS,
        rag: ragTS,
      });
    } catch (err) {
      console.error('Failed to load analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await api.exportAnalytics(dateRange);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setSuccess('Analytics exported successfully');
    } catch (err) {
      console.error('Failed to export analytics:', err);
      setError('Failed to export analytics');
    } finally {
      setExporting(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  const getTrendIcon = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? <TrendingUp className="w-4 h-4 text-green-400" /> : <TrendingDown className="w-4 h-4 text-gray-400" />;
    const change = ((current - previous) / previous) * 100;
    return change >= 0 ? <TrendingUp className="w-4 h-4 text-green-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />;
  };

  const getTrendText = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? '+∞%' : '0%';
    const change = ((current - previous) / previous) * 100;
    return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
  };

  if (loading && !metrics) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="text-center py-12">
        <p className="text-voxera-blue-light">No analytics data available</p>
      </div>
    );
  }

  const stats = [
    {
      title: 'Total Conversations',
      value: formatNumber(metrics.total_conversations),
      trend: getTrendText(metrics.total_conversations, metrics.prev_conversations),
      trendIcon: getTrendIcon(metrics.total_conversations, metrics.prev_conversations),
      icon: <MessageSquare className="w-6 h-6" />,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
    },
    {
      title: 'Active Users',
      value: formatNumber(metrics.active_users),
      trend: getTrendText(metrics.active_users, metrics.prev_active_users),
      trendIcon: getTrendIcon(metrics.active_users, metrics.prev_active_users),
      icon: <Users className="w-6 h-6" />,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20',
    },
    {
      title: 'Avg Response Time',
      value: formatDuration(metrics.avg_response_time_seconds),
      trend: getTrendText(metrics.avg_response_time_seconds, metrics.prev_avg_response_time_seconds),
      trendIcon: getTrendIcon(-metrics.avg_response_time_seconds, -metrics.prev_avg_response_time_seconds),
      icon: <Clock className="w-6 h-6" />,
      color: 'text-violet-400',
      bgColor: 'bg-violet-500/10',
      borderColor: 'border-violet-500/20',
    },
    {
      title: 'Open Tickets',
      value: formatNumber(metrics.open_tickets),
      trend: getTrendText(metrics.open_tickets, metrics.prev_open_tickets),
      trendIcon: getTrendIcon(-metrics.open_tickets, -metrics.prev_open_tickets),
      icon: <Ticket className="w-6 h-6" />,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20',
    },
    {
      title: 'Escalation Rate',
      value: `${metrics.escalation_rate.toFixed(1)}%`,
      trend: getTrendText(metrics.escalation_rate, metrics.prev_escalation_rate),
      trendIcon: getTrendIcon(-metrics.escalation_rate, -metrics.prev_escalation_rate),
      icon: <AlertTriangle className="w-6 h-6" />,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
    },
    {
      title: 'CSAT Score',
      value: metrics.csat_score ? `${metrics.csat_score.toFixed(1)}/5` : 'N/A',
      trend: metrics.csat_score && metrics.prev_csat_score ? getTrendText(metrics.csat_score, metrics.prev_csat_score) : '—',
      trendIcon: metrics.csat_score && metrics.prev_csat_score ? getTrendIcon(metrics.csat_score, metrics.prev_csat_score) : <TrendingDown className="w-4 h-4 text-gray-400" />,
      icon: <Star className="w-6 h-6" />,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart className="w-7 h-7 text-voxera-blue" />
            System Analytics
          </h1>
          <p className="text-voxera-blue-light/60 mt-1">Platform performance and usage metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-voxera-blue-light" />
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              options={[
                { value: '7d', label: 'Last 7 Days' },
                { value: '30d', label: 'Last 30 Days' },
                { value: '90d', label: 'Last 90 Days' },
                { value: '1y', label: 'Last Year' },
              ]}
              className="w-40"
            />
          </div>
          <Button variant="secondary" onClick={handleExport} disabled={exporting} leftIcon={<Download className="w-4 h-4" />}>
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Export'}
          </Button>
          <Button variant="ghost" onClick={fetchAnalytics} disabled={loading} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => setError(null)}>✕</Button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg text-green-300 flex items-center justify-between">
          <span>{success}</span>
          <Button variant="ghost" size="sm" onClick={() => setSuccess(null)}>✕</Button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, i) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            trend={stat.trend}
            trendIcon={stat.trendIcon}
            icon={stat.icon}
            iconColor={stat.color}
            iconBgColor={stat.bgColor}
            iconBorderColor={stat.borderColor}
          />
        ))}
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview" className="w-full">
        <Tabs.List className="grid w-full grid-cols-5">
          <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          <Tabs.Trigger value="conversations">Conversations</Tabs.Trigger>
          <Tabs.Trigger value="tickets">Tickets</Tabs.Trigger>
          <Tabs.Trigger value="voice">Voice</Tabs.Trigger>
          <Tabs.Trigger value="rag">RAG & Knowledge</Tabs.Trigger>
        </Tabs.List>

        {/* Overview */}
        <Tabs.Content value="overview" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Conversations by Channel */}
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-400" />
                  Conversations by Channel
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Text', value: metrics.conversations_by_channel.text || 0 },
                          { name: 'Voice', value: metrics.conversations_by_channel.voice || 0 },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {['text', 'voice'].map((_, i) => (
                          <Cell key={i} fill={COLORS[i]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [value.toString(), 'conversations']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Tickets by Priority */}
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-orange-400" />
                  Tickets by Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Critical', value: metrics.tickets_by_priority.critical || 0 },
                          { name: 'High', value: metrics.tickets_by_priority.high || 0 },
                          { name: 'Medium', value: metrics.tickets_by_priority.medium || 0 },
                          { name: 'Low', value: metrics.tickets_by_priority.low || 0 },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {['critical', 'high', 'medium', 'low'].map((_, i) => (
                          <Cell key={i} fill={['#ef4444', '#f97316', '#f59e0b', '#10b981'][i]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [value.toString(), 'tickets']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Conversations Trend */}
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Conversations Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeSeries.conversations || []}>
                      <defs>
                        <linearGradient id="colorConversations" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'conversations']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#3b82f6"
                        fillOpacity={1}
                        fill="url(#colorConversations)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Tickets Trend */}
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                  Tickets Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeSeries.tickets || []}>
                      <defs>
                        <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'tickets']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#f59e0b"
                        fillOpacity={1}
                        fill="url(#colorTickets)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          {/* LLM Usage */}
          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-violet-400" />
                LLM Token Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard
                  title="Total Tokens"
                  value={formatNumber(metrics.llm_usage.total_tokens)}
                  icon={<Brain className="w-6 h-6" />}
                  iconColor="text-violet-400"
                  iconBgColor="bg-violet-500/10"
                  iconBorderColor="border-violet-500/20"
                />
                <StatCard
                  title="Prompt Tokens"
                  value={formatNumber(metrics.llm_usage.prompt_tokens)}
                  icon={<MessageSquare className="w-6 h-6" />}
                  iconColor="text-blue-400"
                  iconBgColor="bg-blue-500/10"
                  iconBorderColor="border-blue-500/20"
                />
                <StatCard
                  title="Completion Tokens"
                  value={formatNumber(metrics.llm_usage.completion_tokens)}
                  icon={<MessageSquare className="w-6 h-6" />}
                  iconColor="text-green-400"
                  iconBgColor="bg-green-500/10"
                  iconBorderColor="border-green-500/20"
                />
                <StatCard
                  title="Est. Cost"
                  value={`$${metrics.llm_usage.estimated_cost_usd.toFixed(4)}`}
                  icon={<DollarSign className="w-6 h-6" />}
                  iconColor="text-yellow-400"
                  iconBgColor="bg-yellow-500/10"
                  iconBorderColor="border-yellow-500/20"
                />
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Conversations Tab */}
        <Tabs.Content value="conversations" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-blue-400" />
                  Daily Conversations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries.conversations || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'conversations']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>

            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-green-400" />
                  Avg Response Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timeSeries.conversations || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [formatDuration(value), 'avg response time']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="avg_response_time"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: '#10b981', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          <Card variant="glass" padding="lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-violet-400" />
                Top Users by Conversations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(metrics.top_users_by_conversations || []).slice(0, 10).map((user, i) => (
                  <div key={user.user_id} className="flex items-center justify-between p-3 bg-voxera-charcoal/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-xl font-bold text-voxera-blue-light/30">{i + 1}</span>
                      <div>
                        <p className="font-medium text-white">{user.email}</p>
                        <p className="text-sm text-voxera-blue-light/60">{user.conversation_count} conversations</p>
                      </div>
                    </div>
                    <Badge variant="custom" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                      {user.conversation_count}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent          </Card>
        </Tabs.Content>

        {/* Tickets Tab */}
        <Tabs.Content value="tickets" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-orange-400" />
                  Daily Tickets
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries.tickets || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'tickets']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>

            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-red-400" />
                  Avg Resolution Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timeSeries.tickets || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [formatDuration(value), 'avg resolution time']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="avg_resolution_time"
                        stroke="#ef4444"
                        strokeWidth={2}
                        dot={{ fill: '#ef4444', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-purple-400" />
                  Tickets by Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Open', value: metrics.tickets_by_status.open || 0 },
                          { name: 'In Progress', value: metrics.tickets_by_status.in_progress || 0 },
                          { name: 'Resolved', value: metrics.tickets_by_status.resolved || 0 },
                          { name: 'Closed', value: metrics.tickets_by_status.closed || 0 },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {['open', 'in_progress', 'resolved', 'closed'].map((_, i) => (
                          <Cell key={i} fill={['#3b82f6', '#f59e0b', '#10b981', '#6b7280'][i]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [value.toString(), 'tickets']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>

            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-green-400" />
                  Top Assignees
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(metrics.top_assignees || []).slice(0, 10).map((assignee, i) => (
                    <div key={assignee.user_id} className="flex items-center justify-between p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold text-voxera-blue-light/30">{i + 1}</span>
                        <div>
                          <p className="font-medium text-white">{assignee.email}</p>
                          <p className="text-sm text-voxera-blue-light/60">{assignee.ticket_count} tickets</p>
                        </div>
                      </div>
                      <Badge variant="custom" className="bg-orange-500/20 text-orange-300 border-orange-500/30">
                        {assignee.ticket_count}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent            </Card>
          </div>
        </Tabs.Content>

        {/* Voice Tab */}
        <Tabs.Content value="voice" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5 text-green-400" />
                  Voice Minutes Processed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeSeries.voice || []}>
                      <defs>
                        <linearGradient id="colorVoice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [formatDuration(value), 'voice minutes']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="minutes"
                        stroke="#10b981"
                        fillOpacity={1}
                        fill="url(#colorVoice)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>

            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-yellow-400" />
                  STT / TTS Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries.voice || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'requests']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Bar dataKey="stt_requests" fill="#10b981" name="STT" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="tts_requests" fill="#f59e0b" name="TTS" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              title="Total Voice Minutes"
              value={formatDuration(metrics.voice_total_minutes * 60)}
              icon={<Mic className="w-6 h-6" />}
              iconColor="text-green-400"
              iconBgColor="bg-green-500/10"
              iconBorderColor="border-green-500/20"
            />
            <StatCard
              title="STT Requests"
              value={formatNumber(metrics.stt_requests)}
              icon={<Mic className="w-6 h-6" />}
              iconColor="text-blue-400"
              iconBgColor="bg-blue-500/10"
              iconBorderColor="border-blue-500/20"
            />
            <StatCard
              title="TTS Requests"
              value={formatNumber(metrics.tts_requests)}
              icon={<Volume2 className="w-6 h-6" />}
              iconColor="text-yellow-400"
              iconBgColor="bg-yellow-500/10"
              iconBorderColor="border-yellow-500/20"
            />
            <StatCard
              title="Avg STT Latency"
              value={`${metrics.avg_stt_latency_ms.toFixed(0)}ms`}
              icon={<Clock className="w-6 h-6" />}
              iconColor="text-violet-400"
              iconBgColor="bg-violet-500/10"
              iconBorderColor="border-violet-500/20"
            />
          </div>
        </Tabs.Content>

        {/* RAG Tab */}
        <Tabs.Content value="rag" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-violet-400" />
                  Knowledge Base Queries
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timeSeries.rag || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [value.toString(), 'queries']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="queries"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        dot={{ fill: '#8b5cf6', strokeWidth: 2 }}
                        name="Queries"
                      />
                      <Line
                        type="monotone"
                        dataKey="cache_hits"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={{ fill: '#06b6d4', strokeWidth: 2 }}
                        name="Cache Hits"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>

            <Card variant="glass" padding="lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-blue-400" />
                  Embedding Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeSeries.rag || []}>
                      <defs>
                        <linearGradient id="colorEmbeddings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="date" stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <YAxis stroke="#9ca3af" tick={{ fill: '#9ca3af' }} />
                      <Tooltip
                        formatter={(value: number) => [formatNumber(value), 'embeddings']}
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="embeddings_generated"
                        stroke="#8b5cf6"
                        fillOpacity={1}
                        fill="url(#colorEmbeddings)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              title="Total Documents"
              value={formatNumber(metrics.kb_total_documents)}
              icon={<FileText className="w-6 h-6" />}
              iconColor="text-violet-400"
              iconBgColor="bg-violet-500/10"
              iconBorderColor="border-violet-500/20"
            />
            <StatCard
              title="Total Chunks"
              value={formatNumber(metrics.kb_total_chunks)}
              icon={<Database className="w-6 h-6" />}
              iconColor="text-purple-400"
              iconBgColor="bg-purple-500/10"
              iconBorderColor="border-purple-500/20"
            />
            <StatCard
              title="RAG Queries"
              value={formatNumber(metrics.rag_queries)}
              icon={<Brain className="w-6 h-6" />}
              iconColor="text-blue-400"
              iconBgColor="bg-blue-500/10"
              iconBorderColor="border-blue-500/20"
            />
            <StatCard
              title="Cache Hit Rate"
              value={`${metrics.rag_cache_hit_rate.toFixed(1)}%`}
              icon={<Zap className="w-6 h-6" />}
              iconColor="text-green-400"
              iconBgColor="bg-green-500/10"
              iconBorderColor="border-green-500/20"
            />
          </div>
        </Tabs.Content>
      </Tabs>
    </div>
  );
}

// Import missing icons
import { AlertTriangle, Star, DollarSign, FileText, Database, Zap, User } from 'lucide-react';