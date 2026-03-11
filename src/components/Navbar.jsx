import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { useSocket } from '../SocketContext';
import { useTheme } from '../ThemeContext';
import { setNotificationCount } from '../Redux/Slices/notificationSlice';
import { setMessageCount, resetMessageCount } from '../Redux/Slices/messageSlice';
import { logout } from '../Redux/Slices/authSlice';

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { isDarkMode, toggleTheme } = useTheme();
  const { user, token } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const { unreadCount: messageUnreadCount } = useSelector((state) => state.messages);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    fetchUnreadCount();
    fetchUnreadMessages();
  }, [token]);

  useEffect(() => {
    if (location.pathname === '/messages') {
      dispatch(resetMessageCount());
    }
  }, [location.pathname]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    const timer = setTimeout(() => handleSearch(), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async () => {
    if (searchQuery.trim().length < 2) return;

    setSearching(true);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/users/search?q=${searchQuery}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSearchResults(response.data);
      setShowResults(true);
    } catch (err) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleUserClick = (username) => {
    setSearchQuery('');
    setSearchResults([]);
    setShowResults(false);
    navigate(`/profile/${username}`);
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const unread = response.data.filter(n => !n.isRead).length;
      dispatch(setNotificationCount(unread));
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchUnreadMessages = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const totalUnread = response.data.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
      dispatch(setMessageCount(totalUnread));
    } catch (error) {
      console.error('Error fetching unread messages:', error);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem('token');
    localStorage.removeItem('persist:root');
    window.location.href = '/login';
  };

  const handleMessagesClick = () => {
    dispatch(resetMessageCount());
    navigate('/messages');
  };

  return (
    <div className="fixed top-0 left-0 right-0 h-14 bg-white dark:bg-slate-900 border-b border-gray-300 dark:border-slate-800 z-50 transition-colors duration-300">
      <div className="max-w-6xl mx-auto h-full px-4 flex items-center justify-between">
        <div 
          onClick={() => navigate('/home')}
          className="cursor-pointer flex items-center"
        >
          <h1 className="text-2xl font-semibold text-black dark:text-white">
            CatchFeed
          </h1>
        </div>

        <div ref={searchRef} className="hidden md:flex flex-1 max-w-md mx-8 relative">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
              placeholder="Search"
              className="w-full px-4 py-1.5 pl-10 bg-gray-50 dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-gray-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-slate-900 transition text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400"
            />
            <svg
              className="absolute left-3 top-2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {searching && (
              <div className="absolute right-3 top-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
              </div>
            )}
          </div>

          {showResults && searchResults.length > 0 && (
            <div className="absolute top-full mt-1 w-full bg-white dark:bg-slate-900 rounded-md shadow-lg border border-gray-200 dark:border-slate-800 max-h-96 overflow-y-auto z-50">
              {searchResults.map((u) => (
                <div
                  key={u._id}
                  onClick={() => handleUserClick(u.username)}
                  className="flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer transition"
                >
                  <img
                    src={u.profilePicture}
                    alt={u.username}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100 truncate text-sm">
                      {u.username}
                    </p>
                    <p className="text-gray-500 dark:text-gray-400 text-xs truncate">{u.fullName || ''}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showResults && searchQuery.length >= 2 && searchResults.length === 0 && !searching && (
            <div className="absolute top-full mt-1 w-full bg-white dark:bg-slate-900 rounded-md shadow-lg border border-gray-200 dark:border-slate-800 p-4 z-50 text-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">No users found</p>
            </div>
          )}
        </div>

        <nav className="flex items-center gap-4">
          {user?.isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Admin Dashboard"
            >
              <svg className="w-5 h-5 font-bold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </button>
          )}
          <button
            onClick={toggleTheme}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4-9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M16.95 17.657l.707.707M7.05 7.05l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
          <button
            onClick={() => navigate('/home')}
            className="p-2"
            title="Home"
          >
            {location.pathname === '/home' ? (
              <svg className="w-6 h-6 text-black dark:text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
            ) : (
              <svg className="w-6 h-6 text-black dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            )}
          </button>

          <button
            onClick={handleMessagesClick}
            className="p-2 relative"
            title="Messages"
          >
            {location.pathname === '/messages' ? (
              <svg className="w-6 h-6 text-black dark:text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.003 2.001a9.93 9.93 0 00-6.511 2.365L1.521 9.314a1 1 0 000 1.372l3.971 4.948a9.93 9.93 0 006.511 2.365c5.523 0 10-4.477 10-10s-4.477-10-10-10zM12 16a4 4 0 110-8 4 4 0 010 8z"/>
              </svg>
            ) : (
              <svg className="w-6 h-6 text-black dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            )}
            {messageUnreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-blue-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {messageUnreadCount > 9 ? '9+' : messageUnreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => navigate('/notifications')}
            className="p-2 relative"
            title="Notifications"
          >
            {location.pathname === '/notifications' ? (
              <svg className="w-6 h-6 text-black dark:text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.075 1.987a5.852 5.852 0 00-3.18 1.397 5.853 5.853 0 00-1.383 3.178c0 1.61.59 3.09 1.56 4.23L1.5 21v1.5h6.51l12.72-12.71c1.13.97 2.62 1.56 4.23 1.56a5.853 5.853 0 003.178-1.383 5.852 5.852 0 001.397-3.18c0-1.61-.59-3.09-1.56-4.23L19.305 3.547a5.853 5.853 0 00-4.23-1.56z"/>
              </svg>
            ) : (
              <svg className="w-6 h-6 text-black dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            )}
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-red-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => navigate(`/profile/${user.username}`)}
            className="p-1"
            title="Profile"
          >
            <img
              src={user.profilePicture}
              alt={user.username}
              className={`w-6 h-6 rounded-full object-cover ${
                location.pathname.startsWith('/profile/') ? 'ring-2 ring-black' : ''
              }`}
            />
          </button>
        </nav>
      </div>
    </div>
  );
}

export default Navbar;
