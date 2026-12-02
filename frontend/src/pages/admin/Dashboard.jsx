import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/dashboardService';
import {
  ShoppingBag,
  DollarSign,
  Package,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  Users,
  CalendarCheck,
  Wallet,
  CreditCard,
  Store,
  PieChart,
  Receipt,
  Clock,
  AlertCircle,
  ListChecks,
  CheckCircle2,
  FileImage,
} from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import Loading from '../../ui/Loading';
import Empty from '../../ui/Empty';
import { ErrorAlert } from '../../ui/Error';

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-yellow-400', text: 'text-yellow-700' },
  process: { label: 'Processing', color: 'bg-blue-400', text: 'text-blue-700' },
  delivery: { label: 'Delivery', color: 'bg-purple-400', text: 'text-purple-700' },
  completed: { label: 'Completed', color: 'bg-green-400', text: 'text-green-700' },
  cancelled: { label: 'Cancelled', color: 'bg-red-400', text: 'text-red-700' },
};

const PAYMENT_CONFIG = {
  cod: { label: 'COD', color: 'bg-blue-500' },
  transfer: { label: 'Transfer', color: 'bg-indigo-500' },
  qris: { label: 'QRIS', color: 'bg-cyan-500' },
};

const SOURCE_CONFIG = {
  website: { label: 'Website', color: 'bg-indigo-500' },
  manual: { label: 'Manual', color: 'bg-amber-500' },
};

const ChangeBadge = ({ value }) => {
  if (value === 0) {
    return <span className="text-xs font-medium text-gray-400">+0%</span>;
  }

  const up = value > 0;

  return (
    <span className={`text-xs font-semibold ${up ? 'text-green-600' : 'text-red-600'}`}>
      {up ? '▲' : '▼'} {Math.abs(value)}%
    </span>
  );
};

