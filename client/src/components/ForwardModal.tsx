import { motion } from 'framer-motion';
import { Bookmark, Forward, Users, X } from 'lucide-react';
import type { IGroup, ITheme, IUser } from '../types/chat.ts';

interface ForwardModalProps {
  contacts: IUser[];
  groups: IGroup[];
  theme: ITheme;
  onSelectTarget: (target: { type: 'user' | 'group' | 'saved'; id: string; label: string }) => void;
  onClose: () => void;
}

export function ForwardModal({ contacts, groups, theme, onSelectTarget, onClose }: ForwardModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl p-5 shadow-2xl"
        style={{ background: theme.modalBg, color: theme.textMain, border: `1px solid ${theme.border}` }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Forward className="h-4 w-4 text-[#4f46e5]" />
            <h2 className="text-sm font-bold">Forward Message to...</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-1 hover:opacity-70">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 space-y-1.5 overflow-y-auto">
          <button
            onClick={() => onSelectTarget({ type: 'saved', id: 'saved', label: 'Saved Messages' })}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold hover:opacity-85"
            style={{ background: theme.inputBg }}
          >
            <Bookmark className="h-4 w-4 text-[#4f46e5]" />
            <span>Saved Messages</span>
          </button>

          {groups.map((g) => (
            <button
              key={g._id}
              onClick={() => onSelectTarget({ type: 'group', id: g._id, label: g.name })}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:opacity-85"
              style={{ background: theme.inputBg }}
            >
              <Users className="h-4 w-4 text-[#4f46e5]" />
              <span>{g.name}</span>
            </button>
          ))}

          {contacts.map((c) => (
            <button
              key={c._id}
              onClick={() => onSelectTarget({ type: 'user', id: c._id, label: c.displayName || c.username })}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:opacity-85"
              style={{ background: theme.inputBg }}
            >
              <span className="h-2 w-2 rounded-full bg-[#4f46e5]" />
              <span>{c.displayName || c.username}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
