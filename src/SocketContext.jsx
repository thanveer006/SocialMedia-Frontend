import { createContext, useContext, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import { incrementNotificationCount } from './Redux/Slices/notificationSlice';
import { incrementMessageCount } from './Redux/Slices/messageSlice';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user, token } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const socketRef = useRef(null);

  useEffect(() => {
    if (token && user) {
      socketRef.current = io(import.meta.env.VITE_API_BASE_URL);

      socketRef.current.emit('register', user._id || user.id);

      socketRef.current.on('receive-notification', (notif) => {
        dispatch(incrementNotificationCount());
      });

      socketRef.current.on('receive-message', (message) => {
        // If not on messages page, increment count
        if (window.location.pathname !== '/messages') {
          dispatch(incrementMessageCount());
        }
      });

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
        }
      };
    }
  }, [token, user]);

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  );
};
