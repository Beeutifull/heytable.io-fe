import { useRef, useEffect } from 'react';

/**
 * Horizontalni scrollable tabs za kategorije menija
 */
const CategoryTabs = ({ categories, activeCategory, onCategoryClick }) => {
  const tabsRef = useRef(null);
  const activeTabRef = useRef(null);

  // Scroll do aktivnog taba kada se promeni
  useEffect(() => {
    if (activeTabRef.current && tabsRef.current) {
      const container = tabsRef.current;
      const activeTab = activeTabRef.current;

      const containerRect = container.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();

      // Izračunaj poziciju za centriranje
      const scrollLeft =
        activeTab.offsetLeft - container.offsetLeft - containerRect.width / 2 + tabRect.width / 2;

      container.scrollTo({
        left: scrollLeft,
        behavior: 'smooth'
      });
    }
  }, [activeCategory]);

  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <div
      ref={tabsRef}
      className="flex gap-2 overflow-x-auto scrollbar-hide py-3 px-1 snap-x snap-mandatory"
    >
      {categories.map((category) => {
        const isActive = activeCategory === category.id;

        return (
          <button
            key={category.id}
            ref={isActive ? activeTabRef : null}
            onClick={() => onCategoryClick(category.id)}
            className={`
              flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all snap-start
              ${
                isActive
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                  : 'bg-white/10 text-gray-400 hover:bg-white/15 hover:text-white'
              }
            `}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
};

export default CategoryTabs;
