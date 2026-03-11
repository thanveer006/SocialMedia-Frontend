import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function PostCard({ post, onDelete, showFullComments = false }) {

  if (!post?.userId) return null;

  const { token, user: currentUser } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  const currentUserId = currentUser._id || currentUser.id;
  const [liked, setLiked] = useState(post.likes.some(like => 
    (typeof like === 'object' ? (like._id || like.id) : like) === currentUserId
  ));
  const [likesCount, setLikesCount] = useState(post.likes.length);
  const [commentPreview, setCommentPreview] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const isOwnPost = (post.userId?._id || post.userId?.id) === currentUserId;

  useEffect(() => {
    if (!showFullComments) {
      fetchCommentPreview();
    }
  }, []);

  const fetchCommentPreview = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/comments/${post._id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setCommentPreview(response.data.slice(0, 2));
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  const handleLike = async () => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/posts/${post._id}/like`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setLiked(!liked);
      setLikesCount(response.data.likesCount);
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(
        `${import.meta.env.VITE_API_BASE_URL}/api/posts/${post._id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setShowDeleteModal(false);
      onDelete(post._id);
    } catch (error) {
      console.error('Error deleting post:', error);
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const postTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now - postTime) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-800 mb-8 rounded-xl shadow-sm overflow-hidden transition-colors duration-300">
        <div className="px-4 py-3 flex items-center justify-between border-b border-gray-300 dark:border-slate-800">
          <div 
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate(`/profile/${post.userId?.username}`)}
          >
            <img
              src={post.userId?.profilePicture || "/default-avatar.png"}
              alt={post.userId?.username || "User"}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-100 dark:ring-slate-800"
            />
            <div>
              <h3 className="font-semibold text-sm text-black dark:text-gray-100">
                {post.userId?.username}
              </h3>
            </div>
          </div>

          {isOwnPost && (
            <button
              onClick={() => setShowDeleteModal(true)}
              className="text-black dark:text-gray-400 hover:text-red-500 transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
              </svg>
            </button>
          )}
        </div>

        {post.image && (
          <div className="w-full aspect-square bg-black">
            <img
              src={post.image}
              alt="Post"
              className="w-full h-full object-contain cursor-pointer"
              onClick={() => navigate(`/post/${post._id}`)}
            />
          </div>
        )}

        <div className="px-4 py-2">
          <div className="flex items-center gap-4 mb-2">
            <button
              onClick={handleLike}
              className="p-0 transition-transform active:scale-125"
            >
              {liked ? (
                <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 21.638h-.014C9.403 21.59 1.95 14.856 1.95 8.478c0-3.064 2.525-5.754 5.403-5.754 2.29 0 3.83 1.58 4.646 2.73.814-1.148 2.354-2.73 4.645-2.73 2.88 0 5.404 2.69 5.404 5.755 0 6.376-7.454 13.11-10.037 13.157H12z"/>
                </svg>
              ) : (
                <svg className="w-6 h-6 text-black dark:text-gray-300 hover:text-red-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              )}
            </button>

            <button
              onClick={() => navigate(`/post/${post._id}`)}
              className="p-0"
            >
              <svg className="w-6 h-6 text-black dark:text-gray-300 hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </button>

            <button className="p-0 ml-auto">
              <svg className="w-6 h-6 text-black dark:text-gray-300 hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </button>
          </div>

          <p className="font-semibold text-sm text-black dark:text-gray-100 mb-1">{likesCount} likes</p>

          <div className="mb-1">
            <span className="font-semibold text-sm text-black dark:text-gray-100 mr-2">{post.userId?.username}</span>
            <span className="text-sm text-black dark:text-gray-200">{post.content}</span>
          </div>

          {!showFullComments && commentPreview.length > 0 && (
            <div className="mb-1">
              {commentPreview.map(comment => (
                <p key={comment._id} className="text-sm mb-1">
                  <span className="font-semibold text-black dark:text-gray-100 mr-2">{comment.userId.username}</span>
                  <span className="text-black dark:text-gray-300">{comment.content}</span>
                </p>
              ))}
            </div>
          )}

          {post.comments.length > 2 && !showFullComments && (
            <button
              onClick={() => navigate(`/post/${post._id}`)}
              className="text-gray-500 text-sm mb-1"
            >
              View all {post.comments.length} comments
            </button>
          )}

          <p className="text-gray-500 text-xs uppercase mt-2">{formatTime(post.createdAt)}</p>
        </div>
      </div>

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full animate-scale-in border border-gray-200 dark:border-slate-800 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600 dark:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Delete Post?</h3>
              <p className="text-gray-600 dark:text-slate-400">This action cannot be undone. Your post will be permanently deleted.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 py-3 rounded-xl font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-medium transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PostCard;
