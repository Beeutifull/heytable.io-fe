import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tablesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Plus,
  Trash2,
  ArrowLeft,
  Loader2,
  QrCode,
  Download,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

const TablesManagement = () => {
  const toast = useToast();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [adding, setAdding] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    try {
      const response = await tablesAPI.getAll();
      setTables(response.data || []);
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri učitavanju stolova');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!newTableNumber.trim()) {
      return;
    }

    setAdding(true);
    try {
      await tablesAPI.create({ tableNumber: newTableNumber.trim() });
      setNewTableNumber('');
      toast.success('Sto uspešno dodat');
      loadTables();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri dodavanju stola');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Da li ste sigurni da želite da obrišete ovaj sto?')) {
      return;
    }

    try {
      await tablesAPI.delete(id);
      toast.success('Sto obrisan');
      loadTables();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri brisanju stola');
    }
  };

  const handleResetToken = async (id) => {
    if (!confirm('Ovo će invalidirati stari QR kod. Nastaviti?')) {
      return;
    }

    try {
      await tablesAPI.resetToken(id);
      toast.success('Token uspešno resetovan');
      loadTables();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri resetovanju tokena');
    }
  };

  const downloadQRCode = async (tableId, tableNumber) => {
    try {
      const response = await tablesAPI.getQRCode(tableId);
      const url = URL.createObjectURL(response);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sto-${tableNumber}-qr.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Greška pri preuzimanju QR koda');
    }
  };

  const downloadAllQRCodes = async () => {
    setDownloadingPdf(true);
    try {
      const response = await tablesAPI.getQRCodes();
      const url = URL.createObjectURL(response);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qr-kodovi.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Greška pri preuzimanju PDF-a');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getTableUrl = (token) => {
    return `${window.location.origin}/o/${token}`;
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
              <h1 className="text-lg font-semibold text-white">Stolovi</h1>
              <p className="text-sm text-gray-500">QR kodovi za goste</p>
            </div>
          </div>
          {tables.length > 0 && (
            <button
              onClick={downloadAllQRCodes}
              disabled={downloadingPdf}
              className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50"
            >
              {downloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Preuzmi sve QR kodove</span>
              <span className="sm:hidden">PDF</span>
            </button>
          )}
        </nav>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Add table form */}
        <form onSubmit={handleAddTable} className="glass rounded-2xl p-4 mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={newTableNumber}
              onChange={(e) => setNewTableNumber(e.target.value)}
              placeholder="Broj stola (npr. 1, A1, Terasa 1)"
              className="input-dark flex-1"
            />
            <button
              type="submit"
              disabled={adding || !newTableNumber.trim()}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Dodaj
            </button>
          </div>
        </form>

        {/* Tables list */}
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        )}
        {!loading && tables.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl glass-light flex items-center justify-center mx-auto mb-4">
              <QrCode className="w-8 h-8 text-gray-600" />
            </div>
            <p className="text-gray-500">Nemate nijedan sto. Dodajte prvi sto iznad.</p>
          </div>
        )}
        {!loading && tables.length > 0 && (
          <div className="space-y-3">
            {tables.map((table) => (
              <div
                key={table.id}
                className="glass rounded-2xl p-4 hover:border-orange-500/30 transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                      <QrCode className="w-6 h-6 text-orange-500" />
                    </div>
                    <div>
                      <h3 className="font-medium text-white">Sto {table.tableNumber}</h3>
                      <p className="text-sm text-gray-500 font-mono">{table.token}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => downloadQRCode(table.id, table.tableNumber)}
                      className="p-2.5 text-orange-500 hover:bg-orange-500/10 rounded-lg transition-colors"
                      title="Preuzmi QR kod"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleResetToken(table.id)}
                      className="p-2.5 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                      title="Resetuj token"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(table.id)}
                      className="p-2.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Obriši"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Link za goste:</p>
                      <a
                        href={getTableUrl(table.token)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-1 break-all"
                      >
                        {getTableUrl(table.token)}
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TablesManagement;
