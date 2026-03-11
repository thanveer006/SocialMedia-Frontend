import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import Register from './pages/Register';
import Login from './pages/Login';
import Home from './pages/Home';
import Profile from './pages/Profile';
import PostDetail from './pages/PostDetail';
import Notifications from './pages/Notifications';
import FollowRequests from './pages/FollowRequests';
import Messages from './pages/Messages';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/home" /> : <Navigate to="/login" />}
        />

        <Route 
          path="/login" 
          element={isAuthenticated ? <Navigate to="/home" /> : <Login />} 
        />
        <Route 
          path="/register" 
          element={isAuthenticated ? <Navigate to="/home" /> : <Register />} 
        />

        <Route
          path="/home"
          element={isAuthenticated ? <Home /> : <Navigate to="/login" />}
        />

        <Route 
          path="/profile/:username" 
          element={isAuthenticated ? <Profile /> : <Navigate to="/login" />} 
        />

        <Route 
          path="/post/:postId" 
          element={isAuthenticated ? <PostDetail /> : <Navigate to="/login" />} 
        />

        <Route 
          path="/notifications" 
          element={isAuthenticated ? <Notifications /> : <Navigate to="/login" />} 
        />

        <Route 
          path="/follow-requests" 
          element={isAuthenticated ? <FollowRequests /> : <Navigate to="/login" />} 
        />

        <Route 
          path="/messages" 
          element={isAuthenticated ? <Messages /> : <Navigate to="/login" />} 
        />

        <Route 
          path="/admin" 
          element={isAuthenticated && user?.isAdmin ? <AdminDashboard /> : <Navigate to="/" />} 
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
