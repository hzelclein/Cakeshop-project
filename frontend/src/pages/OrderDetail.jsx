import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { assetUrl } from '../services/api';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const response = await orderService.getById(id);
      setOrder(response.data);
    } catch (err) {
      setError('Failed to load order');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    setProofFile(e.target.files[0]);
  };

  const handleUploadProof = async () => {
    if (!proofFile) {
      setError('Please select a file');
      return;
    }

    setUploadingProof(true);
    setError('');

    try {
      await orderService.uploadPaymentProof(id, proofFile);
      await fetchOrder();
      setProofFile(null);
      setSuccess('Payment proof uploaded successfully. Please send your order to the admin.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload payment proof');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleSubmitOrder = async () => {
    setSubmitting(true);
    setError('');

    try {
      await orderService.submitOrder(id);
      await fetchOrder();
      setSuccess('Pesanan berhasil dikirim ke admin. Menunggu verifikasi pembayaran.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit order');
    } finally {
      setSubmitting(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-brown-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brown-700"></div>
          <p className="mt-4 text-brown-700">Loading order...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-brown-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error || 'Order not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/order-history')}
          className="mb-6 text-brown-700 hover:text-brown-900 font-medium"
        >
          ← Back to Orders
        </button>

        <div className="bg-white rounded-lg shadow-md overflow-hidden mb-6">
          <div className="p-6 border-b border-brown-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h1 className="text-lg sm:text-2xl font-bold text-brown-900 break-all">Order #{order.order_number}</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium flex-shrink-0 ${getStatusColor(order.status)}`}>
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-brown-600">Order Date:</p>
                <p className="text-brown-900 font-medium">
                  {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-brown-600">Payment Method:</p>
                <p className="text-brown-900 font-medium">{getPaymentMethodName(order.payment_method)}</p>
              </div>
            </div>
          </div>

          <div className="p-6 border-b border-brown-200">
            <h2 className="text-lg font-semibold text-brown-900 mb-4">Order Items</h2>
            {order.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between py-3 border-b border-brown-100 last:border-b-0">
                <div className="flex-1 min-w-0 pr-3">
                  <h3 className="font-medium text-brown-900 break-words">{item.product_name}</h3>
                  {item.variant && (
                    <p className="text-sm text-brown-600 break-words">Variant: {item.variant}</p>
                  )}
                  {item.customization && item.customization.length > 0 && (
                    <p className="text-sm text-brown-600 break-words">
                      Customizations: {item.customization.join(', ')}
                    </p>
                  )}
                  <p className="text-sm text-brown-600">Quantity: {item.quantity}</p>
                </div>
                <p className="font-bold text-brown-900 flex-shrink-0 ml-3">{formatPrice(item.subtotal)}</p>
              </div>
            ))}
          </div>

          <div className="p-6 border-b border-brown-200">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-base sm:text-lg font-bold text-brown-900">
              <span>Total</span>
              <span>{formatPrice(order.total_price)}</span>
            </div>
          </div>

          {(order.shipping_phone || order.shipping_address) && (
            <div className="p-6 border-b border-brown-200">
              <h2 className="text-lg font-semibold text-brown-900 mb-4">Shipping Information</h2>
              {order.shipping_phone && (
                <div className="mb-2">
                  <p className="text-sm text-brown-600">Phone:</p>
                  <p className="text-brown-900 font-medium">{order.shipping_phone}</p>
                </div>
              )}
              {order.shipping_address && (
                <div>
                  <p className="text-sm text-brown-600">Address:</p>
                  <p className="text-brown-900 font-medium whitespace-pre-line">{order.shipping_address}</p>
                </div>
              )}
            </div>
          )}

          {(order.payment_method === 'transfer' || order.payment_method === 'qris') && (
            <div className="p-6 border-b border-brown-200">
              <h2 className="text-lg font-semibold text-brown-900 mb-4">Payment Details</h2>
              {order.payment_bank_name && (
                <div className="mb-4">
                  <p className="text-sm text-brown-600">Bank:</p>
                  <p className="text-brown-900 font-medium">{order.payment_bank_name}</p>
                </div>
              )}
              {order.payment_account_name && (
                <div className="mb-4">
                  <p className="text-sm text-brown-600">Account Name:</p>
                  <p className="text-brown-900 font-medium">{order.payment_account_name}</p>
                </div>
              )}
              {order.payment_account_number && (
                <div className="mb-4">
                  <p className="text-sm text-brown-600">Account Number:</p>
                  <p className="text-brown-900 font-medium">{order.payment_account_number}</p>
                </div>
              )}
              {order.payment_qris_image && (
                <div className="mb-4">
                  <p className="text-sm text-brown-600 mb-2">QRIS Code:</p>
                  <img
                    src={assetUrl(order.payment_qris_image)}
                    alt="QRIS"
                    className="w-48 h-48 object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {order.payment_method !== 'cod' && order.status === 'pending' && (
            <div className="p-6">
              <h2 className="text-lg font-semibold text-brown-900 mb-4">Upload Payment Proof</h2>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
                  {success}
                </div>
              )}
              {order.proofs && order.proofs.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-brown-600 mb-2">Current proof:</p>
                  <img
                    src={assetUrl(order.proofs[0].file_path)}
                    alt="Payment proof"
                    className="w-48 h-48 object-contain border border-brown-200 rounded"
                  />
                  <p className="text-sm text-brown-600 mt-2">
                    Status: {order.proofs[0].status.charAt(0).toUpperCase() + order.proofs[0].status.slice(1)}
                  </p>
                  {order.proofs[0].rejection_reason && (
                    <p className="text-sm text-red-600 mt-1">
                      Reason: {order.proofs[0].rejection_reason}
                    </p>
                  )}
                </div>
              )}
              {(!order.proofs || order.proofs.length === 0) && (
                <p className="text-sm text-brown-600 mb-4">
                  Belum ada bukti pembayaran. Silakan unggah bukti transfer/QRIS Anda di bawah ini.
                </p>
              )}
              <div className="mb-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-brown-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-brown-100 file:text-brown-700 hover:file:bg-brown-200"
                />
              </div>
              <button
                onClick={handleUploadProof}
                disabled={uploadingProof || !proofFile}
                className="bg-black hover:bg-gray-800 text-white py-2 px-4 rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadingProof ? 'Uploading...' : 'Upload Proof'}
              </button>
              {order.proofs && order.proofs.length > 0 && !order.submitted_at && (
                <div className="mt-4">
                  <p className="text-sm text-brown-600 mb-3">
                    Pastikan bukti pembayaran sudah benar, lalu kirim pesanan ke admin untuk diverifikasi.
                  </p>
                  <button
                    onClick={handleSubmitOrder}
                    disabled={submitting}
                    className="bg-brown-700 hover:bg-brown-800 text-white py-2 px-6 rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Mengirim...' : 'Kirim Pesanan'}
                  </button>
                </div>
              )}
              {order.proofs && order.proofs.length > 0 && order.submitted_at && (
                <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="font-medium text-green-800">Pesanan terkirim ke admin ✓</p>
                  <p className="text-sm text-green-700 mt-1">
                    Dikirim pada {new Date(order.submitted_at).toLocaleString()}. Menunggu verifikasi pembayaran oleh admin.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;
