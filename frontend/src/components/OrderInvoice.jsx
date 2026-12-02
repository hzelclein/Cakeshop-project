import { useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import Button from '../ui/Button';

const SOURCE_LABEL = {
  website: 'Website',
  manual: 'Manual',
};

const STATUS_LABEL = {
  pending: 'Pending',
  process: 'Processing',
  delivery: 'Delivery',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const PAYMENT_METHOD_LABEL = {
  cod: 'Cash on Delivery',
  transfer: 'Bank Transfer',
  qris: 'QRIS',
};

const formatPrice = (price) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price || 0);

const OrderInvoice = ({ order, onClose }) => {
  const { store, storeName, logoUrl } = useStore();

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
      document.body.classList.remove('printing');
    };
  }, []);

  const handlePrint = () => {
    document.body.classList.add('printing');
    window.print();
  };

  if (!order) {
    return null;
  }

  const items = order.items || [];

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-gray-900/60 backdrop-blur-sm">
      <div className="min-h-full flex items-start justify-center p-4 print:p-0">
        <div
          id="print-invoice"
          className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl my-4 print:my-0 print:rounded-none print:shadow-none max-h-[90vh] overflow-auto print:max-h-none"
        >
          {/* Toolbar (screen only) */}
          <div className="flex flex-wrap items-center justify-between gap-2 sticky top-0 bg-white z-10 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 print:hidden">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Invoice / Resi</h2>
            <div className="flex items-center space-x-3">
              <Button size="sm" variant="outline" onClick={onClose}>
                <X className="w-4 h-4 mr-2" />
                Close
              </Button>
              <Button size="sm" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          </div>

          {/* Invoice body */}
          <div className="p-4 sm:p-8 print:p-6 text-gray-900">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-gray-300 pb-6 mb-6">
              <div className="flex items-center space-x-4">
                {logoUrl ? (
                  <img src={logoUrl} alt={storeName} className="w-14 h-14 object-contain" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-3xl print:bg-transparent">
                    🍫
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-bold text-amber-600">{storeName}</h1>
                  {store?.tagline && <p className="text-sm text-gray-500">{store.tagline}</p>}
                </div>
              </div>
              <div className="text-sm text-gray-600 sm:text-right space-y-0.5">
                <p className="font-semibold text-gray-900 uppercase tracking-wide">Invoice / Resi</p>
                {store?.address && <p>{store.address}</p>}
                {store?.phone && <p>Phone: {store.phone}</p>}
                {store?.email && <p>Email: {store.email}</p>}
              </div>
            </div>

            {/* Order meta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="text-sm min-w-0">
                <p className="text-gray-500">Order No.</p>
                <p className="font-semibold break-all">{order.order_number}</p>
                <p className="text-gray-500 mt-2">Order Date</p>
                <p>{order.created_at ? new Date(order.created_at).toLocaleString('id-ID') : '-'}</p>
                <p className="text-gray-500 mt-2">Channel</p>
                <p>{SOURCE_LABEL[order.source] || order.source || '-'}</p>
                <p className="text-gray-500 mt-2">Status</p>
                <p>{STATUS_LABEL[order.status] || order.status || '-'}</p>
              </div>
              <div className="text-sm min-w-0 break-words">
                <p className="text-gray-500">Customer</p>
                <p className="font-semibold">{order.user_name || order.customer_name || '-'}</p>
                {order.user_email && <p>{order.user_email}</p>}
                {order.shipping_phone && (
                  <>
                    <p className="text-gray-500 mt-2">Phone</p>
                    <p>{order.shipping_phone}</p>
                  </>
                )}
                {order.shipping_address && (
                  <>
                    <p className="text-gray-500 mt-2">Shipping Address</p>
                    <p className="whitespace-pre-line">{order.shipping_address}</p>
                  </>
                )}
              </div>
            </div>

            {/* Items table */}
            <div className="overflow-x-auto">
            <table className="w-full text-sm mb-6">
              <thead>
                <tr className="border-b-2 border-gray-300 text-left">
                  <th className="py-2 pr-2 font-semibold">Item</th>
                  <th className="py-2 px-2 text-center font-semibold">Qty</th>
                  <th className="py-2 px-2 text-right font-semibold">Price</th>
                  <th className="py-2 pl-2 text-right font-semibold">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 pr-2 align-top min-w-[10rem]">
                      <p className="font-medium break-words">{item.product_name}</p>
                      {item.variant && item.variant !== 'null' && (
                        <p className="text-xs text-gray-500 break-words">Variant: {item.variant}</p>
                      )}
                      {item.customization && item.customization.length > 0 && (
                        <p className="text-xs text-gray-500 break-words">
                          Customizations: {item.customization.join(', ')}
                        </p>
                      )}
                    </td>
                    <td className="py-2 px-2 text-center align-top">{item.quantity}</td>
                    <td className="py-2 px-2 text-right align-top">{formatPrice(item.unit_price)}</td>
                    <td className="py-2 pl-2 text-right align-top font-medium">
                      {formatPrice(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                {order.total_price != null && (
                  <tr>
                    <td colSpan="3" className="py-2 pr-2 text-right font-semibold">
                      Total
                    </td>
                    <td className="py-2 pl-2 text-right font-bold text-amber-600">
                      {formatPrice(order.total_price)}
                    </td>
                  </tr>
                )}
              </tfoot>
            </table>
            </div>

            {/* Payment info */}
            <div className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-6 border-t border-gray-200 text-sm">
              <div className="space-y-0.5">
                <p className="font-semibold text-gray-900">Payment Method</p>
                <p className="text-gray-600">{PAYMENT_METHOD_LABEL[order.payment_method] || order.payment_method || '-'}</p>
                {order.submitted_at && (
                  <p className="text-gray-600">
                    Submitted: {new Date(order.submitted_at).toLocaleString('id-ID')}
                  </p>
                )}
                {(order.payment_account_name || order.payment_bank_name) && (
                  <div className="mt-2 space-y-0.5 text-gray-600">
                    {order.payment_bank_name && <p>Bank: {order.payment_bank_name}</p>}
                    {order.payment_account_name && <p>Account: {order.payment_account_name}</p>}
                    {order.payment_account_number && <p>No. {order.payment_account_number}</p>}
                  </div>
                )}
              </div>
              <div className="sm:text-right">
                <p className="font-semibold text-gray-900">Thank you!</p>
                <p className="text-gray-500">{store?.description || `${storeName} - Artisan treats made with love.`}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderInvoice;
