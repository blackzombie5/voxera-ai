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
  Avatar,
  DropdownMenu,
  Tabs,
  Switch,
} from '../components/UI';
import {
  Users,
  Shield,
  UserPlus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Key,
  Mail,
  Activity,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import type { User, PaginatedResponse, UserRole } from '../types';
import { clsx } from 'clsx';

export function RBACUsers() {
  const { user: currentUser, hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'created_at' | 'email' | 'full_name' | 'role'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    role: 'operator' as UserRole,
    is_active: true,
    password: '',
    confirm_password: '',
  });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        search: search || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        is_active: statusFilter !== 'all' ? statusFilter === 'active' : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      const response = await api.getUsers(params);
      setUsers(response.items);
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      });
    } catch (err) {
      console.error('Failed to load users:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size, search, roleFilter, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(p => ({ ...p, page: 1 }));
    fetchUsers();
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

  const openCreateModal = () => {
    setFormData({
      email: '',
      full_name: '',
      role: 'operator',
      is_active: true,
      password: '',
      confirm_password: '',
    });
    setShowCreateModal(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      full_name: user.full_name || '',
      role: user.role,
      is_active: user.is_active,
      password: '',
      confirm_password: '',
    });
    setShowEditModal(true);
  };

  const openResetPasswordModal = (user: User) => {
    setResetPasswordUser(user);
    setFormData({
      email: user.email,
      full_name: user.full_name || '',
      role: user.role,
      is_active: user.is_active,
      password: '',
      confirm_password: '',
    });
    setShowResetPasswordModal(true);
  };

  const handleSave = async () => {
    if (formData.password && formData.password !== formData.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    if (editingUser && !formData.password) {
      // For edit, password is optional
    } else if (!editingUser && !formData.password) {
      setError('Password is required for new users');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingUser) {
        await api.updateUser(editingUser.id, {
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
          is_active: formData.is_active,
          ...(formData.password ? { password: formData.password } : {}),
        });
        setSuccess('User updated successfully');
      } else {
        await api.createUser({
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
          is_active: formData.is_active,
          password: formData.password,
        });
        setSuccess('User created successfully');
      }
      setShowCreateModal(false);
      setShowEditModal(false);
      setEditingUser(null);
      fetchUsers();
    } catch (err: any) {
      console.error('Failed to save user:', err);
      setError(err.response?.data?.detail || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUser) return;
    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    if (!formData.password) {
      setError('Password is required');
      return;
    }

    setResettingPassword(resetPasswordUser.id);
    setError(null);
    setSuccess(null);
    try {
      await api.resetUserPassword(resetPasswordUser.id, formData.password);
      setSuccess('Password reset successfully');
      setShowResetPasswordModal(false);
      setResetPasswordUser(null);
    } catch (err: any) {
      console.error('Failed to reset password:', err);
      setError(err.response?.data?.detail || 'Failed to reset password');
    } finally {
      setResettingPassword(null);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    if (userId === currentUser?.id) {
      setError('You cannot delete your own account');
      return;
    }

    setDeleting(userId);
    setError(null);
    setSuccess(null);
    try {
      await api.deleteUser(userId);
      setSuccess('User deleted successfully');
      fetchUsers();
    } catch (err: any) {
      console.error('Failed to delete user:', err);
      setError(err.response?.data?.detail || 'Failed to delete user');
    } finally {
      setDeleting(null);
    }
  };

  const handleToggleStatus = async (user: User) => {
    setSaving(true);
    try {
      await api.updateUser(user.id, { is_active: !user.is_active });
      setSuccess(`User ${!user.is_active ? 'activated' : 'deactivated'}`);
      fetchUsers();
    } catch (err: any) {
      console.error('Failed to update user status:', err);
      setError(err.response?.data?.detail || 'Failed to update user status');
    } finally {
      setSaving(false);
    }
  };

  const roleColors: Record<UserRole, string> = {
    admin: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    operator: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    viewer: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
  };

  const roleIcons: Record<UserRole, React.ReactNode> = {
    admin: <Shield className="w-3 h-3" />,
    operator: <Users className="w-3 h-3" />,
    viewer: <Activity className="w-3 h-3" />,
  };

  if (loading && users.length === 0) {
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
            <Shield className="w-7 h-7 text-voxera-blue" />
            RBAC & User Management
          </h1>
          <p className="text-voxera-blue-light/60 mt-1">Manage users, roles, and permissions</p>
        </div>
        {hasRole('admin') && (
          <Button onClick={openCreateModal} leftIcon={<UserPlus className="w-4 h-4" />}>
            Add User
          </Button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-lg text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => setError(null)}>
            ✕
          </Button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg text-green-300 flex items-center justify-between">
          <span>{success}</span>
          <Button variant="ghost" size="sm" onClick={() => setSuccess(null)}>
            ✕
          </Button>
        </div>
      )}

      {/* Filters */}
      <Card variant="glass" padding="md">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Search</label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by email, name..."
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="min-w-[150px]">
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Role</label>
            <Select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value as any); setPagination(p => ({ ...p, page: 1 })); }}
              options={[
                { value: 'all', label: 'All Roles' },
                { value: 'admin', label: 'Admin' },
                { value: 'operator', label: 'Operator' },
                { value: 'viewer', label: 'Viewer' },
              ]}
            />
          </div>
          <div className="min-w-[150px]">
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Status</label>
            <Select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPagination(p => ({ ...p, page: 1 })); }}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </div>
        </form>
      </Card>

      {/* Users Table */}
      <Card variant="glass">
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr>
                <th onClick={() => handleSort('email')} className="cursor-pointer select-none">
                  Email {sortBy === 'email' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th onClick={() => handleSort('full_name')} className="cursor-pointer select-none">
                  Name {sortBy === 'full_name' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th onClick={() => handleSort('role')} className="cursor-pointer select-none">
                  Role {sortBy === 'role' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th>Status</th>
                <th onClick={() => handleSort('created_at')} className="cursor-pointer select-none">
                  Created {sortBy === 'created_at' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                <th onClick={() => handleSort('last_login')} className="cursor-pointer select-none">
                  Last Login {sortBy === 'last_login' && (sortOrder === 'asc' ? ' ↑' : ' ↓')}
                </th>
                {hasRole('admin') && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={hasRole('admin') ? 7 : 6} className="py-12 text-center">
                    <EmptyState
                      icon={Users}
                      title="No users found"
                      description="Try adjusting your filters or add a new user"
                    />
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id}>
                    <td className="font-mono text-sm">{user.email}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={user.full_name || user.email}
                          src={user.avatar_url}
                          size="sm"
                        />
                        <span>{user.full_name || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <Badge variant="custom" className={clsx('flex items-center gap-1.5', roleColors[user.role])}>
                        {roleIcons[user.role]}
                        {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                      </Badge>
                    </td>
                    <td>
                      <Badge variant={user.is_active ? 'success' : 'secondary'}>
                        {user.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="text-sm text-voxera-blue-light/70">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="text-sm text-voxera-blue-light/70">
                      {user.last_login ? new Date(user.last_login).toLocaleString() : 'Never'}
                    </td>
                    {hasRole('admin') && (
                      <td className="text-right">
                        <DropdownMenu>
                          <DropdownMenu.Trigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Content align="end" className="min-w-[160px]">
                            <DropdownMenu.Item
                              onClick={() => openEditModal(user)}
                              disabled={saving}
                              className="flex items-center gap-2"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onClick={() => handleToggleStatus(user)}
                              disabled={saving || user.id === currentUser?.id}
                              className="flex items-center gap-2"
                            >
                              {user.is_active ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                              {user.is_active ? 'Deactivate' : 'Activate'}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onClick={() => openResetPasswordModal(user)}
                              disabled={resettingPassword === user.id}
                              className="flex items-center gap-2"
                            >
                              <Key className="w-4 h-4" />
                              Reset Password
                            </DropdownMenu.Item>
                            <DropdownMenu.Separator />
                            <DropdownMenu.Item
                              onClick={() => handleDelete(user.id)}
                              disabled={deleting === user.id || user.id === currentUser?.id}
                              className="flex items-center gap-2 text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu>
                      </td>
                    )}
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
              Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} users
            </p>
          </div>
        )}
      </Card>

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New User"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Email *</label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="user@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Full Name</label>
            <Input
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="John Doe"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Role *</label>
            <Select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
              options={[
                { value: 'admin', label: 'Admin' },
                { value: 'operator', label: 'Operator' },
                { value: 'viewer', label: 'Viewer' },
              ]}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1 flex items-center gap-2">
              Active
              <Switch
                checked={formData.is_active}
                onChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Password *</label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Confirm Password *</label>
            <Input
              type="password"
              value={formData.confirm_password}
              onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} leftIcon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}>
              {saving ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => { setShowEditModal(false); setEditingUser(null); }}
        title="Edit User"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Email *</label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Full Name</label>
            <Input
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Role *</label>
            <Select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
              options={[
                { value: 'admin', label: 'Admin' },
                { value: 'operator', label: 'Operator' },
                { value: 'viewer', label: 'Viewer' },
              ]}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1 flex items-center gap-2">
              Active
              <Switch
                checked={formData.is_active}
                onChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">New Password (leave blank to keep current)</label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Confirm New Password</label>
            <Input
              type="password"
              value={formData.confirm_password}
              onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => { setShowEditModal(false); setEditingUser(null); }} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving} leftIcon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={showResetPasswordModal}
        onClose={() => { setShowResetPasswordModal(false); setResetPasswordUser(null); }}
        title={`Reset Password for ${resetPasswordUser?.email}`}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-voxera-blue-light">Enter a new password for this user. They will need to use this password on their next login.</p>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">New Password *</label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-voxera-blue-light mb-1">Confirm New Password *</label>
            <Input
              type="password"
              value={formData.confirm_password}
              onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => { setShowResetPasswordModal(false); setResetPasswordUser(null); }} disabled={resettingPassword}>
              Cancel
            </Button>
            <Button onClick={handleResetPassword} disabled={resettingPassword} leftIcon={resettingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}>
              {resettingPassword ? 'Resetting...' : 'Reset Password'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}