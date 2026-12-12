import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { Video, Mail, Lock, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pendingPrompt = location.state?.pendingPrompt;

  useEffect(() => {
    console.log('[LOGIN_PAGE] Login page mounted');
    console.log('[LOGIN_PAGE] API URL:', import.meta.env.VITE_API_URL || 'http://localhost:5000');
    if (pendingPrompt) {
      console.log('[LOGIN_PAGE] Pending prompt detected:', pendingPrompt);
    }
  }, [pendingPrompt]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('[LOGIN_PAGE] Form submitted');
    console.log('[LOGIN_PAGE] Email:', formData.email);
    console.log('[LOGIN_PAGE] Password length:', formData.password.length);

    // Validate form data
    if (!formData.email.trim()) {
      console.warn('[LOGIN_PAGE] Email field is empty');
      toast.error('Please enter your email');
      return;
    }

    if (!formData.password.trim()) {
      console.warn('[LOGIN_PAGE] Password field is empty');
      toast.error('Please enter your password');
      return;
    }

    if (!formData.email.includes('@')) {
      console.warn('[LOGIN_PAGE] Invalid email format:', formData.email);
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    console.log('[LOGIN_PAGE] Starting login process...');

    const result = await login(formData.email, formData.password);

    console.log('[LOGIN_PAGE] Login result:', result);

    if (result.success) {
      console.log('[LOGIN_PAGE] Login successful!');
      toast.success('Logged in successfully!');
      
      if (pendingPrompt) {
        console.log('[LOGIN_PAGE] Redirecting to editor with pending prompt');
        navigate('/editor', { state: { initialPrompt: pendingPrompt, autoGenerate: true } });
      } else {
        console.log('[LOGIN_PAGE] Redirecting to dashboard');
        navigate('/dashboard');
      }
    } else {
      console.error('[LOGIN_PAGE] Login failed:', result.message);
      toast.error(result.message || 'Login failed. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-dark-950">
      {/* Background elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-primary-500/10 blur-[120px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <Link to="/" className="inline-flex items-center space-x-2 text-dark-400 hover:text-white mb-6 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        
        <div className="glass-panel p-8 !border-dark-700/50">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500/20 to-blue-500/20 border border-primary-500/30 mb-4 shadow-inner">
              <Video className="w-7 h-7 text-primary-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Welcome back
            </h2>
            <p className="text-dark-400 text-sm">
              Enter your credentials to access your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-dark-500" />
                </div>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => {
                    const email = e.target.value;
                    console.log('[LOGIN_PAGE] Email input changed:', email);
                    setFormData({ ...formData, email });
                  }}
                  className="block w-full pl-10 pr-3 py-2.5 bg-dark-900/50 border border-dark-700 rounded-xl text-white placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-300 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-dark-500" />
                </div>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => {
                    const password = e.target.value;
                    console.log('[LOGIN_PAGE] Password input changed, length:', password.length);
                    setFormData({ ...formData, password });
                  }}
                  className="block w-full pl-10 pr-3 py-2.5 bg-dark-900/50 border border-dark-700 rounded-xl text-white placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 rounded bg-dark-900 border-dark-700 text-primary-500 focus:ring-primary-500 focus:ring-offset-dark-900"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-dark-300">
                  Remember me
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-primary-400 hover:text-primary-300">
                  Forgot password?
                </a>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-500 hover:to-blue-500 text-white rounded-xl font-medium transition-all shadow-lg shadow-primary-500/30 disabled:opacity-50 disabled:cursor-not-allowed mt-4 flex justify-center items-center h-11"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center">
            <div className="flex-1 border-t border-dark-700"></div>
            <div className="px-3 text-sm text-dark-500">Or continue with</div>
            <div className="flex-1 border-t border-dark-700"></div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-dark-800/80 hover:bg-dark-700 border border-dark-600 rounded-xl font-medium text-white transition-all shadow-sm"
              onClick={() => toast.success('Google auth placeholder clicked!')}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span>Google</span>
            </button>
          </div>

          <div className="mt-6 text-center">
            <span className="text-sm text-dark-400">
              Don't have an account?{' '}
              <Link to="/signup" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
                Sign up
              </Link>
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
