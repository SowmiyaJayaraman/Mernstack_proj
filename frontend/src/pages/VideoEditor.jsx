import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import API from '../api';
import { motion } from 'framer-motion';
import { Play, Pause, Download, Send, RotateCcw, Image as ImageIcon, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

const VideoEditor = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(location.state?.initialPrompt || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoStatus, setVideoStatus] = useState(null); // null, 'processing', 'com
  // pleted', 'failed'
  const [currentVideo, setCurrentVideo] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const videoRef = useRef(null);
  const pollInterval = useRef(null);

  useEffect(() => {
    // If autoGenerate flag is present and we have an initialPrompt, auto start generation
    if (location.state?.autoGenerate && location.state?.initialPrompt) {
      // Small timeout to allow UI to render first
      const timer = setTimeout(() => {
        handleGenerate(location.state.initialPrompt);
      }, 500);
      return () => clearTimeout(timer);
    }
    
    return () => {
      if (pollInterval.current) clearInterval(pollInterval.current);
    };
  }, []);

  // Modified handleGenerate to safely accept an optional prompt argument
  const handleGenerate = async (promptOverride) => {
    // Check if promptOverride is actually a string (not an Event object from onClick)
    const activePrompt = typeof promptOverride === 'string' ? promptOverride : prompt;
     
    if (!activePrompt || !activePrompt.trim()) {
      toast.error('Please enter a prompt');
      return;
    }

    try {
      setIsGenerating(true);
      setVideoStatus('processing');
      setProgress(0);
      setCurrentVideo(null);
      
      console.log('================== FRONTEND: GENERATION STARTED ==================');
      console.log('Sending request to /api/generate-video with prompt:', activePrompt);
      const { data } = await API.post('/api/generate-video', { prompt: activePrompt });
      
      console.log('✓ Backend accepted request');
      console.log('Video ID:', data.video._id);
      const videoId = data.video._id;
      
      // Replicate API starts an async job - we poll for status
      toast.success('AI Animation generation started. This may take several minutes...');
      
      // Simulate progress for UX while waiting (0-95%)
      let p = 10;
      const progressInterval = setInterval(() => {
        p += Math.random() * 1.5;
        if (p > 95) p = 95;
        setProgress(Math.min(p, 95));
      }, 2000);

      // Start polling status with exponential backoff
      let pollAttempts = 0;
      const maxPollAttempts = 360; // 30 minutes with 5s polling
      const pollIntervalMs = 5000;
      
      console.log(`→ Starting polling loop (max ${maxPollAttempts} attempts, every ${pollIntervalMs}ms)`);
      
      pollInterval.current = setInterval(async () => {
        pollAttempts++;
        const elapsedSeconds = (pollAttempts * pollIntervalMs) / 1000;
        const elapsedMinutes = Math.round(elapsedSeconds / 60 * 10) / 10;
        
        try {
          console.log(`[${new Date().toLocaleTimeString()}] Polling attempt ${pollAttempts} (${elapsedMinutes}m) - Video ID: ${videoId}`);
          const statusRes = await API.get(`/api/video/${videoId}`);
          const videoData = statusRes.data;
          
          console.log(`  Status: ${videoData.status}`);
          
          if (videoData.status === 'completed') {
            console.log('✓ Generation SUCCEEDED!');
            console.log('  Video URL:', videoData.videoUrl);
            
            clearInterval(pollInterval.current);
            clearInterval(progressInterval);
            setProgress(100);
            setVideoStatus('completed');
            setCurrentVideo(videoData);
            setIsGenerating(false);
            toast.success('🎉 Animation complete! Video is ready to play.');
            console.log('================== GENERATION COMPLETE ==================\n');
          } else if (videoData.status === 'failed') {
            console.error('❌ Generation FAILED');
            console.error('  Full video data:', videoData);
            
            clearInterval(pollInterval.current);
            clearInterval(progressInterval);
            setVideoStatus('failed');
            setIsGenerating(false);
            toast.error('❌ Animation generation failed. Check the browser console and server logs for details.');
            console.log('================== GENERATION FAILED ==================\n');
          } else if (videoData.status === 'processing') {
            console.log(`  Still processing...`);
          } else if (videoData.status === 'pending') {
            console.log(`  Still pending...`);
          }
          
          // Safety: Stop polling if we exceed max attempts
          if (pollAttempts >= maxPollAttempts) {
            console.error('❌ Polling TIMEOUT - exceeded max attempts');
            clearInterval(pollInterval.current);
            clearInterval(progressInterval);
            setVideoStatus('failed');
            setIsGenerating(false);
            toast.error('Generation timeout. The video took too long to generate.');
          }
        } catch (e) {
          console.error(`Poll attempt ${pollAttempts} failed:`, e.message);
          if (e.response?.status === 401) {
            console.error('❌ Unauthorized - session may have expired');
            clearInterval(pollInterval.current);
            clearInterval(progressInterval);
            toast.error('Session expired. Please log in again.');
          }
        }
      }, pollIntervalMs);

    } catch (error) {
      console.error('❌ Generation Request Error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to start generation';
      toast.error(`Generation error: ${errorMsg}`);
      setIsGenerating(false);
      setVideoStatus('failed');
      if (pollInterval.current) clearInterval(pollInterval.current);
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col md:flex-row overflow-hidden">
      {/* Sidebar Controls */}
      <div className="w-full md:w-80 border-r border-dark-700/50 bg-dark-900 flex flex-col shrink-0">
        <div className="p-4 border-b border-dark-700/50 flex items-center justify-between">
          <h2 className="font-semibold text-white">Generator</h2>
          <Settings className="w-4 h-4 text-dark-400 cursor-pointer hover:text-white" />
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
          <label className="block text-sm font-medium text-dark-300 mb-2">Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full h-32 bg-dark-800/50 border border-dark-700 rounded-xl p-3 text-white placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50 custom-scrollbar resize-none mb-4 text-sm leading-relaxed"
            placeholder="A cinematic drone shot of a futuristic metropolis..."
          />
          
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-2.5 px-4 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-medium transition-all flex justify-center items-center h-11 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary-500/20 group"
          >
            {isGenerating ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Rendering...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 group-hover:space-x-3 transition-all">
                <Send className="w-4 h-4" />
                <span>Generate Video</span>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 bg-dark-950 flex flex-col relative">
        {/* Top toolbar */}
        <div className="h-14 border-b border-dark-700/50 flex items-center justify-between px-4 bg-dark-900">
          <div className="flex items-center space-x-2 text-sm text-dark-400">
            <span className="bg-dark-800 px-2 py-1 rounded text-dark-300">1280x720</span>
            <span className="bg-dark-800 px-2 py-1 rounded text-dark-300">30fps</span>
          </div>
          {currentVideo && (
            <button 
              onClick={() => {
                try {
                  // Get the video URL - handle both relative and absolute URLs
                  let url = currentVideo.videoUrl;
                  if (!url.startsWith('http')) {
                    url = url.startsWith('/') ? `http://localhost:5000${url}` : `http://localhost:5000/${url}`;
                  }
                  
                  console.log('Downloading video from:', url);
                  
                  // Create a temporary link element to trigger download
                  const link = document.createElement('a');
                  link.href = url;
                  link.setAttribute('download', 'animora-video.mp4');
                  link.setAttribute('target', '_blank');
                  link.setAttribute('rel', 'noopener noreferrer');
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  
                  toast.success('Download started!');
                } catch (error) {
                  console.error('Download error:', error);
                  toast.error('Failed to download video');
                }
              }}
              className="flex items-center space-x-2 text-primary-400 hover:text-primary-300 bg-primary-500/10 hover:bg-primary-500/20 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              <span>Export HD</span>
            </button>
          )}
        </div>

        {/* Video Preview */}
        <div className="flex-1 flex items-center justify-center p-8 overflow-hidden relative">
          <div className="w-full max-w-4xl aspect-video glass-panel overflow-hidden relative flex items-center justify-center bg-black shadow-2xl">
            {videoStatus === 'processing' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                <div className="w-24 h-24 mb-8 relative">
                  <div className="absolute inset-0 border-4 border-dark-700 rounded-full"></div>
                  <motion.div 
                    className="absolute inset-0 border-4 border-primary-500 rounded-full border-t-transparent border-r-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-primary-500 font-bold">{Math.round(progress)}%</span>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Generating AI Video</h3>
                <p className="text-dark-400 text-center max-w-md">
                  Our animation engine is synthesizing frames, adding effects, and rendering your video. This may take several minutes.
                </p>
              </div>
            ) : videoStatus === 'completed' && currentVideo ? (
              <video 
                ref={videoRef}
                src={
                  currentVideo.videoUrl && currentVideo.videoUrl.startsWith('http') 
                    ? currentVideo.videoUrl 
                    : currentVideo.videoUrl
                      ? `http://localhost:5000${currentVideo.videoUrl.startsWith('/') ? currentVideo.videoUrl : '/' + currentVideo.videoUrl}`
                      : ''
                }
                className="w-full h-full object-contain"
                onEnded={() => setIsPlaying(false)}
                onError={(e) => {
                  console.error('Video player error:', e);
                  toast.error('Error loading video. URL: ' + e.target.src);
                }}
                controls={false}
              />
            ) : videoStatus === 'failed' ? (
              <div className="text-center flex flex-col items-center justify-center h-full">
                <RotateCcw className="w-12 h-12 mx-auto mb-4 opacity-50 text-red-400" />
                <p className="text-red-400 font-semibold mb-2">Generation Failed</p>
                <p className="text-dark-400 text-sm mb-4">Please check the console for error details and try again.</p>
                <button
                  onClick={() => {
                    setVideoStatus(null);
                    setProgress(0);
                    setCurrentVideo(null);
                  }}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <div className="text-center text-dark-500">
                <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p className="text-lg">Preview Canvas</p>
                <p className="text-sm mt-1">Enter a prompt and hit Generate to see the magic.</p>
              </div>
            )}
          </div>
        </div>

        {/* Timeline Panel */}
        <div className="h-48 border-t border-dark-700/50 bg-dark-900 p-4 shrink-0">
          <div className="flex items-center space-x-4 mb-4">
            <button 
              onClick={togglePlay}
              disabled={!currentVideo}
              className="w-10 h-10 rounded-full bg-white text-dark-900 flex items-center justify-center disabled:opacity-30 disabled:bg-dark-700 disabled:text-dark-500 hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
            </button>
            <div className="flex-1 h-2 bg-dark-800 rounded-full relative overflow-hidden">
              <div className="absolute top-0 left-0 bottom-0 bg-primary-500/50 w-full transform -translate-x-full"></div>
            </div>
          </div>
          
          <div className="bg-dark-800 rounded-lg p-3 h-24 flex items-center justify-center text-dark-500 text-sm border border-dark-700 border-dashed">
            Timeline tracks will appear here after generation
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoEditor;
