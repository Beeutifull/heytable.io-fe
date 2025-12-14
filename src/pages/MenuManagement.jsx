import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { menuAPI, categoriesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  Loader2,
  X,
  Coffee,
  Upload,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  FolderClosed
} from 'lucide-react';

const MenuManagement = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const fileInputRef = useRef(null);

  // Toggle category expand/collapse
  const toggleCategory = (categoryId) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Expand all categories on initial load
  const expandAllCategories = (cats) => {
    const allIds = new Set(cats.map((c) => c.id));
    allIds.add(null); // For uncategorized
    setExpandedCategories(allIds);
  };

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    categoryId: '',
    aliases: '',
    modifiers: '',
    imageUrl: ''
  });
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [menuRes, catRes] = await Promise.all([menuAPI.getAll(), categoriesAPI.getAll()]);
      setItems(menuRes.data || []);
      setCategories(catRes.data || []);
      // Expand all categories on first load
      if (expandedCategories.size === 0) {
        expandAllCategories(catRes.data || []);
      }
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri učitavanju podataka');
    } finally {
      setLoading(false);
    }
  };

  // Grupiši stavke po kategorijama
  const groupedItems = useMemo(() => {
    const grouped = new Map();
    const uncategorized = [];

    // Sortiraj kategorije po sortOrder
    const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

    // Inicijalizuj grupe za sve kategorije (uključujući prazne)
    for (const cat of sortedCategories) {
      grouped.set(cat.id, { category: cat, items: [] });
    }

    // Rasporedi stavke u grupe
    for (const item of items) {
      if (item.categoryId && grouped.has(item.categoryId)) {
        grouped.get(item.categoryId).items.push(item);
      } else {
        uncategorized.push(item);
      }
    }

    // Konvertuj u niz (uključi SVE kategorije, čak i prazne)
    const result = Array.from(grouped.values());

    // Dodaj nekategorisane na kraj ako postoje
    if (uncategorized.length > 0) {
      result.push({ category: { id: null, name: 'Bez kategorije' }, items: uncategorized });
    }

    return result;
  }, [items, categories]);

  const openModal = (item = null, defaultCategoryId = '') => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        price: item.price.toString(),
        categoryId: item.categoryId || '',
        aliases: (item.aliases || []).join(', '),
        modifiers: (item.modifiers || []).join(', '),
        imageUrl: item.imageUrl || ''
      });
      setImagePreview(item.imageUrl || null);
    } else {
      setEditingItem(null);
      setFormData({
        name: '',
        price: '',
        categoryId: defaultCategoryId,
        aliases: '',
        modifiers: '',
        imageUrl: ''
      });
      setImagePreview(null);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData({ name: '', price: '', categoryId: '', aliases: '', modifiers: '', imageUrl: '' });
    setImagePreview(null);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    // Validacija
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast.error('Dozvoljeni formati: JPEG, PNG, WebP, GIF');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Maksimalna veličina slike je 5MB');
      return;
    }

    // Preview
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);

    // Upload
    setUploading(true);
    try {
      const response = await menuAPI.uploadImage(file);
      setFormData((prev) => ({ ...prev, imageUrl: response.data.imageUrl }));
      toast.success('Slika uspešno uploadovana');
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri uploadu slike');
      setImagePreview(formData.imageUrl || null);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    setFormData((prev) => ({ ...prev, imageUrl: '' }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const data = {
      name: formData.name,
      price: parseInt(formData.price, 10),
      categoryId: formData.categoryId || null,
      imageUrl: formData.imageUrl || null,
      aliases: formData.aliases
        ? formData.aliases
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      modifiers: formData.modifiers
        ? formData.modifiers
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : []
    };

    try {
      if (editingItem) {
        await menuAPI.update(editingItem.id, data);
        toast.success('Stavka uspešno ažurirana');
      } else {
        await menuAPI.create(data);
        toast.success('Stavka uspešno dodata');
      }
      loadData();
      closeModal();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri čuvanju stavke');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Da li ste sigurni da želite da obrišete ovu stavku?')) {
      return;
    }

    try {
      await menuAPI.delete(id);
      toast.success('Stavka obrisana');
      loadData();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri brisanju stavke');
    }
  };

  const handleToggle = async (id) => {
    try {
      await menuAPI.toggle(id);
      loadData();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri promeni dostupnosti');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* Header - matching landing navbar style */}
      <header className="sticky top-0 z-20 px-4 pt-4">
        <nav className="max-w-4xl mx-auto glass rounded-2xl border border-white/10 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-white">Meni</h1>
              <p className="text-sm text-gray-500">Upravljanje stavkama</p>
            </div>
          </div>
          <button
            onClick={() => openModal()}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Dodaj stavku
          </button>
        </nav>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        )}
        {!loading && items.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl glass-light flex items-center justify-center mx-auto mb-4">
              <Coffee className="w-8 h-8 text-gray-600" />
            </div>
            <p className="text-gray-500 mb-4">Nemate nijednu stavku u meniju</p>
            <button
              onClick={() => openModal()}
              className="text-orange-500 hover:text-orange-400 transition-colors"
            >
              Dodajte prvu stavku
            </button>
          </div>
        )}
        {!loading && items.length > 0 && (
          <div className="space-y-4">
            {groupedItems.map((group) => {
              const isExpanded = expandedCategories.has(group.category.id);
              const categoryKey = group.category.id || 'uncategorized';

              return (
                <div key={categoryKey} className="glass rounded-2xl overflow-hidden">
                  {/* Category Header - Clickable */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
                    onClick={() => toggleCategory(group.category.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                        {isExpanded ? (
                          <FolderOpen className="w-4 h-4 text-orange-500" />
                        ) : (
                          <FolderClosed className="w-4 h-4 text-orange-500" />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-gray-500" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-gray-500" />
                        )}
                        <h2 className="text-lg font-semibold text-white">{group.category.name}</h2>
                        <span className="text-sm text-gray-500">({group.items.length})</span>
                      </div>
                    </div>
                    {/* Add item to category button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal(null, group.category.id || '');
                      }}
                      className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-500/10 rounded-lg transition-colors"
                      title={`Dodaj stavku u ${group.category.name}`}
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Items in this category - Collapsible */}
                  {isExpanded && group.items.length > 0 && (
                    <div className="px-4 pb-4 space-y-3">
                      {group.items.map((item) => (
                        <div
                          key={item.id}
                          className={`glass rounded-2xl p-4 flex items-center justify-between hover:border-orange-500/30 transition-all duration-300 ${
                            !item.isAvailable ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-center gap-4 flex-1">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-12 h-12 rounded-xl object-cover border border-white/10"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                                <Coffee className="w-5 h-5 text-orange-500" />
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-white">{item.name}</h3>
                                {!item.isAvailable && (
                                  <span className="text-xs glass-light text-gray-500 px-2 py-0.5 rounded-full">
                                    Nedostupno
                                  </span>
                                )}
                              </div>
                              <p className="text-orange-500 font-medium">{item.price} din</p>
                              {item.aliases?.length > 0 && (
                                <p className="text-sm text-gray-500 mt-1">
                                  Alias: {item.aliases.join(', ')}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggle(item.id)}
                              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                item.isAvailable
                                  ? 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30'
                                  : 'glass-light text-gray-500 hover:bg-white/10'
                              }`}
                            >
                              {item.isAvailable ? 'Dostupno' : 'Nedostupno'}
                            </button>
                            <button
                              onClick={() => openModal(item)}
                              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty category message */}
                  {isExpanded && group.items.length === 0 && (
                    <div className="px-4 pb-4">
                      <p className="text-gray-500 text-sm text-center py-4">
                        Nema stavki u ovoj kategoriji
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative glass rounded-2xl w-full max-w-md p-6">
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-semibold text-white mb-6">
              {editingItem ? 'Izmeni stavku' : 'Nova stavka'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Naziv</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-dark"
                  placeholder="npr. Espresso"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Cena (din)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="input-dark"
                  placeholder="150"
                  min="0"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Kategorija</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="input-dark"
                >
                  <option value="">Bez kategorije</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Alijasi (razdvojeni zarezom)
                </label>
                <input
                  type="text"
                  value={formData.aliases}
                  onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
                  className="input-dark"
                  placeholder="kafa, espreso, kafica"
                />
                <p className="text-xs text-gray-500 mt-1.5">
                  Alternativni nazivi za prepoznavanje glasom
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Modifikatori (razdvojeni zarezom)
                </label>
                <input
                  type="text"
                  value={formData.modifiers}
                  onChange={(e) => setFormData({ ...formData, modifiers: e.target.value })}
                  className="input-dark"
                  placeholder="bez šećera, sa mlekom, veliki"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Slika proizvoda
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-32 object-cover rounded-xl border border-white/10"
                    />
                    {uploading && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-xl">
                        <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full h-32 border-2 border-dashed border-white/20 rounded-xl flex flex-col items-center justify-center gap-2 hover:border-orange-500/50 hover:bg-white/5 transition-all"
                  >
                    {uploading ? (
                      <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-gray-500" />
                        <span className="text-sm text-gray-500">Klikni za upload</span>
                        <span className="text-xs text-gray-600">Max 5MB (JPEG, PNG, WebP)</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || uploading}
                className="btn-primary w-full flex items-center justify-center"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sačuvaj'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuManagement;
