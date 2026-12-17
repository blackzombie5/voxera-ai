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
  Modal,
  Spinner,
  EmptyState,
  Pagination,
  DropdownMenu,
  Avatar,
  Textarea,
} from '../components/UI';
import {
  Search,
  Users,
  UserPlus,
  Mail,
  Phone,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Loader2,
} from 'lucide-react';
import type { Customer, PaginatedResponse } from '../types';
import { clsx } from 'clsx';

export function Customers() {
  const { hasRole } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [formData, setFormData] = useState({
    external_ref: '',
    email: '',
    full_name: '',
    phone: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.listCustomers(currentPage, pageSize);
      setCustomers(response.items);
      setTotalPages(response.total_pages);
      setTotalItems(response.total);
    } catch (err) {
      console.error('Failed to load customers:', err);
      setError('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleViewCustomer = async (customer: Customer) => {
    setDetailLoading(true);
    try {
      const fullCustomer = await api.getCustomer(customer.external_ref);
      setSelectedCustomer(fullCustomer);
      setShowDetail(true);
    } catch (err) {
      console.error('Failed to load customer:', err);
      setError('Failed to load customer details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    // Validate
    const errors: Record<string, string> = {};
    if (!formData.external_ref.trim()) errors.external_ref = 'External reference is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Invalid email format';
    if (!formData.full_name.trim()) errors.full_name = 'Full name is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      // Note: The API doesn't have a create customer endpoint yet
      // This would need to be added to the backend
      console.log('Create customer:', formData);
      setShowCreate(false);
      resetForm();
      fetchCustomers();
    } catch (err) {
      console.error('Failed to create customer:', err);
      setError('Failed to create customer');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({ external_ref: '', email: '', full_name: '', phone: '' });
    setFormErrors({});
  };

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      c.external_ref.toLowerCase().includes(query) ||
      c.email.toLowerCase().includes(query) ||
      c.full_name.toLowerCase().includes(query) ||
      c.phone?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Customer Lookup</h1>
          <p className="text-voxera-blue-light/60 mt-1">Search and manage customer profiles</p>
        </div>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
            className="w-64"
          />
          {hasRole(['admin']) && (
            <Button onClick={() => { resetForm(); setShowCreate(true); }} leftIcon={<UserPlus className="w-4 h-4" />}>
              Add Customer
            </Button>
          )}
        </div>
      </div>

      {/* Customers Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8"><Spinner size="lg" /></div>
          </CardContent>
        ) : filteredCustomers.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<Users className="w-12 h-12" />}
              title="No customers found"
              description={searchQuery ? 'Try adjusting your search' : 'No customers in the system yet'}
            />
          </CardContent>
        ) : (
          <>
            <Table<Customer>
              columns={[
                {
                  key: 'avatar',
                  header: '',
                  render: (row) => (
                    <Avatar name={row.full_name} size="sm" />
                  ),
                },
                {
                  key: 'external_ref',
                  header: 'External Ref',
                  render: (row) => (
                    <span className="font-mono text-voxera-blue-light">{row.external_ref}</span>
                  ),
                },
                {
                  key: 'full_name',
                  header: 'Name',
                  render: (row) => (
                    <p className="font-medium text-white">{row.full_name}</p>
                  ),
                },
                {
                  key: 'email',
                  header: 'Email',
                  render: (row) => (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-voxera-blue-light/50" />
                      <span className="text-voxera-blue-light/80">{row.email}</span>
                    </div>
                  ),
                },
                {
                  key: 'phone',
                  header: 'Phone',
                  render: (row) => (
                    row.phone ? (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-voxera-blue-light/50" />
                        <span className="text-voxera-blue-light/80">{row.phone}</span>
                      </div>
                    ) : (
                      <span className="text-voxera-blue-light/40">—</span>
                    )
                  ),
                },
                {
                  key: 'created_at',
                  header: 'Joined',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{new Date(row.created_at).toLocaleDateString()}</span>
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
                          onClick: () => handleViewCustomer(row),
                        },
                        hasRole(['admin']) && {
                          label: 'Edit',
                          icon: <Edit className="w-4 h-4" />,
                          onClick: () => console.log('Edit:', row.id),
                        },
                        hasRole(['admin']) && {
                          label: 'Delete',
                          icon: <Trash2 className="w-4 h-4" />,
                          variant: 'danger',
                          onClick: () => console.log('Delete:', row.id),
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={filteredCustomers}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewCustomer}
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

      {/* Customer Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedCustomer(null); }}
        title={selectedCustomer ? selectedCustomer.full_name : 'Customer Details'}
        size="lg"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedCustomer ? (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={selectedCustomer.full_name} size="xl" />
              <div>
                <h3 className="text-xl font-bold text-white">{selectedCustomer.full_name}</h3>
                <p className="text-voxera-blue-light/60">{selectedCustomer.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div>
                <p className="text-xs text-voxera-blue-light/60">External Reference</p>
                <p className="font-mono text-voxera-blue-light">{selectedCustomer.external_ref}</p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">Phone</p>
                <p className="font-medium">{selectedCustomer.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">Customer Since</p>
                <p className="font-medium">{new Date(selectedCustomer.created_at).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-xs text-voxera-blue-light/60">ID</p>
                <p className="font-mono text-xs text-voxera-blue-light/70">{selectedCustomer.id}</p>
              </div>
            </div>

            {selectedCustomer.metadata && Object.keys(selectedCustomer.metadata).length > 0 && (
              <div>
                <h4 className="font-medium text-white mb-2">Additional Information</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {Object.entries(selectedCustomer.metadata).map(([key, value]) => (
                    <div key={key} className="p-2 bg-voxera-charcoal/50 rounded">
                      <p className="text-voxera-blue-light/60 capitalize">{key.replace(/_/g, ' ')}</p>
                      <p className="font-medium">{String(value)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-voxera-blue/20">
              <Button variant="outline" onClick={() => console.log('View orders:', selectedCustomer.external_ref)}>
                View Orders
              </Button>
              <Button variant="outline" onClick={() => console.log('View tickets:', selectedCustomer.external_ref)}>
                View Tickets
              </Button>
              <Button leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => console.log('Start conversation:', selectedCustomer.external_ref)}>
                Start Conversation
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-center text-voxera-blue-light/60 py-8">Select a customer to view details</p>
        )}
      </Modal>

      {/* Create Customer Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => { setShowCreate(false); resetForm(); }}
        title="Add New Customer"
        size="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <Input
            label="External Reference *"
            value={formData.external_ref}
            onChange={(e) => setFormData({ ...formData, external_ref: e.target.value })}
            error={formErrors.external_ref}
            placeholder="CUST-001"
          />
          <Input
            label="Email *"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            error={formErrors.email}
            placeholder="customer@example.com"
          />
          <Input
            label="Full Name *"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            error={formErrors.full_name}
            placeholder="John Doe"
          />
          <Input
            label="Phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 (555) 123-4567"
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-voxera-blue/20">
            <Button variant="outline" type="button" onClick={() => { setShowCreate(false); resetForm(); }}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create Customer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// Need to import MessageSquare for the last button
import { MessageSquare } from 'lucide-react';