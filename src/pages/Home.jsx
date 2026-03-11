import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import Navbar from '../components/Navbar';
import SuggestedUsers from '../components/SuggestedUsers';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import Stories from '../components/Stories';

function Home() {
  const { token } = useSelector((state) => state.auth);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/posts`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const cleanPosts = response.data.filter(p => p.userId !== null);

      setPosts(cleanPosts);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching posts:', error);
      setLoading(false);
    }
  };

  const handlePostDeleted = (postId) => {
    setPosts(posts.filter(post => post._id !== postId));
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
      <Navbar />

      <div className="pt-14 pb-8 max-w-2xl mx-auto px-4">
        <Stories />
        <CreatePost onPostCreated={fetchPosts} />
        
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400"></div>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-800 p-12 text-center mt-4 rounded-xl shadow-sm transition-colors duration-300">
            <svg className="w-24 h-24 mx-auto text-gray-300 dark:text-slate-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="text-lg font-semibold text-black dark:text-white mb-2">No posts yet</h3>
            <p className="text-gray-500 dark:text-slate-400 text-sm">Be the first to share something!</p>
          </div>
        ) : (
          <div className="mt-4">
            {posts.map(post => (
              <PostCard
                key={post._id}
                post={post}
                onDelete={handlePostDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Home;
