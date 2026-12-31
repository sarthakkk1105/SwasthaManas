import { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  addDoc,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { servers } from "../lib/webrtcConfig";
import { Mic, MicOff, PhoneOff, Video, VideoOff, LogIn } from "lucide-react";

interface VideoCallJoinProps {
  roomId?: string;
}

export default function VideoCallJoin({ roomId }: VideoCallJoinProps) {
  const { currentUser } = useAuth();
  const [callId, setCallId] = useState(roomId ?? "");
  const [inCall, setInCall] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const unsubsRef = useRef<Unsubscribe[]>([]);

  useEffect(() => {
    if (roomId) setCallId(roomId);
  }, [roomId]);

  const cleanup = () => {
    unsubsRef.current.forEach((unsub) => unsub());
    unsubsRef.current = [];
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    pcRef.current?.close();
    pcRef.current = null;
    setInCall(false);
    setMicMuted(false);
    setCamOff(false);
  };

  useEffect(() => {
    return () => cleanup();
  }, []);

  const joinCall = async () => {
    setError("");
    if (!currentUser) {
      setError("Please sign in to join a secure video call.");
      return;
    }

    const trimmedId = callId.trim();
    if (!trimmedId) {
      setError("Please enter a valid Call ID.");
      return;
    }

    setJoining(true);
    try {
      const callDoc = doc(db, "calls", trimmedId);
      const callSnap = await getDoc(callDoc);

      if (!callSnap.exists() || !callSnap.data()?.offer) {
        setError("Call room not found or not started yet.");
        return;
      }

      const pc = new RTCPeerConnection(servers);
      pcRef.current = pc;

      const localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = localStream;
      localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;

      const remoteStream = new MediaStream();
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
      };

      const offerCandidates = collection(callDoc, "offerCandidates");
      const answerCandidates = collection(callDoc, "answerCandidates");

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          addDoc(answerCandidates, event.candidate.toJSON()).catch(() => {});
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(callSnap.data().offer));
      const answerDesc = await pc.createAnswer();
      await pc.setLocalDescription(answerDesc);

      await updateDoc(callDoc, {
        answer: { type: answerDesc.type, sdp: answerDesc.sdp },
      });

      const unsubCandidates = onSnapshot(offerCandidates, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added" && pcRef.current) {
            pcRef.current
              .addIceCandidate(new RTCIceCandidate(change.doc.data()))
              .catch(() => {});
          }
        });
      });

      unsubsRef.current = [unsubCandidates];
      setInCall(true);
    } catch (err) {
      cleanup();
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Camera or microphone permission was denied. Please allow access and retry.");
      } else {
        setError("Unable to join the video call. Please verify the Call ID and try again.");
      }
    } finally {
      setJoining(false);
    }
  };

  const toggleMic = () => {
    const enabled = micMuted;
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = enabled;
    });
    setMicMuted(!enabled);
  };

  const toggleCam = () => {
    const enabled = camOff;
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = enabled;
    });
    setCamOff(!enabled);
  };

  return (
    <div className="space-y-4 text-left">
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!inCall ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={callId}
            onChange={(e) => setCallId(e.target.value)}
            placeholder="Enter Call ID"
            aria-label="Call ID"
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
          <button
            type="button"
            onClick={joinCall}
            disabled={joining}
            className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>{joining ? "Joining..." : "Join Call"}</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={toggleMic}
            aria-label={micMuted ? "Unmute microphone" : "Mute microphone"}
            className={`p-2 rounded-lg border text-sm transition-colors ${
              micMuted ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleCam}
            aria-label={camOff ? "Turn camera on" : "Turn camera off"}
            className={`p-2 rounded-lg border text-sm transition-colors ${
              camOff ? "bg-rose-50 border-rose-200 text-rose-700" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {camOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={cleanup}
            className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
            <span>Leave</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video relative">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[11px] px-2 py-0.5 rounded">
            You
          </span>
        </div>
        <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video relative">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[11px] px-2 py-0.5 rounded">
            Participant
          </span>
        </div>
      </div>
    </div>
  );
}
