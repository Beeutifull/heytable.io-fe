import { useState, useEffect } from 'react';
import { ShoppingBag, Phone, Plus } from 'lucide-react';
import StatusStepper from './StatusStepper';
import useGuestSocket from '../../hooks/useGuestSocket';

// Helper funkcije za izbegavanje nested ternary
const getIconBgClass = (isCompleted, isCancelled) => {
  if (isCompleted) {
    return 'bg-green-500/20';
  }
  if (isCancelled) {
    return 'bg-red-500/20';
  }
  return 'bg-orange-500/20';
};

const getIconColorClass = (isCompleted, isCancelled) => {
  if (isCompleted) {
    return 'text-green-500';
  }
  if (isCancelled) {
    return 'text-red-500';
  }
  return 'text-orange-500';
};

/**
 * Glavni view za praćenje statusa narudžbine u realnom vremenu
 */
const OrderStatusTracker = ({ order, onNewOrder, onCallWaiter, waiterCooldown = 0 }) => {
  const [currentOrder, setCurrentOrder] = useState(order);
  const [statusChanged, setStatusChanged] = useState(false);

  // Socket hook za praćenje statusa
  useGuestSocket(order?.id, (updatedOrder) => {
    setCurrentOrder(updatedOrder);
    setStatusChanged(true);
    // Reset animacije nakon 500ms
    setTimeout(() => setStatusChanged(false), 500);
  });

  // Sync sa props kada se promeni
  useEffect(() => {
    setCurrentOrder(order);
  }, [order]);

  if (!currentOrder) {
    return null;
  }

  const formatCurrency = (value) => {
    return `${new Intl.NumberFormat('sr-RS').format(value)} din`;
  };

  const isCompleted = currentOrder.status === 'completed';
  const isCancelled = currentOrder.status === 'cancelled';

  return (
    <div
      className={`
        min-h-[70vh] flex flex-col items-center justify-center px-4
        ${statusChanged ? 'animate-status-change' : ''}
      `}
    >
      {/* Header icon */}
      <div
        className={`
          w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-colors duration-300
          ${getIconBgClass(isCompleted, isCancelled)}
        `}
      >
        <ShoppingBag
          className={`
            w-10 h-10 transition-colors duration-300
            ${getIconColorClass(isCompleted, isCancelled)}
          `}
        />
      </div>

      {/* Order number */}
      <p className="text-gray-400 text-sm mb-2">Narudžbina</p>
      <p className="text-white text-xl font-bold mb-8">
        #{currentOrder.id.slice(-6).toUpperCase()}
      </p>

      {/* Status stepper */}
      <div className="w-full max-w-sm mb-8">
        <StatusStepper status={currentOrder.status} />
      </div>

      {/* Order summary card */}
      <div className="w-full max-w-sm bg-[#141414] rounded-2xl border border-white/10 p-4 mb-6">
        <p className="text-gray-400 text-sm mb-3">Vaša narudžbina</p>
        <div className="space-y-2">
          {currentOrder.items.map((item, index) => (
            <div key={index} className="flex justify-between text-sm">
              <span className="text-white">
                {item.quantity}x {item.name}
              </span>
              <span className="text-gray-400">{formatCurrency(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 mt-3 pt-3 flex justify-between">
          <span className="text-white font-medium">Ukupno</span>
          <span className="text-orange-500 font-bold">{formatCurrency(currentOrder.total)}</span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="w-full max-w-sm space-y-3">
        {/* Nova narudžbina - samo kad je completed ili cancelled */}
        {(isCompleted || isCancelled) && (
          <button
            onClick={onNewOrder}
            className="w-full py-3 bg-orange-500 text-white rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nova narudžbina
          </button>
        )}

        {/* Pozovi konobara - uvek vidljivo */}
        <button
          onClick={onCallWaiter}
          disabled={waiterCooldown > 0}
          className={`
            w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors
            ${waiterCooldown > 0 ? 'bg-white/5 text-gray-500 cursor-not-allowed' : 'bg-white/10 text-white hover:bg-white/15'}
          `}
        >
          <Phone className="w-5 h-5" />
          {waiterCooldown > 0 ? `Pozovi ponovo za ${waiterCooldown}s` : 'Pozovi konobara'}
        </button>
      </div>
    </div>
  );
};

export default OrderStatusTracker;
