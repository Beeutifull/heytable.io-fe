import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { menuAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Plus, Edit2, Trash2, ArrowLeft, Loader2, X, Coffee, Upload, Image } from 'lucide-react';

const MenuManagement = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    aliases: '',
    modifiers: '',
    imageUrl: ''
  });
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      const response = await menuAPI.getAll();
      setItems(response.data || []);
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri učitavanju menija');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        price: item.price.toString(),
        aliases: (item.aliases || []).join(', '),
        modifiers: (item.modifiers || []).join(', '),
        imageUrl: item.imageUrl || ''
      });
      setImagePreview(item.imageUrl || null);
    } else {
      setEditingItem(null);
      setFormData({ name: '', price: '', aliases: '', modifiers: '', imageUrl: '' });
      setImagePreview(null);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData({ name: '', price: '', aliases: '', modifiers: '', imageUrl: '' });
    setImagePreview(null);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      loadMenu();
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
      loadMenu();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri brisanju stavke');
    }
  };

  const handleToggle = async (id) => {
    try {
      await menuAPI.toggle(id);
      loadMenu();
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
          <div className="space-y-3">
            {items.map((item) => (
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
                      <p className="text-sm text-gray-500 mt-1">Alias: {item.aliases.join(', ')}</p>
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
