import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import EditProfileModal from '../components/EditProfileModal';
import PostCard from '../components/PostCard';
import Navbar from '../components/Navbar';
import FollowModal from '../components/FollowModal';

function Profile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, token } = useSelector((state) => state.auth);

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');

  const [followStatus, setFollowStatus] = useState(null); 
  const [followLoading, setFollowLoading] = useState(false);

  const [showFollowModal, setShowFollowModal] = useState(null);

  const isOwnProfile = currentUser?.username === username;

  useEffect(() => {
    const loadData = async () => {
      setFollowStatus(null); 
      await fetchProfile();
      await fetchUserPosts();
    };
    loadData();
  }, [username]);

  useEffect(() => {
    if (profile && !isOwnProfile) {
      checkFollowStatus();
    }
  }, [profile]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/users/profile/${username}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProfile(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching profile:', error);
      setLoading(false);
    }
  };

  const fetchUserPosts = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/posts/user/${username}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPosts(response.data);
      setPostsLoading(false);
    } catch (error) {
      if (error.response?.status === 403) {
        setPostsError('This account is private');
      } else {
        setPostsError('Error loading posts');
      }
      setPostsLoading(false);
    }
  };

  const checkFollowStatus = async () => {
    if (isOwnProfile || !profile) return;
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_BASE_URL}/api/follow/check/${profile.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFollowStatus(response.data.status);
    } catch (error) {
      console.error('Error checking follow status:', error);
      setFollowStatus('not_following'); 
    }
  };

  const handleFollowToggle = async () => {
    if (followLoading || !profile || followStatus === null) return;
    setFollowLoading(true);

    const previousStatus = followStatus;

    try {
      if (followStatus === 'following') {
        setFollowStatus('not_following');
        setProfile((prev) => ({
          ...prev,
          followersCount: Math.max((prev.followersCount || 1) - 1, 0),
        }));

        await axios.delete(`${import.meta.env.VITE_API_BASE_URL}/api/follow/${profile.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else if (followStatus === 'pending') {
        setFollowStatus('not_following');

        await axios.delete(`${import.meta.env.VITE_API_BASE_URL}/api/follow/${profile.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        const response = await axios.post(
          `${import.meta.env.VITE_API_BASE_URL}/api/follow/${profile.id}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (response.data.status === 'pending') {
          setFollowStatus('pending');
        } else {
          setFollowStatus('following');
          setProfile((prev) => ({
            ...prev,
            followersCount: (prev.followersCount || 0) + 1,
          }));
        }
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      setFollowStatus(previousStatus);
      await fetchProfile();
    } finally {
      setFollowLoading(false);
    }
  };

  const handleMessageClick = () => {
    navigate('/messages', {
      state: {
        selectedUser: {
          _id: profile.id,
          username: profile.username,
          fullName: profile.fullName,
          profilePicture: profile.profilePicture,
        },
      },
    });
  };

  const handlePostDeleted = (postId) => {
    setPosts(posts.filter(post => post._id !== postId));
    setProfile(prev => ({
      ...prev,
      postsCount: Math.max((prev.postsCount || 1) - 1, 0)
    }));
  };

  useEffect(() => {
    if (!showFollowModal) {
      fetchProfile();
    }
  }, [showFollowModal]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-gray-600 dark:text-slate-400">Loading profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-gray-600 dark:text-slate-400">User not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 transition-colors duration-300">
      <Navbar />

      <div className="pt-14 pb-8 max-w-4xl mx-auto px-4 text-gray-900 dark:text-gray-100">
        <div className="mb-12">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-6">
            <img
              src={profile.profilePicture}
              alt={profile.username}
              className="w-28 h-28 md:w-36 md:h-36 rounded-full object-cover ring-4 ring-gray-100 dark:ring-slate-800 shadow-xl"
            />

            <div className="flex-1 w-full text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center gap-4 mb-5">
                <h1 className="text-2xl font-light">{profile.username}</h1>
                
                {isOwnProfile ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowEditModal(true)}
                      className="px-6 py-1.5 border border-gray-300 dark:border-slate-700 rounded text-sm font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition shadow-sm"
                    >
                      Edit Profile
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition">
                      <svg className="w-6 h-6 text-black" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    {followStatus === null ? (
                      <div className="px-6 py-1.5 bg-gray-200 rounded text-sm font-semibold">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                      </div>
                    ) : (
                      <button
                        onClick={handleFollowToggle}
                        disabled={followLoading}
                        className={`px-6 py-1.5 rounded text-sm font-semibold ${
                          followStatus === 'following'
                            ? 'bg-gray-200 text-black hover:bg-gray-300'
                            : followStatus === 'pending'
                            ? 'bg-gray-200 text-black'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        } disabled:opacity-50`}
                      >
                        {followLoading
                          ? 'Loading...'
                          : followStatus === 'pending'
                          ? 'Requested'
                          : followStatus === 'following'
                          ? 'Following'
                          : 'Follow'}
                      </button>
                    )}
                    <button
                      onClick={handleMessageClick}
                      className="px-6 py-1.5 border border-gray-300 dark:border-slate-700 rounded text-sm font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition shadow-sm"
                    >
                      Message
                    </button>
                    <button className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                      </svg>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-center md:justify-start gap-8 mb-4">
                <div>
                  <span className="font-semibold">{profile.postsCount}</span>
                  <span className="text-gray-500 dark:text-slate-400 ml-1">posts</span>
                </div>
                <div
                  onClick={() => setShowFollowModal('followers')}
                  className="cursor-pointer hover:opacity-70 transition"
                >
                  <span className="font-semibold">{profile.followersCount}</span>
                  <span className="text-gray-500 dark:text-slate-400 ml-1">followers</span>
                </div>
                <div
                  onClick={() => setShowFollowModal('following')}
                  className="cursor-pointer hover:opacity-70 transition"
                >
                  <span className="font-semibold">{profile.followingCount}</span>
                  <span className="text-gray-500 dark:text-slate-400 ml-1">following</span>
                </div>
              </div>

              <div>
                <p className="font-semibold text-sm mb-1">{profile.fullName || profile.username}</p>
                <p className="text-sm text-gray-700 dark:text-slate-300 whitespace-pre-line">{profile.bio || ''}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-300 dark:border-slate-800 pt-4">
          {postsLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400"></div>
            </div>
          ) : postsError ? (
            <div className="bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-800 p-12 text-center rounded-xl transition-colors duration-300">
              <p className="font-medium">{postsError}</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 border-2 border-gray-300 dark:border-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center transition-colors duration-300">
                <svg className="w-8 h-8 text-gray-400 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-2xl font-light text-gray-400 dark:text-slate-600">No Posts Yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {posts.map((post) => (
                <div
                  key={post._id}
                  onClick={() => navigate(`/post/${post._id}`)}
                  className="aspect-square bg-black cursor-pointer relative group"
                >
                  {post.image ? (
                    <img
                      src={post.image}
                      alt="Post"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="flex items-center gap-6 text-white">
                      <div className="flex items-center gap-1">
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 21.638h-.014C9.403 21.59 1.95 14.856 1.95 8.478c0-3.064 2.525-5.754 5.403-5.754 2.29 0 3.83 1.58 4.646 2.73.814-1.148 2.354-2.73 4.645-2.73 2.88 0 5.404 2.69 5.404 5.755 0 6.376-7.454 13.11-10.037 13.157H12z"/>
                        </svg>
                        <span className="font-semibold">{post.likes.length}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        <span className="font-semibold">{post.comments.length}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <EditProfileModal
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onUpdate={fetchProfile}
        />
      )}

      {showFollowModal && (
        <FollowModal
          userId={profile.id}
          type={showFollowModal}
          onClose={() => setShowFollowModal(null)}
        />
      )}
    </div>
  );
}

export default Profile;
