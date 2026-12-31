import { useState } from "react";
import { Video, PhoneIncoming, PlusCircle, ArrowLeft } from "lucide-react";
import VideoCallCreate from "../components/VideoCallCreate";
import VideoCallJoin from "../components/VideoCallJoin";

export default function VideoPage() {
  const [mode, setMode] = useState<"create" | "join" | null>(null);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Secure Video Session</h1>
              <p className="text-xs text-slate-500">Peer-to-peer WebRTC counselling room</p>
            </div>
          </div>

          {mode && (
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}
        </div>

        {!mode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setMode("create")}
              className="p-6 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-all text-left"
            >
              <PlusCircle className="w-6 h-6 text-teal-700 mb-3" />
              <h2 className="font-semibold text-slate-900">Start a New Call</h2>
              <p className="text-sm text-slate-600 mt-1">
                Create a private call room and share its ID with a participant.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode("join")}
              className="p-6 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-all text-left"
            >
              <PhoneIncoming className="w-6 h-6 text-teal-700 mb-3" />
              <h2 className="font-semibold text-slate-900">Join Existing Call</h2>
              <p className="text-sm text-slate-600 mt-1">
                Enter an active Call ID to connect securely.
              </p>
            </button>
          </div>
        )}

        {mode === "create" && <VideoCallCreate />}
        {mode === "join" && <VideoCallJoin />}
      </div>
    </div>
  );
}
