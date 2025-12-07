import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Mic, MicOff, Send, Plus, Minus, Loader2, Phone, ShoppingCart, X } from 'lucide-react';
import { publicAPI } from '../services/api';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';

const GuestOrder = () => {
  const { token } = useParams();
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
  const [orderSuccess, setOrderSuccess] = useState(false);

  const { isRecording, audioBlob, startRecording, stopRecording, resetRecording } = useVoiceRecorder();

  useEffect(() => {
    loadTableInfo();
  }, [token]);

  useEffect(() => {
    if (audioBlob) {
      handleTranscribe();
    }
  }, [audioBlob]);

  const loadTableInfo = async () => {
    try {
      const response = await publicAPI.getTableInfo(token);
      setTableInfo(response.data);
    } catch (err) {
      setError('Sto nije pronađen ili nije aktivan.');
    } finally {
      setLoading(false);
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;

    setProcessing(true);
    try {
      // Transkribuj audio
      const transcribeResponse = await publicAPI.transcribe(token, audioBlob);
      const text = transcribeResponse.data.transcript;
      setTranscript(text);

      // Parsiraj u stavke
      const parseResponse = await publicAPI.parseOrder(token, text);
      if (parseResponse.data.error) {
        setError(parseResponse.data.error);
      } else {
        setParsedItems(parseResponse.data.items);
      }
    } catch (err) {
      setError('Greška pri obradi snimka.');
    } finally {
      setProcessing(false);
      resetRecording();
    }
  };

  const addToCart = (item) => {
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
  };

  const removeFromCart = (index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const updateQuantity = (index, delta) => {
    setCart((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }).filter((item) => item.quantity > 0)
    );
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
    if (cart.length === 0) return;

    setSubmitting(true);
    try {
      await publicAPI.createOrder(token, {
        items: cart.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          note: item.note
        })),
        transcript
      });
      setOrderSuccess(true);
      setCart([]);
      setShowCart(false);
    } catch (err) {
      setError('Greška pri slanju narudžbine.');
    } finally {
      setSubmitting(false);
    }
  };

  const callWaiter = async () => {
    try {
      await publicAPI.callWaiter(token);
      alert('Konobar je pozvan!');
    } catch (err) {
      setError('Greška pri pozivanju konobara.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (error && !tableInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-primary-600 underline"
          >
            Pokušaj ponovo
          </button>
        </div>
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 p-4">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Narudžbina poslata!</h2>
          <p className="text-gray-600 mb-6">Konobar će vam uskoro doneti porudžbinu.</p>
          <button
            onClick={() => setOrderSuccess(false)}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg"
          >
            Nova narudžbina
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-gray-900">{tableInfo?.restaurant?.name}</h1>
            <p className="text-sm text-gray-500">Sto {tableInfo?.table?.tableNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={callWaiter}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              title="Pozovi konobara"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowCart(true)}
              className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Error toast */}
      {error && (
        <div className="max-w-lg mx-auto px-4 py-2">
          <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Voice recording section */}
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="bg-white rounded-xl shadow-sm p-6 text-center">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            {isRecording ? 'Slušam...' : processing ? 'Obrađujem...' : 'Recite šta želite da naručite'}
          </h2>

          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={processing}
            className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto transition-all ${
              isRecording
                ? 'bg-red-500 animate-pulse'
                : processing
                ? 'bg-gray-300'
                : 'bg-primary-600 hover:bg-primary-700'
            }`}
          >
            {processing ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : isRecording ? (
              <MicOff className="w-8 h-8 text-white" />
            ) : (
              <Mic className="w-8 h-8 text-white" />
            )}
          </button>

          <p className="text-sm text-gray-500 mt-4">
            {isRecording
              ? 'Kliknite za prekid'
              : processing
              ? 'Molimo sačekajte...'
              : 'Držite da govorite'}
          </p>
        </div>

        {/* Transcript & parsed items */}
        {transcript && parsedItems.length > 0 && (
          <div className="mt-4 bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm text-gray-500 mb-3">"{transcript}"</p>

            <div className="space-y-2">
              {parsedItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      {item.quantity}x {item.price} din
                      {item.note && ` • ${item.note}`}
                    </p>
                  </div>
                  <p className="font-medium">{item.quantity * item.price} din</p>
                </div>
              ))}
            </div>

            <button
              onClick={addParsedItemsToCart}
              className="w-full mt-4 bg-primary-600 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Dodaj u korpu
            </button>
          </div>
        )}

        {/* Menu (manual selection) */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Ili izaberite iz menija</h3>
          <div className="space-y-2">
            {tableInfo?.menu?.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900">{item.name}</p>
                  <p className="text-sm text-gray-500">{item.price} din</p>
                </div>
                <button
                  onClick={() => addToCart({ ...item, quantity: 1, note: null })}
                  className="w-10 h-10 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center hover:bg-primary-200"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cart drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCart(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[80vh] overflow-auto">
            <div className="sticky top-0 bg-white px-4 py-3 border-b flex items-center justify-between">
              <h3 className="font-semibold text-lg">Korpa</h3>
              <button onClick={() => setShowCart(false)}>
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="p-8 text-center text-gray-500">Korpa je prazna</div>
            ) : (
              <>
                <div className="p-4 space-y-3">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="flex-1">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-gray-500">
                          {item.price} din
                          {item.note && ` • ${item.note}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(idx, -1)}
                          className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(idx, 1)}
                          className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="w-20 text-right font-medium">
                        {item.price * item.quantity} din
                      </p>
                    </div>
                  ))}
                </div>

                <div className="sticky bottom-0 bg-white border-t p-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-semibold">Ukupno:</span>
                    <span className="text-xl font-bold">{getTotal()} din</span>
                  </div>
                  <button
                    onClick={submitOrder}
                    disabled={submitting}
                    className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50"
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
