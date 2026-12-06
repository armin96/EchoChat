import { Download, Mic, MicOff, Phone, PhoneOff, Video, VideoOff, X } from 'lucide-react';
import type { IIncomingCall, IUser, IZoomedImage } from '../types/chat.ts';

interface CallOverlayProps {
  incomingCall: IIncomingCall | null;
  inCall: boolean;
  isVideoCall: boolean;
  activeChat: IUser | null;
  isMuted: boolean;
  isVideoOff: boolean;
  onAcceptCall: () => void;
  onRejectCall: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onEndCall: () => void;
  zoomedImage: IZoomedImage | null;
  onCloseZoomed: () => void;
}

export function CallOverlay({
  incomingCall,
  inCall,
  isVideoCall,
  activeChat,
  isMuted,
  isVideoOff,
  onAcceptCall,
  onRejectCall,
  onToggleMute,
  onToggleVideo,
  onEndCall,
  zoomedImage,
  onCloseZoomed,
}: CallOverlayProps) {
  return (
    <>
      {incomingCall && !inCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[#17212b] p-6 text-center text-white shadow-2xl">
            <div className="mx-auto mb-3 flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-[#4f46e5]">
              <Phone className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold">{incomingCall.callerName}</h3>
            <p className="mt-1 text-xs text-zinc-400">Incoming Telegram Call...</p>
            <div className="mt-6 flex justify-center gap-4">
              <button
                onClick={onRejectCall}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
              <button
                onClick={onAcceptCall}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600"
              >
                <Phone className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {inCall && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0e1621] p-4 text-white">
          <div className="relative flex h-full max-h-[640px] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-[#17212b] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <div className="text-sm font-bold">{activeChat?.displayName || activeChat?.username || 'Call'}</div>
                <div className="text-xs text-emerald-400">Encrypted Voice/Video Connected</div>
              </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center bg-black/40">
              <div id="remote-video-container" className="h-full w-full" />
              {!isVideoCall && (
                <div className="absolute flex flex-col items-center">
                  <img
                    src={
                      activeChat?.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(activeChat?.username || 'U')}&background=3390ec&color=fff`
                    }
                    alt="Caller"
                    className="h-28 w-28 rounded-full object-cover ring-4 ring-[#4f46e5]/40"
                  />
                  <div className="mt-3 text-sm font-semibold text-zinc-300">Voice Call Active</div>
                </div>
              )}
              <div
                id="local-video-container"
                className="absolute right-4 bottom-4 h-36 w-28 overflow-hidden rounded-2xl border border-white/20 bg-zinc-900"
              />
            </div>

            <div className="flex items-center justify-center gap-4 border-t border-white/10 py-4">
              <button
                onClick={onToggleMute}
                className={`rounded-full p-3.5 ${isMuted ? 'bg-red-500' : 'bg-white/10 hover:bg-white/20'}`}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              {isVideoCall && (
                <button
                  onClick={onToggleVideo}
                  className={`rounded-full p-3.5 ${isVideoOff ? 'bg-red-500' : 'bg-white/10 hover:bg-white/20'}`}
                >
                  {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </button>
              )}
              <button onClick={onEndCall} className="rounded-full bg-red-600 p-3.5 hover:bg-red-700">
                <PhoneOff className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={onCloseZoomed}
        >
          <div className="relative max-h-[90vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <img src={zoomedImage.src} alt={zoomedImage.name} className="max-h-[85vh] rounded-xl object-contain" />
            <div className="mt-3 flex items-center justify-between text-xs text-white">
              <span>{zoomedImage.name}</span>
              <div className="flex gap-3">
                <a
                  href={zoomedImage.src}
                  download={zoomedImage.name}
                  className="flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 hover:bg-white/25"
                >
                  <Download className="h-4 w-4" />
                  Save
                </a>
                <button onClick={onCloseZoomed} className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
