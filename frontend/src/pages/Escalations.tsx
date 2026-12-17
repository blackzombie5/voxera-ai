import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Table,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  EmptyState,
  Pagination,
  DropdownMenu,
  Tabs,
  Textarea,
  Avatar,
} from '../components/UI';
import {
  Search,
  User,
  AlertTriangle,
  Clock,
  CheckCircle,
  MoreHorizontal,
  Eye,
  Edit,
  Filter,
  MessageSquare,
  Mail,
  Phone,
  Loader2,
  X,
  RotateCcw,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import type { Escalation, PaginatedResponse, User as UserType } from '../types';
import { clsx } from 'clsx';

const statusConfig = {
  pending: { label: 'Pending', variant: 'warning' as const, icon: Clock, color: 'text-yellow-400' },
  assigned: { label: 'Assigned', variant: 'info' as const, icon: User, color: 'text-blue-400' },
  in_progress: { label: 'In Progress', variant: 'primary' as const, icon: RotateCcw, color: 'text-voxera-violet' },
  resolved: { label: 'Resolved', variant: 'success' as const, icon: CheckCircle, color: 'text-green-400' },
  closed: { label: 'Closed', variant: 'default' as const, icon: X, color: 'text-voxera-blue-light/50' },
} as const;

const reasonConfig = {
  complexity: { label: 'Complex Issue', icon: AlertTriangle, color: 'text-yellow-400' },
  policy: { label: 'Policy Exception', icon: AlertCircle, color: 'text-orange-400' },
  technical: { label: 'Technical Issue', icon: AlertTriangle, color: 'text-red-400' },
  customer_request: { label: 'Customer Request', icon: User, color: 'text-blue-400' },
  legal: { label: 'Legal/Compliance', icon: AlertCircle, color: 'text-purple-400' },
  other: { label: 'Other', icon: AlertTriangle, color: 'text-voxera-blue-light/50' },
} as const;

const channelConfig = {
  email: { label: 'Email', icon: Mail },
  chat: { label: 'Chat', icon: MessageSquare },
  phone: { label: 'Phone', icon: Phone },
  api: { label: 'API', icon: MessageSquare },
} as const;

export function Escalations() {
  const { hasRole, user } = useAuth();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedEsc, setSelectedEsc] = useState<Escalation | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [assignees, setAssignees] = useState<UserType[]>([]);
  const [replyContent, setReplyContent] = useState('');
  const [replying, setReplying] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'messages' | 'activity'>('details');

  const fetchEscalations = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.listEscalations({
        status: statusFilter === 'all' ? undefined : statusFilter as any,
        reason: reasonFilter === 'all' ? undefined : reasonFilter as any,
        assignee_id: assigneeFilter === 'all' ? undefined : assigneeFilter,
        page: currentPage,
        page_size: pageSize,
      });
      setEscalations(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err) {
      console.error('Failed to load escalations:', err);
      setError('Failed to load escalations');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, reasonFilter, assigneeFilter, currentPage, pageSize]);

  const fetchAssignees = useCallback(async () => {
    try {
      const users = await api.listUsers();
      setAssignees(users.filter(u => u.role === 'admin' || u.role === 'operator'));
    } catch (err) {
      console.error('Failed to load assignees:', err);
    }
  }, []);

  useEffect(() => {
    fetchEscalations();
    fetchAssignees();
  }, [fetchEscalations, fetchAssignees]);

  const handleViewEscalation = async (esc: Escalation) => {
    setDetailLoading(true);
    try {
      const fullEsc = await api.getEscalation(esc.id);
      setSelectedEsc(fullEsc);
      setShowDetail(true);
      setActiveTab('details');
    } catch (err) {
      console.error('Failed to load escalation:', err);
      setError('Failed to load escalation details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async (escId: string, status: Escalation['status']) => {
    try {
      const updated = await api.updateEscalation(escId, { status });
      setSelectedEsc(updated);
      fetchEscalations();
    } catch (err) {
      console.error('Failed to update escalation:', err);
      setError('Failed to update escalation status');
    }
  };

  const handleAssign = async (escId: string, assigneeId: string) => {
    try {
      const updated = await api.updateEscalation(escId, { assignee_id: assigneeId });
      setSelectedEsc(updated);
      fetchEscalations();
    } catch (err) {
      console.error('Failed to assign escalation:', err);
      setError('Failed to assign escalation');
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim() || !selectedEsc) return;
    setReplying(true);
    try {
      await api.addEscalationMessage(selectedEsc.id, {
        content: replyContent,
        is_internal: false,
      });
      setReplyContent('');
      const updated = await api.getEscalation(selectedEsc.id);
      setSelectedEsc(updated);
    } catch (err) {
      console.error('Failed to send reply:', err);
      setError('Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const formatDate = (date: string) => new Date(date).toLocaleString();

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
  ];

  const reasonOptions = [
    { value: 'all', label: 'All Reasons' },
    { value: 'complexity', label: 'Complex Issue' },
    { value: 'policy', label: 'Policy Exception' },
    { value: 'technical', label: 'Technical Issue' },
    { value: 'customer_request', label: 'Customer Request' },
    { value: 'legal', label: 'Legal/Compliance' },
    { value: 'other', label: 'Other' },
  ];

  const assigneeOptions = [
    { value: 'all', label: 'All Assignees' },
    ...assignees.map(a => ({ value: a.id, label: a.full_name || a.email })),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Escalations Queue</h1>
          <p className="text-voxera-blue-light/60 mt-1">Manage escalated issues requiring human attention</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Input
            placeholder="Search escalations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="w-64"
          />
          <Select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            options={statusOptions}
            className="w-40"
            leftIcon={<Filter className="w-4 h-4" />}
          />
          <Select
            value={reasonFilter}
            onChange={(e) => { setReasonFilter(e.target.value); setCurrentPage(1); }}
            options={reasonOptions}
            className="w-40"
          />
          <Select
            value={assigneeFilter}
            onChange={(e) => { setAssigneeFilter(e.target.value); setCurrentPage(1); }}
            options={assigneeOptions}
            className="w-48"
          />
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(
          escalations.reduce((acc, esc) => {
            acc[esc.status] = (acc[esc.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        ).map(([status, count]) => (
          <Card key={status} variant="glass" padding="md" className="text-center">
            <statusConfig[status as keyof typeof statusConfig]?.icon className={`w-6 h-6 mx-auto mb-2 ${statusConfig[status as keyof typeof statusConfig].color}`} />
            <p className="text-2xl font-bold text-white">{count}</p>
            <p className="text-xs text-voxera-blue-light/60 capitalize">{status.replace('_', ' ')}</p>
          </Card>
        ))}
      </div>

      {/* Escalations Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8"><Spinner size="lg" /></div>
          </CardContent>
        ) : escalations.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<AlertTriangle className="w-12 h-12" />}
              title="No escalations found"
              description={searchQuery || statusFilter !== 'all' || reasonFilter !== 'all' ? 'Try adjusting your filters' : 'No escalations in the queue'}
            />
          </CardContent>
        ) : (
          <>
            <Table<Escalation>
              columns={[
                {
                  key: 'id',
                  header: 'ID',
                  render: (row) => (
                    <span className="font-mono text-voxera-blue-light text-sm">{row.id.slice(0, 8)}...</span>
                  ),
                },
                {
                  key: 'ticket',
                  header: 'Ticket',
                  render: (row) => (
                    <div>
                      <p className="font-medium text-white truncate max-w-xs">{row.ticket_number}</p>
                      <p className="text-xs text-voxera-blue-light/60">{row.customer_external_ref}</p>
                    </div>
                  ),
                },
                {
                  key: 'reason',
                  header: 'Reason',
                  render: (row) => {
                    const config = reasonConfig[row.reason];
                    const Icon = config.icon;
                    return (
                      <span className="flex items-center gap-1" style={{ color: config.color }}>
                        <Icon className="w-4 h-4" />
                        {config.label}
                      </span>
                    );
                  },
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (row) => {
                    const config = statusConfig[row.status];
                    const Icon = config.icon;
                    return (
                      <Badge variant={config.variant} dot className={config.color}>
                        <Icon className="w-3 h-3" />
                        {config.label}
                      </Badge>
                    );
                  },
                },
                {
                  key: 'priority',
                  header: 'Priority',
                  render: (row) => {
                    const config = {
                      low: { label: 'Low', variant: 'default' as const, color: 'text-voxera-blue-light/50' },
                      medium: { label: 'Medium', variant: 'info' as const, color: 'text-blue-400' },
                      high: { label: 'High', variant: 'warning' as const, color: 'text-yellow-400' },
                      urgent: { label: 'Urgent', variant: 'danger' as const, color: 'text-red-400' },
                    }[row.priority];
                    return (
                      <Badge variant={config.variant} className={config.color}>
                        {config.label}
                      </Badge>
                    );
                  },
                },
                {
                  key: 'channel',
                  header: 'Channel',
                  render: (row) => {
                    const config = channelConfig[row.channel];
                    const Icon = config.icon;
                    return (
                      <span className="flex items-center gap-1 text-voxera-blue-light/70">
                        <Icon className="w-4 h-4" />
                        {config.label}
                      </span>
                    );
                  },
                },
                {
                  key: 'assignee',
                  header: 'Assignee',
                  render: (row) => (
                    <div className="flex items-center gap-2">
                      {row.assignee ? (
                        <>
                          <Avatar
                            name={row.assignee.full_name || row.assignee.email}
                            size="sm"
                            src={row.assignee.avatar_url}
                          />
                          <span className="text-voxera-blue-light/80">
                            {row.assignee.full_name || row.assignee.email}
                          </span>
                        </>
                      ) : (
                        <Badge variant="default">Unassigned</Badge>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'created_at',
                  header: 'Created',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{formatDate(row.created_at)}</span>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (row) => (
                    <DropdownMenu
                      trigger={
                        <Button variant="ghost" size="sm" className="p-1.5">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      }
                      items={[
                        {
                          label: 'View Details',
                          icon: <Eye className="w-4 h-4" />,
                          onClick: () => handleViewEscalation(row),
                        },
                        hasRole('operator') && row.status !== 'closed' && row.status !== 'resolved' && {
                          label: 'Assign to Me',
                          icon: <User className="w-4 h-4" />,
                          onClick: () => handleAssign(row.id, user?.id || ''),
                          disabled: row.assignee_id === user?.id,
                        },
                        hasRole('operator') && row.status === 'pending' && {
                          label: 'Start Working',
                          icon: <RotateCcw className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.id, 'in_progress'),
                        },
                        hasRole('operator') && row.status === 'assigned' && {
                          label: 'Mark In Progress',
                          icon: <RotateCcw className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.id, 'in_progress'),
                        },
                        hasRole('operator') && row.status === 'in_progress' && {
                          label: 'Mark Resolved',
                          icon: <CheckCircle className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.id, 'resolved'),
                        },
                        hasRole('admin') && row.status !== 'closed' && {
                          label: 'Close',
                          icon: <X className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.id, 'closed'),
                          variant: 'danger',
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={escalations}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewEscalation}
            />
            <div className="px-6 py-4 border-t border-voxera-blue/20">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                showPageSize
                pageSize={pageSize}
                onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
              />
            </div>
          </>
        )}
      </Card>

      {/* Escalation Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedEsc(null); setReplyContent(''); }}
        title={selectedEsc ? `Escalation ${selectedEsc.id.slice(0, 8)}...` : 'Escalation Details'}
        size="xl"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedEsc ? (
          <div className="space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-bold text-white">Ticket: {selectedEsc.ticket_number}</h3>
                  <Badge variant="default" className={reasonConfig[selectedEsc.reason].color}>
                    <reasonConfig[selectedEsc.reason].icon className="w-3 h-3" />
                    {reasonConfig[selectedEsc.reason].label}
                  </Badge>
                </div>
                <p className="text-voxera-blue-light/60">Customer: {selectedEsc.customer_external_ref} • Escalation ID: {selectedEsc.id}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant={statusConfig[selectedEsc.status].variant} dot size="lg" className={statusConfig[selectedEsc.status].color}>
                  <statusConfig[selectedEsc.status].icon className="w-3 h-3" />
                  {statusConfig[selectedEsc.status].label}
                </Badge>
                <Badge variant={
                  selectedEsc.priority === 'urgent' ? 'danger' :
                  selectedEsc.priority === 'high' ? 'warning' :
                  selectedEsc.priority === 'medium' ? 'info' : 'default'
                } className={
                  selectedEsc.priority === 'urgent' ? 'text-red-400' :
                  selectedEsc.priority === 'high' ? 'text-yellow-400' :
                  selectedEsc.priority === 'medium' ? 'text-blue-400' : 'text-voxera-blue-light/50'
                }>
                  {selectedEsc.priority.charAt(0).toUpperCase() + selectedEsc.priority.slice(1)}
                </Badge>
                <span className="flex items-center gap-1 text-voxera-blue-light/70 text-sm">
                  <channelConfig[selectedEsc.channel].icon className="w-4 h-4" />
                  {channelConfig[selectedEsc.channel].label}
                </span>
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <Tabs.List>
                <Tabs.Trigger value="details">Details</Tabs.Trigger>
                <Tabs.Trigger value="messages">Messages</Tabs.Trigger>
                <Tabs.Trigger value="activity">Activity</Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="details" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card variant="glass" padding="lg">
                    <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                      <User className="w-4 h-4 text-voxera-blue" />
                      Customer Information
                    </h4>
                    <dl className="space-y-3 text-voxera-blue-light/80">
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Name:</dt>
                        <dd className="font-medium text-white">{selectedEsc.customer?.full_name || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Email:</dt>
                        <dd className="font-medium text-white">{selectedEsc.customer?.email || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Phone:</dt>
                        <dd className="font-medium text-white">{selectedEsc.customer?.phone || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">External Ref:</dt>
                        <dd className="font-mono text-sm text-voxera-blue-light">{selectedEsc.customer_external_ref}</dd>
                      </div>
                    </dl>
                  </Card>

                  <Card variant="glass" padding="lg">
                    <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                      <User className="w-4 h-4 text-voxera-violet" />
                      Assignment & Timing
                    </h4>
                    <dl className="space-y-3 text-voxera-blue-light/80">
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Assignee:</dt>
                        <dd className="font-medium text-white flex items-center gap-2">
                          {selectedEsc.assignee ? (
                            <>
                              <Avatar
                                name={selectedEsc.assignee.full_name || selectedEsc.assignee.email}
                                size="sm"
                                src={selectedEsc.assignee.avatar_url}
                              />
                              {selectedEsc.assignee.full_name || selectedEsc.assignee.email}
                            </>
                          ) : (
                            <Badge variant="default">Unassigned</Badge>
                          )}
                        </dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Created:</dt>
                        <dd className="font-medium text-white">{formatDate(selectedEsc.created_at)}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Updated:</dt>
                        <dd className="font-medium text-white">{formatDate(selectedEsc.updated_at)}</dd>
                      </div>
                      {selectedEsc.resolved_at && (
                        <div className="grid grid-cols-[auto_1fr] gap-2">
                          <dt className="text-voxera-blue-light/50">Resolved:</dt>
                          <dd className="font-medium text-white">{formatDate(selectedEsc.resolved_at)}</dd>
                        </div>
                      )}
                      {selectedEsc.closed_at && (
                        <div className="grid grid-cols-[auto_1fr] gap-2">
                          <dt className="text-voxera-blue-light/50">Closed:</dt>
                          <dd className="font-medium text-white">{formatDate(selectedEsc.closed_at)}</dd>
                        </div>
                      )}
                    </dl>
                  </Card>
                </div>

                <Card variant="glass" padding="lg">
                  <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    Escalation Reason
                  </h4>
                  <p className="text-voxera-blue-light/80 whitespace-pre-wrap">{selectedEsc.reason_detail}</p>
                </Card>

                <Card variant="glass" padding="lg">
                  <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-voxera-blue" />
                    Original Ticket Context
                  </h4>
                  <p className="text-voxera-blue-light/80 whitespace-pre-wrap">{selectedEsc.ticket_context}</p>
                </Card>

                {selectedEsc.tags && selectedEsc.tags.length > 0 && (
                  <Card variant="glass" padding="lg">
                    <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-voxera-blue" />
                      Tags
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedEsc.tags.map((tag: string, i: number) => (
                        <Badge key={i} variant="default">{tag}</Badge>
                      ))}
                    </div>
                  </Card>
                )}
              </Tabs.Content>

              <Tabs.Content value="messages" className="space-y-4">
                <div className="space-y-4">
                  {selectedEsc.messages?.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.is_internal ? 'justify-start' : 'justify-end'}`}>
                      <div className={`max-w-[70%] p-4 rounded-2xl ${msg.is_internal
                        ? 'bg-voxera-charcoal/50 border border-voxera-blue/20 rounded-tl-none'
                        : 'bg-voxera-blue/20 border border-voxera-blue/30 rounded-tr-none'}`}>
                        <div className="flex items-center gap-2 text-xs mb-2">
                          <span className="font-medium text-white">{msg.author?.full_name || msg.author?.email || 'System'}</span>
                          <span className="text-voxera-blue-light/50">•</span>
                          <span className="text-voxera-blue-light/50">{formatDate(msg.created_at)}</span>
                          {msg.is_internal && (
                            <Badge variant="default" size="sm">Internal</Badge>
                          )}
                        </div>
                        <p className="text-voxera-blue-light/90 whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reply Form */}
                <div className="border-t border-voxera-blue/20 pt-4">
                  <h4 className="font-medium text-white mb-3">Add Message</h4>
                  <div className="flex gap-3">
                    <Textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Type your message..."
                      rows={3}
                      className="flex-1"
                    />
                    <Button onClick={handleReply} disabled={replying || !replyContent.trim()}>
                      {replying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send'}
                    </Button>
                  </div>
                </div>
              </Tabs.Content>

              <Tabs.Content value="activity" className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                    <div className="w-2 h-2 rounded-full bg-yellow-400 mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-white">Escalated: {reasonConfig[selectedEsc.reason].label}</p>
                      <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedEsc.created_at)}</p>
                    </div>
                  </div>
                  {selectedEsc.assignee_id && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-violet mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Assigned to {selectedEsc.assignee?.full_name || selectedEsc.assignee?.email}</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedEsc.updated_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedEsc.status === 'in_progress' && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-violet mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Work started</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedEsc.updated_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedEsc.resolved_at && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-green-400 mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Escalation resolved</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedEsc.resolved_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedEsc.closed_at && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-blue-light/50 mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Escalation closed</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedEsc.closed_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedEsc.messages?.map((msg, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-blue/50 mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Message from {msg.author?.full_name || msg.author?.email || 'System'}</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(msg.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Tabs.Content>
            </Tabs>
          </div>
        ) : (
          <p className="text-center text-voxera-blue-light/60 py-8">Select an escalation to view details</p>
        )}
      </Modal>
    </div>
  );
}