const ProgressBar = ({ color, percent }) => (
  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
    <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}></div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAdminLoggedIn } = useAuth();
  const [query, setQuery] = useState({ days: 30 });
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdminLoggedIn) {
      navigate('/admin/login');
      return;
    }
    fetchDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminLoggedIn, navigate]);

  const refreshTimeoutRef = useRef(null);

  const handleDashboardStale = useCallback(() => {
    if (!refreshTimeoutRef.current) {
      refreshTimeoutRef.current = setTimeout(() => {
        refreshTimeoutRef.current = null;
        fetchDashboard(query);
      }, 3000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    window.addEventListener('dashboard-stale', handleDashboardStale);
    return () => {
      window.removeEventListener('dashboard-stale', handleDashboardStale);
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [handleDashboardStale]);

  const fetchDashboard = async (q = query) => {
    try {
      setLoading(true);
      setError('');
      const response = await dashboardService.get({ ...q, source: sourceFilter });
      const payload = response.data || {};

      // The API may return null for list fields when there is no data in the
      // selected range. Normalize them to arrays so the dashboard can render
      // empty states instead of crashing on `.map`/`.reduce`.
      setData({
        ...payload,
        summary: payload.summary || {},
        status_breakdown: payload.status_breakdown || [],
        payment_method_breakdown: payload.payment_method_breakdown || [],
        source_breakdown: payload.source_breakdown || [],
        sales_trend: payload.sales_trend || [],
        top_products: payload.top_products || [],
        top_customers: payload.top_customers || [],
        recent_orders: payload.recent_orders || [],
        action_queue: payload.action_queue || {},
      });
    } catch {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const changeSource = (value) => {
    setSourceFilter(value);
    const nextQuery = { ...query, source: value };
    setQuery(nextQuery);
    fetchDashboard(nextQuery);
  };

  const applyPreset = (value) => {
    const nextQuery = { days: value, source: sourceFilter };
    setQuery(nextQuery);
    fetchDashboard(nextQuery);
  };

  const applyCustom = () => {
    if (!customFrom || !customTo) {
      return;
    }

    const from = customFrom <= customTo ? customFrom : customTo;
    const to = customFrom <= customTo ? customTo : customFrom;

    setCustomFrom(from);
    setCustomTo(to);
    const nextQuery = { from, to, source: sourceFilter };
    setQuery(nextQuery);
    fetchDashboard(nextQuery);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price || 0);
  };

  const formatShortDate = (date) => {
    const d = new Date(`${date}T00:00:00`);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' });
  };

  const formatFullDate = (date) => {
    const d = new Date(`${date}T00:00:00`);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const formatRangeLabel = (from, to) => {
    if (!from || !to) {
      return '';
    }

    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    const sameYear = start.getFullYear() === end.getFullYear();
    const short = (d, withYear) =>
      d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: withYear ? 'numeric' : undefined,
      });

    return sameYear
      ? `${short(start, false)} – ${short(end, true)}`
      : `${short(start, true)} – ${short(end, true)}`;
  };

  const getStatusColor = (status) => {
    const config = STATUS_CONFIG[status];

    return config ? `bg-gray-100 ${config.text}` : 'bg-gray-100 text-gray-800';
  };

  if (loading || data === null) {
    return <Loading text="Loading dashboard..." />;
  }

  const summary = data.summary;
  const totalOrders = summary.total_orders;
  const rangeLabel = formatRangeLabel(summary.from, summary.to);

  const pendingOrders = data.action_queue?.pending_orders ?? 0;
  const pendingProofs = data.action_queue?.pending_proofs ?? 0;
  const totalActions = pendingOrders + pendingProofs;

  const maxRevenue = data.sales_trend.reduce((max, day) => Math.max(max, day.revenue), 0);
  const totalTrendRevenue = data.sales_trend.reduce((sum, day) => sum + day.revenue, 0);
  const totalTrendOrders = data.sales_trend.reduce((sum, day) => sum + day.orders, 0);
  const labelStep = Math.max(1, Math.ceil(data.sales_trend.length / 10));

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatPrice(summary.total_revenue),
      icon: DollarSign,
      iconWrap: 'bg-green-100',
      iconColor: 'text-green-600',
      badge: <ChangeBadge value={summary.revenue_change_pct} />,
      badgeNote: `vs prev ${summary.span_days} days`,
    },
    {
      label: 'Total Orders',
      value: totalOrders,
      icon: ShoppingBag,
      iconWrap: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Avg Order Value',
      value: formatPrice(summary.avg_order_value),
      icon: TrendingUp,
      iconWrap: 'bg-purple-100',
      iconColor: 'text-purple-600',
    },
    {
      label: 'Customers',
      value: summary.total_customers,
      icon: Users,
      iconWrap: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
    },
    {
      label: "Today's Revenue",
      value: formatPrice(summary.today_revenue),
      icon: CalendarCheck,
      iconWrap: 'bg-cyan-100',
      iconColor: 'text-cyan-600',
      badge: <ChangeBadge value={summary.today_revenue_change_pct} />,
      badgeNote: 'vs yesterday',
      sub: `${summary.today_orders} orders today`,
    },
    {
      label: 'Products',
      value: summary.total_products,
      icon: Package,
      iconWrap: 'bg-amber-100',
      iconColor: 'text-amber-600',
    },
  ];

  const quickActions = [
    { title: 'Manage Products', description: 'Add, edit, or remove products', href: '/admin/products', icon: Package },
    { title: 'Manage Orders', description: 'View and update order status', href: '/admin/orders', icon: Receipt },
    { title: 'Manual Orders', description: 'Create orders for customers', href: '/admin/manual-orders', icon: Clock },
    { title: 'Payment Settings', description: 'Configure payment methods', href: '/admin/payment-settings', icon: Wallet },
  ];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Store performance and sales overview.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => fetchDashboard()} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError('')} />}

      {/* Period filter */}
      <Card padding="md" className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Period</span>
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            {[7, 30, 90].map((value) => (
              <button
                key={value}
                onClick={() => applyPreset(value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  query.days === value ? 'bg-amber-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {value}D
              </button>
            ))}
          </div>
          <div className="w-px h-6 bg-gray-200"></div>
          <input
            type="date"
            value={customFrom}
            max={customTo || undefined}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <span className="text-gray-400">–</span>
          <input
            type="date"
            value={customTo}
            min={customFrom || undefined}
            onChange={(e) => setCustomTo(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <Button size="sm" onClick={applyCustom} disabled={!customFrom || !customTo}>
            Apply
          </Button>
          <div className="w-px h-6 bg-gray-200"></div>
          <span className="text-sm font-semibold text-gray-700">Channel</span>
          <select
            value={sourceFilter}
            onChange={(e) => changeSource(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">All Channels</option>
            <option value="website">Website</option>
            <option value="manual">Manual</option>
          </select>
          <span className="ml-auto text-sm text-gray-500">
            Showing: <strong className="text-gray-900">{rangeLabel}</strong>
          </span>
        </div>
      </Card>

      {/* Action Queue */}
      <Card padding="lg" className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${totalActions > 0 ? 'bg-red-100' : 'bg-green-100'} rounded-xl flex items-center justify-center`}>
              {totalActions > 0 ? <ListChecks className="w-5 h-5 text-red-600" /> : <CheckCircle2 className="w-5 h-5 text-green-600" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Perlu Tindakan</h2>
              <p className="text-sm text-gray-500">{rangeLabel}</p>
            </div>
          </div>
          {totalActions === 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Semua beres
            </span>
          )}
        </div>

        {totalActions === 0 ? (
          <div className="flex items-center gap-3 py-2">
            <p className="text-sm text-gray-600">
              Tidak ada pesanan menunggu diproses atau bukti pembayaran untuk diverifikasi.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/admin/orders?status=pending')}
              className={`flex items-center justify-between p-5 rounded-xl border transition-colors text-left ${
                pendingOrders > 0
                  ? 'border-red-200 bg-red-50 hover:bg-red-100'
                  : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 ${pendingOrders > 0 ? 'bg-red-500' : 'bg-gray-400'} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <Clock className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold text-gray-900 leading-none">{pendingOrders}</p>
                  <p className="text-sm text-gray-600 mt-1">pesanan menunggu diproses</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </button>

            <button
              onClick={() => navigate('/admin/payment-proofs?status=pending')}
              className={`flex items-center justify-between p-5 rounded-xl border transition-colors text-left ${
                pendingProofs > 0
                  ? 'border-amber-300 bg-amber-50 hover:bg-amber-100'
                  : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 ${pendingProofs > 0 ? 'bg-amber-500' : 'bg-gray-400'} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <FileImage className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold text-gray-900 leading-none">{pendingProofs}</p>
                  <p className="text-sm text-gray-600 mt-1">bukti bayar menunggu verifikasi</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </button>
          </div>
        )}
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;

          return (
            <Card key={kpi.label} padding="lg" className="hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                <div className={`w-10 h-10 ${kpi.iconWrap} rounded-xl flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${kpi.iconColor}`} />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mt-3">{kpi.label}</p>
              <p className="text-lg xl:text-2xl font-bold text-gray-900 mt-1 leading-tight truncate">{kpi.value}</p>
              {(kpi.badge || kpi.sub) && (
                <div className="flex items-center gap-2 mt-2">
                  {kpi.badge}
                  {kpi.badgeNote && <span className="text-xs text-gray-400">{kpi.badgeNote}</span>}
                  {kpi.sub && <span className="text-xs text-gray-500">{kpi.sub}</span>}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Sales Trend */}
      <Card padding="lg" className="mb-8">
        <div className="flex flex-wrap items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">Sales Trend</h2>
            <span className="text-sm text-gray-500">Revenue · {rangeLabel}</span>
          </div>
          <TrendingUp className="w-5 h-5 text-gray-400" />
        </div>

        {maxRevenue === 0 ? (
          <Empty
            icon="package"
            title="No sales in this period"
            description="Sales data will appear here as orders come in."
          />
        ) : (
          <div>
            <div className="flex items-end gap-1 h-40 mb-2">
              {data.sales_trend.map((day) => {
                const percent = maxRevenue > 0 ? Math.max(0, (day.revenue / maxRevenue) * 100) : 0;

                return (
                  <div key={day.date} className="flex-1 h-full flex items-end group" title={`${formatFullDate(day.date)} — ${formatPrice(day.revenue)} · ${day.orders} orders`}>
                    <div
                      className={`w-full rounded-t-md transition-colors ${percent > 0 ? 'bg-amber-500 group-hover:bg-amber-600' : 'bg-transparent'}`}
                      style={{ height: `${percent}%` }}
                    ></div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-1">
              {data.sales_trend.map((day, index) => (
                <div key={day.date} className="flex-1 text-center">
                  {index % labelStep === 0 ? (
                    <span className="text-[10px] text-gray-400 hidden sm:block">{formatShortDate(day.date)}</span>
                  ) : (
                    <span></span>
                  )}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">{formatPrice(totalTrendRevenue)}</span> total revenue
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">{totalTrendOrders}</span> orders
              </p>
              <p className="text-sm text-gray-600">
                Best day: <span className="font-semibold text-gray-900">{formatPrice(maxRevenue)}</span>
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Status + Payment breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Order Status Breakdown</h2>
            <PieChart className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-5">
            {data.status_breakdown.map((item) => {
              const config = STATUS_CONFIG[item.key] || { label: item.key, color: 'bg-gray-400', text: 'text-gray-700' };
              const percent = totalOrders > 0 ? (item.count / totalOrders) * 100 : 0;

              return (
                <div key={item.key}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${config.color}`}></div>
                      <span className="text-sm font-medium text-gray-700">{config.label}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">{item.count} orders</span>
                      <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatPrice(item.revenue)}</span>
                    </div>
                  </div>
                  <ProgressBar color={config.color} percent={percent} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Payment Method Breakdown</h2>
            <CreditCard className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-5">
            {data.payment_method_breakdown.map((item) => {
              const config = PAYMENT_CONFIG[item.key] || { label: item.key, color: 'bg-gray-400' };
              const percent = totalOrders > 0 ? (item.count / totalOrders) * 100 : 0;

              return (
                <div key={item.key}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{config.label}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">{item.count} orders</span>
                      <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatPrice(item.revenue)}</span>
                    </div>
                  </div>
                  <ProgressBar color={config.color} percent={percent} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Source + Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Sales by Channel</h2>
            <Store className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-5">
            {data.source_breakdown.map((item) => {
              const config = SOURCE_CONFIG[item.key] || { label: item.key, color: 'bg-gray-400' };
              const percent = totalOrders > 0 ? (item.count / totalOrders) * 100 : 0;

              return (
                <div key={item.key}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{config.label}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">{item.count} orders</span>
                      <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatPrice(item.revenue)}</span>
                    </div>
                  </div>
                  <ProgressBar color={config.color} percent={percent} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Top Products</h2>
            <Package className="w-5 h-5 text-gray-400" />
          </div>
          {data.top_products.length === 0 ? (
            <Empty
              icon="package"
              title="No sales data"
              description="Product sales will appear here."
            />
          ) : (
            <div className="space-y-3">
              {data.top_products.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center min-w-0">
                    <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-sm font-semibold text-amber-600">{index + 1}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{product.name}</p>
                      <p className="text-xs text-gray-500">{product.quantity} sold</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-gray-600 ml-3 flex-shrink-0">{formatPrice(product.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Top customers + Recent orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Top Customers</h2>
            <Users className="w-5 h-5 text-gray-400" />
          </div>
          {data.top_customers.length === 0 ? (
            <Empty
              icon="package"
              title="No customers yet"
              description="Customer insights will appear here."
            />
          ) : (
            <div className="space-y-3">
              {data.top_customers.map((customer, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center min-w-0">
                    <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-sm font-semibold text-indigo-600">{index + 1}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{customer.name}</p>
                      <p className="text-xs text-gray-500 truncate">{customer.email || 'Walk-in'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 ml-3 flex-shrink-0">
                    <span className="text-xs text-gray-500">{customer.orders} orders</span>
                    <span className="text-sm font-semibold text-gray-600">{formatPrice(customer.revenue)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Recent Orders</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/orders')}>
              View All
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>

          {data.recent_orders.length === 0 ? (
            <Empty
              icon="package"
              title="No recent orders"
              description="Orders will appear here when customers make purchases."
            />
          ) : (
            <div className="space-y-4">
              {data.recent_orders.map((order) => {
                const sourceConfig = SOURCE_CONFIG[order.source] || { label: order.source };

                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => navigate('/admin/orders')}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">Order #{order.order_number}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(order.created_at).toLocaleDateString('id-ID')} • {order.user_name || 'Unknown'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700 whitespace-nowrap">
                        {sourceConfig.label}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(order.status)}`}>
                        {(STATUS_CONFIG[order.status] || { label: order.status }).label}
                      </span>
                      <p className="font-semibold text-amber-600 whitespace-nowrap">{formatPrice(order.total_price)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <Card key={action.title} padding="lg" hover>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                    <Icon className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{action.title}</h3>
                    <p className="text-sm text-gray-600 truncate">{action.description}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate(action.href)}>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Inactive payment methods warning */}
      {data.payment_method_breakdown.length === 0 && (
        <Card padding="lg" className="mt-8">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <p className="text-sm text-gray-700">
              No payment methods have recorded orders yet. Check your{' '}
              <button onClick={() => navigate('/admin/payment-settings')} className="text-amber-600 font-medium hover:underline">
                payment settings
              </button>
              .
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
