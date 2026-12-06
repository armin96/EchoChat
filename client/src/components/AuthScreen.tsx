import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCheck, Eye, EyeOff, Lock, Mic, Phone, Send, ShieldCheck, Video } from 'lucide-react';
import type { AuthMode } from '../types/chat.ts';

interface AuthScreenProps {
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;
  formData: { username: string; password: string; displayName: string };
  setFormData: React.Dispatch<React.SetStateAction<{ username: string; password: string; displayName: string }>>;
  authError: string;
  isSubmitting: boolean;
  onSubmit: (e?: FormEvent, customData?: { username: string; password: string }) => void;
}

const DEMO_USERS = [
  {
    username: 'armin',
    name: 'Armin Hosseini',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop&q=80',
  },
  {
    username: 'lukas',
    name: 'Lukas Weber',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
  },
  {
    username: 'sofia',
    name: 'Sofia Becker',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  },
];

export function AuthScreen({
  authMode,
  setAuthMode,
  formData,
  setFormData,
  authError,
  isSubmitting,
  onSubmit,
}: AuthScreenProps) {
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f6] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', damping: 26, stiffness: 280 }}
        className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-2xl lg:grid-cols-[1.05fr_1fr]"
      >
        {/* Left Interactive Preview Panel */}
        <div className="hidden flex-col justify-between bg-[#0f172a] p-8 text-white lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <motion.div
                whileHover={{ rotate: -10, scale: 1.05 }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4f46e5] shadow-lg"
              >
                <Send className="h-5 w-5 -translate-x-0.5 translate-y-0.5" />
              </motion.div>
              <div>
                <div className="text-lg font-extrabold tracking-tight">EchoChat</div>
                <div className="text-xs text-[#7f91a4]">Real-Time Messaging & WebRTC</div>
              </div>
            </div>

            <div className="mt-10 space-y-3">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                className="max-w-[85%] rounded-2xl rounded-bl-xs bg-[#1e293b] px-4 py-2.5 text-xs leading-relaxed text-zinc-100 shadow-sm"
              >
                Hey Armin! Ready for the architecture walkthrough?
                <div className="mt-1 text-right text-[10px] text-zinc-400">14:02</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="ml-auto max-w-[85%] rounded-2xl rounded-br-xs bg-[#4f46e5] px-4 py-2.5 text-xs leading-relaxed text-white shadow-sm"
              >
                Yes! Socket.io sync, voice notes, and Agora video calls are all live.
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-300">
                  <span>14:03</span>
                  <CheckCheck className="h-3.5 w-3.5 text-[#4dcd5e]" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full bg-[#242f3d] px-3.5 py-1.5 text-[11px] text-[#4ea4f6]"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#4dcd5e]" />
                Lukas is typing...
              </motion.div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-5 text-[11px] text-zinc-300">
            <div className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#4f46e5]" />
              JWT Auth
            </div>
            <div className="flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5 text-[#4f46e5]" />
              Voice Notes
            </div>
            <div className="flex items-center gap-1.5">
              <Video className="h-3.5 w-3.5 text-[#4f46e5]" />
              WebRTC Calls
            </div>
          </div>
        </div>

        {/* Right Login / Register Card */}
        <div className="flex flex-col justify-center p-7 sm:p-9">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-zinc-900">
                {authMode === 'login' ? 'Sign in to EchoChat' : 'Create account'}
              </h1>
              <p className="mt-1 text-xs text-zinc-500">
                {authMode === 'login'
                  ? 'Enter your credentials or pick a demo profile below'
                  : 'Register a new account to start messaging'}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4f46e5]/10 text-[#4f46e5] lg:hidden">
              <Send className="h-5 w-5" />
            </div>
          </div>

          <div className="mb-5 flex rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                authMode === 'login' ? 'bg-white text-[#4f46e5] shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                authMode === 'register' ? 'bg-white text-[#4f46e5] shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={(e) => onSubmit(e)} className="space-y-3.5">
            <AnimatePresence initial={false}>
              {authMode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="mb-1 block text-xs font-semibold text-zinc-600">Display Name</label>
                  <input
                    type="text"
                    placeholder="Armin Hosseini"
                    value={formData.displayName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, displayName: e.target.value }))}
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/15"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">Username</label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-200 py-2.5 pr-10 pl-3.5 text-sm outline-none transition focus:border-[#4f46e5] focus:ring-2 focus:ring-[#4f46e5]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-600"
              >
                {authError}
              </motion.div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#4f46e5] py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#2b7fd4] disabled:opacity-50"
            >
              {isSubmitting ? 'Signing in...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </motion.button>
          </form>

          {authMode === 'login' && (
            <div className="mt-6 border-t border-zinc-100 pt-4">
              <div className="mb-2.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-zinc-400 uppercase">
                <ShieldCheck className="h-3.5 w-3.5 text-[#4f46e5]" />
                1-Click Demo Accounts (Password: 123)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_USERS.map((du) => (
                  <motion.button
                    key={du.username}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => onSubmit(undefined, { username: du.username, password: '123' })}
                    className="flex flex-col items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 text-center transition hover:border-[#4f46e5] hover:bg-[#4f46e5]/5"
                  >
                    <img src={du.avatar} alt={du.name} className="h-9 w-9 rounded-full object-cover" />
                    <span className="w-full truncate text-[11px] font-bold text-zinc-800">{du.name.split(' ')[0]}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
