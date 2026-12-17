import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Modal,
  Spinner,
  Badge,
  Table,
  Pagination,
  EmptyState,
  Tabs,
} from '../components/UI';
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Shield,
  User,
  AlertTriangle,
  Database,
  Globe,
  Terminal,
} from 'lucide-react';
import type { AuditLogEntry, PaginatedResponse } from '../types';
import { clsx } from 'clsx';

export function AuditLog() {
  const { hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 50, total: 0, total_pages: 0 });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [resourceFilter, setResourceFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'timestamp' | 'action' | 'resource_type' | 'user_id'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [actionOptions, setActionOptions] = useState<string[]>([]);
  const [resourceOptions, setResourceOptions] = useState<string[]>([]);
  const [userOptions, setUserOptions] = useState<string[]>([]);

  const fetchEntries = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        search: search || undefined,
        action: actionFilter !== 'all' ? actionFilter : undefined,
        resource_type: resourceFilter !== 'all' ? resourceFilter : undefined,
        user_id: userFilter !== 'all' ? userFilter : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      const response = await api.getAuditLogs(params);
      setEntries(response.items);
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      });
    } catch (err) {
      console.error('Failed to load audit logs:', err);
      setError('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size, search, actionFilter, resourceFilter, userFilter, dateFrom, dateTo, sortBy, sortOrder]);

  const fetchFilterOptions = useCallback(async () => {
    try {
      const [actions, resources, users] = await Promise.all([
        api.getAuditLogActions(),
        api.getAuditLogResources(),
        api.getAuditLogUsers(),
      ]);
      setActionOptions(actions);
      setResourceOptions(resources);
      setUserOptions(users);
    } catch (err) {
      console.error('Failed to load filter options:', err);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
    fetchFilterOptions();
  }, [fetchEntries, fetchFilterOptions]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(p => ({ ...p, page: 1 }));
    fetchEntries();
  };

  const handlePageChange = (page: number) => {
    setPagination(p => ({ ...p, page }));
  };

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleViewDetails = (entry: AuditLogEntry) => {
    setSelectedEntry(entry);
    setShowDetailModal(true);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await api.exportAuditLogs({
        search: search || undefined,
        action: actionFilter !== 'all' ? actionFilter : undefined,
        resource_type: resourceFilter !== 'all' ? resourceFilter : undefined,
        user_id: userFilter !== 'all' ? userFilter : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setSuccess('Audit log exported successfully');
    } catch (err) {
      console.error('Failed to export audit logs:', err);
      setError('Failed to export audit logs');
    } finally {
      setExporting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getActionIcon = (action: string) => {
    if (action.includes('create')) return <Database className="w-4 h-4 text-green-400" />;
    if (action.includes('update') || action.includes('edit')) return <FileText className="w-4 h-4 text-blue-400" />;
    if (action.includes('delete')) return <AlertTriangle className="w-4 h-4 text-red-400" />;
    if (action.includes('login') || action.includes('auth')) return <Shield className="w-4 h-4 text-purple-400" />;
    if (action.includes('export') || action.includes('download')) return <Download className="w-4 h-4 text-yellow-400" />;
    if (action.includes('view') || action.includes('read')) return <Eye className="w-4 h-4 text-gray-400" />;
    return <Terminal className="w-4 h-4 text-voxera-blue-light" />;
  };

  const getResourceIcon = (resource: string) => {
    switch (resource) {
      case 'user': return <User className="w-4 h-4" />;
      case 'customer': return <Users className="w-4 h-4" />;
      case 'order': return <Package className="w-4 h-4" />;
      case 'ticket': return <Ticket className="w-4 h-4" />;
      case 'conversation': return <MessageSquare className="w-4 h-4" />;
      case 'knowledge': return <BookOpen className="w-4 h-4" />;
      case 'escalation': return <AlertTriangle className="w-4 h-4" />;
      case 'settings': return <Settings className="w-4 h-4" />;
      default: return <Database className="w-4 h-4" />;
    }
  };

  // Import additional icons
  const { Users, Package, Ticket, MessageSquare, BookOpen, Settings } = require('lucide-react');

  if (loading && entries.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileText className="w-7 h-7 text-voxera-blue" />
            Audit Log
          </h1>
          <p className="text-voxera-blue-light/60 mt-1">Track all system activities and changes</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleExport} disabled={exporting} leftIcon={<Download className="w-4 h-4" />}>
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Export CSV'}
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

      {/* Filters */}
      <Card variant="glass" padding="md">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">Search</label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by action, resource, user, IP..."
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">Action</label>
              <Select
                value={actionFilter}
                onChange={(e) => { setActionFilter(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
                options={[
                  { value: 'all', label: 'All Actions' },
                  ...actionOptions.map(a => ({ value: a, label: a })),
                ]}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">Resource</label>
              <Select
                value={resourceFilter}
                onChange={(e) => { setResourceFilter(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
                options={[
                  { value: 'all', label: 'All Resources' },
                  ...resourceOptions.map(r => ({ value: r, label: r })),
                ]}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">User</label>
              <Select
                value={userFilter}
                onChange={(e) => { setUserFilter(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
                options={[
                  { value: 'all', label: 'All Users' },
                  ...userOptions.map(u => ({ value: u, label: u })),
                ]}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">Date From</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
              />
            </div>
            <div className="min-w-[150px]">
              <label className="block text-sm font-medium text-voxera-blue-light mb-1">Date To</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPagination(p => ({ ...p, page: 1 })); }}
              />
            </div>
          </div>
        </form>
      </Card>

      {/* Audit Log Table */}
      <Card variant="glass">
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr>
                <th onClick={() => handleSort('timestamp')} className="cursor-pointer select-none">
                  Timestamp {sortBy === 'timestamp' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th>Action</th>
                <th onClick={() => handleSort('resource_type')} className="cursor-pointer select-none">
                  Resource {sortBy === 'resource_type' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th>Resource ID</th>
                <th onClick={() => handleSort('user_id')} className="cursor-pointer select-none">
                  User {sortBy === 'user_id' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th>IP Address</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <EmptyState
                      icon={FileText}
                      title="No audit log entries found"
                      description="Try adjusting your filters"
                    />
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/5">
                    <td className="font-mono text-sm whitespace-nowrap">
                      {formatDate(entry.timestamp)}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {getActionIcon(entry.action)}
                        <Badge variant="custom" className="bg-voxera-charcoal border-voxera-blue-light/20 text-white">
                          {entry.action}
                        </Badge>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {getResourceIcon(entry.resource_type)}
                        <span className="capitalize">{entry.resource_type}</span>
                      </div>
                    </td>
                    <td className="font-mono text-sm text-voxera-blue-light/70">
                      {entry.resource_id || '—'}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-voxera-blue-light/50" />
                        <span className="text-sm">{entry.user_id || 'System'}</span>
                      </div>
                    </td>
                    <td className="font-mono text-sm text-voxera-blue-light/50">
                      {entry.ip_address || '—'}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetails(entry)}
                        leftIcon={<Eye className="w-3 h-3" />}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
        {pagination.total_pages > 1 && (
          <div className="p-4 border-t border-white/10">
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.total_pages}
              onPageChange={handlePageChange}
              showFirstLast
              showPageNumbers
            />
            <p className="text-sm text-voxera-blue-light/60 mt-2 text-center">
              Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} entries
            </p>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => { setShowDetailModal(false); setSelectedEntry(null); }}
        title="Audit Log Details"
        size="lg"
      >
        {selectedEntry && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">ID</label>
                <p className="font-mono text-sm text-white break-all">{selectedEntry.id}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">Timestamp</label>
                <p className="text-white">{formatDate(selectedEntry.timestamp)}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">Action</label>
                <Badge variant="custom" className="bg-voxera-charcoal border-voxera-blue-light/20 text-white">
                  {selectedEntry.action}
                </Badge>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">Resource Type</label>
                <p className="capitalize text-white">{selectedEntry.resource_type}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">Resource ID</label>
                <p className="font-mono text-sm text-voxera-blue-light/70">{selectedEntry.resource_id || '—'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">User ID</label>
                <p className="text-white">{selectedEntry.user_id || 'System'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">IP Address</label>
                <p className="font-mono text-sm text-voxera-blue-light/50">{selectedEntry.ip_address || '—'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-voxera-blue-light mb-1">User Agent</label>
                <p className="font-mono text-xs text-voxera-blue-light/50 truncate max-w-xs">{selectedEntry.user_agent || '—'}</p>
              </div>
            </div>

            {selectedEntry.changes && Object.keys(selectedEntry.changes).length > 0 && (
              <div>
                <h4 className="text-lg font-bold text-white mb-4">Changes</h4>
                <div className="bg-voxera-charcoal/50 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-white whitespace-pre-wrap font-mono">
                    {JSON.stringify(selectedEntry.changes, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {selectedEntry.metadata && Object.keys(selectedEntry.metadata).length > 0 && (
              <div>
                <h4 className="text-lg font-bold text-white mb-4">Metadata</h4>
                <div className="bg-voxera-charcoal/50 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-white whitespace-pre-wrap font-mono">
                    {JSON.stringify(selectedEntry.metadata, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}