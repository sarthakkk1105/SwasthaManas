import { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  addDoc,
  serverTimestamp,
  Unsubscribe,
} from "firebase/firestore";
import { servers } from "../lib/webrtcConfig";
import { Copy, Mic, MicOff, PhoneOff, Video, VideoOff, Check } from "lucide-react";

interface VideoCallCreateProps {
  roomId?: string;
}

export default function VideoCallCreate({ roomId }: VideoCallCreateProps) {
  const { currentUser } = useAuth();
  const [callId, setCallId] = useState<string>(roomId ?? "");
  const [inCall, setInCall] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [copied, setCopied] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const unsubsRef = useRef<Unsubscribe[]>([]);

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

  const startCall = async () => {
    setError("");
    if (!currentUser) {
      setError("Please sign in to start a secure video call.");
      return;
    }

    setStarting(true);
    try {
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

      const callDoc = roomId ? doc(db, "calls", roomId) : doc(collection(db, "calls"));
      setCallId(callDoc.id);

      const offerCandidates = collection(callDoc, "offerCandidates");
      const answerCandidates = collection(callDoc, "answerCandidates");

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          addDoc(offerCandidates, event.candidate.toJSON()).catch(() => {});
        }
      };

      const offerDesc = await pc.createOffer();
      await pc.setLocalDescription(offerDesc);
      await setDoc(
        callDoc,
        {
          ownerId: currentUser.uid,
          offer: { sdp: offerDesc.sdp, type: offerDesc.type },
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      const unsubCall = onSnapshot(callDoc, (snap) => {
        const data = snap.data();
        if (data?.answer && pcRef.current && !pcRef.current.currentRemoteDescription) {
          pcRef.current
            .setRemoteDescription(new RTCSessionDescription(data.answer))
            .catch(() => {});
        }
      });

      const unsubCandidates = onSnapshot(answerCandidates, (snap) => {
        snap.docChanges().forEach((change) => {
          if (change.type === "added" && pcRef.current) {
            pcRef.current
              .addIceCandidate(new RTCIceCandidate(change.doc.data()))
              .catch(() => {});
          }
        });
      });

      unsubsRef.current = [unsubCall, unsubCandidates];
      setInCall(true);
    } catch (err) {
      cleanup();
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Camera or microphone permission was denied. Please allow access and retry.");
      } else {
        setError("Could not start the video call. Please check your connection and devices.");
      }
    } finally {
      setStarting(false);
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(callId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-4 text-left">
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!inCall ? (
        <button
          type="button"
          onClick={startCall}
          disabled={starting}
          className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Video className="w-4 h-4" />
          <span>{starting ? "Starting..." : "Start Video Call"}</span>
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-xs sm:text-sm text-slate-700 flex items-center gap-2">
            <span>Call ID:</span>
            <code className="font-mono bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-900">
              {callId}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy call ID"
              className="p-1 text-slate-500 hover:text-teal-700 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2">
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
