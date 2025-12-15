import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Mic, MicOff, Send, Plus, Minus, Loader2, Phone, ShoppingCart, X } from 'lucide-react';
import { publicAPI } from '../services/api';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useToast } from '../context/ToastContext';
import { CategoryTabs, MenuItemCard, MenuItemRow, OrderStatusTracker } from '../components/guest';

const GuestOrder = () => {
  const { token } = useParams();
  const toast = useToast();
  const [tableInfo, setTableInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Order state
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  // Voice state
  const [transcript, setTranscript] = useState('');
  const [parsedItems, setParsedItems] = useState([]);
  const [processing, setProcessing] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null); // Zamena za orderSuccess

  // Waiter call cooldown (seconds remaining)
  const [waiterCooldown, setWaiterCooldown] = useState(0);
  const WAITER_COOLDOWN_SECONDS = 60;

  // Category navigation state
  const [activeCategory, setActiveCategory] = useState(null);
  const categorySectionsRef = useRef({});

  const { isRecording, audioBlob, startRecording, stopRecording, resetRecording } =
    useVoiceRecorder();

  useEffect(() => {
    loadTableInfo();
  }, [token]);

  useEffect(() => {
    if (audioBlob) {
      handleTranscribe();
    }
  }, [audioBlob]);

  // Waiter cooldown countdown
  useEffect(() => {
    if (waiterCooldown <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setWaiterCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [waiterCooldown]);

  // IntersectionObserver za auto-highlight kategorija
  useEffect(() => {
    if (!tableInfo?.categories?.length) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveCategory(entry.target.dataset.categoryId);
          }
        });
      },
      { rootMargin: '-120px 0px -60% 0px' }
    );

    Object.values(categorySectionsRef.current).forEach((section) => {
      if (section) {
        observer.observe(section);
      }
    });

    return () => observer.disconnect();
  }, [tableInfo?.categories]);

  const loadTableInfo = async () => {
    try {
      const response = await publicAPI.getTableInfo(token);
      setTableInfo(response.data);
      // Set first category as active
      if (response.data?.categories?.[0]) {
        setActiveCategory(response.data.categories[0].id);
      }
    } catch {
      setError('Sto nije pronađen ili nije aktivan.');
    } finally {
      setLoading(false);
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) {
      return;
    }

    setProcessing(true);
    try {
      const transcribeResponse = await publicAPI.transcribe(token, audioBlob);
      const text = transcribeResponse.data.transcript;
      setTranscript(text);

      const parseResponse = await publicAPI.parseOrder(token, text);
      if (parseResponse.data.error) {
        setError(parseResponse.data.error);
      } else {
        setParsedItems(parseResponse.data.items);
      }
    } catch {
      setError('Greška pri obradi snimka.');
    } finally {
      setProcessing(false);
      resetRecording();
    }
  };

  const addToCart = useCallback(
    (item) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.id === item.id && i.note === item.note);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id && i.note === item.note
              ? { ...i, quantity: i.quantity + (item.quantity || 1) }
              : i
          );
        }
        return [...prev, { ...item, quantity: item.quantity || 1 }];
      });
      toast.success(`${item.name} dodato u korpu`);
    },
    [toast]
  );

  const updateQuantity = (index, delta) => {
    setCart((prev) =>
      prev
        .map((item, i) => {
          if (i !== index) {
            return item;
          }
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const addParsedItemsToCart = () => {
    parsedItems.forEach((item) => addToCart(item));
    setParsedItems([]);
    setTranscript('');
    setShowCart(true);
  };

  const getTotal = () => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const submitOrder = async () => {
    if (cart.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await publicAPI.createOrder(token, {
        items: cart.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          note: item.note
        })),
        transcript
      });

      // Sačuvaj celu narudžbinu za praćenje
      setSubmittedOrder({
        id: response.data.id,
        status: response.data.status,
        items: cart,
        total: getTotal(),
        createdAt: response.data.createdAt
      });

      setCart([]);
      setShowCart(false);
    } catch {
      setError('Greška pri slanju narudžbine.');
    } finally {
      setSubmitting(false);
    }
  };

  const callWaiter = async () => {
    if (waiterCooldown > 0) {
      return;
    }

    try {
      await publicAPI.callWaiter(token);
      toast.success('Konobar je pozvan!');
      setWaiterCooldown(WAITER_COOLDOWN_SECONDS);
    } catch {
      toast.error('Greška pri pozivanju konobara.');
    }
  };

  const handleCategoryClick = (categoryId) => {
    setActiveCategory(categoryId);
    const section = categorySectionsRef.current[categoryId];
    if (section) {
      const offset = 140; // Header + tabs height
      const top = section.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const handleNewOrder = () => {
    setSubmittedOrder(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-gray-500">Učitavanje...</p>
        </div>
      </div>
    );
  }

  if (error && !tableInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] p-4">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-red-500 hover:text-red-400 transition-colors"
          >
            Pokušaj ponovo
          </button>
        </div>
      </div>
    );
  }

  // Prikaz praćenja statusa narudžbine
  if (submittedOrder) {
    return (
      <div className="min-h-screen bg-[#0A0A0A]">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-[#141414] border-b border-white/10">
          <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <h1 className="font-semibold text-white text-sm">{tableInfo?.restaurant?.name}</h1>
              <p className="text-xs text-gray-500">Sto {tableInfo?.table?.tableNumber}</p>
            </div>
          </div>
        </header>

        <div className="max-w-lg mx-auto">
          <OrderStatusTracker
            order={submittedOrder}
            onNewOrder={handleNewOrder}
            onCallWaiter={callWaiter}
            waiterCooldown={waiterCooldown}
          />
        </div>
      </div>
    );
  }

  // Helper functions to avoid nested ternaries
  const getVoicePromptText = () => {
    if (isRecording) {
      return 'Slušam...';
    }
    if (processing) {
      return 'Obrađujem...';
    }
    return 'Recite šta želite da naručite';
  };

  const getMicButtonClass = () => {
    if (isRecording) {
      return 'bg-orange-600';
    }
    if (processing) {
      return 'bg-gray-700';
    }
    return 'bg-orange-500 shadow-lg shadow-orange-500/30 hover:bg-orange-600';
  };

  const getMicIcon = () => {
    if (processing) {
      return <Loader2 className="w-7 h-7 text-white animate-spin" />;
    }
    if (isRecording) {
      return <MicOff className="w-7 h-7 text-white" />;
    }
    return <Mic className="w-7 h-7 text-white" />;
  };

  const getVoiceHintText = () => {
    if (isRecording) {
      return 'Kliknite za prekid';
    }
    if (processing) {
      return 'Molimo sačekajte...';
    }
    return 'Pritisnite i govorite';
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#141414] border-b border-white/10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-white text-sm">{tableInfo?.restaurant?.name}</h1>
            <p className="text-xs text-gray-500">Sto {tableInfo?.table?.tableNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={callWaiter}
              disabled={waiterCooldown > 0}
              className={`
                min-w-8 h-8 px-2 rounded-lg flex items-center justify-center gap-1 transition-colors
                ${waiterCooldown > 0 ? 'bg-white/5 cursor-not-allowed' : 'bg-white/10 hover:bg-white/15'}
              `}
              title={waiterCooldown > 0 ? `Možete ponovo za ${waiterCooldown}s` : 'Pozovi konobara'}
            >
              <Phone
                className={`w-4 h-4 ${waiterCooldown > 0 ? 'text-gray-600' : 'text-gray-400'}`}
              />
              {waiterCooldown > 0 && (
                <span className="text-xs text-gray-500 font-medium">{waiterCooldown}s</span>
              )}
            </button>
            <button
              onClick={() => setShowCart(true)}
              className="relative w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/15 transition-colors"
            >
              <ShoppingCart className="w-4 h-4 text-gray-400" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 text-white text-[10px] rounded-full flex items-center justify-center font-medium">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Category Tabs - Sticky */}
      {tableInfo?.categories?.length > 0 && (
        <div className="sticky top-[57px] z-10 bg-[#0A0A0A] border-b border-white/5">
          <div className="max-w-lg mx-auto px-4">
            <CategoryTabs
              categories={tableInfo.categories}
              activeCategory={activeCategory}
              onCategoryClick={handleCategoryClick}
            />
          </div>
        </div>
      )}

      {/* Error toast */}
      {error && (
        <div className="max-w-lg mx-auto px-4 py-2">
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-2 rounded-xl text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="p-1 hover:bg-red-500/20 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* App Content */}
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Voice Recording Card */}
        <div className="bg-[#141414] rounded-2xl p-5 text-center border border-white/10">
          <p className="text-sm font-medium text-white mb-4">{getVoicePromptText()}</p>

          {/* Mic Button with Pulse Animation */}
          <div className="relative inline-flex items-center justify-center">
            {isRecording && (
              <div className="absolute w-20 h-20 bg-orange-500/20 rounded-full animate-ping"></div>
            )}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={processing}
              className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${getMicButtonClass()}`}
            >
              {getMicIcon()}
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-4">{getVoiceHintText()}</p>
        </div>

        {/* Parsed Order Preview */}
        {transcript && parsedItems.length > 0 && (
          <div className="bg-[#141414] rounded-2xl p-4 border border-white/10">
            <p className="text-xs text-gray-500 mb-2 italic">"{transcript}"</p>

            <div className="space-y-2">
              {parsedItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-2 border-b border-white/10 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      {item.quantity}x {item.price} din
                      {item.note && <span className="text-gray-600"> • {item.note}</span>}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {item.quantity * item.price} din
                  </p>
                </div>
              ))}
            </div>

            <button
              onClick={addParsedItemsToCart}
              className="w-full mt-4 bg-orange-500 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 hover:bg-orange-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Dodaj u korpu •{' '}
              {parsedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)} din
            </button>
          </div>
        )}

        {/* Menu Section - Smart display based on images */}
        <div className="space-y-6">
          <p className="text-sm font-medium text-white">Ili izaberite iz menija</p>

          {tableInfo?.categories?.map((category) => {
            const itemsWithImages = category.items?.filter((item) => item.imageUrl) || [];
            const itemsWithoutImages = category.items?.filter((item) => !item.imageUrl) || [];

            return (
              <div
                key={category.id || 'uncategorized'}
                ref={(el) => (categorySectionsRef.current[category.id] = el)}
                data-category-id={category.id}
              >
                <p className="text-xs font-semibold text-orange-500 uppercase tracking-wider mb-3">
                  {category.name}
                </p>

                {/* Grid za stavke sa slikama */}
                {itemsWithImages.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {itemsWithImages.map((item) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        onAdd={(i) => addToCart({ ...i, quantity: 1, note: null })}
                      />
                    ))}
                  </div>
                )}

                {/* Lista za stavke bez slika */}
                {itemsWithoutImages.length > 0 && (
                  <div className="space-y-2">
                    {itemsWithoutImages.map((item) => (
                      <MenuItemRow
                        key={item.id}
                        item={item}
                        onAdd={(i) => addToCart({ ...i, quantity: 1, note: null })}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating cart button */}
      {cart.length > 0 && !showCart && (
        <div className="fixed bottom-6 left-4 right-4 max-w-lg mx-auto z-30">
          <button
            onClick={() => setShowCart(true)}
            className="w-full btn-primary flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              <span>{cart.reduce((sum, i) => sum + i.quantity, 0)} stavki</span>
            </div>
            <span className="font-bold">{getTotal()} din</span>
          </button>
        </div>
      )}

      {/* Cart drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowCart(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-[#141414] rounded-t-3xl max-h-[85vh] overflow-auto border-t border-white/10">
            <div className="sticky top-0 bg-[#141414] px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-semibold text-lg text-white">Korpa</h3>
              <button
                onClick={() => setShowCart(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4">
                  <ShoppingCart className="w-8 h-8 text-gray-600" />
                </div>
                <p className="text-gray-500">Korpa je prazna</p>
              </div>
            ) : (
              <>
                <div className="p-4 space-y-3">
                  {cart.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 bg-[#0A0A0A] rounded-xl border border-white/10"
                    >
                      <button
                        onClick={() => removeFromCart(idx)}
                        className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-colors flex-shrink-0"
                        title="Ukloni stavku"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white truncate">{item.name}</p>
                        <p className="text-sm text-gray-500">
                          {item.price} din
                          {item.note && <span className="text-gray-600"> • {item.note}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(idx, -1)}
                          className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:bg-white/10 transition-colors"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-white font-medium">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(idx, 1)}
                          className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:bg-white/10 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="w-20 text-right font-medium text-white flex-shrink-0">
                        {item.price * item.quantity} din
                      </p>
                    </div>
                  ))}
                </div>

                <div className="sticky bottom-0 bg-[#141414] border-t border-white/10 p-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-gray-400">Ukupno:</span>
                    <span className="text-2xl font-bold text-white">{getTotal()} din</span>
                  </div>
                  <button
                    onClick={submitOrder}
                    disabled={submitting}
                    className="w-full bg-orange-500 text-white py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 hover:bg-orange-600 transition-colors disabled:opacity-50 shadow-lg shadow-orange-500/30"
                  >
                    {submitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Pošalji narudžbinu
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestOrder;
