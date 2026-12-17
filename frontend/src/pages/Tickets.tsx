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
} from '../components/UI';
import {
  Search,
  Ticket,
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
} from 'lucide-react';
import type { Ticket as TicketType, PaginatedResponse, User as UserType } from '../types';
import { clsx } from 'clsx';

const statusConfig = {
  open: { label: 'Open', variant: 'info' as const, icon: AlertTriangle, color: 'text-blue-400' },
  in_progress: { label: 'In Progress', variant: 'warning' as const, icon: Clock, color: 'text-yellow-400' },
  waiting_customer: { label: 'Waiting Customer', variant: 'default' as const, icon: MessageSquare, color: 'text-violet-400' },
  resolved: { label: 'Resolved', variant: 'success' as const, icon: CheckCircle, color: 'text-green-400' },
  closed: { label: 'Closed', variant: 'default' as const, icon: X, color: 'text-voxera-blue-light/50' },
} as const;

const priorityConfig = {
  low: { label: 'Low', variant: 'default' as const, color: 'text-voxera-blue-light/50' },
  medium: { label: 'Medium', variant: 'info' as const, color: 'text-blue-400' },
  high: { label: 'High', variant: 'warning' as const, color: 'text-yellow-400' },
  urgent: { label: 'Urgent', variant: 'danger' as const, color: 'text-red-400' },
} as const;

const channelConfig = {
  email: { label: 'Email', icon: Mail },
  chat: { label: 'Chat', icon: MessageSquare },
  phone: { label: 'Phone', icon: Phone },
  api: { label: 'API', icon: MessageSquare },
} as const;

