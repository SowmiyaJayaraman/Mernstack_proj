import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';
import { motion } from 'framer-motion';
import { Play, Download, Clock, Video as VideoIcon, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const { data } = await API.get('/api/video/history');
      setVideos(data.videos || data);
      setError(null);
    } catch (error) {
      console.error('Fetch error:', error);
      setError(error.response?.data?.message || error.message || 'Failed to load video history');
      toast.error('Failed to load video history');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id, fileName) => {
    try {
      toast.loading('Starting download...', { id: 'download' });
      
      const video = videos.find(v => v._id === id);
      if (!video || !video.videoUrl) throw new Error('Video URL not found');

      // If it's a cloud URL (Replicate), try direct browser download first
      if (video.videoUrl.startsWith('http')) {
        const link = document.createElement('a');
        link.href = video.videoUrl;
        link.setAttribute('download', `${fileName || 'generated-video'}.mp4`);
        link.setAttribute('target', '_blank'); // Open in new tab if direct download isn't allowed
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.success('Opening download link...', { id: 'download' });
        return;
      }

      // If it's a local URL, use the proxy route
      const response = await API.get(`/api/video/download/${id}`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${fileName || 'generated-video'}.mp4`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download complete', { id: 'download' });
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Download failed', { id: 'download' });
    }
  };

  const handleDelete = async (id) => {
    try {
      const confirmed = window.confirm('Are you sure you want to delete this video?');
      if (!confirmed) return;

      toast.loading('Deleting video...', { id: 'delete' });

      await API.delete(`/api/video/${id}`);

      // Remove video from list
      setVideos(videos.filter(v => v._id !== id));
      toast.success('Video deleted successfully', { id: 'delete' });
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(error.response?.data?.message || 'Failed to delete video', { id: 'delete' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="glass-panel p-8 text-center border border-red-500/50 bg-red-500/10">
          <h2 className="text-xl font-bold text-red-400 mb-2">Error Loading Dashboard</h2>
          <p className="text-red-300 mb-4">{error}</p>
          <p className="text-sm text-dark-400">Please make sure you are logged in.</p>
          <Link to="/login" className="text-primary-500 hover:text-primary-400 mt-4 inline-block">
            Go to Login →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Your Generations</h1>
          <p className="text-dark-400">Manage and download your AI generated videos.</p>
        </div>
        <Link 
          to="/editor" 
          className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20 flex items-center space-x-2"
        >
          <VideoIcon className="w-5 h-5" />
          <span>New Video</span>
        </Link>
      </div>

      {videos.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-dark-800 border border-dark-700 mb-6">
            <VideoIcon className="w-10 h-10 text-dark-500" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No videos yet</h3>
          <p className="text-dark-400 mb-6 max-w-md mx-auto">
            You haven't generated any videos. Start by typing a prompt to create your first AI animation.
          </p>
          <Link 
            to="/editor"
            className="text-primary-500 font-medium hover:text-primary-400"
          >
            Create your first video &rarr;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video, index) => (
            <motion.div 
              key={video._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-panel overflow-hidden group"
            >
              <div className="aspect-video bg-dark-900 relative overflow-hidden">
                {video.status === 'completed' && video.videoUrl ? (
                  <>
                    <video 
                      src={video.videoUrl.startsWith('http') ? video.videoUrl : `http://localhost:5000${video.videoUrl}`}
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-primary-500 transition-colors">
                        <Play className="w-5 h-5 text-white ml-1" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-dark-500">
                    {video.status === 'processing' ? (
                      <>
                        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                        <span className="text-sm">Rendering...</span>
                      </>
                    ) : (
                      <>
                        <VideoIcon className="w-8 h-8 mb-2 opacity-50" />
                        <span className="text-sm text-red-400">Failed</span>
                      </>
                    )}
                  </div>
                )}
                
                <div className="absolute top-3 right-3">
                  <span className={`text-xs font-medium px-2 py-1 rounded-md backdrop-blur-md border ${
                    video.status === 'completed' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 
                    video.status === 'processing' ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' :
                    'bg-red-500/20 text-red-300 border-red-500/30'
                  }`}>
                    {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                  </span>
                </div>
              </div>
              
              <div className="p-5">
                <p className="text-white font-medium line-clamp-2 mb-4 text-sm" title={video.prompt}>
                  "{video.prompt}"
                </p>
                <div className="flex flex-col space-y-3">
                  <div className="flex items-center justify-between text-dark-400 text-xs">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(video.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {video.status === 'completed' && (
                      <button 
                        onClick={() => handleDownload(video._id, video.prompt.substring(0, 20).replace(/[^a-z0-9]/gi, '_').toLowerCase())}
                        className="flex-1 text-primary-400 hover:text-primary-300 flex items-center justify-center space-x-1 font-medium bg-primary-500/10 px-2 py-1.5 rounded hover:bg-primary-500/20 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(video._id)}
                      className="flex-1 text-red-400 hover:text-red-300 flex items-center justify-center space-x-1 font-medium bg-red-500/10 px-2 py-1.5 rounded hover:bg-red-500/20 transition-colors"
                      title="Delete this video"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
