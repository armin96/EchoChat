import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Users, X } from 'lucide-react';
import type { ITheme, IUser } from '../types/chat.ts';

interface NewGroupModalProps {
  contacts: IUser[];
  theme: ITheme;
  onClose: () => void;
  onCreate: (name: string, description: string, memberIds: string[]) => void;
}

export function NewGroupModal({ contacts, theme, onClose, onCreate }: NewGroupModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  function toggleMember(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim(), description.trim(), selectedIds);
  }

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
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{ background: theme.modalBg, color: theme.textMain, border: `1px solid ${theme.border}` }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#4f46e5]" />
            <h2 className="text-base font-bold">New Group Chat</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-1 hover:opacity-70">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Group name (e.g. Berlin Sprint Team)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
            style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
            style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
          />

          <div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
            <div className="text-xs font-bold" style={{ color: theme.textMuted }}>
              Add Members ({selectedIds.length} selected)
            </div>
            {contacts.map((c) => {
              const checked = selectedIds.includes(c._id);
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => toggleMember(c._id)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold"
                  style={{ background: checked ? 'rgba(79, 70, 229, 0.12)' : theme.inputBg }}
                >
                  <span>{c.displayName || c.username}</span>
                  {checked && <Check className="h-4 w-4 text-[#4f46e5]" />}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#4f46e5] py-2.5 text-xs font-bold text-white hover:bg-[#4338ca]"
          >
            Create Group
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
