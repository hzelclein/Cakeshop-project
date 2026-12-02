import { useState, useEffect } from 'react';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { userService } from '../../services/userService';
import { assetUrl } from '../../services/api';
import { Plus, Eye, Edit, Trash2, Search, RefreshCw, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Input from '../../ui/Input';
import Modal from '../../ui/Modal';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';

const ORDER_STATUSES = ['pending', 'process', 'delivery', 'completed', 'cancelled'];

const emptyItem = { product_id: '', quantity: 1, unit_price: '', variant: '', customization: [] };

const emptyForm = {
  user_id: '',
  customer_name: '',
  phone: '',
  address: '',
  payment_method: 'cod',
  status: 'pending',
  items: [{ ...emptyItem }],
};

const ManualOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [customerMode, setCustomerMode] = useState('existing');
  const [formData, setFormData] = useState({ ...emptyForm });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    fetchOrders();
  }, [page, search]);

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await orderService.getAllAdmin(page, 10, search, 'manual');
      let filteredOrders = response.data.orders;

      if (statusFilter !== 'all') {
        filteredOrders = filteredOrders.filter((order) => order.status === statusFilter);
      }

      setOrders(filteredOrders);
      setPagination(response.data.pagination);
    } catch (err) {
      setError('Failed to load manual orders');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await userService.getCustomers();
      setCustomers(response.data.customers);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productService.getAllAdmin();
      setProducts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openCreate = () => {
    setEditingOrder(null);
    setCustomerMode('existing');
    setFormData({ ...emptyForm, items: [{ ...emptyItem }] });
    setFormErrors({});
    setShowFormModal(true);
  };

  const openEdit = (order) => {
    const isWalkIn = !order.user_id;
    setEditingOrder(order);
    setCustomerMode(isWalkIn ? 'walkin' : 'existing');
    setFormData({
      user_id: String(order.user_id ?? ''),
      customer_name: order.customer_name || '',
      phone: order.shipping_phone || '',
      address: order.shipping_address || '',
      payment_method: order.payment_method || 'cod',
      status: order.status || 'pending',
      items: order.items && order.items.length > 0
        ? order.items.map((item) => ({
            product_id: String(item.product_id ?? ''),
            quantity: item.quantity || 1,
            unit_price: item.unit_price || '',
            variant: item.variant || '',
            customization: Array.isArray(item.customization) ? [...item.customization] : [],
          }))
        : [{ ...emptyItem }],
    });
    setFormErrors({});
    setShowFormModal(true);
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

  const handleCustomerChange = (userId) => {
    const customer = customers.find((c) => String(c.id) === String(userId));
    setFormData((prev) => ({
      ...prev,
      user_id: userId,
      phone: customer?.phone || prev.phone,
      address: customer?.address || prev.address,
    }));
  };

  const updateItem = (index, field, value) => {
    setFormData((prev) => {
      const items = prev.items.map((item, i) => (i === index ? { ...item, [field]: value } : item));
      return { ...prev, items };
    });
  };

  const handleProductChange = (index, productId) => {
    const product = products.find((p) => String(p.id) === String(productId));
    setFormData((prev) => {
      const items = prev.items.map((item, i) =>
        i === index
          ? {
              ...item,
              product_id: productId,
              unit_price: product ? String(product.price) : '',
              variant: product && product.variants && product.variants.length === 1 ? product.variants[0] : '',
              customization: [],
            }
          : item
      );
      return { ...prev, items };
    });
  };

  const toggleCustomization = (index, customization) => {
    setFormData((prev) => {
      const items = prev.items.map((item, i) => {
        if (i !== index) return item;
        const has = item.customization.includes(customization);
        return {
          ...item,
          customization: has
            ? item.customization.filter((c) => c !== customization)
            : [...item.customization, customization],
        };
      });
      return { ...prev, items };
    });
  };

  const addItem = () => {
    setFormData((prev) => ({ ...prev, items: [...prev.items, { ...emptyItem }] }));
  };

  const removeItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== index) : prev.items,
    }));
  };

  const calcTotal = () => {
    return formData.items.reduce((sum, item) => {
      const product = products.find((p) => String(p.id) === String(item.product_id));
      const unitPrice = Number(item.unit_price) > 0 ? Number(item.unit_price) : product ? Number(product.price) : 0;
      const quantity = Number(item.quantity) > 0 ? Number(item.quantity) : 1;
      return sum + unitPrice * quantity;
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});
    setError('');

    const isWalkIn = customerMode === 'walkin';

    const payload = {
      ...(isWalkIn
        ? { customer_name: formData.customer_name.trim() }
        : { user_id: Number(formData.user_id) }),
      phone: formData.phone,
      address: formData.address,
      payment_method: formData.payment_method,
      status: formData.status,
      items: formData.items
        .filter((item) => item.product_id !== '')
        .map((item) => {
          const body = {
            product_id: Number(item.product_id),
            quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
          };
          if (Number(item.unit_price) > 0) body.unit_price = Number(item.unit_price);
          if (item.variant) body.variant = item.variant;
          if (item.customization && item.customization.length > 0) body.customization = item.customization;
          return body;
        }),
    };

    try {
      if (editingOrder) {
        await orderService.updateManual(editingOrder.id, payload);
      } else {
        await orderService.createManual(payload);
      }
      setShowFormModal(false);
      fetchOrders();
    } catch (err) {
      const errData = err.response?.data;
      setFormErrors(errData?.errors || {});
      if (errData?.message && errData?.message !== 'Validation failed') {
        setError(errData.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingOrder) return;
    setDeleting(true);
    setError('');
    try {
      await orderService.deleteManual(deletingOrder.id);
      setDeletingOrder(null);
      fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete manual order');
    } finally {
      setDeleting(false);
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

  const formErrorMessage = (key, message) => {
    if (key.startsWith('items.')) {
      const parts = key.split('.');
      const index = Number(parts[1]);
      return `Item ${index + 1}: ${message}`;
    }
    return `${key.charAt(0).toUpperCase() + key.slice(1)}: ${message}`;
  };

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm bg-white';

  const customerModeButtonClass = (mode) =>
    `px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
      customerMode === mode
        ? 'bg-amber-600 text-white border-amber-600'
        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
    }`;

  if (loading) {
    return <Loading text="Loading manual orders..." />;
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Manual Orders</h1>
          <p className="text-gray-600">Create and manage orders recorded by hand</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Create Manual Order
          </Button>
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {orders.length === 0 ? (
        <Card padding="lg">
          <Empty
            icon="package"
            title="No manual orders found"
            description="Create a manual order to record a purchase made outside the website."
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
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by order number"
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
                        <div className="text-sm font-medium text-gray-900">{order.order_number}</div>
                        <span className="inline-block px-2 py-0.5 mt-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          Manual
                        </span>
                        <div className="text-sm text-gray-500 mt-1">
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
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-amber-600">
                        {formatPrice(order.total_price)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-1">
                          <Button variant="ghost" size="sm" onClick={() => handleViewDetail(order.id)} title="View">
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(order)} title="Edit">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeletingOrder(order)} title="Delete">
                            <Trash2 className="w-4 h-4 text-red-500" />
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
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title={editingOrder ? `Edit Manual Order #${editingOrder.order_number}` : 'Create Manual Order'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Customer</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                <button type="button" onClick={() => setCustomerMode('existing')} className={customerModeButtonClass('existing')}>
                  Existing Customer
                </button>
                <button type="button" onClick={() => setCustomerMode('walkin')} className={customerModeButtonClass('walkin')}>
                  Walk-in (No Email)
                </button>
              </div>
              {customerMode === 'existing' ? (
                <select
                  value={formData.user_id}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Select customer...</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} ({customer.email})
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  name="customer_name"
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  placeholder="Customer name (no email needed)"
                  required
                />
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Payment Method <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                className={inputClass}
              >
                <option value="cod">Cash on Delivery</option>
                <option value="transfer">Bank Transfer</option>
                <option value="qris">QRIS</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Order Status <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className={inputClass}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Input
                label="Phone"
                name="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g. 081234567890"
              />
            </div>
          </div>

          <div>
            <Input
              label="Shipping Address"
              name="address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Complete home address (optional)"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">Items</h3>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </div>
            <div className="space-y-3">
              {formData.items.map((item, index) => {
                const product = products.find((p) => String(p.id) === String(item.product_id));
                return (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-5">
                        <select
                          value={item.product_id}
                          onChange={(e) => handleProductChange(index, e.target.value)}
                          className={inputClass}
                          required
                        >
                          <option value="">Select product...</option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                          className={inputClass}
                          placeholder="Qty"
                          required
                        />
                      </div>
                      <div className="md:col-span-3">
                        <input
                          type="number"
                          min="0"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                          className={inputClass}
                          placeholder="Unit price"
                        />
                      </div>
                      <div className="md:col-span-2 flex items-end justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(index)}
                          disabled={formData.items.length === 1}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    {product && product.variants && product.variants.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Variant</label>
                        <select
                          value={item.variant}
                          onChange={(e) => updateItem(index, 'variant', e.target.value)}
                          className={inputClass}
                        >
                          <option value="">No variant</option>
                          {product.variants.map((variant) => (
                            <option key={variant} value={variant}>
                              {variant}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {product && product.customizations && product.customizations.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Customizations</label>
                        <div className="flex flex-wrap gap-4">
                          {product.customizations.map((customization) => (
                            <label key={customization} className="flex items-center space-x-2 text-sm text-gray-700">
                              <input
                                type="checkbox"
                                checked={item.customization.includes(customization)}
                                onChange={() => toggleCustomization(index, customization)}
                                className="h-4 w-4 text-amber-500 focus:ring-amber-500 border-gray-300 rounded"
                              />
                              <span>{customization}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 pt-4">
            <div className="text-sm text-gray-600">
              {formData.items.filter((item) => item.product_id !== '').length} item(s)
            </div>
            <div className="text-lg font-semibold text-amber-600">Total: {formatPrice(calcTotal())}</div>
          </div>

          {Object.keys(formErrors).length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                {Object.entries(formErrors).map(([key, message]) => (
                  <li key={key}>{formErrorMessage(key, message)}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-end space-x-3">
            <Button type="button" variant="secondary" onClick={() => setShowFormModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingOrder ? 'Update Order' : 'Create Order'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={`Order #${selectedOrder?.order_number}`}
        size="xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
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
                <p className="text-sm text-gray-600 mb-1">
                  Source: <span className="font-medium text-amber-700">Manual</span>
                </p>
                <p className="text-sm font-semibold text-amber-600">Total: {formatPrice(selectedOrder.total_price)}</p>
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
                      {item.variant && <p className="text-xs text-gray-500">Variant: {item.variant}</p>}
                      {item.customization && item.customization.length > 0 && (
                        <p className="text-xs text-gray-500">
                          Customizations: {item.customization.join(', ')}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-gray-900">{formatPrice(item.subtotal)}</p>
                  </div>
                ))}
              </div>
            </Card>

            {selectedOrder.proofs && selectedOrder.proofs.length > 0 && (
              <Card padding="md">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Proof</h3>
                <div className="flex flex-col sm:flex-row items-start sm:space-x-4 space-y-3 sm:space-y-0">
                  <img
                    src={assetUrl(selectedOrder.proofs[0].file_path)}
                    alt="Payment proof"
                    className="w-24 h-24 sm:w-32 sm:h-32 object-contain border border-gray-200 rounded-lg flex-shrink-0"
                  />
                  <p className="text-sm text-gray-600 mb-1">
                    Status: {selectedOrder.proofs[0].status.charAt(0).toUpperCase() + selectedOrder.proofs[0].status.slice(1)}
                  </p>
                </div>
              </Card>
            )}

            <Card padding="md">
              <h3 className="font-semibold text-gray-900 mb-3">Update Status</h3>
              <div className="flex flex-wrap gap-2">
                {getStatusTransitions(selectedOrder.status).map((status) => (
                  <Button key={status} onClick={() => handleStatusChange(selectedOrder.id, status)}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button variant="outline" size="sm" onClick={() => { setShowDetailModal(false); openEdit(selectedOrder); }}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Order
                </Button>
                <Button variant="danger" size="sm" onClick={() => { setShowDetailModal(false); setDeletingOrder(selectedOrder); }}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            </Card>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={deletingOrder !== null}
        onClose={() => setDeletingOrder(null)}
        title="Delete Manual Order"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Are you sure you want to delete manual order{' '}
            <span className="font-semibold text-gray-900">{deletingOrder?.order_number}</span>? This action cannot be
            undone.
          </p>
          <div className="flex items-center justify-end space-x-3">
            <Button variant="secondary" onClick={() => setDeletingOrder(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={deleting}>
              <Trash2 className="w-4 h-4 mr-2" />
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManualOrders;
