import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Video, LogOut, LayoutDashboard, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-panel !rounded-none !border-x-0 !border-t-0 border-b-dark-700/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2 group">
            <motion.div
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.3 }}
              className="bg-gradient-to-tr from-primary-500 to-accent p-1.5 rounded-lg shadow-lg shadow-primary-500/20"
            >
              <Video className="w-6 h-6 text-white" />
            </motion.div>
            <span className="font-bold text-xl tracking-tight text-white group-hover:text-primary-300 transition-colors">Animora</span>
          </Link>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <Link to="/editor" className="flex items-center space-x-1 text-dark-300 hover:text-white transition-colors">
                  <Wand2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Create</span>
                </Link>
                <Link to="/dashboard" className="flex items-center space-x-1 text-dark-300 hover:text-white transition-colors">
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="text-sm font-medium">Dashboard</span>
                </Link>
                <div className="h-6 w-px bg-dark-700 mx-2 hidden sm:block"></div>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center border border-primary-500/30">
                    <span className="text-sm font-bold text-primary-400">
                      {user.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-1.5 text-dark-400 hover:text-accent transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="px-5 py-2 text-sm font-medium text-white bg-dark-800/80 hover:bg-dark-700 border border-dark-600 rounded-full transition-all backdrop-blur-md hidden sm:block"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-5 py-2 text-sm font-medium text-white bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-500 hover:to-blue-500 rounded-full transition-all shadow-lg shadow-primary-500/30 border border-primary-500/50"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
