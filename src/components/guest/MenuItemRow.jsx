import { Plus, Coffee } from 'lucide-react';

/**
 * Kompaktan red za proizvod bez slike
 */
const MenuItemRow = ({ item, onAdd }) => {
  const formatCurrency = (value) => {
    return `${new Intl.NumberFormat('sr-RS').format(value)} din`;
  };

  return (
    <div className="bg-[#141414] rounded-xl border border-white/10 p-3 flex items-center gap-3 hover:border-orange-500/30 transition-all">
      {/* Icon placeholder */}
      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0">
        <Coffee className="w-5 h-5 text-white/30" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">{item.name}</p>
        <p className="text-orange-500 text-xs font-bold">{formatCurrency(item.price)}</p>
      </div>

      {/* Add button */}
      <button
        onClick={() => onAdd(item)}
        className="w-9 h-9 bg-orange-500/20 rounded-full flex items-center justify-center flex-shrink-0 hover:bg-orange-500 hover:text-white transition-colors active:scale-95"
      >
        <Plus className="w-4 h-4 text-orange-500 hover:text-white" />
      </button>
    </div>
  );
};

export default MenuItemRow;
