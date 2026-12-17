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
  Avatar,
} from '../components/UI';
import {
  Search,
  MessageSquare,
  Mic,
  Phone,
  AlertTriangle,
  X,
  MoreHorizontal,
  Eye,
  Edit,
  Archive,
  Send,
  Loader2,
} from 'lucide-react';
import type { Conversation, Message, PaginatedResponse } from '../types';
import { clsx } from 'clsx';

const statusColors = {
  active: 'success',
  waiting: 'warning',
  escalated: 'danger',
  closed: 'default',
} as const;

const channelIcons = {
  web: MessageSquare,
  voice: Mic,
  phone: Phone,
};

export function Conversations() {
  const { hasRole } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [newMessage, setNewMessage] = useState('');

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        page_size: pageSize,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      // Note: API doesn't support channel filter yet, we'll filter client-side

      const response = await api.listConversations(params);
      setConversations(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err) {
      console.error('Failed to load conversations:', err);
      setError('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const handleViewConversation = async (conversation: Conversation) => {
    setDetailLoading(true);
    try {
      const fullConversation = await api.getConversation(conversation.id);
      setSelectedConversation(fullConversation);
      setShowDetail(true);
    } catch (err) {
      console.error('Failed to load conversation:', err);
      setError('Failed to load conversation details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      await api.sendMessage(selectedConversation.id, newMessage, selectedConversation.customer_external_ref);
      // Refresh conversation
      const updated = await api.getConversation(selectedConversation.id);
      setSelectedConversation(updated);
      setNewMessage('');
    } catch (err) {
      console.error('Failed to send message:', err);
      setError('Failed to send message');
    }
  };

  const handleEscalate = async (conversationId: string) => {
    // This would call an escalation endpoint
    console.log('Escalate conversation:', conversationId);
  };

  const filteredConversations = conversations.filter((c) => {
    if (channelFilter !== 'all' && c.channel !== channelFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        c.customer_external_ref?.toLowerCase().includes(query) ||
        c.id.toLowerCase().includes(query) ||
        c.messages?.some((m) => m.content.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'waiting', label: 'Waiting' },
    { value: 'escalated', label: 'Escalated' },
    { value: 'closed', label: 'Closed' },
  ];

  const channelOptions = [
    { value: 'all', label: 'All Channels' },
    { value: 'web', label: 'Web Chat' },
    { value: 'voice', label: 'Voice' },
    { value: 'phone', label: 'Phone' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Conversations</h1>
          <p className="text-voxera-blue-light/60 mt-1">Monitor and manage active customer conversations</p>
        </div>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="w-64"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={statusOptions}
            className="w-40"
          />
          <Select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            options={channelOptions}
            className="w-40"
          />
        </div>
      </div>

      {/* Conversations Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8">
              <Spinner size="lg" />
            </div>
          </CardContent>
        ) : filteredConversations.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<MessageSquare className="w-12 h-12" />}
              title="No conversations found"
              description={searchQuery || statusFilter !== 'all' || channelFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'No active conversations at the moment'}
            />
          </CardContent>
        ) : (
          <>
            <Table<Conversation>
              columns={[
                {
                  key: 'customer',
                  header: 'Customer',
                  render: (row) => (
                    <div className="flex items-center gap-3">
                      <Avatar name={row.customer_external_ref || 'Anonymous'} size="sm" />
                      <div>
                        <p className="font-medium text-white">{row.customer_external_ref || 'Anonymous Visitor'}</p>
                        <p className="text-xs text-voxera-blue-light/60">
                          {channelIcons[row.channel] && (
                            <span className="flex items-center gap-1">
                              <channelIcons[row.channel] className="w-3 h-3" />
                              {row.channel}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (row) => (
                    <Badge
                      variant={statusColors[row.status as keyof typeof statusColors] || 'default'}
                      dot
                    >
                      {row.status}
                    </Badge>
                  ),
                },
                {
                  key: 'language',
                  header: 'Language',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70 capitalize">{row.language}</span>
                  ),
                },
                {
                  key: 'messages',
                  header: 'Messages',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{row.messages?.length || 0}</span>
                  ),
                },
                {
                  key: 'started_at',
                  header: 'Started',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{new Date(row.started_at).toLocaleString()}</span>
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
                          label: 'View Conversation',
                          icon: <Eye className="w-4 h-4" />,
                          onClick: () => handleViewConversation(row),
                        },
                        {
                          label: 'Escalate to Human',
                          icon: <AlertTriangle className="w-4 h-4" />,
                          variant: 'danger',
                          onClick: () => handleEscalate(row.id),
                        },
                        row.status !== 'closed' && {
                          label: 'Close Conversation',
                          icon: <X className="w-4 h-4" />,
                          onClick: () => console.log('Close:', row.id),
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={filteredConversations}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewConversation}
            />
            <CardFooter className="px-6 py-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                showPageSize
                pageSize={pageSize}
                onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
              />
            </CardFooter>
          </>
        )}
      </Card>

      {/* Conversation Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedConversation(null); }}
        title={selectedConversation ? `Conversation ${selectedConversation.id.slice(0, 8)}` : 'Conversation Details'}
        size="xl"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedConversation ? (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {/* Conversation Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div>
                <p className="text-xs text-voxera-blue-light/60">Status</p>
                <p className="font-medium">
                  <Badge variant={statusColors[selectedConversation.status as keyof typeof statusColors] || 'default'} dot>
                    {selectedConversation.status}
                  </Badge>
                </p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">Channel</p>
                <p className="font-medium capitalize">{selectedConversation.channel}</p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">Language</p>
                <p className="font-medium">{selectedConversation.language}</p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">Started</p>
                <p className="font-medium">{new Date(selectedConversation.started_at).toLocaleString()}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="space-y-4">
              <h3 className="font-semibold text-white">Messages</h3>
              {selectedConversation.messages.length === 0 ? (
                <EmptyState icon={<MessageSquare className="w-8 h-8" />} title="No messages yet" description="This conversation has no messages" />
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {selectedConversation.messages.map((msg, index) => (
                    <div
                      key={msg.id || index}
                      className={clsx(
                        'flex gap-3',
                        msg.role === 'assistant' ? 'flex-row-reverse' : ''
                      )}
                    >
                      <div
                        className={clsx(
                          'flex-1 max-w-[70%] p-3 rounded-2xl',
                          msg.role === 'user'
                            ? 'bg-voxera-blue/20 border border-voxera-blue/30 rounded-br-md'
                            : msg.role === 'assistant'
                            ? 'bg-voxera-violet/20 border border-voxera-violet/30 rounded-bl-md'
                            : 'bg-voxera-charcoal border border-voxera-blue/20'
                        )}
                      >
                        <div className="flex items-center gap-2 text-xs text-voxera-blue-light/60 mb-1">
                          <span className="font-medium capitalize">{msg.role}</span>
                          <span>·</span>
                          <span>{new Date(msg.created_at).toLocaleTimeString()}</span>
                          {msg.tokens_used && (
                            <>
                              <span>·</span>
                              <span>{msg.tokens_used} tokens</span>
                            </>
                          )}
                          {msg.latency_ms && (
                            <>
                              <span>·</span>
                              <span>{msg.latency_ms}ms</span>
                            </>
                          )}
                        </div>
                        <p className="text-white whitespace-pre-wrap">{msg.content}</p>
                        {msg.tool_calls && msg.tool_calls.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {msg.tool_calls.map((tc, i) => (
                              <div key={i} className="text-xs text-voxera-blue-light/60 bg-voxera-charcoal p-2 rounded font-mono">
                                Tool: {tc.name}({JSON.stringify(tc.arguments)})
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Send Message */}
              {hasRole(['admin', 'operator']) && selectedConversation.status === 'active' && (
                <div className="flex gap-2 pt-4 border-t border-voxera-blue/20">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1"
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                  />
                  <Button onClick={handleSendMessage} disabled={!newMessage.trim()} rightIcon={<Send className="w-4 h-4" />}>
                    Send
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center text-voxera-blue-light/60 py-8">Select a conversation to view details</p>
        )}
      </Modal>
    </div>
  );
}