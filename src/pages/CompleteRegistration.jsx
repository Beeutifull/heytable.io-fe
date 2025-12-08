import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

const CompleteRegistration = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { completeRegistration } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Token verification state
  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenData, setTokenData] = useState(null);

  // Verify token on mount
  useEffect(() => {
    const verifyToken = async () => {
      try {
        const response = await authAPI.verifyToken(token);
        setTokenData(response.data);
        setTokenValid(true);
      } catch (err) {
        setError(err.error?.message || 'Link za registraciju nije validan ili je istekao.');
        setTokenValid(false);
      } finally {
        setVerifying(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Lozinka mora imati najmanje 8 karaktera');
      return;
    }

    if (password !== confirmPassword) {
      setError('Lozinke se ne poklapaju');
      return;
    }

    setLoading(true);

    try {
      await completeRegistration(token, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.error?.message || 'Greška pri završetku registracije');
    } finally {
      setLoading(false);
    }
  };

  // Loading state while verifying token
  if (verifying) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-red-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Proveravam link...</p>
        </div>
      </div>
    );
  }

  // Invalid token state
  if (!tokenValid) {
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
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">Link nije validan</h2>
            <p className="text-gray-400 mb-6">
              {error || 'Link za registraciju je istekao ili nije validan.'}
            </p>
            <Link to="/register" className="btn-primary inline-block">
              Pokušaj ponovo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Valid token - show password form
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-red-500/20 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-[128px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo and header */}
        <div className="text-center mb-8">
          <a href="/" className="inline-block text-2xl font-bold tracking-tight mb-4">
            <span className="text-red-500">Hey</span>Table
          </a>
          <p className="text-gray-400">Završite registraciju</p>
        </div>

        {/* Complete registration form card */}
        <div className="glass rounded-2xl p-8">
          {/* Success indicator */}
          <div className="flex items-center gap-3 mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            <div className="text-sm">
              <p className="text-green-400 font-medium">Email potvrđen</p>
              <p className="text-gray-400">{tokenData?.email}</p>
            </div>
          </div>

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
                value={tokenData?.name || ''}
                className="input-dark opacity-60"
                disabled
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Lozinka
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-dark"
                placeholder="Minimum 8 karaktera"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Potvrdite lozinku
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-dark"
                placeholder="Ponovite lozinku"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Završi registraciju'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CompleteRegistration;
