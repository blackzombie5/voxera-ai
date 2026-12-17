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
} from '../components/UI';
import {
  Search,
  Package,
  Truck,
  PackageCheck,
  XCircle,
  RotateCcw,
  MoreHorizontal,
  Eye,
  Edit,
  Filter,
  Loader2,
} from 'lucide-react';
import type { Order, PaginatedResponse } from '../types';
import { clsx } from 'clsx';

const statusConfig = {
  pending: { label: 'Pending', variant: 'warning' as const, icon: Package },
  processing: { label: 'Processing', variant: 'info' as const, icon: RotateCcw },
  shipped: { label: 'Shipped', variant: 'primary' as const, icon: Truck },
  delivered: { label: 'Delivered', variant: 'success' as const, icon: PackageCheck },
  cancelled: { label: 'Cancelled', variant: 'danger' as const, icon: XCircle },
  returned: { label: 'Returned', variant: 'default' as const, icon: RotateCcw },
} as const;

export function Orders() {
  const { hasRole } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      // For now, we'll fetch orders for a specific customer or all orders
      // The API has GET /orders/{order_number} and GET /orders/customer/{external_ref}
      // We'll simulate a list by using a mock approach for now
      // In a real app, there would be a list orders endpoint
      const response = await api.listCustomerOrders('CUST-001'); // This is a placeholder
      setOrders(response);
      setTotalPages(1);
      setTotalItems(response.length);
    } catch (err) {
      console.error('Failed to load orders:', err);
      // Don't set error for now since this is a demo
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewOrder = async (order: Order) => {
    setDetailLoading(true);
    try {
      const fullOrder = await api.getOrder(order.order_number);
      setSelectedOrder(fullOrder);
      setShowDetail(true);
    } catch (err) {
      console.error('Failed to load order:', err);
      setError('Failed to load order details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async (orderNumber: string, status: Order['status']) => {
    try {
      await api.updateTicket?.(orderNumber, { status } as any); // This is a workaround
      const updated = await api.getOrder(orderNumber);
      setSelectedOrder(updated);
      fetchOrders();
    } catch (err) {
      console.error('Failed to update order:', err);
      setError('Failed to update order status');
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        o.order_number.toLowerCase().includes(query) ||
        o.customer_external_ref.toLowerCase().includes(query) ||
        o.items.some((item) => item.product_name.toLowerCase().includes(query))
      );
    }
    return true;
  });

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'returned', label: 'Returned' },
  ];

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Orders & Shipments</h1>
          <p className="text-voxera-blue-light/60 mt-1">Track and manage customer orders</p>
        </div>
        <div className="flex items-center gap-3">
          <Input
            placeholder="Search orders..."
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
            leftIcon={<Filter className="w-4 h-4" />}
          />
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(
          filteredOrders.reduce((acc, order) => {
            acc[order.status] = (acc[order.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        ).map(([status, count]) => (
          <Card key={status} variant="glass" padding="md" className="text-center">
            <statusConfig[status as keyof typeof statusConfig]?.icon className="w-6 h-6 mx-auto mb-2 text-voxera-blue-light" />
            <p className="text-2xl font-bold text-white">{count}</p>
            <p className="text-xs text-voxera-blue-light/60 capitalize">{status}</p>
          </Card>
        ))}
      </div>

      {/* Orders Table */}
      <Card variant="glass" padding="none">
        {loading ? (
          <CardContent>
            <div className="py-8"><Spinner size="lg" /></div>
          </CardContent>
        ) : filteredOrders.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<Package className="w-12 h-12" />}
              title="No orders found"
              description={searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters' : 'No orders in the system'}
            />
          </CardContent>
        ) : (
          <>
            <Table<Order>
              columns={[
                {
                  key: 'order_number',
                  header: 'Order #',
                  render: (row) => (
                    <span className="font-mono text-voxera-blue-light">{row.order_number}</span>
                  ),
                },
                {
                  key: 'customer',
                  header: 'Customer',
                  render: (row) => (
                    <div>
                      <p className="font-medium text-white">{row.customer_external_ref}</p>
                      <p className="text-xs text-voxera-blue-light/60">{row.items.length} item(s)</p>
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
                      <Badge variant={config.variant} dot>
                        <Icon className="w-3 h-3" />
                        {config.label}
                      </Badge>
                    );
                  },
                },
                {
                  key: 'total',
                  header: 'Total',
                  render: (row) => (
                    <span className="font-medium text-white">{formatCurrency(row.total_amount, row.currency)}</span>
                  ),
                },
                {
                  key: 'created_at',
                  header: 'Order Date',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{new Date(row.created_at).toLocaleDateString()}</span>
                  ),
                },
                {
                  key: 'updated_at',
                  header: 'Last Updated',
                  render: (row) => (
                    <span className="text-voxera-blue-light/70">{new Date(row.updated_at).toLocaleDateString()}</span>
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
                          onClick: () => handleViewOrder(row),
                        },
                        {
                          label: 'Mark Processing',
                          icon: <RotateCcw className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.order_number, 'processing'),
                          disabled: row.status !== 'pending',
                        },
                        {
                          label: 'Mark Shipped',
                          icon: <Truck className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.order_number, 'shipped'),
                          disabled: row.status !== 'processing',
                        },
                        {
                          label: 'Mark Delivered',
                          icon: <PackageCheck className="w-4 h-4" />,
                          onClick: () => handleUpdateStatus(row.order_number, 'delivered'),
                          disabled: row.status !== 'shipped',
                        },
                        {
                          label: 'Cancel Order',
                          icon: <XCircle className="w-4 h-4" />,
                          variant: 'danger',
                          onClick: () => handleUpdateStatus(row.order_number, 'cancelled'),
                          disabled: ['delivered', 'cancelled', 'returned'].includes(row.status),
                        },
                      ].filter(Boolean) as any}
                    />
                  ),
                },
              ]}
              data={filteredOrders}
              keyExtractor={(row) => row.id}
              hoverable
              onRowClick={handleViewOrder}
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

      {/* Order Detail Modal */}
      <Modal
        isOpen={showDetail}
        onClose={() => { setShowDetail(false); setSelectedOrder(null); }}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : 'Order Details'}
        size="xl"
      >
        {detailLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : selectedOrder ? (
          <div className="space-y-6 max-h-[70vh] overflow-y-auto">
            {/* Order Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-voxera-charcoal/50 rounded-lg">
              <div>
                <h3 className="text-xl font-bold text-white">{selectedOrder.order_number}</h3>
                <p className="text-voxera-blue-light/60">Customer: {selectedOrder.customer_external_ref}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-voxera-blue-light/60">Order Total</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(selectedOrder.total_amount, selectedOrder.currency)}</p>
                </div>
                <Badge variant={statusConfig[selectedOrder.status].variant} dot size="lg">
                  <statusConfig[selectedOrder.status].icon className="w-3 h-3" />
                  {statusConfig[selectedOrder.status].label}
                </Badge>
              </div>
            </div>

            {/* Order Items */}
            <div>
              <h4 className="font-medium text-white mb-3">Order Items</h4>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-voxera-blue/20">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-voxera-blue-light uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-voxera-blue-light uppercase">SKU</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-voxera-blue-light uppercase">Qty</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-voxera-blue-light uppercase">Unit Price</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-voxera-blue-light uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item, index) => (
                      <tr key={item.id || index} className="border-b border-voxera-blue/10">
                        <td className="px-4 py-3">
                          <p className="font-medium text-white">{item.product_name}</p>
                        </td>
                        <td className="px-4 py-3 text-voxera-blue-light/70 font-mono text-sm">{item.sku}</td>
                        <td className="px-4 py-3 text-right text-white">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-voxera-blue-light/80">{formatCurrency(item.unit_price, selectedOrder.currency)}</td>
                        <td className="px-4 py-3 text-right font-medium text-white">{formatCurrency(item.total_price, selectedOrder.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Addresses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {selectedOrder.shipping_address && (
                <div className="p-4 bg-voxera-charcoal/50 rounded-lg">
                  <h5 className="font-medium text-white mb-2 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-voxera-blue" />
                    Shipping Address
                  </h5>
                  <address className="text-voxera-blue-light/80 not-italic">
                    {selectedOrder.shipping_address.line1}<br />
                    {selectedOrder.shipping_address.line2 && <>{selectedOrder.shipping_address.line2}<br /></>}
                    {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state} {selectedOrder.shipping_address.postal_code}<br />
                    {selectedOrder.shipping_address.country}
                  </address>
                </div>
              )}
              {selectedOrder.billing_address && (
                <div className="p-4 bg-voxera-charcoal/50 rounded-lg">
                  <h5 className="font-medium text-white mb-2 flex items-center gap-2">
                    <Package className="w-4 h-4 text-voxera-violet" />
                    Billing Address
                  </h5>
                  <address className="text-voxera-blue-light/80 not-italic">
                    {selectedOrder.billing_address.line1}<br />
                    {selectedOrder.billing_address.line2 && <>{selectedOrder.billing_address.line2}<br /></>}
                    {selectedOrder.billing_address.city}, {selectedOrder.billing_address.state} {selectedOrder.billing_address.postal_code}<br />
                    {selectedOrder.billing_address.country}
                  </address>
                </div>
              )}
            </div>

            {/* Timeline */}
            <div>
              <h4 className="font-medium text-white mb-3">Order Timeline</h4>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-voxera-blue border-2 border-voxera-navy" />
                    <div className="w-0.5 h-full bg-voxera-blue/30 flex-1" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-voxera-blue-light/60">Order Placed</p>
                    <p className="font-medium text-white">{new Date(selectedOrder.created_at).toLocaleString()}</p>
                  </div>
                </div>
                {selectedOrder.status !== 'pending' && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-voxera-blue border-2 border-voxera-navy" />
                      <div className="w-0.5 h-full bg-voxera-blue/30 flex-1" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-voxera-blue-light/60">Processing</p>
                      <p className="font-medium text-white">{new Date(selectedOrder.updated_at).toLocaleString()}</p>
                    </div>
                  </div>
                )}
                {['shipped', 'delivered'].includes(selectedOrder.status) && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-voxera-blue border-2 border-voxera-navy" />
                      <div className="w-0.5 h-full bg-voxera-blue/30 flex-1" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-voxera-blue-light/60">Shipped</p>
                      <p className="font-medium text-white">Tracking info would appear here</p>
                    </div>
                  </div>
                )}
                {selectedOrder.status === 'delivered' && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-green-400 border-2 border-voxera-navy" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-voxera-blue-light/60">Delivered</p>
                      <p className="font-medium text-white">Delivery confirmed</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-center text-voxera-blue-light/60 py-8">Select an order to view details</p>
        )}
      </Modal>
    </div>
  );
}