import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { resetMessageCount } from '../Redux/Slices/messageSlice';
import { useSocket } from '../SocketContext';
import { useCall } from '../CallContext';

function Messages() {
  const { token, user: currentUser } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { initiateCall } = useCall();

  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [filterType, setFilterType] = useState('all'); // all, mutual, one-way, stranger

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const activeChatRef = useRef(null);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  useEffect(() => {
    const searchUsers = async () => {
      if (searchQuery.trim().length < 2) {
        setSearchResults([]);
        return;
      }
      setLoadingSearch(true);
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/users/search?q=${searchQuery}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Filter out users already in conversations
        const newUsers = response.data.filter(u => 
          !conversations.some(c => c.user._id === u._id) && u._id !== currentUser._id
        );
        setSearchResults(newUsers);
      } catch (error) {
        console.error('Error searching users:', error);
      } finally {
        setLoadingSearch(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, conversations]);

  useEffect(() => {
    fetchConversations();
    dispatch(resetMessageCount());

    if (socket) {
      socket.on('receive-message', (message) => {
        const messageSenderId = message.senderId._id || message.senderId.id;
        
        setMessages(prev => {
          const exists = prev.some(m => m._id === message._id);
          if (exists) return prev;
          return [...prev, message];
        });

        // If we are currently chatting with this person, mark it as read immediately
        if (activeChatRef.current && activeChatRef.current._id === messageSenderId) {
          markAsRead(messageSenderId);
        }

        fetchConversations();
      });
    }

    if (location.state?.selectedUser) {
      setActiveChat(location.state.selectedUser);
    }

    return () => {
      if (socket) {
        socket.off('receive-message');
      }
    };
  }, [socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat._id);
      dispatch(resetMessageCount());

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [activeChat]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setLoading(false);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/messages/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data);

      await markAsRead(userId);

      fetchConversations();
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim() || !activeChat || sending) return;

    const messageToSend = newMessage.trim();
    setSending(true);

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/messages`,
        {
          receiverId: activeChat._id,
          content: messageToSend
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const sentMessage = response.data;
      setMessages(prev => [...prev, sentMessage]);
      setNewMessage('');

      if (socket) {
        socket.emit('send-message', {
          ...sentMessage,
          receiverId: activeChat._id
        });
      }

      fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  };

  const markAsRead = async (userId) => {
    try {
      await axios.put(
        `${import.meta.env.VITE_API_BASE_URL}/api/messages/read/${userId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInSeconds = Math.floor((now - messageTime) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return messageTime.toLocaleDateString();
  };

  return (
    <div className="h-screen bg-white dark:bg-slate-950 flex flex-col overflow-hidden transition-colors duration-300">
      <Navbar />

      <div className="flex-1 flex overflow-hidden mt-14">
        {/* Sidebar */}
        <div className="w-96 bg-white dark:bg-slate-900 border-r border-gray-300 dark:border-slate-800 flex flex-col overflow-hidden transition-colors">
          <div className="p-4 border-b border-gray-300 dark:border-slate-800 flex-shrink-0">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Messages</h1>
            
            {/* Search Input */}
            <div className="relative mb-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full px-4 py-2 pl-10 bg-gray-100 dark:bg-slate-800 border-none rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 transition dark:text-gray-100"
              />
              <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {['all', 'mutual', 'one-way', 'stranger'].map(type => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-all whitespace-nowrap ${
                    filterType === type 
                      ? 'bg-blue-500 text-white shadow-md' 
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-400"></div>
              </div>
            ) : searchQuery.trim() !== '' ? (
              <div className="flex flex-col">
                {/* Conversations Section */}
                {conversations.filter(conv => {
                  return conv.user.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (conv.user.fullName && conv.user.fullName.toLowerCase().includes(searchQuery.toLowerCase()));
                }).length > 0 && (
                  <div className="px-4 py-2 bg-gray-50 dark:bg-slate-800/50 text-[10px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Recent
                  </div>
                )}
                
                {conversations
                  .filter(conv => {
                    const matchesSearch = conv.user.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                        (conv.user.fullName && conv.user.fullName.toLowerCase().includes(searchQuery.toLowerCase()));
                    const matchesFilter = filterType === 'all' || conv.relationship === filterType;
                    return matchesSearch && matchesFilter;
                  })
                  .map(conv => (
                    <div
                      key={conv.user._id}
                      onClick={() => { setActiveChat(conv.user); setSearchQuery(''); }}
                      className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/50 transition border-b border-gray-100 dark:border-slate-800 ${
                        activeChat?._id === conv.user._id ? 'bg-blue-50 dark:bg-blue-900/10 border-l-4 border-l-blue-500' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <img
                            src={conv.user.profilePicture}
                            alt={conv.user.username}
                            className="w-14 h-14 rounded-full object-cover ring-2 ring-gray-100 dark:ring-slate-800"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 truncate">
                            {conv.user.fullName || conv.user.username}
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{conv.lastMessage}</p>
                        </div>
                      </div>
                    </div>
                  ))
                }

                {/* New People Section */}
                {loadingSearch ? (
                  <div className="flex justify-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                  </div>
                ) : searchResults.length > 0 ? (
                  <>
                    <div className="px-4 py-2 bg-gray-50 dark:bg-slate-800/50 text-[10px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                      New People
                    </div>
                    {searchResults.map(user => (
                      <div
                        key={user._id}
                        onClick={() => { setActiveChat(user); setSearchQuery(''); setSearchResults([]); }}
                        className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/50 transition border-b border-gray-100 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={user.profilePicture}
                            alt={user.username}
                            className="w-14 h-14 rounded-full object-cover"
                          />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 truncate">
                              {user.fullName || user.username}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-slate-400">@{user.username}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                ) : null}
              </div>
            ) : conversations.length === 0 ? (
                <div className="text-center py-12 px-6">
                  <p className="text-gray-400 dark:text-slate-500 text-sm">No conversations yet</p>
                </div>
              ) : (
                conversations
                  .filter(conv => {
                    const matchesFilter = filterType === 'all' || conv.relationship === filterType;
                    return matchesFilter;
                  })
                  .map(conv => (
                    <div
                      key={conv.user._id}
                      onClick={() => setActiveChat(conv.user)}
                      className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/50 transition border-b border-gray-100 dark:border-slate-800 ${
                        activeChat?._id === conv.user._id ? 'bg-blue-50 dark:bg-blue-900/10 border-l-4 border-l-blue-500' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative flex-shrink-0">
                          <img
                            src={conv.user.profilePicture}
                            alt={conv.user.username}
                            className="w-14 h-14 rounded-full object-cover ring-2 ring-gray-100 dark:ring-slate-800"
                          />
                          {conv.unreadCount > 0 && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center">
                              <span className="text-white text-[10px] font-bold">
                                {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                            <h3 className={`font-bold truncate text-sm ${conv.unreadCount > 0 ? 'text-gray-900 dark:text-white' : 'text-gray-800 dark:text-gray-200'}`}>
                              {conv.user.fullName || conv.user.username}
                            </h3>
                            <span className="text-[10px] text-gray-400 dark:text-slate-500 whitespace-nowrap ml-2">
                              {formatTime(conv.lastMessageTime)}
                            </span>
                          </div>
                          <p className={`text-xs truncate ${conv.unreadCount > 0 ? 'text-gray-900 dark:text-gray-100 font-semibold' : 'text-gray-500 dark:text-slate-400'}`}>
                            {conv.lastMessage}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
              )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-950 overflow-hidden transition-colors">
          {!activeChat ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <h3 className="text-xl font-semibold text-gray-700 dark:text-slate-400 mb-2">Select a conversation</h3>
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 flex-shrink-0 flex items-center gap-4 transition-colors">
                <img
                  src={activeChat.profilePicture}
                  alt={activeChat.username}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-100 dark:ring-slate-800 cursor-pointer"
                  onClick={() => navigate(`/profile/${activeChat.username}`)}
                />
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => navigate(`/profile/${activeChat.username}`)}
                >
                  <h2 className="font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-500 transition">
                    {activeChat.fullName || activeChat.username}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">@{activeChat.username}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => initiateCall(activeChat)}
                    className="p-2.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-all"
                    title="Video Call"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-slate-950 custom-scrollbar transition-colors">
                {messages.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 dark:text-slate-500 font-medium">No messages yet. Say hi! 👋</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message, index) => {
                      const isSender = (message.senderId._id || message.senderId.id) === (currentUser._id || currentUser.id);
                      return (
                        <div
                          key={message._id || index}
                          className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-md px-4 py-2 rounded-2xl shadow-sm ${
                              isSender
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-gray-100'
                            }`}
                          >
                            <p className="break-words text-sm leading-relaxed">{message.content}</p>
                            <p
                              className={`text-[10px] mt-1 text-right ${
                                isSender ? 'text-blue-100' : 'text-gray-500 dark:text-slate-400'
                              }`}
                            >
                              {formatTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-300 dark:border-slate-800 bg-white dark:bg-slate-900 flex-shrink-0 transition-colors">
                <form onSubmit={handleSendMessage} className="flex gap-3">
                  <input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-5 py-2.5 bg-gray-100 dark:bg-slate-800 border-none rounded-xl focus:ring-2 focus:ring-blue-500 text-sm dark:text-gray-100 transition-all"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !newMessage.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition transform active:scale-95 shadow-lg shadow-blue-500/20"
                  >
                    {sending ? '...' : 'Send'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Messages;
