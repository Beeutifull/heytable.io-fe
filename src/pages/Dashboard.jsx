import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ordersAPI } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import {
  Clock,
  CheckCircle,
  XCircle,
  Bell,
  Loader2,
  LogOut,
  QrCode,
  UtensilsCrossed,
  Menu,
  BarChart3
} from 'lucide-react';
import { Link } from 'react-router-dom';

const statusConfig = {
  pending: { label: 'Nova', className: 'badge-pending' },
  confirmed: { label: 'Potvrđena', className: 'badge-confirmed' },
  preparing: { label: 'Priprema se', className: 'badge-preparing' },
  completed: { label: 'Završena', className: 'badge-completed' },
  cancelled: { label: 'Otkazana', className: 'badge-cancelled' }
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [waiterCalls, setWaiterCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    if (user?.id) {
      loadOrders();
      loadWaiterCalls();
      setupSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [user?.id, filter]);

  const setupSocket = () => {
    const socket = connectSocket(user.id);

    socket.on('order:new', (order) => {
      setOrders((prev) => [order, ...prev]);
      playNotificationSound();
    });

    socket.on('order:updated', (updatedOrder) => {
      setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)));
    });

    socket.on('waiter_call:new', (call) => {
      setWaiterCalls((prev) => [call, ...prev]);
      playNotificationSound();
    });

    socket.on('waiter_call:ack', (call) => {
      setWaiterCalls((prev) => prev.map((c) => (c.id === call.id ? call : c)));
    });
  };

  const playNotificationSound = () => {
    const audio = new Audio(
      'data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU'
    );
    audio.play().catch(() => {});
  };

  const loadOrders = async () => {
    try {
      const response = await ordersAPI.getAll({ status: filter === 'all' ? undefined : filter });
      setOrders(response.data || []);
    } catch (err) {
      console.error('Error loading orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadWaiterCalls = async () => {
    try {
      const response = await ordersAPI.getWaiterCalls();
      setWaiterCalls(response.data?.filter((c) => c.status === 'pending') || []);
    } catch (err) {
      console.error('Error loading waiter calls:', err);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await ordersAPI.updateStatus(orderId, status);
    } catch (err) {
      console.error('Error updating order:', err);
    }
  };

  const acknowledgeCall = async (callId) => {
    try {
      await ordersAPI.acknowledgeCall(callId);
    } catch (err) {
      console.error('Error acknowledging call:', err);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('sr-RS', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* Header - matching landing navbar style */}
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
              to="/dashboard/analytics"
              className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/5 flex items-center gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analitika</span>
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
        {/* Waiter calls alert */}
        {waiterCalls.length > 0 && (
          <div className="mb-6 glass rounded-xl p-4 border-yellow-500/30">
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-5 h-5 text-yellow-500" />
              <h3 className="font-medium text-yellow-500">
                Pozivi konobara ({waiterCalls.length})
              </h3>
            </div>
            <div className="space-y-2">
              {waiterCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-center justify-between bg-[#0A0A0A] rounded-lg px-4 py-3 border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                      <span className="font-bold text-yellow-500">
                        {call.table?.tableNumber || '?'}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-white">Sto {call.table?.tableNumber}</span>
                      {call.message && <span className="text-gray-400 ml-2">- {call.message}</span>}
                      <span className="text-sm text-gray-500 ml-2">
                        {formatTime(call.createdAt)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => acknowledgeCall(call.id)}
                    className="text-sm bg-yellow-500 text-black px-4 py-2 rounded-lg hover:bg-yellow-400 transition-colors font-medium"
                  >
                    Potvrdi
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-none">
          {['pending', 'confirmed', 'preparing', 'completed', 'all'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                filter === status
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                  : 'glass-light text-gray-400 hover:text-white'
              }`}
            >
              {status === 'all' ? 'Sve' : statusConfig[status].label}
            </button>
          ))}
        </div>

        {/* Orders grid */}
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        )}
        {!loading && orders.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl glass-light flex items-center justify-center mx-auto mb-4">
              <UtensilsCrossed className="w-8 h-8 text-gray-600" />
            </div>
            <p className="text-gray-500">Nema narudžbina</p>
          </div>
        )}
        {!loading && orders.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="glass rounded-2xl overflow-hidden hover:border-orange-500/30 transition-all duration-300 hover-lift"
              >
                {/* Card header */}
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center border border-orange-500/30">
                      <span className="font-bold text-orange-500">
                        {order.table?.tableNumber || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-white">
                        Sto {order.table?.tableNumber || 'N/A'}
                      </p>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className={`badge ${statusConfig[order.status].className}`}>
                    {statusConfig[order.status].label}
                  </span>
                </div>

                {/* Card body - items */}
                <div className="p-4">
                  <ul className="space-y-2">
                    {order.items?.map((item, idx) => (
                      <li key={idx} className="flex justify-between text-sm">
                        <span className="text-gray-300">
                          <span className="text-orange-500 font-medium">{item.quantity}x</span>{' '}
                          {item.name}
                          {item.note && <span className="text-gray-500 ml-1">({item.note})</span>}
                        </span>
                        <span className="text-gray-500">{item.price * item.quantity} din</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 pt-4 border-t border-white/10 flex justify-between">
                    <span className="text-gray-400">Ukupno:</span>
                    <span className="font-semibold text-white">{order.total} din</span>
                  </div>
                </div>

                {/* Card actions */}
                {order.status !== 'completed' && order.status !== 'cancelled' && (
                  <div className="p-4 pt-0 flex gap-2">
                    {order.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'confirmed')}
                          className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-500/30"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Potvrdi
                        </button>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'cancelled')}
                          className="py-2.5 px-3 glass-light text-gray-400 rounded-xl text-sm hover:bg-red-500/20 hover:text-red-400 transition-all"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {order.status === 'confirmed' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'preparing')}
                        className="flex-1 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/30"
                      >
                        Priprema se
                      </button>
                    )}
                    {order.status === 'preparing' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'completed')}
                        className="flex-1 py-2.5 bg-green-500 text-white rounded-xl text-sm font-medium hover:bg-green-600 transition-all shadow-lg shadow-green-500/30"
                      >
                        Završeno
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
