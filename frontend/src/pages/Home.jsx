import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Play, Wand2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const [prompt, setPrompt] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    if (!user) {
      navigate('/login', { state: { pendingPrompt: prompt } });
      return;
    }
    
    // Pass prompt state to editor page
    navigate('/editor', { state: { initialPrompt: prompt } });
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col justify-center">
      {/* Background Gradients */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-600/20 blur-[120px]"></div>
        <div className="absolute top-[40%] right-[-10%] w-[30%] h-[30%] rounded-full bg-accent/20 blur-[100px]"></div>
        <div className="absolute bottom-[-10%] left-[20%] w-[50%] h-[40%] rounded-full bg-primary-900/40 blur-[150px]"></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center space-x-2 bg-dark-800/80 border border-dark-700/50 rounded-full px-4 py-1.5 mb-8 backdrop-blur-sm"
        >
          <Sparkles className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-dark-300">Animora AI Video Engine 1.0</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl md:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-primary-200 to-white mb-6 tracking-tight"
        >
          Turn your imagination <br className="hidden md:block" />
          into animation
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-dark-400 mb-10 max-w-2xl mx-auto"
        >
          Describe your scene, and our AI will generate a dynamic, high-quality animated video in seconds. Perfect for creators, marketers, and storytellers.
        </motion.p>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          onSubmit={handleGenerate}
          className="max-w-2xl mx-auto relative group"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-primary-500 to-accent rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative flex items-center bg-dark-800 border border-dark-700 rounded-2xl p-2 shadow-2xl">
            <div className="pl-4">
              <Wand2 className="w-6 h-6 text-dark-400" />
            </div>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A futuristic city cyberpunk style, neon lights flashing..."
              className="w-full bg-transparent border-none px-4 py-4 text-white placeholder-dark-500 focus:outline-none text-lg"
            />
            <button
              type="submit"
              className="bg-primary-600 hover:bg-primary-500 text-white rounded-xl px-6 py-4 font-medium flex items-center space-x-2 transition-all shrink-0"
            >
              <span>Generate</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.6 }}
          className="mt-20 pt-10 border-t border-dark-800/50"
        >
          <p className="text-dark-500 text-sm font-medium mb-6 uppercase tracking-wider">Trusted by creative teams</p>
          <div className="flex justify-center gap-8 opacity-50 grayscale">
            {/* Logos placeholders */}
            <div className="h-8 w-24 bg-dark-700 rounded-md"></div>
            <div className="h-8 w-32 bg-dark-700 rounded-md"></div>
            <div className="h-8 w-24 bg-dark-700 rounded-md"></div>
            <div className="h-8 w-28 bg-dark-700 rounded-md"></div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Home;
