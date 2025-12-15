import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI } from '../services/api';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  DollarSign,
  Loader2,
  LogOut,
  QrCode,
  Menu,
  BarChart3,
  Mic,
  Keyboard,
  ArrowLeft,
  XCircle,
  Clock,
  Calendar
} from 'lucide-react';

const Analytics = () => {
  const { user, logout } = useAuth();
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [topItems, setTopItems] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [voiceStats, setVoiceStats] = useState(null);
  const [tableStats, setTableStats] = useState(null);
  const [cancellation, setCancellation] = useState(null);
  const [prepTime, setPrepTime] = useState(null);
  const [busiestDays, setBusiestDays] = useState(null);
  const [categoryRevenue, setCategoryRevenue] = useState(null);

  useEffect(() => {
    loadAllData();
  }, [period]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [
        summaryRes,
        topItemsRes,
        hourlyRes,
        voiceRes,
        tablesRes,
        cancellationRes,
        prepTimeRes,
        busiestDaysRes,
        categoryRevenueRes
      ] = await Promise.all([
        analyticsAPI.getSummary(period),
        analyticsAPI.getTopItems(period, 5),
        analyticsAPI.getHourly(period),
        analyticsAPI.getVoiceStats(period),
        analyticsAPI.getTableStats(period, 5),
        analyticsAPI.getCancellation(period),
        analyticsAPI.getPrepTime(period),
        analyticsAPI.getBusiestDays(period),
        analyticsAPI.getCategoryRevenue(period)
      ]);

      setSummary(summaryRes.data);
      setTopItems(topItemsRes.data);
      setHourly(hourlyRes.data);
      setVoiceStats(voiceRes.data);
      setTableStats(tablesRes.data);
      setCancellation(cancellationRes.data);
      setPrepTime(prepTimeRes.data);
      setBusiestDays(busiestDaysRes.data);
      setCategoryRevenue(categoryRevenueRes.data);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return `${new Intl.NumberFormat('sr-RS').format(value)} din`;
  };

  const COLORS = ['#f97316', '#22c55e', '#3b82f6', '#eab308', '#ec4899'];

  const periodLabels = {
    today: 'Danas',
    week: 'Nedelja',
    month: 'Mesec'
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* Header */}
      <header className="sticky top-0 z-20 px-4 pt-4">
        <nav className="max-w-6xl mx-auto glass rounded-2xl border border-white/10 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-xl font-bold tracking-tight">
              <span className="text-orange-500">Hey</span>Table
            </a>
            <span className="text-gray-600">|</span>
            <span className="text-gray-400 text-sm">{user?.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Link
              to="/dashboard"
              className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Narudžbine</span>
            </Link>
            <Link
              to="/dashboard/menu"
              className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 flex items-center gap-2"
            >
              <Menu className="w-4 h-4" />
              <span className="hidden sm:inline">Meni</span>
            </Link>
            <Link
              to="/dashboard/tables"
              className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">Stolovi</span>
            </Link>
            <button
              onClick={logout}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </nav>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Page title and period selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center border border-orange-500/30">
              <BarChart3 className="w-5 h-5 text-orange-500" />
            </div>
            <h1 className="text-2xl font-bold text-white">Analitika</h1>
          </div>

          <div className="flex gap-2">
            {['today', 'week', 'month'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  period === p
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                    : 'glass-light text-gray-400 hover:text-white'
                }`}
              >
                {periodLabels[p]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Cards - Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SummaryCard
                title="Promet"
                value={formatCurrency(summary?.revenue?.total || 0)}
                change={summary?.revenue?.changePercent || 0}
                icon={<DollarSign className="w-5 h-5" />}
              />
              <SummaryCard
                title="Narudžbine"
                value={summary?.orders?.count || 0}
                change={summary?.orders?.changePercent || 0}
                icon={<ShoppingBag className="w-5 h-5" />}
              />
              <SummaryCard
                title="Prosečan račun"
                value={formatCurrency(summary?.averageOrder?.value || 0)}
                change={summary?.averageOrder?.changePercent || 0}
                icon={<BarChart3 className="w-5 h-5" />}
              />
            </div>

            {/* Summary Cards - Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SummaryCard
                title="Stopa otkazivanja"
                value={`${cancellation?.rate || 0}%`}
                change={cancellation?.changePercent || 0}
                icon={<XCircle className="w-5 h-5" />}
                invertChange
              />
              <SummaryCard
                title="Prosečno vreme pripreme"
                value={`${prepTime?.avgMinutes || 0} min`}
                change={prepTime?.changePercent || 0}
                icon={<Clock className="w-5 h-5" />}
                invertChange
              />
              <SummaryCard
                title="Najprometniji dan"
                value={busiestDays?.busiestDay || '-'}
                subtitle={
                  busiestDays?.busiestDayCount ? `${busiestDays.busiestDayCount} narudžbina` : null
                }
                icon={<Calendar className="w-5 h-5" />}
                noChange
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Items */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Top 5 stavki</h3>
                {topItems?.items?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={topItems.items} layout="vertical">
                      <XAxis type="number" stroke="#6b7280" fontSize={12} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        stroke="#6b7280"
                        fontSize={12}
                        width={100}
                        tickFormatter={(value) => {
                          if (value.length > 12) {
                            return `${value.substring(0, 12)}...`;
                          }
                          return value;
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1f2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                        labelStyle={{ color: '#f3f4f6' }}
                        formatter={(value) => [`${value}x`, 'Prodato']}
                      />
                      <Bar dataKey="quantity" radius={[0, 4, 4, 0]}>
                        {topItems.items.map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>

              {/* Hourly Distribution */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Narudžbine po satima
                  {hourly?.peakHour && (
                    <span className="text-sm font-normal text-gray-400 ml-2">
                      (Peak: {hourly.peakHour}h)
                    </span>
                  )}
                </h3>
                {hourly?.hours?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={hourly.hours}>
                      <XAxis
                        dataKey="hour"
                        stroke="#6b7280"
                        fontSize={12}
                        tickFormatter={(h) => `${h}h`}
                      />
                      <YAxis stroke="#6b7280" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1f2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                        labelStyle={{ color: '#f3f4f6' }}
                        labelFormatter={(h) => `${h}:00h`}
                        formatter={(value) => [value, 'Narudžbine']}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#f97316"
                        fill="url(#colorGradient)"
                        strokeWidth={2}
                      />
                      <defs>
                        <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Voice vs Text */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Voice vs Text</h3>
                {voiceStats?.total > 0 ? (
                  <div className="flex items-center gap-8">
                    <ResponsiveContainer width={150} height={150}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Voice', value: voiceStats.voice.count },
                            { name: 'Text', value: voiceStats.text.count }
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          <Cell fill="#f97316" />
                          <Cell fill="#374151" />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                          <Mic className="w-5 h-5 text-orange-500" />
                        </div>
                        <div>
                          <p className="text-white font-medium">Voice</p>
                          <p className="text-gray-400 text-sm">
                            {voiceStats.voice.count} ({voiceStats.voice.percent}%)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-700/50 rounded-lg flex items-center justify-center">
                          <Keyboard className="w-5 h-5 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">Text</p>
                          <p className="text-gray-400 text-sm">
                            {voiceStats.text.count} ({voiceStats.text.percent}%)
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-[150px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>

              {/* Table Stats */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Top stolovi</h3>
                {tableStats?.tables?.length > 0 ? (
                  <div className="space-y-3">
                    {tableStats.tables.map((table, index) => (
                      <div
                        key={table.tableId}
                        className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                            style={{ backgroundColor: `${COLORS[index]}20`, color: COLORS[index] }}
                          >
                            {index + 1}
                          </div>
                          <span className="text-white">{table.tableNumber}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-white font-medium">{table.orders} narudžbina</p>
                          <p className="text-gray-400 text-sm">{formatCurrency(table.revenue)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-[150px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>
            </div>

            {/* Third Row - Days and Categories */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Busiest Days */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Narudžbine po danima</h3>
                {busiestDays?.days?.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={busiestDays.days}>
                      <XAxis
                        dataKey="dayName"
                        stroke="#6b7280"
                        fontSize={11}
                        tickFormatter={(value) => value.substring(0, 3)}
                      />
                      <YAxis stroke="#6b7280" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1f2937',
                          border: '1px solid #374151',
                          borderRadius: '8px'
                        }}
                        labelStyle={{ color: '#f3f4f6' }}
                        formatter={(value, name) => [
                          name === 'count' ? `${value} narudžbina` : formatCurrency(value),
                          name === 'count' ? 'Narudžbine' : 'Promet'
                        ]}
                      />
                      <Bar dataKey="count" fill="#f97316" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>

              {/* Category Revenue */}
              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Promet po kategorijama
                  {categoryRevenue?.totalRevenue > 0 && (
                    <span className="text-sm font-normal text-gray-400 ml-2">
                      (Ukupno: {formatCurrency(categoryRevenue.totalRevenue)})
                    </span>
                  )}
                </h3>
                {categoryRevenue?.categories?.length > 0 ? (
                  <div className="flex items-center gap-6">
                    <ResponsiveContainer width={150} height={150}>
                      <PieChart>
                        <Pie
                          data={categoryRevenue.categories.slice(0, 5)}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={2}
                          dataKey="revenue"
                        >
                          {categoryRevenue.categories.slice(0, 5).map((_, index) => (
                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-2 max-h-[150px] overflow-y-auto">
                      {categoryRevenue.categories.slice(0, 5).map((cat, index) => (
                        <div key={cat.categoryId} className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="text-white text-sm flex-1 truncate">
                            {cat.categoryName}
                          </span>
                          <span className="text-gray-400 text-sm">{cat.percent}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-[150px] flex items-center justify-center text-gray-500">
                    Nema podataka
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Summary Card Component
const SummaryCard = ({ title, value, change, icon, invertChange, noChange, subtitle }) => {
  // Za invertChange (npr. cancellation rate, prep time), niže je bolje
  const isPositive = invertChange ? change <= 0 : change >= 0;

  return (
    <div className="glass rounded-2xl p-6 hover:border-orange-500/30 transition-all">
      <div className="flex items-center justify-between mb-4">
        <span className="text-gray-400 text-sm">{title}</span>
        <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center text-orange-500">
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold text-white mb-2">{value}</div>
      {noChange ? (
        subtitle && <div className="text-sm text-gray-400">{subtitle}</div>
      ) : (
        <div
          className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}
        >
          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span>{Math.abs(change)}%</span>
          <span className="text-gray-500">vs prethodni period</span>
        </div>
      )}
    </div>
  );
};

export default Analytics;
