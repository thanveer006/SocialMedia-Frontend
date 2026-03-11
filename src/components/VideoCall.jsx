import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../SocketContext';
import { useSelector } from 'react-redux';

function VideoCall({ recipient, onClose, isIncoming = false, incomingOffer = null }) {
  const socket = useSocket();
  const { user: currentUser } = useSelector((state) => state.auth);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [callStatus, setCallStatus] = useState(isIncoming ? 'incoming' : 'calling');
  
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const peerConnection = useRef();

  const servers = {
    iceServers: [
      {
        urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
      },
    ],
  };

  useEffect(() => {
    const initCall = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setLocalStream(stream);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        if (!isIncoming) {
          startCall(stream);
        }
      } catch (err) {
        console.error('Failed to get media devices:', err);
        alert('Camera/Microphone access denied or not found');
        onClose();
      }
    };

    initCall();

    socket.on('incoming-call', handleIncomingCall);
    socket.on('call-answered', handleCallAnswered);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('call-ended', handleCallEnded);

    return () => {
      if (localStream) localStream.getTracks().forEach(track => track.stop());
      if (peerConnection.current) peerConnection.current.close();
      socket.off('incoming-call');
      socket.off('call-answered');
      socket.off('ice-candidate');
      socket.off('call-ended');
    };
  }, []);

  const createPeerConnection = (stream) => {
    const pc = new RTCPeerConnection(servers);
    
    stream.getTracks().forEach(track => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', { to: recipient._id, candidate: event.candidate });
      }
    };

    peerConnection.current = pc;
    return pc;
  };

  const startCall = async (stream) => {
    const pc = createPeerConnection(stream);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    // Send the offer to the recipient with current user as 'from'
    socket.emit('call-user', { to: recipient._id, offer, from: currentUser._id });
  };

  const handleIncomingCall = () => {
    // If we're already in a call, we might ignore or show busy
  };

  const acceptCall = async () => {
    setCallStatus('ongoing');
    const pc = createPeerConnection(localStream);
    await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('answer-call', { to: recipient._id, answer });
  };

  const handleCallAnswered = async ({ answer }) => {
    setCallStatus('ongoing');
    await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
  };

  const handleIceCandidate = async ({ candidate }) => {
    try {
      if (peerConnection.current) {
        await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (e) {
      console.error('Error adding received ice candidate', e);
    }
  };

  const handleCallEnded = () => {
    setCallStatus('ended');
    setTimeout(onClose, 2000);
  };

  const endCall = () => {
    socket.emit('end-call', { to: recipient._id });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black z-[200] flex flex-col items-center justify-center p-4 backdrop-blur-md bg-opacity-90">
      <div className="max-w-4xl w-full aspect-video bg-slate-900 rounded-3xl overflow-hidden relative shadow-2xl border border-slate-800">
        
        {/* Remote Video */}
        <video 
          ref={remoteVideoRef} 
          autoPlay 
          playsInline 
          className="w-full h-full object-cover"
        />

        {/* Local Video Preview */}
        <div className="absolute bottom-6 right-6 w-1/4 aspect-video bg-black rounded-2xl overflow-hidden border-2 border-white/20 shadow-xl overflow-hidden">
          <video 
            ref={localVideoRef} 
            autoPlay 
            muted 
            playsInline 
            className="w-full h-full object-cover -scale-x-100"
          />
        </div>

        {/* Call Info Overlay */}
        <div className="absolute top-8 left-8 flex items-center gap-4">
          <img src={recipient.profilePicture} className="w-16 h-16 rounded-full border-2 border-white/30 shadow-lg" />
          <div>
            <h2 className="text-white text-xl font-bold drop-shadow-md">{recipient.username}</h2>
            <p className="text-white/70 text-sm capitalize">{callStatus}...</p>
          </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-6">
          {callStatus === 'incoming' ? (
            <button 
              onClick={acceptCall}
              className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white hover:bg-green-600 transition shadow-lg animate-bounce"
            >
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 15.5c-1.2 0-2.4-.2-3.6-.6-.3-.1-.7 0-1 .2l-2.2 2.2c-2.8-1.4-5.1-3.8-6.6-6.6l2.2-2.2c.3-.3.4-.7.2-1-.3-1.1-.5-2.3-.5-3.5 0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1 0 9.4 7.6 17 17 17 .6 0 1-.4 1-1v-3.5c0-.6-.4-1-1-1z" />
              </svg>
            </button>
          ) : null}
          
          <button 
            onClick={endCall}
            className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition shadow-lg"
          >
            <svg className="w-8 h-8 rotate-[135deg]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 15.5c-1.2 0-2.4-.2-3.6-.6-.3-.1-.7 0-1 .2l-2.2 2.2c-2.8-1.4-5.1-3.8-6.6-6.6l2.2-2.2c.3-.3.4-.7.2-1-.3-1.1-.5-2.3-.5-3.5 0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1 0 9.4 7.6 17 17 17 .6 0 1-.4 1-1v-3.5c0-.6-.4-1-1-1z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

export default VideoCall;
