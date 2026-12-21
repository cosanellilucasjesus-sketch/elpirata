import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  Clock,
  PackageCheck,
  AlertTriangle,
  Eye,
  ArrowUpRight,
  TrendingUp,
  Store,
  MapPin,
  Phone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Order, Product } from '../../types';
import {
  DailySalesPoint,
  MonthlySalesPoint,
  MONTHLY_SALES_DATA,
} from '../../data/adminMockData';

interface AdminOverviewProps {
  products: Product[];
  orders: Order[];
  weeklySales: DailySalesPoint[];
  monthlySales?: MonthlySalesPoint[];
  currency: 'ARS' | 'USD';
  darkMode?: boolean;
  onOpenOrderDetail: (order: Order) => void;
  onNavigateSection: (section: string) => void;
  onFilterLowStock: () => void;
}

const formatMoney = (amount: number, currency: 'ARS' | 'USD') => {
  const value = currency === 'USD' ? Math.round(amount / 1150) : amount;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatCompactAxisMoney = (amount: number, currency: 'ARS' | 'USD') => {
  const value = currency === 'USD' ? Math.round(amount / 1150) : amount;
  const prefix = currency === 'USD' ? 'US$' : '$';
  if (value >= 1_000_000) {
    const millions = (value / 1_000_000).toFixed(1).replace('.', ',');
    return `${prefix}${millions}M`;
  }
  if (value >= 1_000) {
    return `${prefix}${Math.round(value / 1_000)}k`;
  }
  return `${prefix}${value}`;
};

export const getStatusBadgeClasses = (status: Order['status']) => {
  switch (status) {
    case 'Pendiente':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30';
    case 'En preparación':
    case 'Preparando envío':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30';
    case 'Enviado':
    case 'En camino':
      return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30';
    case 'Entregado':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30';
    case 'Cancelado':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30';
    default:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30';
  }
};

interface ChartPoint {
  shortLabel: string;
  fullLabel: string;
  revenue: number;
  orders: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
  currency: 'ARS' | 'USD';
}

const SalesChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  currency,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-lg text-xs space-y-1">
      <p className="font-bold text-slate-900 dark:text-slate-100">
        {point.fullLabel}
      </p>
      <p className="font-extrabold text-[#0EA5E9] tabular-nums text-sm">
        {formatMoney(point.revenue, currency)}
      </p>
      <p className="text-slate-500 dark:text-slate-400 tabular-nums">
        {point.orders} pedidos cerrados
      </p>
    </div>
  );
};

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  products,
  orders,
  weeklySales,
  monthlySales = MONTHLY_SALES_DATA,
  currency,
  darkMode = true,
  onOpenOrderDetail,
  onNavigateSection,
  onFilterLowStock,
}) => {
  const [chartGranularity, setChartGranularity] = useState<'daily' | 'monthly'>('daily');

  const todayRevenue = orders
    .filter((o) => o.createdAt.startsWith('Hoy') || o.createdAt === new Date().toLocaleDateString('es-AR'))
    .filter((o) => o.status !== 'Cancelado')
    .reduce((sum, o) => sum + o.total, 0);

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'Pendiente' || o.status === 'En preparación' || o.status === 'Preparando envío'
  ).length;

  const activeProductsCount = products.filter((p) => p.isActive !== false).length;
  const lowStockProducts = products.filter((p) => p.stock <= 10);

  const activeChartData = useMemo<ChartPoint[]>(() => {
    if (chartGranularity === 'monthly') {
      return monthlySales.map((m) => ({
        shortLabel: m.shortMonth,
        fullLabel: m.month,
        revenue: m.revenue,
        orders: m.orders,
      }));
    }
    return weeklySales.map((d) => ({
      shortLabel: d.shortDay,
      fullLabel: d.day,
      revenue: d.revenue,
      orders: d.orders,
    }));
  }, [chartGranularity, weeklySales, monthlySales]);

  const totalPeriodRevenue = useMemo(
    () => activeChartData.reduce((s, d) => s + d.revenue, 0),
    [activeChartData]
  );

  const totalPeriodOrders = useMemo(
    () => activeChartData.reduce((s, d) => s + d.orders, 0),
    [activeChartData]
  );

  const averagePeriodRevenue = useMemo(
    () =>
      activeChartData.length > 0
        ? Math.round(totalPeriodRevenue / activeChartData.length)
        : 0,
    [totalPeriodRevenue, activeChartData]
  );

  const peakPeriodPoint = useMemo(() => {
    if (activeChartData.length === 0) return null;
    return activeChartData.reduce((max, item) =>
      item.revenue > max.revenue ? item : max
    );
  }, [activeChartData]);

  const latestFiveOrders = orders.slice(0, 5);

  const gridColor = darkMode ? '#1E293B' : '#E2E8F0';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';
  const dotStrokeColor = darkMode ? '#0F172A' : '#FFFFFF';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Resumen General
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Métricas operativas de ventas, inventario y últimos pedidos recibidos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigateSection('pirata-info')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#0EA5E9]" />
            <span>Datos del Pirata</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('catalog-create')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-transparent border border-[#4BA2B6] hover:bg-[#4BA2B6]/10 text-[#4BA2B6] text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Publicar producto</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Quick Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Ventas del día
            </span>
            <span className="w-9 h-9 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatMoney(todayRevenue, currency)}
          </p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            +14,2% respecto al promedio diario
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateSection('orders')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500/50 rounded-xl p-5 space-y-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Pedidos pendientes
            </span>
            <span className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {pendingOrdersCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Requieren preparación o despacho
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('catalog-list')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 rounded-xl p-5 space-y-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Productos activos
            </span>
            <span className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeProductsCount}
            <span className="text-sm font-medium text-slate-400 dark:text-slate-500 ml-1.5">
              / {products.length}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visibles en la tienda pública
          </p>
        </button>

        <button
          type="button"
          onClick={onFilterLowStock}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 rounded-xl p-5 space-y-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Alertas de stock bajo
            </span>
            <span className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {lowStockProducts.length}
          </p>
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {lowStockProducts.length > 0
              ? 'Artículos con 10 u. o menos · Ver lista'
              : 'Todo el catálogo con stock saludable'}
          </p>
        </button>
      </div>

      {/* Recharts Line Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Weekly / Monthly Sales Recharts LineChart */}
        <section className="xl:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#0EA5E9]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {chartGranularity === 'daily'
                    ? 'Ventas de la semana (Vista diaria)'
                    : 'Evolución de ventas (Vista mensual)'}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Total acumulado:{' '}
                <strong className="text-slate-900 dark:text-slate-200">
                  {formatMoney(totalPeriodRevenue, currency)}
                </strong>{' '}
                · {totalPeriodOrders} pedidos cerrados
              </p>
            </div>

            {/* Granularity Segmented Toggle */}
            <div
              role="group"
              aria-label="Cambiar vista del gráfico de ventas"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto shrink-0"
            >
              <button
                type="button"
                onClick={() => setChartGranularity('daily')}
                aria-pressed={chartGranularity === 'daily'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartGranularity === 'daily'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-[#38BDF8] shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Vista diaria
              </button>
              <button
                type="button"
                onClick={() => setChartGranularity('monthly')}
                aria-pressed={chartGranularity === 'monthly'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartGranularity === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-[#0284C7] dark:text-[#38BDF8] shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Vista mensual
              </button>
            </div>
          </div>

          {/* Recharts Responsive LineChart */}
          <div className="w-full h-64 sm:h-72 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={activeChartData}
                margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridColor}
                />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: tickColor, fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  width={62}
                  tickFormatter={(val: number) =>
                    formatCompactAxisMoney(val, currency)
                  }
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    stroke: darkMode ? '#334155' : '#CBD5E1',
                    strokeWidth: 1,
                    strokeDasharray: '4 4',
                  }}
                  content={<SalesChartTooltip currency={currency} />}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Facturación"
                  stroke="#0EA5E9"
                  strokeWidth={2.75}
                  dot={{
                    r: 4,
                    fill: '#0EA5E9',
                    stroke: dotStrokeColor,
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 6,
                    fill: '#EA580C',
                    stroke: '#FFFFFF',
                    strokeWidth: 2,
                  }}
                  animationDuration={350}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Footnote Strip */}
          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                {chartGranularity === 'daily' ? 'Promedio diario' : 'Promedio mensual'}
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatMoney(averagePeriodRevenue, currency)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                {chartGranularity === 'daily' ? 'Mejor día' : 'Mejor mes'}
              </span>
              <span className="font-bold text-[#0EA5E9] tabular-nums">
                {peakPeriodPoint
                  ? `${peakPeriodPoint.fullLabel} · ${formatMoney(peakPeriodPoint.revenue, currency)}`
                  : '—'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 dark:text-slate-400 block">
                Pedidos del período
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {totalPeriodOrders} órdenes
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Latest 5 Orders Summary Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Últimos 5 pedidos recibidos
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acceso rápido al detalle de compra y seguimiento.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('orders')}
            className="text-xs font-semibold text-[#0EA5E9] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver todos los pedidos
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                <th className="py-3 px-4 font-semibold">Pedido</th>
                <th className="py-3 px-4 font-semibold">Cliente, entrega y teléfono</th>
                <th className="py-3 px-4 font-semibold">Fecha</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold text-right">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {latestFiveOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    #{order.id}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-200 max-w-[260px]">
                    <div className="font-semibold truncate">
                      {order.shippingAddress.fullName}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1 truncate mt-0.5">
                      <MapPin className="w-3 h-3 text-[#EA580C] shrink-0" />
                      <span className="truncate">
                        {order.shippingAddress.street}, {order.shippingAddress.city} (CP{' '}
                        {order.shippingAddress.postalCode})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums mt-0.5">
                      <Phone className="w-3 h-3 text-[#0EA5E9] shrink-0" />
                      <span>{order.customerPhone?.trim() || 'Sin teléfono'}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                    {order.createdAt}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                    {formatMoney(order.total, currency)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-md border text-[11px] font-semibold ${getStatusBadgeClasses(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenOrderDetail(order)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-[#3E8DA0] hover:text-white text-slate-700 dark:text-slate-200 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