export function Tickets() {
  const { hasRole, user } = useAuth();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [assignees, setAssignees] = useState<UserType[]>([]);
  const [replyContent, setReplyContent] = useState('');
  const [replying, setReplying] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'messages' | 'activity'>('details');

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.listTickets({
        status: statusFilter === 'all' ? undefined : statusFilter as any,
        priority: priorityFilter === 'all' ? undefined : priorityFilter as any,
        assignee_id: assigneeFilter === 'all' ? undefined : assigneeFilter,
        page: currentPage,
        page_size: pageSize,
      });
      setTickets(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err) {
      console.error('Failed to load tickets:', err);
      setError('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, assigneeFilter, currentPage, pageSize]);

  const fetchAssignees = useCallback(async () => {
    try {
      const users = await api.listUsers();
      setAssignees(users.filter(u => u.role === 'admin' || u.role === 'operator'));
    } catch (err) {
      console.error('Failed to load assignees:', err);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchAssignees();
  }, [fetchTickets, fetchAssignees]);

  const handleViewTicket = async (ticket: TicketType) => {
    setDetailLoading(true);
    try {
      const fullTicket = await api.getTicket(ticket.ticket_number);
      setSelectedTicket(fullTicket);
      setShowDetail(true);
      setActiveTab('details');
    } catch (err) {
      console.error('Failed to load ticket:', err);
      setError('Failed to load ticket details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async (ticketNumber: string, status: TicketType['status']) => {
    try {
      const updated = await api.updateTicket(ticketNumber, { status });
      setSelectedTicket(updated);
      fetchTickets();
    } catch (err) {
      console.error('Failed to update ticket:', err);
      setError('Failed to update ticket status');
    }
  };

  const handleAssign = async (ticketNumber: string, assigneeId: string) => {
    try {
      const updated = await api.updateTicket(ticketNumber, { assignee_id: assigneeId });
      setSelectedTicket(updated);
      fetchTickets();
    } catch (err) {
      console.error('Failed to assign ticket:', err);
      setError('Failed to assign ticket');
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim() || !selectedTicket) return;
    setReplying(true);
    try {
      await api.addTicketMessage(selectedTicket.ticket_number, {
        content: replyContent,
        is_internal: false,
      });
      setReplyContent('');
      const updated = await api.getTicket(selectedTicket.ticket_number);
      setSelectedTicket(updated);
    } catch (err) {
      console.error('Failed to send reply:', err);
      setError('Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        t.ticket_number.toLowerCase().includes(query) ||
        t.subject.toLowerCase().includes(query) ||
        t.customer_external_ref.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'waiting_customer', label: 'Waiting Customer' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
  ];

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ];

  const assigneeOptions = [
    { value: 'all', label: 'All Assignees' },
    ...assignees.map(a => ({ value: a.id, label: a.full_name || a.email })),
  ];

  const formatDate = (date: string) => new Date(date).toLocaleString();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Support Tickets</h1>
          <p className="text-voxera-blue-light/60 mt-1">Manage and track customer support tickets</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Input
            placeholder="Search tickets..."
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
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
            options={priorityOptions}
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
          filteredTickets.reduce((acc, ticket) => {
            acc[ticket.status] = (acc[ticket.status] || 0) + 1;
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

      {/* Tickets Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8"><Spinner size="lg" /></div>
          </CardContent>
        ) : filteredTickets.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<Ticket className="w-12 h-12" />}
              title="No tickets found"
              description={searchQuery || statusFilter !== 'all' || priorityFilter !== 'all' ? 'Try adjusting your filters' : 'No tickets in the system'}
            />
          </CardContent>
        ) : (
          <>
            <Table<TicketType>
              columns={[
                {
                  key: 'ticket_number',
                  header: 'Ticket #',
                  render: (row) => (
                    <span className="font-mono text-voxera-blue-light">{row.ticket_number}</span>
                  ),
                },
                {
                  key: 'subject',
                  header: 'Subject',
                  render: (row) => (
                    <div>
                      <p className="font-medium text-white truncate max-w-xs">{row.subject}</p>
                      <p className="text-xs text-voxera-blue-light/60">{row.customer_external_ref}</p>
                    </div>
                  ),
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
                    const config = priorityConfig[row.priority];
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
                      <span className="flex items-center gap-1 text-voxera-blue-light/80">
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
                    <span className="text-voxera-blue-light/70">
                      {row.assignee?.full_name || row.assignee?.email || 'Unassigned'}
                    </span>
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
                  key: 'updated_at',
                  header: 'Updated',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{formatDate(row.updated_at)}</span>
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
                          onClick: () => handleViewTicket(row),
                        },
                        hasRole('operator') && {
                          label: 'Assign to Me',
                          icon: <User className="w-4 h-4" />,
                          onClick: () => handleAssign(row.ticket_number, user?.id || ''),
                          disabled: row.assignee_id === user?.id,
                        },
                        hasRole('operator') && row.status !== 'closed' && {
                          label: 'Mark In Progress',
                          icon: <Clock className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.ticket_number, 'in_progress'),
                          disabled: row.status === 'in_progress',
                        },
                        hasRole('operator') && row.status !== 'closed' && {
                          label: 'Mark Waiting Customer',
                          icon: <MessageSquare className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.ticket_number, 'waiting_customer'),
                          disabled: row.status === 'waiting_customer',
                        },
                        hasRole('operator') && row.status !== 'closed' && {
                          label: 'Mark Resolved',
                          icon: <CheckCircle className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.ticket_number, 'resolved'),
                          disabled: row.status === 'resolved',
                        },
                        hasRole('admin') && row.status !== 'closed' && {
                          label: 'Close Ticket',
                          icon: <X className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.ticket_number, 'closed'),
                          variant: 'danger',
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={filteredTickets}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewTicket}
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

      {/* Ticket Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedTicket(null); setReplyContent(''); }}
        title={selectedTicket ? `Ticket ${selectedTicket.ticket_number}` : 'Ticket Details'}
        size="xl"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedTicket ? (
          <div className="space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Ticket Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white">{selectedTicket.subject}</h3>
                <p className="text-voxera-blue-light/60 mt-1">Ticket #{selectedTicket.ticket_number} • Customer: {selectedTicket.customer_external_ref}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant={statusConfig[selectedTicket.status].variant} dot size="lg" className={statusConfig[selectedTicket.status].color}>
                  <statusConfig[selectedTicket.status].icon className="w-3 h-3" />
                  {statusConfig[selectedTicket.status].label}
                </Badge>
                <Badge variant={priorityConfig[selectedTicket.priority].variant} className={priorityConfig[selectedTicket.priority].color}>
                  {priorityConfig[selectedTicket.priority].label}
                </Badge>
                <span className="flex items-center gap-1 text-voxera-blue-light/70 text-sm">
                  <channelConfig[selectedTicket.channel].icon className="w-4 h-4" />
                  {channelConfig[selectedTicket.channel].label}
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
                        <dd className="font-medium text-white">{selectedTicket.customer?.full_name || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Email:</dt>
                        <dd className="font-medium text-white">{selectedTicket.customer?.email || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Phone:</dt>
                        <dd className="font-medium text-white">{selectedTicket.customer?.phone || 'N/A'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">External Ref:</dt>
                        <dd className="font-mono text-sm text-voxera-blue-light">{selectedTicket.customer_external_ref}</dd>
                      </div>
                    </dl>
                  </Card>

                  <Card variant="glass" padding="lg">
                    <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-voxera-violet" />
                      Assignment & Timing
                    </h4>
                    <dl className="space-y-3 text-voxera-blue-light/80">
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Assignee:</dt>
                        <dd className="font-medium text-white">{selectedTicket.assignee?.full_name || selectedTicket.assignee?.email || 'Unassigned'}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Created:</dt>
                        <dd className="font-medium text-white">{formatDate(selectedTicket.created_at)}</dd>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] gap-2">
                        <dt className="text-voxera-blue-light/50">Updated:</dt>
                        <dd className="font-medium text-white">{formatDate(selectedTicket.updated_at)}</dd>
                      </div>
                      {selectedTicket.resolved_at && (
                        <div className="grid grid-cols-[auto_1fr] gap-2">
                          <dt className="text-voxera-blue-light/50">Resolved:</dt>
                          <dd className="font-medium text-white">{formatDate(selectedTicket.resolved_at)}</dd>
                        </div>
                      )}
                      {selectedTicket.closed_at && (
                        <div className="grid grid-cols-[auto_1fr] gap-2">
                          <dt className="text-voxera-blue-light/50">Closed:</dt>
                          <dd className="font-medium text-white">{formatDate(selectedTicket.closed_at)}</dd>
                        </div>
                      )}
                    </dl>
                  </Card>
                </div>

                <Card variant="glass" padding="lg">
                  <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-voxera-blue" />
                    Description
                  </h4>
                  <p className="text-voxera-blue-light/80 whitespace-pre-wrap">{selectedTicket.description}</p>
                </Card>

                {selectedTicket.tags && selectedTicket.tags.length > 0 && (
                  <Card variant="glass" padding="lg">
                    <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-voxera-blue" />
                      Tags
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedTicket.tags.map((tag: string, i: number) => (
                        <Badge key={i} variant="default">{tag}</Badge>
                      ))}
                    </div>
                  </Card>
                )}
              </Tabs.Content>

              <Tabs.Content value="messages" className="space-y-4">
                <div className="space-y-4">
                  {selectedTicket.messages?.map((msg, idx) => (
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
                  <h4 className="font-medium text-white mb-3">Send Reply</h4>
                  <div className="flex gap-3">
                    <Textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder="Type your reply..."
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
                    <div className="w-2 h-2 rounded-full bg-voxera-blue mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-white">Ticket created</p>
                      <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedTicket.created_at)}</p>
                    </div>
                  </div>
                  {selectedTicket.assignee_id && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-violet mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Assigned to {selectedTicket.assignee?.full_name || selectedTicket.assignee?.email}</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedTicket.updated_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedTicket.resolved_at && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-green-400 mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Ticket resolved</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedTicket.resolved_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedTicket.closed_at && (
                    <div className="flex items-start gap-3 p-3 bg-voxera-charcoal/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-voxera-blue-light/50 mt-2 flex-shrink-0" />
                      <div>
                        <p className="text-white">Ticket closed</p>
                        <p className="text-xs text-voxera-blue-light/60">{formatDate(selectedTicket.closed_at)}</p>
                      </div>
                    </div>
                  )}
                  {selectedTicket.messages?.map((msg, idx) => (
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
          <p className="text-center text-voxera-blue-light/60 py-8">Select a ticket to view details</p>
        )}
      </Modal>
    </div>
  );
}