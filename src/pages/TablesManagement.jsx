import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tablesAPI } from '../services/api';
import { Plus, Trash2, ArrowLeft, Loader2, QrCode, Download, RefreshCw } from 'lucide-react';

const TablesManagement = () => {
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
      console.error('Error loading tables:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!newTableNumber.trim()) return;

    setAdding(true);
    try {
      await tablesAPI.create({ tableNumber: newTableNumber.trim() });
      setNewTableNumber('');
      loadTables();
    } catch (err) {
      console.error('Error adding table:', err);
      alert(err.error?.message || 'Greška pri dodavanju stola');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Da li ste sigurni da želite da obrišete ovaj sto?')) return;

    try {
      await tablesAPI.delete(id);
      loadTables();
    } catch (err) {
      console.error('Error deleting table:', err);
    }
  };

  const handleResetToken = async (id) => {
    if (!confirm('Ovo će invalidirati stari QR kod. Nastaviti?')) return;

    try {
      await tablesAPI.resetToken(id);
      loadTables();
    } catch (err) {
      console.error('Error resetting token:', err);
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
    } catch (err) {
      console.error('Error downloading QR:', err);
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
    } catch (err) {
      console.error('Error downloading PDF:', err);
      alert('Greška pri preuzimanju PDF-a');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getTableUrl = (token) => {
    return `${window.location.origin}/o/${token}`;
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-gray-500 hover:text-gray-700">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold text-gray-900">Stolovi</h1>
          </div>
          {tables.length > 0 && (
            <button
              onClick={downloadAllQRCodes}
              disabled={downloadingPdf}
              className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2 disabled:opacity-50"
            >
              {downloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Preuzmi sve QR kodove
            </button>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Add table form */}
        <form onSubmit={handleAddTable} className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={newTableNumber}
              onChange={(e) => setNewTableNumber(e.target.value)}
              placeholder="Broj stola (npr. 1, A1, Terasa 1)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <button
              type="submit"
              disabled={adding || !newTableNumber.trim()}
              className="bg-primary-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
            >
              {adding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Dodaj
            </button>
          </div>
        </form>

        {/* Tables list */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Nemate nijedan sto. Dodajte prvi sto iznad.
          </div>
        ) : (
          <div className="space-y-3">
            {tables.map((table) => (
              <div
                key={table.id}
                className="bg-white rounded-lg shadow-sm p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                      <QrCode className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">Sto {table.tableNumber}</h3>
                      <p className="text-sm text-gray-500 font-mono">{table.token}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => downloadQRCode(table.id, table.tableNumber)}
                      className="p-2 text-primary-600 hover:bg-primary-50 rounded"
                      title="Preuzmi QR kod"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleResetToken(table.id)}
                      className="p-2 text-gray-500 hover:bg-gray-100 rounded"
                      title="Resetuj token"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(table.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded"
                      title="Obriši"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-gray-400">Link za goste:</p>
                  <a
                    href={getTableUrl(table.token)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary-600 hover:underline break-all"
                  >
                    {getTableUrl(table.token)}
                  </a>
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
