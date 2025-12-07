import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ordersAPI } from '../services/api';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { Clock, CheckCircle, XCircle, Bell, Loader2, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

const statusLabels = {
  pending: { label: 'Nova', color: 'bg-yellow-100 text-yellow-800' },
  confirmed: { label: 'Potvrđena', color: 'bg-blue-100 text-blue-800' },
  preparing: { label: 'Priprema se', color: 'bg-purple-100 text-purple-800' },
  completed: { label: 'Završena', color: 'bg-green-100 text-green-800' },
  cancelled: { label: 'Otkazana', color: 'bg-red-100 text-red-800' }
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
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
    });

    socket.on('waiter_call:new', (call) => {
      setWaiterCalls((prev) => [call, ...prev]);
      playNotificationSound();
    });

    socket.on('waiter_call:ack', (call) => {
      setWaiterCalls((prev) =>
        prev.map((c) => (c.id === call.id ? call : c))
      );
    });
  };

  const playNotificationSound = () => {
    // Simple beep sound
    const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU');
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
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{user?.name}</h1>
            <p className="text-sm text-gray-500">Dashboard</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard/menu"
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Meni
            </Link>
            <Link
              to="/dashboard/tables"
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Stolovi
            </Link>
            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-gray-700"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Waiter calls alert */}
        {waiterCalls.length > 0 && (
          <div className="mb-6 bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-5 h-5 text-orange-600" />
              <h3 className="font-medium text-orange-800">
                Pozivi konobara ({waiterCalls.length})
              </h3>
            </div>
            <div className="space-y-2">
              {waiterCalls.map((call) => (
                <div
                  key={call.id}
                  className="flex items-center justify-between bg-white rounded-lg px-4 py-3"
                >
                  <div>
                    <span className="font-medium">Sto {call.table?.tableNumber}</span>
                    {call.message && (
                      <span className="text-gray-500 ml-2">- {call.message}</span>
                    )}
                    <span className="text-sm text-gray-400 ml-2">
                      {formatTime(call.createdAt)}
                    </span>
                  </div>
                  <button
                    onClick={() => acknowledgeCall(call.id)}
                    className="text-sm bg-orange-600 text-white px-3 py-1 rounded-lg hover:bg-orange-700"
                  >
                    Potvrdi
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {['pending', 'confirmed', 'preparing', 'completed', 'all'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {status === 'all' ? 'Sve' : statusLabels[status].label}
            </button>
          ))}
        </div>

        {/* Orders grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Nema narudžbina
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden"
              >
                <div className="p-4 border-b flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600">
                      {order.table?.tableNumber || '?'}
                    </div>
                    <div>
                      <p className="font-medium">Sto {order.table?.tableNumber || 'N/A'}</p>
                      <p className="text-sm text-gray-500">{formatTime(order.createdAt)}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      statusLabels[order.status].color
                    }`}
                  >
                    {statusLabels[order.status].label}
                  </span>
                </div>

                <div className="p-4">
                  <ul className="space-y-2">
                    {order.items?.map((item, idx) => (
                      <li key={idx} className="flex justify-between text-sm">
                        <span>
                          {item.quantity}x {item.name}
                          {item.note && (
                            <span className="text-gray-400 ml-1">({item.note})</span>
                          )}
                        </span>
                        <span className="text-gray-500">{item.price * item.quantity} din</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 pt-3 border-t flex justify-between font-medium">
                    <span>Ukupno:</span>
                    <span>{order.total} din</span>
                  </div>
                </div>

                {order.status !== 'completed' && order.status !== 'cancelled' && (
                  <div className="p-4 pt-0 flex gap-2">
                    {order.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'confirmed')}
                          className="flex-1 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center justify-center gap-1"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Potvrdi
                        </button>
                        <button
                          onClick={() => updateOrderStatus(order.id, 'cancelled')}
                          className="py-2 px-3 bg-gray-100 text-gray-600 rounded-lg text-sm hover:bg-gray-200"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {order.status === 'confirmed' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'preparing')}
                        className="flex-1 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700"
                      >
                        Priprema se
                      </button>
                    )}
                    {order.status === 'preparing' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'completed')}
                        className="flex-1 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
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
