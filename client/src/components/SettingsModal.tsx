import { useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Check,
  Database,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Shield,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { ITheme, IUser, IUserSettings } from '../types/chat.ts';
import { API_URL } from '../lib/config.ts';

interface SettingsModalProps {
  user: IUser;
  token: string;
  theme: ITheme;
  themes: ITheme[];
  setTheme: (t: ITheme) => void;
  newUsername: string;
  setNewUsername: (v: string) => void;
  usernameError: string;
  onUpdateUsername: (e: FormEvent) => void;
  onAvatarChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onUserUpdated: (user: IUser) => void;
  onLogout: () => void;
  onClose: () => void;
}

const DEFAULT_SETTINGS: IUserSettings = {
  showOnlineStatus: true,
  readReceipts: true,
  notificationsSound: true,
  enterToSend: true,
  fontSize: 14,
  wallpaper: 'pattern',
  twoFactorEnabled: false,
};

export function SettingsModal({
  user,
  token,
  theme,
  themes,
  setTheme,
  newUsername,
  setNewUsername,
  usernameError,
  onUpdateUsername,
  onAvatarChange,
  onUserUpdated,
  onLogout,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<'profile' | 'privacy' | 'chat' | 'notifications' | 'storage'>('profile');
  const [displayName, setDisplayName] = useState(user.displayName || user.username);
  const [bio, setBio] = useState(user.bio || 'Available on EchoChat');
  const [settings, setSettings] = useState<IUserSettings>({ ...DEFAULT_SETTINGS, ...(user.settings || {}) });
  const [statusMsg, setStatusMsg] = useState('');

  // Change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  async function saveSettings(nextSettings: IUserSettings, nextDisplayName = displayName, nextBio = bio) {
    setSettings(nextSettings);
    const res = await fetch(`${API_URL}/update-settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        userId: user._id,
        displayName: nextDisplayName,
        bio: nextBio,
        settings: nextSettings,
      }),
    });
    if (res.ok) {
      const updated = (await res.json()) as IUser;
      onUserUpdated(updated);
      localStorage.setItem('chat_user', JSON.stringify(updated));
      setStatusMsg('Saved');
      setTimeout(() => setStatusMsg(''), 2000);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg('');
    const res = await fetch(`${API_URL}/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId: user._id, currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPwMsg(data.error || 'Failed to change password');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPwMsg('Password updated successfully!');
  }

  const toggle = (key: keyof IUserSettings) => {
    const updated = { ...settings, [key]: !settings[key] };
    saveSettings(updated);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        className="flex h-[560px] max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl shadow-2xl"
        style={{ background: theme.modalBg, color: theme.textMain, border: `1px solid ${theme.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Settings Menu */}
        <div
          className="flex w-44 shrink-0 flex-col justify-between border-r p-3 sm:w-56"
          style={{ background: theme.railBg, borderColor: theme.border }}
        >
          <div>
            <div className="mb-3 px-2 text-xs font-bold uppercase" style={{ color: theme.textMuted }}>
              Settings
            </div>
            <div className="space-y-1">
              {[
                { id: 'profile', label: 'Edit Profile', Icon: UserIcon },
                { id: 'privacy', label: 'Privacy & Security', Icon: Lock },
                { id: 'chat', label: 'Chat Settings', Icon: MessageSquare },
                { id: 'notifications', label: 'Notifications', Icon: Bell },
                { id: 'storage', label: 'Data & Storage', Icon: Database },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setTab(id as typeof tab)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition"
                  style={{
                    background: tab === id ? '#4f46e5' : 'transparent',
                    color: tab === id ? '#ffffff' : theme.textMain,
                  }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        </div>

        {/* Right Settings Content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b px-6 py-3.5" style={{ borderColor: theme.border }}>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold capitalize">{tab === 'profile' ? 'Edit Profile' : tab}</h2>
              {statusMsg && <span className="text-xs font-semibold text-emerald-500">• {statusMsg}</span>}
            </div>
            <button onClick={onClose} className="rounded-full p-1.5 hover:opacity-70">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {tab === 'profile' && (
              <>
                <div className="flex items-center gap-4">
                  <label className="relative cursor-pointer">
                    <img
                      src={
                        user.avatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || user.username)}&background=3390ec&color=fff`
                      }
                      alt={user.username}
                      className="h-16 w-16 rounded-full object-cover"
                    />
                    <span className="absolute right-0 bottom-0 rounded-full bg-[#4f46e5] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Edit
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
                  </label>
                  <div>
                    <div className="text-base font-bold">{displayName}</div>
                    <div className="text-xs text-[#4f46e5]">@{user.username} • online</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: theme.textMuted }}>
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                      style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold" style={{ color: theme.textMuted }}>
                      Bio
                    </label>
                    <input
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                      style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSettings(settings, displayName, bio)}
                    className="rounded-xl bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b7fd4]"
                  >
                    Save Profile
                  </button>
                </div>

                <form onSubmit={onUpdateUsername} className="border-t pt-4" style={{ borderColor: theme.border }}>
                  <label className="mb-1 block text-xs font-semibold" style={{ color: theme.textMuted }}>
                    Username (@handle)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                      style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b7fd4]"
                    >
                      Update
                    </button>
                  </div>
                  {usernameError && <p className="mt-1 text-xs text-red-500">{usernameError}</p>}
                </form>
              </>
            )}

            {tab === 'privacy' && (
              <div className="space-y-4">
                {[
                  {
                    key: 'showOnlineStatus' as const,
                    title: 'Last Seen & Online',
                    desc: 'Allow contacts to see when you are online',
                  },
                  {
                    key: 'readReceipts' as const,
                    title: 'Read Receipts',
                    desc: 'Show double checkmarks when messages are read',
                  },
                  {
                    key: 'twoFactorEnabled' as const,
                    title: 'Two-Step Verification',
                    desc: 'Extra security layer on new device logins',
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-xl p-3.5"
                    style={{ background: theme.inputBg }}
                  >
                    <div>
                      <div className="text-xs font-bold">{item.title}</div>
                      <div className="text-[11px]" style={{ color: theme.textMuted }}>
                        {item.desc}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggle(item.key)}
                      className={`h-6 w-11 rounded-full p-0.5 transition ${
                        settings[item.key] ? 'bg-[#4f46e5]' : 'bg-zinc-400'
                      }`}
                    >
                      <div
                        className={`h-5 w-5 rounded-full bg-white transition ${
                          settings[item.key] ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}

                <form onSubmit={handleChangePassword} className="space-y-2.5 border-t pt-4" style={{ borderColor: theme.border }}>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Shield className="h-4 w-4 text-[#4f46e5]" />
                    Change Password
                  </div>
                  <input
                    type="password"
                    required
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-xs outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
                  />
                  <input
                    type="password"
                    required
                    placeholder="New password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-xs outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.border}` }}
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#4f46e5] px-4 py-2 text-xs font-bold text-white hover:bg-[#2b7fd4]"
                  >
                    Update Password
                  </button>
                  {pwMsg && <p className="text-xs font-semibold text-[#4f46e5]">{pwMsg}</p>}
                </form>
              </div>
            )}

            {tab === 'chat' && (
              <div className="space-y-5">
                <div>
                  <div className="mb-2 text-xs font-bold" style={{ color: theme.textMuted }}>
                    Color Theme
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {themes.map((t) => {
                      const active = theme.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t)}
                          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold"
                          style={{
                            background: active ? '#4f46e5' : theme.inputBg,
                            color: active ? '#ffffff' : theme.textMain,
                          }}
                        >
                          <span className="flex items-center gap-2">
                            {t.category === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                            {t.name}
                          </span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-xs font-bold" style={{ color: theme.textMuted }}>
                    <span>Message Text Size</span>
                    <span>{settings.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={18}
                    value={settings.fontSize}
                    onChange={(e) => saveSettings({ ...settings, fontSize: Number(e.target.value) })}
                    className="w-full accent-[#4f46e5]"
                  />
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold" style={{ color: theme.textMuted }}>
                    Chat Wallpaper
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['pattern', 'solid', 'gradient'] as const).map((wp) => (
                      <button
                        key={wp}
                        type="button"
                        onClick={() => saveSettings({ ...settings, wallpaper: wp })}
                        className="rounded-xl py-2 text-xs font-bold capitalize"
                        style={{
                          background: settings.wallpaper === wp ? '#4f46e5' : theme.inputBg,
                          color: settings.wallpaper === wp ? '#ffffff' : theme.textMain,
                        }}
                      >
                        {wp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl p-3.5" style={{ background: theme.inputBg }}>
                  <div>
                    <div className="text-xs font-bold">Send with Enter</div>
                    <div className="text-[11px]" style={{ color: theme.textMuted }}>
                      Press Enter to send messages immediately
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggle('enterToSend')}
                    className={`h-6 w-11 rounded-full p-0.5 transition ${
                      settings.enterToSend ? 'bg-[#4f46e5]' : 'bg-zinc-400'
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition ${
                        settings.enterToSend ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {tab === 'notifications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl p-3.5" style={{ background: theme.inputBg }}>
                  <div>
                    <div className="text-xs font-bold">In-App Message Sounds</div>
                    <div className="text-[11px]" style={{ color: theme.textMuted }}>
                      Play subtle chime on incoming messages
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggle('notificationsSound')}
                    className={`h-6 w-11 rounded-full p-0.5 transition ${
                      settings.notificationsSound ? 'bg-[#4f46e5]' : 'bg-zinc-400'
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition ${
                        settings.notificationsSound ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if ('Notification' in window) {
                      Notification.requestPermission().then((perm) => {
                        setStatusMsg(`Desktop notifications: ${perm}`);
                      });
                    }
                  }}
                  className="rounded-xl bg-[#4f46e5] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#2b7fd4]"
                >
                  Enable Desktop Notifications
                </button>
              </div>
            )}

            {tab === 'storage' && (
              <div className="space-y-4">
                <div className="rounded-xl p-4" style={{ background: theme.inputBg }}>
                  <div className="text-xs font-bold">Local Session & Theme Cache</div>
                  <div className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                    Cached keys: {Object.keys(localStorage).length} items
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('chat_theme_id');
                    setStatusMsg('Local UI cache cleared');
                  }}
                  className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500/20"
                >
                  Clear Local Cache
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
