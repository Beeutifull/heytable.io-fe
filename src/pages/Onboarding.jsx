import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Upload,
  Download,
  Plus,
  Trash2,
  Coffee,
  Table2,
  Check,
  Loader2,
  FileSpreadsheet,
  Sparkles
} from 'lucide-react';
import { menuAPI, tablesAPI, onboardingAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const STEPS = [
  { id: 'welcome', title: 'Dobrodošli' },
  { id: 'menu', title: 'Meni' },
  { id: 'tables', title: 'Stolovi' },
  { id: 'complete', title: 'Završeno' }
];

const Onboarding = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const { user, refreshOnboardingStatus } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Menu state
  const [menuItems, setMenuItems] = useState([]);
  const [newMenuItem, setNewMenuItem] = useState({ name: '', price: '', categoryName: '' });

  // Tables state
  const [tables, setTables] = useState([]);
  const [tableCount, setTableCount] = useState(10);
  const [tablePrefix, setTablePrefix] = useState('Sto');

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // CSV Parser
  const parseCSV = (text) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      return [];
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const items = [];

    for (let i = 1; i < lines.length; i++) {
      const values = [];
      let current = '';
      let inQuotes = false;

      for (const char of lines[i]) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      if (values.length >= 2) {
        const item = {};
        headers.forEach((header, index) => {
          if (header === 'name' || header === 'naziv') {
            item.name = values[index] || '';
          }
          if (header === 'price' || header === 'cena') {
            item.price = parseInt(values[index], 10) || 0;
          }
          if (header === 'categoryname' || header === 'kategorija') {
            item.categoryName = values[index] || '';
          }
          if (header === 'aliases' || header === 'alijasi') {
            item.aliases = values[index] ? values[index].split('|').map((a) => a.trim()) : [];
          }
          if (header === 'modifiers' || header === 'modifikatori') {
            item.modifiers = values[index] ? values[index].split('|').map((m) => m.trim()) : [];
          }
        });
        if (item.name && item.price) {
          items.push(item);
        }
      }
    }
    return items;
  };

  const handleMenuFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      const items = parseCSV(text);
      if (items.length > 0) {
        setMenuItems(items);
        toast.success(`Učitano ${items.length} stavki`);
      } else {
        toast.error('Nije pronađena nijedna validna stavka');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleTableFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      const lines = text.trim().split('\n');
      const tableList = [];

      for (let i = 1; i < lines.length; i++) {
        const tableNumber = lines[i].trim();
        if (tableNumber) {
          tableList.push({ tableNumber });
        }
      }

      if (tableList.length > 0) {
        setTables(tableList);
        toast.success(`Učitano ${tableList.length} stolova`);
      } else {
        toast.error('Nije pronađen nijedan validni sto');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const downloadMenuTemplate = async () => {
    try {
      const response = await onboardingAPI.getMenuTemplate();
      const blob = new Blob([response], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'menu-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Greška pri preuzimanju šablona');
    }
  };

  const downloadTablesTemplate = async () => {
    try {
      const response = await onboardingAPI.getTablesTemplate();
      const blob = new Blob([response], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tables-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Greška pri preuzimanju šablona');
    }
  };

  const generateTables = () => {
    const generated = [];
    for (let i = 1; i <= tableCount; i++) {
      generated.push({ tableNumber: `${tablePrefix} ${i}` });
    }
    setTables(generated);
    toast.success(`Generisano ${tableCount} stolova`);
  };

  const addMenuItem = () => {
    if (!newMenuItem.name || !newMenuItem.price) {
      toast.error('Unesite naziv i cenu');
      return;
    }
    setMenuItems([
      ...menuItems,
      {
        name: newMenuItem.name,
        price: parseInt(newMenuItem.price, 10),
        categoryName: newMenuItem.categoryName || undefined,
        aliases: [],
        modifiers: []
      }
    ]);
    setNewMenuItem({ name: '', price: '', categoryName: '' });
  };

  const removeMenuItem = (index) => {
    setMenuItems(menuItems.filter((_, i) => i !== index));
  };

  const removeTable = (index) => {
    setTables(tables.filter((_, i) => i !== index));
  };

  const saveMenuAndContinue = async () => {
    if (menuItems.length === 0) {
      nextStep();
      return;
    }

    setLoading(true);
    try {
      const result = await menuAPI.bulkImport(menuItems);
      toast.success(`Uvezeno ${result.data.imported} stavki`);
      nextStep();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri uvozu menija');
    } finally {
      setLoading(false);
    }
  };

  const saveTablesAndContinue = async () => {
    if (tables.length === 0) {
      nextStep();
      return;
    }

    setLoading(true);
    try {
      const result = await tablesAPI.bulkImport(tables);
      toast.success(`Uvezeno ${result.data.imported} stolova`);
      nextStep();
    } catch (err) {
      toast.error(err.error?.message || 'Greška pri uvozu stolova');
    } finally {
      setLoading(false);
    }
  };

  const completeOnboarding = async () => {
    setLoading(true);
    try {
      await onboardingAPI.complete();
      await refreshOnboardingStatus();
      toast.success('Podešavanje završeno!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.error?.message || 'Greška');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (STEPS[currentStep].id) {
      case 'welcome':
        return (
          <div className="text-center py-8">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mx-auto mb-6 shadow-glow">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Dobrodošli, {user?.name}!</h2>
            <p className="text-gray-400 max-w-md mx-auto mb-8">
              Hajde da postavimo vaš restoran. U sledećih par koraka ćete dodati meni i stolove.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg mx-auto text-left">
              <div className="glass rounded-xl p-4">
                <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center mb-3">
                  <Coffee className="w-5 h-5 text-primary-400" />
                </div>
                <h3 className="font-medium text-white mb-1">Dodajte meni</h3>
                <p className="text-sm text-gray-500">
                  Uvezite stavke iz CSV fajla ili dodajte ručno
                </p>
              </div>
              <div className="glass rounded-xl p-4">
                <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center mb-3">
                  <Table2 className="w-5 h-5 text-primary-400" />
                </div>
                <h3 className="font-medium text-white mb-1">Podesite stolove</h3>
                <p className="text-sm text-gray-500">Generišite QR kodove za svaki sto</p>
              </div>
            </div>
          </div>
        );

      case 'menu':
        return (
          <div className="py-4">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mx-auto mb-3">
                <Coffee className="w-6 h-6 text-primary-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-1">Dodajte stavke menija</h2>
              <p className="text-gray-500 text-sm">Uvezite iz CSV fajla ili dodajte ručno</p>
            </div>

            {/* CSV Upload Section */}
            <div className="glass rounded-xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-gray-400" />
                  <span className="text-white font-medium">CSV Import</span>
                </div>
                <button
                  onClick={downloadMenuTemplate}
                  className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                >
                  <Download className="w-4 h-4" />
                  Preuzmi šablon
                </button>
              </div>
              <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-white/10 rounded-lg cursor-pointer hover:border-primary-500/50 transition-colors">
                <Upload className="w-5 h-5 text-gray-400" />
                <span className="text-gray-400">Kliknite da učitate CSV fajl</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleMenuFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Manual Add */}
            <div className="glass rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <Plus className="w-5 h-5 text-gray-400" />
                <span className="text-white font-medium">Ručno dodavanje</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Naziv"
                  value={newMenuItem.name}
                  onChange={(e) => setNewMenuItem({ ...newMenuItem, name: e.target.value })}
                  className="input-dark text-sm"
                />
                <input
                  type="number"
                  placeholder="Cena"
                  value={newMenuItem.price}
                  onChange={(e) => setNewMenuItem({ ...newMenuItem, price: e.target.value })}
                  className="input-dark text-sm"
                />
                <input
                  type="text"
                  placeholder="Kategorija"
                  value={newMenuItem.categoryName}
                  onChange={(e) => setNewMenuItem({ ...newMenuItem, categoryName: e.target.value })}
                  className="input-dark text-sm"
                />
              </div>
              <button
                onClick={addMenuItem}
                className="w-full py-2 text-sm text-primary-400 hover:text-primary-300 hover:bg-white/5 rounded-lg transition-colors"
              >
                + Dodaj stavku
              </button>
            </div>

            {/* Items List */}
            {menuItems.length > 0 && (
              <div className="glass rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-medium">{menuItems.length} stavki</span>
                  <button
                    onClick={() => setMenuItems([])}
                    className="text-sm text-gray-500 hover:text-red-400"
                  >
                    Obriši sve
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {menuItems.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between py-2 px-3 bg-white/5 rounded-lg"
                    >
                      <div>
                        <span className="text-white">{item.name}</span>
                        {item.categoryName && (
                          <span className="text-xs text-gray-500 ml-2">({item.categoryName})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-primary-400">{item.price} din</span>
                        <button
                          onClick={() => removeMenuItem(index)}
                          className="p-1 text-gray-500 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 'tables':
        return (
          <div className="py-4">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center mx-auto mb-3">
                <Table2 className="w-6 h-6 text-primary-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-1">Podesite stolove</h2>
              <p className="text-gray-500 text-sm">
                Generišite automatski ili uvezite iz CSV fajla
              </p>
            </div>

            {/* Auto Generate */}
            <div className="glass rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-gray-400" />
                <span className="text-white font-medium">Automatsko generisanje</span>
              </div>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Prefiks"
                  value={tablePrefix}
                  onChange={(e) => setTablePrefix(e.target.value)}
                  className="input-dark text-sm flex-1"
                />
                <input
                  type="number"
                  placeholder="Broj stolova"
                  value={tableCount}
                  onChange={(e) => setTableCount(parseInt(e.target.value, 10) || 0)}
                  min={1}
                  max={100}
                  className="input-dark text-sm w-24"
                />
              </div>
              <button onClick={generateTables} className="btn-primary w-full text-sm">
                Generiši {tableCount} stolova
              </button>
            </div>

            {/* CSV Upload */}
            <div className="glass rounded-xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-gray-400" />
                  <span className="text-white font-medium">CSV Import</span>
                </div>
                <button
                  onClick={downloadTablesTemplate}
                  className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                >
                  <Download className="w-4 h-4" />
                  Preuzmi šablon
                </button>
              </div>
              <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-white/10 rounded-lg cursor-pointer hover:border-primary-500/50 transition-colors">
                <Upload className="w-5 h-5 text-gray-400" />
                <span className="text-gray-400">Kliknite da učitate CSV fajl</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleTableFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Tables List */}
            {tables.length > 0 && (
              <div className="glass rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-medium">{tables.length} stolova</span>
                  <button
                    onClick={() => setTables([])}
                    className="text-sm text-gray-500 hover:text-red-400"
                  >
                    Obriši sve
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto">
                  <div className="grid grid-cols-4 gap-2">
                    {tables.map((table, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between py-2 px-3 bg-white/5 rounded-lg"
                      >
                        <span className="text-white text-sm">{table.tableNumber}</span>
                        <button
                          onClick={() => removeTable(index)}
                          className="p-1 text-gray-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'complete':
        return (
          <div className="text-center py-8">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
              <Check className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Sve je spremno!</h2>
            <p className="text-gray-400 max-w-md mx-auto mb-8">
              Vaš restoran je podešen. Sada možete štampati QR kodove i početi da primate
              narudžbine.
            </p>

            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto text-left">
              <div className="glass rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-primary-400">{menuItems.length}</div>
                <div className="text-sm text-gray-500">Stavki menija</div>
              </div>
              <div className="glass rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-primary-400">{tables.length}</div>
                <div className="text-sm text-gray-500">Stolova</div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col">
      {/* Header */}
      <header className="px-4 pt-4">
        <div className="max-w-2xl mx-auto glass rounded-2xl border border-white/10 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 9h18v10a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path d="M3 9V7a2 2 0 012-2h14a2 2 0 012 2v2" />
                  <circle cx="12" cy="15" r="2" />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">Podešavanje</h1>
                <p className="text-sm text-gray-500">
                  Korak {currentStep + 1} od {STEPS.length}
                </p>
              </div>
            </div>

            {/* Progress dots */}
            <div className="flex items-center gap-2">
              {STEPS.map((step, index) => (
                <div
                  key={step.id}
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    index <= currentStep ? 'bg-primary-500' : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-4 py-6">
        <div className="max-w-2xl mx-auto">{renderStepContent()}</div>
      </main>

      {/* Footer with navigation */}
      <footer className="px-4 pb-4">
        <div className="max-w-2xl mx-auto glass rounded-2xl border border-white/10 px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={prevStep}
              disabled={currentStep === 0}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                currentStep === 0
                  ? 'text-gray-600 cursor-not-allowed'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              Nazad
            </button>

            {STEPS[currentStep].id === 'welcome' && (
              <button onClick={nextStep} className="btn-primary flex items-center gap-2">
                Počni
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {STEPS[currentStep].id === 'menu' && (
              <button
                onClick={saveMenuAndContinue}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {menuItems.length > 0 ? 'Sačuvaj i nastavi' : 'Preskoči'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}

            {STEPS[currentStep].id === 'tables' && (
              <button
                onClick={saveTablesAndContinue}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {tables.length > 0 ? 'Sačuvaj i nastavi' : 'Preskoči'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}

            {STEPS[currentStep].id === 'complete' && (
              <button
                onClick={completeOnboarding}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Idi na Dashboard'}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Onboarding;
