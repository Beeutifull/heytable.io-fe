import { Plus, Coffee } from 'lucide-react';

/**
 * Kartica proizvoda sa slikom (za grid prikaz)
 */
const MenuItemCard = ({ item, onAdd }) => {
  const formatCurrency = (value) => {
    return `${new Intl.NumberFormat('sr-RS').format(value)} din`;
  };

  return (
    <div className="bg-[#141414] rounded-xl border border-white/10 overflow-hidden hover:border-orange-500/30 transition-all group">
      {/* Slika ili placeholder */}
      <div className="aspect-[4/3] relative bg-white/5">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Coffee className="w-12 h-12 text-white/20" />
          </div>
        )}

        {/* Quick add button overlay */}
        <button
          onClick={() => onAdd(item)}
          className="absolute bottom-2 right-2 w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-orange-500/30 opacity-0 group-hover:opacity-100 transition-opacity active:scale-95"
        >
          <Plus className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-white text-sm font-medium truncate">{item.name}</p>
        <div className="flex items-center justify-between mt-1">
          <p className="text-orange-500 text-sm font-bold">{formatCurrency(item.price)}</p>

          {/* Mobile-visible add button */}
          <button
            onClick={() => onAdd(item)}
            className="w-8 h-8 bg-orange-500/20 rounded-full flex items-center justify-center group-hover:hidden"
          >
            <Plus className="w-4 h-4 text-orange-500" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MenuItemCard;
