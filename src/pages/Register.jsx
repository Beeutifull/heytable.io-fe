import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2, Mail, ArrowLeft } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const { initiateRegistration } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await initiateRegistration(name, email);
      setEmailSent(true);
    } catch (err) {
      setError(err.error?.message || 'Greška pri registraciji');
    } finally {
      setLoading(false);
    }
  };

  // Email sent success state
  if (emailSent) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-red-500/20 rounded-full blur-[128px] pointer-events-none" />

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-8">
            <a href="/" className="inline-block text-2xl font-bold tracking-tight mb-4">
              <span className="text-red-500">Hey</span>Table
            </a>
          </div>

          <div className="glass rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mail className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Proverite vaš email</h2>
            <p className="text-gray-400 mb-2">
              Poslali smo link za potvrdu na:
            </p>
            <p className="text-white font-medium mb-6">{email}</p>
            <p className="text-sm text-gray-500 mb-6">
              Kliknite na link u emailu da završite registraciju. Link važi 24 sata.
            </p>
            <button
              onClick={() => {
                setEmailSent(false);
                setEmail('');
                setName('');
              }}
              className="text-red-500 hover:text-red-400 transition-colors text-sm inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Pokušaj sa drugim emailom
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow effects - matching landing */}
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-red-500/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo and header */}
        <div className="text-center mb-8">
          <a href="/" className="inline-block text-2xl font-bold tracking-tight mb-4">
            <span className="text-red-500">Hey</span>Table
          </a>
          <p className="text-gray-400">Registrujte vaš restoran</p>
        </div>

        {/* Register form card */}
        <div className="glass rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Naziv restorana
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-dark"
                placeholder="Kafić Kod Mare"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-dark"
                placeholder="vas@email.com"
                required
              />
              <p className="text-xs text-gray-500 mt-1.5">Poslaćemo vam link za potvrdu</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Nastavi'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-center text-sm text-gray-400">
              Već imate nalog?{' '}
              <Link to="/login" className="text-red-500 hover:text-red-400 transition-colors">
                Prijavite se
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
