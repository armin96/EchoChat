import { motion } from 'framer-motion';
import { FileText, Image as ImageIcon, Phone, Video, X } from 'lucide-react';
import type { IMessage, ITheme, IUser, IZoomedImage } from '../types/chat.ts';

interface ChatInfoDrawerProps {
  contact: IUser;
  isOnline: boolean;
  messages: IMessage[];
  theme: ITheme;
  onClose: () => void;
  onStartCall: (video: boolean) => void;
  onZoomImage: (img: IZoomedImage) => void;
}

export function ChatInfoDrawer({
  contact,
  isOnline,
  messages,
  theme,
  onClose,
  onStartCall,
  onZoomImage,
}: ChatInfoDrawerProps) {
  const sharedImages = messages.filter((m) => m.type === 'image');
  const sharedFiles = messages.filter((m) => m.type === 'application');

  return (
    <motion.aside
      initial={{ x: 60, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 60, opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="flex h-full w-full shrink-0 flex-col border-l sm:w-80"
      style={{ background: theme.sidebar, borderColor: theme.border, color: theme.textMain }}
    >
      <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: theme.border }}>
        <span className="text-sm font-bold">User Info</span>
        <button onClick={onClose} className="rounded-full p-1.5 hover:opacity-75" style={{ color: theme.textMuted }}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="flex flex-col items-center text-center">
          <img
            src={
              contact.avatar ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(contact.displayName || contact.username)}&background=3390ec&color=fff`
            }
            alt={contact.username}
            className="h-20 w-20 rounded-full object-cover shadow-sm"
          />
          <h3 className="mt-3 text-base font-bold">{contact.displayName || contact.username}</h3>
          <p className="text-xs font-medium text-[#4f46e5]">{isOnline ? 'online' : 'last seen recently'}</p>
          <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
            @{contact.username}
          </p>
          {contact.bio && (
            <p className="mt-2 rounded-xl px-3 py-1.5 text-xs" style={{ background: theme.inputBg, color: theme.textMuted }}>
              {contact.bio}
            </p>
          )}

          <div className="mt-4 flex gap-3">
            <button
              onClick={() => onStartCall(false)}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white bg-[#4f46e5] hover:bg-[#2b7fd4]"
            >
              <Phone className="h-3.5 w-3.5" />
              Audio
            </button>
            <button
              onClick={() => onStartCall(true)}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              style={{ background: theme.inputBg }}
            >
              <Video className="h-3.5 w-3.5 text-[#4f46e5]" />
              Video
            </button>
          </div>
        </div>

        <div className="mt-6 border-t pt-4" style={{ borderColor: theme.border }}>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.textMuted }}>
            <ImageIcon className="h-3.5 w-3.5" />
            Shared Photos ({sharedImages.length})
          </div>
          {sharedImages.length === 0 ? (
            <p className="text-xs" style={{ color: theme.textFaint }}>
              No photos shared yet.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {sharedImages.map((img) => (
                <img
                  key={img._id}
                  src={img.content}
                  alt={img.fileName || 'shared'}
                  onClick={() => onZoomImage({ src: img.content, name: img.fileName || 'photo.png' })}
                  className="h-20 w-full cursor-pointer rounded-lg object-cover hover:opacity-85"
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 border-t pt-4" style={{ borderColor: theme.border }}>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.textMuted }}>
            <FileText className="h-3.5 w-3.5" />
            Shared Files ({sharedFiles.length})
          </div>
          {sharedFiles.length === 0 ? (
            <p className="text-xs" style={{ color: theme.textFaint }}>
              No files shared yet.
            </p>
          ) : (
            <div className="space-y-1.5">
              {sharedFiles.map((f) => (
                <a
                  key={f._id}
                  href={f.content}
                  download={f.fileName || 'file'}
                  className="flex items-center gap-2 rounded-lg p-2 text-xs font-medium"
                  style={{ background: theme.inputBg }}
                >
                  <FileText className="h-4 w-4 text-[#4f46e5]" />
                  <span className="truncate">{f.fileName || 'Attachment'}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
