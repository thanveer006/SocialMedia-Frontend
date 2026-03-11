import { createContext, useContext, useState, useEffect } from 'react';
import { useSocket } from './SocketContext';
import VideoCall from './components/VideoCall';

const CallContext = createContext();

export const useCall = () => useContext(CallContext);

export const CallProvider = ({ children }) => {
  const socket = useSocket();
  const [call, setCall] = useState(null);

  useEffect(() => {
    if (socket) {
      socket.on('incoming-call', ({ from, offer }) => {
        setCall({ recipient: from, type: 'incoming', offer });
      });

      socket.on('call-ended', () => {
        setCall(null);
      });

      return () => {
        socket.off('incoming-call');
        socket.off('call-ended');
      };
    }
  }, [socket]);

  const initiateCall = (recipient) => {
    setCall({ recipient, type: 'outgoing', offer: null });
  };

  const closeCall = () => {
    setCall(null);
  };

  return (
    <CallContext.Provider value={{ initiateCall, closeCall, call }}>
      {children}
      {call && (
        <VideoCall 
          recipient={call.recipient} 
          onClose={closeCall} 
          isIncoming={call.type === 'incoming'}
          incomingOffer={call.offer}
        />
      )}
    </CallContext.Provider>
  );
};
