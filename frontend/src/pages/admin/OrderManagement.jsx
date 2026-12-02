import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { orderService } from '../../services/orderService';
import { assetUrl } from '../../services/api';
import { Eye, ChevronLeft, ChevronRight, X, RefreshCw, Filter, Search, Printer } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Modal from '../../ui/Modal';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';
import OrderInvoice from '../../components/OrderInvoice';

const OrderManagement = () => {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [printOrder, setPrintOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('status') || 'all';
  });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const next = params.get('status') || 'all';
    setStatusFilter((prev) => (prev === next ? prev : next));
    setPage(1);
  }, [location.search]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const next = params.get('status') || 'all';
    setStatusFilter((prev) => (prev === next ? prev : next));
    setPage(1);
  }, [location.search]);

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter, search]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await orderService.getAllAdmin(page, 10, search, '', statusFilter);
      setOrders(response.data.orders);
      setPagination(response.data.pagination);
    } catch (err) {
      setError('Failed to load orders');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await orderService.updateStatus(orderId, newStatus);
      fetchOrders();
      if (selectedOrder && selectedOrder.id === orderId) {
        const updatedOrder = await orderService.getByIdAdmin(orderId);
        setSelectedOrder(updatedOrder.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleViewDetail = async (orderId) => {
    try {
      const response = await orderService.getByIdAdmin(orderId);
      setSelectedOrder(response.data);
      setShowDetailModal(true);
    } catch (err) {
      setError('Failed to load order details');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'process':
        return 'bg-blue-100 text-blue-800';
      case 'delivery':
        return 'bg-purple-100 text-purple-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentMethodName = (method) => {
    switch (method) {
      case 'cod':
        return 'Cash on Delivery';
      case 'transfer':
        return 'Bank Transfer';
      case 'qris':
        return 'QRIS';
      default:
        return method;
    }
  };

  const getStatusTransitions = (currentStatus) => {
    switch (currentStatus) {
      case 'pending':
        return ['process', 'cancelled'];
      case 'process':
        return ['delivery', 'cancelled'];
      case 'delivery':
        return ['completed'];
      default:
        return [];
    }
  };

  if (loading) {
    return <Loading text="Loading orders..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Order Management</h1>
          <p className="text-gray-600">Manage and track customer orders</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {orders.length === 0 ? (
        <Card padding="lg">
          <Empty
            icon="package"
            title="No orders found"
            description="Orders will appear here when customers make purchases."
          />
        </Card>
      ) : (
        <>
          <Card padding="md" className="mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Filter by status:</span>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="process">Processing</option>
                  <option value="delivery">Delivery</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by order no or payment proof (e.g. Order #138)"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
          </Card>
          <Card padding="none">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {order.order_number}
                        </div>
                        {order.source === 'manual' && (
                          <span className="inline-block px-2 py-0.5 mt-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            Manual
                          </span>
                        )}
                        {order.proofs && order.proofs.length > 0 && (
                          <div className="text-xs text-amber-600 font-medium mt-0.5">
                            Payment Proof: Order #{order.id}
                          </div>
                        )}
                        <div className="text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{order.user_name}</div>
                        <div className="text-sm text-gray-500">{order.user_email || '-'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {getPaymentMethodName(order.payment_method)}
                        {order.submitted_at && (
                          <div className="text-xs text-green-600 mt-1">
                            Submitted by customer
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-amber-600">
                        {formatPrice(order.total_price)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetail(order.id)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPrintOrder(order)}
                          >
                            <Printer className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {pagination && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-6">
              <div className="text-sm text-gray-600">
                Page {pagination.page} of {pagination.last_page} ({pagination.total} total)
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(pagination.last_page, page + 1))}
                  disabled={page === pagination.last_page}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={`Order #${selectedOrder?.order_number}`}
        size="xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-gray-900">Order Details</h3>
              <Button variant="outline" size="sm" onClick={() => setPrintOrder(selectedOrder)}>
                <Printer className="w-4 h-4 mr-2" />
                Print Invoice
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card padding="md">
                <h3 className="font-semibold text-gray-900 mb-3">Customer Information</h3>
                <p className="text-sm text-gray-600 mb-1">Name: {selectedOrder.user_name}</p>
                <p className="text-sm text-gray-600">Email: {selectedOrder.user_email || '-'}</p>
              </Card>
              <Card padding="md">
                <h3 className="font-semibold text-gray-900 mb-3">Order Information</h3>
                <p className="text-sm text-gray-600 mb-1">
                  Date: {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 mb-1">
                  Payment: {getPaymentMethodName(selectedOrder.payment_method)}
                </p>
                {selectedOrder.submitted_at && (
                  <p className="text-sm text-green-700 mb-1">
                    Submitted by customer: {new Date(selectedOrder.submitted_at).toLocaleString()}
                  </p>
                )}
                <p className="text-sm font-semibold text-amber-600">
                  Total: {formatPrice(selectedOrder.total_price)}
                </p>
              </Card>
            </div>

            {(selectedOrder.shipping_phone || selectedOrder.shipping_address) && (
              <Card padding="md">
                <h3 className="font-semibold text-gray-900 mb-3">Shipping Information</h3>
                <p className="text-sm text-gray-600 mb-1">
                  Phone: <span className="text-gray-900 font-medium">{selectedOrder.shipping_phone}</span>
                </p>
                <p className="text-sm text-gray-600">
                  Address: <span className="text-gray-900 font-medium whitespace-pre-line">{selectedOrder.shipping_address}</span>
                </p>
              </Card>
            )}

            <Card padding="md">
              <h3 className="font-semibold text-gray-900 mb-3">Order Items</h3>
              <div className="space-y-3">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between py-2 border-b border-gray-200 last:border-b-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{item.product_name}</p>
                      {item.variant && (
                        <p className="text-xs text-gray-500">Variant: {item.variant}</p>
                      )}
                      {item.customization && item.customization.length > 0 && (
                        <p className="text-xs text-gray-500">
                          Customizations: {item.customization.join(', ')}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-gray-900">
                      {formatPrice(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {selectedOrder.proofs && selectedOrder.proofs.length > 0 && (
              <Card padding="md">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Proof</h3>
                <p className="text-sm text-amber-600 font-medium mb-3">Order #{selectedOrder.id}</p>
                <div className="flex flex-col sm:flex-row items-start sm:space-x-4 space-y-3 sm:space-y-0">
                  <img
                    src={assetUrl(selectedOrder.proofs[0].file_path)}
                    alt="Payment proof"
                    className="w-24 h-24 sm:w-32 sm:h-32 object-contain border border-gray-200 rounded-lg flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-600 mb-1">
                      Status: {selectedOrder.proofs[0].status.charAt(0).toUpperCase() + selectedOrder.proofs[0].status.slice(1)}
                    </p>
                    {selectedOrder.proofs[0].rejection_reason && (
                      <p className="text-sm text-red-600 break-words">
                        Reason: {selectedOrder.proofs[0].rejection_reason}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            )}

            <Card padding="md">
              <h3 className="font-semibold text-gray-900 mb-3">Update Status</h3>
              <div className="flex flex-wrap gap-2">
                {getStatusTransitions(selectedOrder.status).map((status) => (
                  <Button
                    key={status}
                    onClick={() => handleStatusChange(selectedOrder.id, status)}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        )}
      </Modal>

      {printOrder && (
        <OrderInvoice
          order={printOrder}
          onClose={() => setPrintOrder(null)}
        />
      )}
    </div>
  );
};

export default OrderManagement;
