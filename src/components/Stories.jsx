import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';

function Stories() {
  const { token, user } = useSelector((state) => state.auth);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [storyImage, setStoryImage] = useState('');

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Group stories by user
      const grouped = response.data.reduce((acc, story) => {
        const userId = story.userId._id;
        if (!acc[userId]) {
          acc[userId] = {
            user: story.userId,
            stories: []
          };
        }
        acc[userId].stories.push(story);
        return acc;
      }, {});

      setStories(Object.values(grouped));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching stories:', error);
      setLoading(false);
    }
  };

  const handleCreateStory = async (e) => {
    e.preventDefault();
    if (!storyImage) return;

    setUploading(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/stories`, 
        { image: storyImage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStoryImage('');
      setShowUploadModal(false);
      fetchStories();
    } catch (error) {
      console.error('Error creating story:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleViewStory = (userStories) => {
    setSelectedStory(userStories);
    // Mark stories as viewed logic could go here
  };

  return (
    <div className="mb-6">
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide no-scrollbar">
        {/* Current User Add Story */}
        <div className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer" onClick={() => setShowUploadModal(true)}>
          <div className="relative">
            <img 
              src={user.profilePicture} 
              alt="My Story" 
              className="w-16 h-16 rounded-full object-cover border-2 border-gray-200 dark:border-slate-800 p-0.5"
            />
            <div className="absolute bottom-0 right-0 bg-blue-500 rounded-full border-2 border-white dark:border-slate-950 p-1">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
              </svg>
            </div>
          </div>
          <span className="text-xs text-gray-500 dark:text-slate-400">Your Story</span>
        </div>

        {/* Other Users' Stories */}
        {stories.map(({ user, stories }) => (
          <div 
            key={user._id} 
            className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer"
            onClick={() => handleViewStory({ user, stories })}
          >
            <div className="w-16 h-16 rounded-full p-0.5 border-2 border-green-500">
              <img 
                src={user.profilePicture} 
                alt={user.username} 
                className="w-full h-full rounded-full object-cover border-2 border-white dark:border-slate-950"
              />
            </div>
            <span className="text-xs text-gray-600 dark:text-slate-400 truncate w-16 text-center">
              {user.username}
            </span>
          </div>
        ))}
      </div>

      {/* Upload Modal (Simplified for now, expecting URL) */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl transition-colors duration-300">
            <h3 className="text-xl font-bold mb-4 dark:text-white">Add to Story</h3>
            <form onSubmit={handleCreateStory} className="space-y-4">
              <input 
                type="text" 
                placeholder="Image URL" 
                value={storyImage}
                onChange={(e) => setStoryImage(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-slate-800 border dark:border-slate-700 rounded-xl focus:outline-none dark:text-white"
              />
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowUploadModal(false)}
                  className="flex-1 py-2 bg-gray-100 dark:bg-slate-800 dark:text-gray-300 rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={uploading || !storyImage}
                  className="flex-1 py-2 bg-green-500 text-white rounded-xl font-medium disabled:opacity-50"
                >
                  {uploading ? 'Processing...' : 'Share'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Story View Modal (Very simple viewer) */}
      {selectedStory && (
        <div className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center p-4">
          <button 
            onClick={() => setSelectedStory(null)}
            className="absolute top-4 right-4 text-white hover:text-gray-300"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="max-w-md w-full h-[80vh] bg-slate-900 rounded-3xl overflow-hidden relative shadow-2xl">
            {/* User Info Overlay */}
            <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent flex items-center gap-3">
              <img src={selectedStory.user.profilePicture} className="w-10 h-10 rounded-full border-2 border-white shadow-lg" />
              <span className="text-white font-bold drop-shadow-md">{selectedStory.user.username}</span>
            </div>

            {/* Content (Current Story) */}
            <img 
              src={selectedStory.stories[0].image} 
              className="w-full h-full object-contain" 
            />

            {/* Viewers bar could go here for owner */}
          </div>
        </div>
      )}
    </div>
  );
}

export default Stories;
