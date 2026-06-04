import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { GraduationCap, UserPlus } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      // Show the real error (e.g. "pending approval", "rejected", or bad credentials)
      setError(err.message || 'Failed to log in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface-light via-indigo-50/50 to-primary/10 py-12 px-4 sm:px-6 lg:px-8 animate-fade-in relative overflow-hidden">
      
      {/* Decorative background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-skeleton"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-secondary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-skeleton" style={{ animationDelay: '1s' }}></div>

      <div className="max-w-md w-full space-y-8 glass p-10 rounded-2xl relative z-10 animate-slide-up">
        <div className="flex flex-col items-center">
          <img src="/logo.png" alt="IPS Logo" className="h-32 w-auto object-contain mb-4 drop-shadow-2xl hover:scale-105 transition-transform duration-300 mix-blend-multiply" />
          <h2 className="mt-2 text-center text-3xl font-extrabold text-text-primary">
            Imamia Public School
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary font-medium tracking-wide">
            EXCELLENCE IS OUR TRADITION
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-lg text-sm text-center animate-fade-in">
              {error}
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label htmlFor="email-address" className="sr-only">Email address</label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none relative block w-full px-4 py-3 border border-gray-200 placeholder-gray-400 text-text-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 bg-white/50 focus:bg-white"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="appearance-none relative block w-full px-4 py-3 border border-gray-200 placeholder-gray-400 text-text-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 bg-white/50 focus:bg-white"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <div className="text-sm">
              <Link to="/forgot-password" className="font-medium text-primary hover:text-primary-light transition-colors">
                Forgot your password?
              </Link>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-gradient-to-r from-primary to-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 btn-3d"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>

          {/* Registration Links */}
          <div className="mt-4 border-t border-gray-100 pt-5">
            <p className="text-center text-xs text-text-secondary mb-3 font-medium uppercase tracking-wide">New to IPS? Register below</p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/register/student"
                className="flex items-center justify-center gap-2 py-2.5 px-4 border-2 border-primary/30 text-primary font-bold text-sm rounded-xl hover:bg-primary/5 transition-colors"
              >
                <GraduationCap className="h-4 w-4" />
                Student
              </Link>
              <Link
                to="/register/teacher"
                className="flex items-center justify-center gap-2 py-2.5 px-4 border-2 border-secondary/30 text-secondary font-bold text-sm rounded-xl hover:bg-secondary/5 transition-colors"
              >
                <UserPlus className="h-4 w-4" />
                Teacher
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
