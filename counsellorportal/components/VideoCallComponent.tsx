import React, { useState } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Share2, Users } from 'lucide-react';
import Card from './Card';

interface VideoCallComponentProps {
  studentName: string;
  sessionId: string;
}

const VideoCallComponent: React.FC<VideoCallComponentProps> = ({ studentName, sessionId }) => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);

  const handleStartCall = () => {
    setIsCallActive(true);
  };

  const handleEndCall = () => {
    setIsCallActive(false);
  };

  if (!isCallActive) {
    return (
      <Card className="text-center">
        <div className="space-y-4">
          <div className="w-24 h-24 mx-auto bg-blue-100 rounded-full flex items-center justify-center">
            <Video className="w-12 h-12 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">Video Session with {studentName}</h3>
            <p className="text-sm text-gray-500 mt-1">Session ID: {sessionId}</p>
          </div>
          <button
            onClick={handleStartCall}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Start Video Call
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Active Session with {studentName}</h3>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Users className="w-4 h-4" />
          <span>2 participants</span>
        </div>
      </div>

      {/* Video Display Area */}
      <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-center">
            <Video className="w-16 h-16 mx-auto mb-2 opacity-50" />
            <p className="text-sm opacity-75">Video call simulation</p>
            <p className="text-xs opacity-50 mt-1">In production: Integrate Jitsi, Zoom SDK, or WebRTC</p>
          </div>
        </div>
        
        {/* Student Video (Picture-in-Picture) */}
        <div className="absolute bottom-4 right-4 w-32 h-24 bg-gray-800 rounded-lg border-2 border-white">
          <div className="flex items-center justify-center h-full">
            <span className="text-white text-xs">{studentName}</span>
          </div>
        </div>

        {/* Counselor Video */}
        <div className="absolute bottom-4 left-4 w-32 h-24 bg-gray-700 rounded-lg border-2 border-white">
          <div className="flex items-center justify-center h-full">
            <span className="text-white text-xs">Dr. Smith</span>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="flex items-center justify-center space-x-4">
        <button
          onClick={() => setIsVideoOn(!isVideoOn)}
          className={`p-3 rounded-full transition-colors ${
            isVideoOn ? 'bg-gray-200 text-gray-700' : 'bg-red-500 text-white'
          }`}
        >
          {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>
        
        <button
          onClick={() => setIsAudioOn(!isAudioOn)}
          className={`p-3 rounded-full transition-colors ${
            isAudioOn ? 'bg-gray-200 text-gray-700' : 'bg-red-500 text-white'
          }`}
        >
          {isAudioOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>
        
        <button className="p-3 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors">
          <Share2 className="w-5 h-5" />
        </button>
        
        <button
          onClick={handleEndCall}
          className="p-3 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>

      {/* Session Info */}
      <div className="flex justify-between items-center text-sm text-gray-500 pt-2 border-t">
        <span>Session duration: 23:45</span>
        <span>Session ID: {sessionId}</span>
      </div>
    </Card>
  );
};

export default VideoCallComponent;