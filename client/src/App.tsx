import React, { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ICameraVideoTrack, IMicrophoneAudioTrack } from 'agora-rtc-sdk-ng';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import {
  ArrowLeft,
  Bookmark,
  CheckCheck,
  Download,
  Edit2,
  FileText,
  Forward,
  Info,
  Maximize2,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Paperclip,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Settings,
  Smile,
  Square,
  Sun,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { IUser, IGroup, ICallLog, IMessage, IReplyTo, ITheme, IIncomingCall, IZoomedImage, AuthMode } from './types/chat.ts';
import { API_URL, socket, AGORA_APP_ID, client } from './lib/config.ts';
import { themes } from './lib/themes.ts';
import { AuthScreen } from './components/AuthScreen.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { CallOverlay } from './components/CallOverlay.tsx';
import { ChatInfoDrawer } from './components/ChatInfoDrawer.tsx';
import { NewGroupModal } from './components/NewGroupModal.tsx';
import { ForwardModal } from './components/ForwardModal.tsx';

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '😮'];

function avatarFallback(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=3390ec&color=fff`;
}

export default function App(): React.JSX.Element {
  const [user, setUser] = useState<IUser | null>(null);
  const [token, setToken] = useState<string>(localStorage.getItem('chat_token') || '');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [formData, setFormData] = useState({ username: 'armin', password: '123', displayName: '' });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [chats, setChats] = useState<IUser[]>([]);
  const [groups, setGroups] = useState<IGroup[]>([]);
  const [callLogs, setCallLogs] = useState<ICallLog[]>([]);
  const [navTab, setNavTab] = useState<'all' | 'unread' | 'groups' | 'saved' | 'calls'>('all');
  const [activeChat, setActiveChat] = useState<IUser | null>(null);
  const [activeGroup, setActiveGroup] = useState<IGroup | null>(null);
  const [activeSaved, setActiveSaved] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [forwardingMsg, setForwardingMsg] = useState<IMessage | null>(null);
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentTheme, setCurrentTheme] = useState<ITheme>(themes[0]);
  const [showSettings, setShowSettings] = useState(false);

  const [newUsername, setNewUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [onlineStatuses, setOnlineStatuses] = useState<Record<string, string>>({});
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [replyingTo, setReplyingTo] = useState<IReplyTo | null>(null);
  const [editingMessage, setEditingMessage] = useState<IMessage | null>(null);
  const [contactSearch, setContactSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [showMessageSearch, setShowMessageSearch] = useState(false);

  const [inCall, setInCall] = useState(false);
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IIncomingCall | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<IZoomedImage | null>(null);
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const localTracksRef = useRef<{ audioTrack: IMicrophoneAudioTrack | null; videoTrack: ICameraVideoTrack | null }>({
    audioTrack: null,
    videoTrack: null,
  });

  // Restore session
  useEffect(() => {
    const savedUser = localStorage.getItem('chat_user');
    const savedThemeId = localStorage.getItem('chat_theme_id');
    if (savedThemeId) {
      const found = themes.find((t) => t.id === savedThemeId);
      if (found) setCurrentTheme(found);
    }
    if (savedUser && token) {
      try {
        const parsed = JSON.parse(savedUser) as IUser;
        setUser(parsed);
        setNewUsername(parsed.username);
      } catch {
        // ignore invalid storage
      }
    }
  }, [token]);

  useEffect(() => {
    localStorage.setItem('chat_theme_id', currentTheme.id);
  }, [currentTheme]);

  // Socket listeners
  useEffect(() => {
    if (!user) return;
    socket.emit('register_socket', user._id);
    socket.emit('get_all_statuses');

    const onAllStatuses = (statuses: Record<string, string>) => setOnlineStatuses(statuses);
    const onStatusChange = ({ userId, status }: { userId: string; status: string }) =>
      setOnlineStatuses((prev) => ({ ...prev, [userId]: status }));
    const onTyping = ({ senderId }: { senderId: string }) =>
      setTypingUsers((prev) => ({ ...prev, [senderId]: true }));
    const onStopTyping = ({ senderId }: { senderId: string }) =>
      setTypingUsers((prev) => ({ ...prev, [senderId]: false }));

    const onReceive = (msg: IMessage) => {
      setChats((prev) =>
        prev.map((c) =>
          c._id === msg.senderId
            ? {
                ...c,
                lastMessage: {
                  content: msg.type === 'text' ? msg.content : `[${msg.type}]`,
                  timestamp: String(msg.timestamp),
                  senderId: msg.senderId,
                },
              }
            : c
        )
      );
      if (activeChat && (msg.senderId === activeChat._id || msg.receiverId === activeChat._id)) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      } else if (msg.senderId !== user._id) {
        setUnreadCounts((prev) => ({ ...prev, [msg.senderId]: (prev[msg.senderId] || 0) + 1 }));
      }
    };
    const onSaved = (msg: IMessage) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      setChats((prev) =>
        prev.map((c) =>
          c._id === msg.receiverId
            ? {
                ...c,
                lastMessage: {
                  content: msg.type === 'text' ? msg.content : `[${msg.type}]`,
                  timestamp: String(msg.timestamp),
                  senderId: msg.senderId,
                },
              }
            : c
        )
      );
    };
    const onReceiveGroup = (msg: IMessage) => {
      setGroups((prev) =>
        prev.map((g) =>
          g._id === msg.groupId
            ? {
                ...g,
                lastMessage: {
                  content: msg.type === 'text' ? msg.content : `[${msg.type}]`,
                  timestamp: String(msg.timestamp),
                  senderId: msg.senderId,
                },
              }
            : g
        )
      );
      if (activeGroup && msg.groupId === activeGroup._id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };
    const onReacted = ({ messageId, reactions }: { messageId: string; reactions: Record<string, string[]> }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    const onEdited = ({ messageId, content, isEdited }: { messageId: string; content: string; isEdited: boolean }) =>
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, content, isEdited } : m)));
    const onDeleted = ({ messageId }: { messageId: string }) =>
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    const onPinned = ({ messageId, isPinned }: { messageId: string; isPinned: boolean }) =>
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, isPinned } : isPinned ? { ...m, isPinned: false } : m))
      );

    const onIncomingCall = (data: IIncomingCall) => setIncomingCall(data);
    const onCallAccepted = ({ channelName }: { channelName: string }) => joinAgoraChannel(channelName, isVideoCall);
    const onCallEnded = () => cleanupAgora();

    socket.on('all_statuses', onAllStatuses);
    socket.on('user_status_change', onStatusChange);
    socket.on('user_typing', onTyping);
    socket.on('user_stop_typing', onStopTyping);
    socket.on('receive_message', onReceive);
    socket.on('receive_group_message', onReceiveGroup);
    socket.on('message_saved', onSaved);
    socket.on('message_reacted', onReacted);
    socket.on('message_edited', onEdited);
    socket.on('message_deleted', onDeleted);
    socket.on('message_pinned', onPinned);
    socket.on('incoming_call', onIncomingCall);
    socket.on('call_accepted', onCallAccepted);
    socket.on('call_ended', onCallEnded);

    return () => {
      socket.off('all_statuses', onAllStatuses);
      socket.off('user_status_change', onStatusChange);
      socket.off('user_typing', onTyping);
      socket.off('user_stop_typing', onStopTyping);
      socket.off('receive_message', onReceive);
      socket.off('receive_group_message', onReceiveGroup);
      socket.off('message_saved', onSaved);
      socket.off('message_reacted', onReacted);
      socket.off('message_edited', onEdited);
      socket.off('message_deleted', onDeleted);
      socket.off('message_pinned', onPinned);
      socket.off('incoming_call', onIncomingCall);
      socket.off('call_accepted', onCallAccepted);
      socket.off('call_ended', onCallEnded);
    };
  }, [user, activeChat, activeGroup, isVideoCall]);

  // Fetch contacts, groups, and call history
  useEffect(() => {
    if (!user || !token) return;
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_URL}/my-chats/${user._id}`, { headers }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_URL}/groups/${user._id}`, { headers }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API_URL}/calls/${user._id}`, { headers }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([contactsData, groupsData, callsData]) => {
        if (Array.isArray(contactsData)) {
          setChats(contactsData);
          if (!activeChat && !activeGroup && !activeSaved && contactsData.length > 0 && window.innerWidth >= 768) {
            setActiveChat(contactsData[0]);
          }
        }
        if (Array.isArray(groupsData)) setGroups(groupsData);
        if (Array.isArray(callsData)) setCallLogs(callsData);
      })
      .catch(() => {});
  }, [user, token]);

  // Fetch conversation messages (1:1, Group, or Saved Messages)
  useEffect(() => {
    if (!user || !token) return;
    const headers = { Authorization: `Bearer ${token}` };
    if (activeGroup) {
      fetch(`${API_URL}/group-messages/${activeGroup._id}`, { headers })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: IMessage[]) => setMessages(Array.isArray(data) ? data : []))
        .catch(() => {});
    } else if (activeSaved) {
      fetch(`${API_URL}/messages/${user._id}/${user._id}`, { headers })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: IMessage[]) => setMessages(Array.isArray(data) ? data : []))
        .catch(() => {});
    } else if (activeChat) {
      fetch(`${API_URL}/messages/${user._id}/${activeChat._id}`, { headers })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: IMessage[]) => setMessages(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  }, [user, activeChat, activeGroup, activeSaved, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleAuth(e?: FormEvent, customData?: { username: string; password: string }) {
    if (e) e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);
    try {
      const payload = customData || formData;
      const endpoint = customData ? 'login' : authMode;
      const res = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      localStorage.setItem('chat_token', data.token);
      localStorage.setItem('chat_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setNewUsername(data.user.username);
    } catch {
      setAuthError('Could not connect to EchoChat server.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('chat_token');
    localStorage.removeItem('chat_user');
    setToken('');
    setUser(null);
    setActiveChat(null);
    setShowSettings(false);
  }

  function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!user || (!activeChat && !activeGroup && !activeSaved) || !newMessage.trim()) return;

    const targetReceiverId = activeSaved ? user._id : activeChat?._id || '';

    if (editingMessage) {
      socket.emit('edit_message', {
        messageId: editingMessage._id,
        newContent: newMessage.trim(),
        receiverId: targetReceiverId,
        userId: user._id,
      });
      setEditingMessage(null);
      setNewMessage('');
      return;
    }

    if (activeGroup) {
      socket.emit('group_message', {
        senderId: user._id,
        senderName: user.displayName || user.username,
        groupId: activeGroup._id,
        content: newMessage.trim(),
        type: 'text',
        replyTo: replyingTo,
      });
    } else {
      socket.emit('private_message', {
        senderId: user._id,
        senderName: user.displayName || user.username,
        receiverId: targetReceiverId,
        content: newMessage.trim(),
        type: 'text',
        replyTo: replyingTo,
      });
      if (activeChat) socket.emit('stop_typing', { senderId: user._id, receiverId: activeChat._id });
    }
    setNewMessage('');
    setReplyingTo(null);
    setShowEmojiPicker(false);
  }

  async function handleCreateGroup(name: string, description: string, memberIds: string[]) {
    if (!user || !token) return;
    const res = await fetch(`${API_URL}/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, description, members: memberIds, createdBy: user._id }),
    });
    if (res.ok) {
      const created = (await res.json()) as IGroup;
      socket.emit('join_group', created._id);
      setGroups((prev) => [created, ...prev]);
      setActiveChat(null);
      setActiveSaved(false);
      setActiveGroup(created);
      setShowNewGroup(false);
    }
  }

  function handleForwardMessage(target: { type: 'user' | 'group' | 'saved'; id: string; label: string }) {
    if (!user || !forwardingMsg) return;
    const fromLabel =
      forwardingMsg.senderId === user._id
        ? user.displayName || user.username
        : forwardingMsg.senderName || activeChat?.displayName || 'Contact';

    if (target.type === 'group') {
      socket.emit('group_message', {
        senderId: user._id,
        senderName: user.displayName || user.username,
        groupId: target.id,
        content: forwardingMsg.content,
        type: forwardingMsg.type,
        fileName: forwardingMsg.fileName || '',
        forwardedFrom: fromLabel,
      });
    } else {
      socket.emit('private_message', {
        senderId: user._id,
        senderName: user.displayName || user.username,
        receiverId: target.type === 'saved' ? user._id : target.id,
        content: forwardingMsg.content,
        type: forwardingMsg.type,
        fileName: forwardingMsg.fileName || '',
        forwardedFrom: fromLabel,
      });
    }
    setForwardingMsg(null);
  }

  function handleTyping(val: string) {
    setNewMessage(val);
    if (!user || !activeChat) return;
    socket.emit('typing', { senderId: user._id, receiverId: activeChat._id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { senderId: user._id, receiverId: activeChat._id });
    }, 1500);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user || (!activeChat && !activeGroup && !activeSaved)) return;
    const reader = new FileReader();
    reader.onload = () => {
      const mimeType = file.type.split('/')[0];
      const msgType = ['image', 'video', 'audio'].includes(mimeType) ? mimeType : 'application';
      if (activeGroup) {
        socket.emit('group_message', {
          senderId: user._id,
          senderName: user.displayName || user.username,
          groupId: activeGroup._id,
          content: reader.result,
          type: msgType,
          fileName: file.name,
          replyTo: replyingTo,
        });
      } else {
        socket.emit('private_message', {
          senderId: user._id,
          receiverId: activeSaved ? user._id : activeChat!._id,
          content: reader.result,
          type: msgType,
          fileName: file.name,
          replyTo: replyingTo,
        });
      }
      setReplyingTo(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch(`${API_URL}/update-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId: user._id, avatar: reader.result }),
      });
      if (res.ok) {
        const updated = await res.json();
        setUser(updated);
        localStorage.setItem('chat_user', JSON.stringify(updated));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleUpdateUsername(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setUsernameError('');
    const res = await fetch(`${API_URL}/update-username`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId: user._id, newUsername }),
    });
    const data = await res.json();
    if (!res.ok) {
      setUsernameError(data.error || 'Could not update username');
      return;
    }
    setUser(data);
    localStorage.setItem('chat_user', JSON.stringify(data));
  }

  async function joinAgoraChannel(channelName: string, video: boolean) {
    try {
      setInCall(true);
      await client.join(AGORA_APP_ID, channelName, null, null);
      const { default: Agora } = await import('agora-rtc-sdk-ng');
      const audioTrack = await Agora.createMicrophoneAudioTrack();
      localTracksRef.current.audioTrack = audioTrack;
      if (video) {
        const videoTrack = await Agora.createCameraVideoTrack();
        localTracksRef.current.videoTrack = videoTrack;
        videoTrack.play('local-video-container');
        await client.publish([audioTrack, videoTrack]);
      } else {
        await client.publish([audioTrack]);
      }
      client.on('user-published', async (remoteUser, mediaType) => {
        await client.subscribe(remoteUser, mediaType);
        if (mediaType === 'video') remoteUser.videoTrack?.play('remote-video-container');
        if (mediaType === 'audio') remoteUser.audioTrack?.play();
      });
    } catch {
      // Fallback gracefully when mic/cam permission denied
    }
  }

  function cleanupAgora() {
    localTracksRef.current.audioTrack?.close();
    localTracksRef.current.videoTrack?.close();
    localTracksRef.current = { audioTrack: null, videoTrack: null };
    client.leave().catch(() => {});
    setInCall(false);
    setIncomingCall(null);
    setIsMuted(false);
    setIsVideoOff(false);
  }

  async function startVoiceRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSec(0);
      recordTimerRef.current = setInterval(() => setRecordingSec((s) => s + 1), 1000);
    } catch {
      alert('Microphone permission is required for voice messages.');
    }
  }

  function stopVoiceRecording(send: boolean) {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (send && user && (activeChat || activeGroup || activeSaved)) {
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (activeGroup) {
            socket.emit('group_message', {
              senderId: user._id,
              senderName: user.displayName || user.username,
              groupId: activeGroup._id,
              content: reader.result,
              type: 'audio',
              fileName: `voice_${Date.now()}.webm`,
              replyTo: replyingTo,
            });
          } else {
            socket.emit('private_message', {
              senderId: user._id,
              receiverId: activeSaved ? user._id : activeChat!._id,
              content: reader.result,
              type: 'audio',
              fileName: `voice_${Date.now()}.webm`,
              replyTo: replyingTo,
            });
          }
          setReplyingTo(null);
        };
        reader.readAsDataURL(blob);
      };
    }
    recorder.stop();
    setIsRecording(false);
    setRecordingSec(0);
  }

  function startCall(video: boolean) {
    if (!user || !activeChat) return;
    setIsVideoCall(video);
    const channelName = `echo_${[user._id, activeChat._id].sort().join('_')}`;
    socket.emit('make_call', {
      receiverId: activeChat._id,
      callerId: user._id,
      callerName: user.displayName || user.username,
      channelName,
    });
    setInCall(true);
  }

  if (!user) {
    return (
      <AuthScreen
        authMode={authMode}
        setAuthMode={setAuthMode}
        formData={formData}
        setFormData={setFormData}
        authError={authError}
        isSubmitting={isSubmitting}
        onSubmit={handleAuth}
      />
    );
  }

  const filteredChats = chats.filter((c) =>
    `${c.displayName || ''} ${c.username}`.toLowerCase().includes(contactSearch.toLowerCase())
  );

  const visibleMessages = messageSearch.trim()
    ? messages.filter((m) => m.type === 'text' && m.content.toLowerCase().includes(messageSearch.toLowerCase()))
    : messages;

  const isDark = currentTheme.category === 'dark';
  const pinnedMessage = messages.find((m) => m.isPinned);
  const msgFontSize = user.settings?.fontSize || 14;
  const wallpaperMode = user.settings?.wallpaper || 'pattern';
  const showReadTicks = user.settings?.readReceipts !== false;

  const hasActiveConversation = Boolean(activeChat || activeGroup || activeSaved);
  const totalUnread = Object.values(unreadCounts).reduce((sum, n) => sum + n, 0);
  const displayedChats = navTab === 'unread' ? filteredChats.filter((c) => (unreadCounts[c._id] || 0) > 0) : filteredChats;
  const filteredGroups = groups.filter((g) => g.name.toLowerCase().includes(contactSearch.toLowerCase()));

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ background: currentTheme.bg, color: currentTheme.textMain }}
    >
      {/* Left Vertical Navigation Rail */}
      <nav
        className={`${
          hasActiveConversation ? 'hidden md:flex' : 'flex'
        } h-full w-[68px] shrink-0 flex-col items-center justify-between border-r py-4`}
        style={{ background: currentTheme.sidebar, borderColor: currentTheme.border }}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4f46e5] text-sm font-black text-white shadow-md shadow-indigo-500/25">
            E
          </div>

          <button
            onClick={() => setNavTab('all')}
            title="All Chats"
            className="relative flex w-12 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition"
            style={{
              background: navTab === 'all' ? 'rgba(79,70,229,0.14)' : 'transparent',
              color: navTab === 'all' ? '#4f46e5' : currentTheme.textMuted,
            }}
          >
            <MessageSquare className="h-5 w-5" />
            <span>All</span>
            {totalUnread > 0 && (
              <span className="absolute top-1.5 right-1.5 rounded-full bg-[#4f46e5] px-1 text-[9px] font-bold text-white">
                {totalUnread}
              </span>
            )}
          </button>

          <button
            onClick={() => setNavTab('unread')}
            title="Unread Chats"
            className="flex w-12 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition"
            style={{
              background: navTab === 'unread' ? 'rgba(79,70,229,0.14)' : 'transparent',
              color: navTab === 'unread' ? '#4f46e5' : currentTheme.textMuted,
            }}
          >
            <CheckCheck className="h-5 w-5" />
            <span>Unread</span>
          </button>

          <button
            onClick={() => setNavTab('groups')}
            title="Groups"
            className="flex w-12 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition"
            style={{
              background: navTab === 'groups' ? 'rgba(79,70,229,0.14)' : 'transparent',
              color: navTab === 'groups' ? '#4f46e5' : currentTheme.textMuted,
            }}
          >
            <Users className="h-5 w-5" />
            <span>Groups</span>
          </button>

          <button
            onClick={() => {
              setNavTab('saved');
              setActiveSaved(true);
              setActiveChat(null);
              setActiveGroup(null);
            }}
            title="Saved Messages"
            className="flex w-12 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition"
            style={{
              background: navTab === 'saved' ? 'rgba(79,70,229,0.14)' : 'transparent',
              color: navTab === 'saved' ? '#4f46e5' : currentTheme.textMuted,
            }}
          >
            <Bookmark className="h-5 w-5" />
            <span>Saved</span>
          </button>

          <button
            onClick={() => setNavTab('calls')}
            title="Call History"
            className="flex w-12 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition"
            style={{
              background: navTab === 'calls' ? 'rgba(79,70,229,0.14)' : 'transparent',
              color: navTab === 'calls' ? '#4f46e5' : currentTheme.textMuted,
            }}
          >
            <PhoneCall className="h-5 w-5" />
            <span>Calls</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            onClick={() => setShowNewGroup(true)}
            title="New Group"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4f46e5] text-white shadow-sm transition hover:bg-[#4338ca]"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            title="Settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition hover:opacity-80"
            style={{ color: currentTheme.textMuted }}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {/* Left Chat List Sidebar */}
      <aside
        className={`${
          hasActiveConversation ? 'hidden md:flex' : 'flex'
        } h-full flex-1 shrink-0 flex-col border-r md:w-[320px] md:flex-none`}
        style={{ background: currentTheme.sidebar, borderColor: currentTheme.border }}
      >
        {/* Top Sidebar Controls */}
        <div className="flex items-center gap-2.5 px-3 py-3">
          <button
            onClick={() => setShowSettings(true)}
            title="Menu & Settings"
            className="rounded-full p-2 transition hover:opacity-75"
            style={{ color: currentTheme.textMuted }}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div
            className="flex flex-1 items-center gap-2 rounded-full px-3.5 py-2"
            style={{ background: currentTheme.inputBg }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: currentTheme.textFaint }} />
            <input
              type="text"
              placeholder="Search"
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: currentTheme.textMain }}
            />
          </div>

          <button
            onClick={() => setCurrentTheme(isDark ? themes[0] : themes[1])}
            title="Toggle Day / Night"
            className="rounded-full p-2 transition hover:opacity-75"
            style={{ color: currentTheme.textMuted }}
          >
            {isDark ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>

        {/* Contact / Group / Calls List */}
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {navTab === 'groups' ? (
            <>
              <button
                onClick={() => setShowNewGroup(true)}
                className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-2.5 text-xs font-bold text-[#4f46e5] transition hover:bg-[#4f46e5]/10"
                style={{ borderColor: '#4f46e5' }}
              >
                <Plus className="h-4 w-4" />
                Create New Group
              </button>
              {filteredGroups.map((g) => {
                const isSelected = activeGroup?._id === g._id;
                return (
                  <motion.button
                    key={g._id}
                    whileHover={{ x: 2 }}
                    onClick={() => {
                      setActiveGroup(g);
                      setActiveChat(null);
                      setActiveSaved(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition"
                    style={{
                      background: isSelected ? currentTheme.cardActive : 'transparent',
                      color: isSelected ? '#ffffff' : currentTheme.textMain,
                    }}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#4f46e5]/15 text-[#4f46e5]">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{g.name}</div>
                      <div
                        className="truncate text-xs"
                        style={{ color: isSelected ? 'rgba(255,255,255,0.8)' : currentTheme.textMuted }}
                      >
                        {g.description || `${g.members?.length || 0} members`}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </>
          ) : navTab === 'calls' ? (
            callLogs.length === 0 ? (
              <div className="py-12 text-center text-xs" style={{ color: currentTheme.textMuted }}>
                No call history yet
              </div>
            ) : (
              callLogs.map((call) => {
                const isOutgoing = call.callerId === user._id;
                const peerId = isOutgoing ? call.receiverId : call.callerId;
                const peer = contacts.find((c) => c._id === peerId);
                return (
                  <div
                    key={call._id}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5"
                    style={{ background: currentTheme.inputBg }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={peer?.avatar || avatarFallback(peer?.displayName || peer?.username || 'User')}
                        alt={peer?.username || 'User'}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {peer?.displayName || peer?.username || 'Unknown'}
                        </div>
                        <div className="text-[11px]" style={{ color: currentTheme.textMuted }}>
                          {isOutgoing ? 'Outgoing' : 'Incoming'} {call.type} •{' '}
                          {new Date(call.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                    {peer && (
                      <button
                        onClick={() => {
                          setActiveChat(peer);
                          setActiveGroup(null);
                          setActiveSaved(false);
                          setTimeout(() => startCall(call.type === 'video'), 100);
                        }}
                        className="rounded-full p-2 text-[#4f46e5] transition hover:bg-[#4f46e5]/15"
                        title="Redial"
                      >
                        {call.type === 'video' ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                );
              })
            )
          ) : navTab === 'saved' ? (
            <button
              onClick={() => {
                setActiveSaved(true);
                setActiveChat(null);
                setActiveGroup(null);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition"
              style={{
                background: activeSaved ? currentTheme.cardActive : 'transparent',
                color: activeSaved ? '#ffffff' : currentTheme.textMain,
              }}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#4f46e5] text-white">
                <Bookmark className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">Saved Messages</div>
                <div
                  className="truncate text-xs"
                  style={{ color: activeSaved ? 'rgba(255,255,255,0.8)' : currentTheme.textMuted }}
                >
                  Personal cloud notes & bookmarks
                </div>
              </div>
            </button>
          ) : (
            displayedChats.map((c) => {
              const isSelected = activeChat?._id === c._id && !activeGroup && !activeSaved;
              const isOnline = onlineStatuses[c._id] === 'online';
              const isTyping = typingUsers[c._id];
              const unread = unreadCounts[c._id] || 0;
              return (
                <motion.button
                  key={c._id}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    setActiveChat(c);
                    setActiveGroup(null);
                    setActiveSaved(false);
                    setUnreadCounts((prev) => ({ ...prev, [c._id]: 0 }));
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition"
                  style={{
                    background: isSelected ? currentTheme.cardActive : 'transparent',
                    color: isSelected ? '#ffffff' : currentTheme.textMain,
                  }}
                >
                  <div className="relative shrink-0">
                    <img
                      src={c.avatar || avatarFallback(c.displayName || c.username)}
                      alt={c.username}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    {isOnline && (
                      <span className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#4dcd5e]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{c.displayName || c.username}</span>
                      {c.lastMessage?.timestamp && (
                        <span
                          className="shrink-0 text-[11px]"
                          style={{ color: isSelected ? 'rgba(255,255,255,0.75)' : currentTheme.textFaint }}
                        >
                          {new Date(c.lastMessage.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span
                        className="truncate text-xs"
                        style={{
                          color: isSelected
                            ? 'rgba(255,255,255,0.85)'
                            : isTyping
                              ? '#4f46e5'
                              : currentTheme.textMuted,
                        }}
                      >
                        {isTyping
                          ? 'typing...'
                          : c.lastMessage?.content || (isOnline ? 'online' : `@${c.username}`)}
                      </span>
                      {unread > 0 && !isSelected && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="shrink-0 rounded-full bg-[#4f46e5] px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          {unread}
                        </motion.span>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main
        className={`${hasActiveConversation ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden ${
          wallpaperMode === 'pattern' ? (isDark ? 'tg-wallpaper-dark' : 'tg-wallpaper-light') : ''
        }`}
        style={
          wallpaperMode === 'solid'
            ? { background: isDark ? '#0e1621' : '#e6ebee' }
            : wallpaperMode === 'gradient'
              ? {
                  background: isDark
                    ? 'linear-gradient(135deg, #0e1621 0%, #1b2838 100%)'
                    : 'linear-gradient(135deg, #dce8d5 0%, #d2e4f3 100%)',
                }
              : undefined
        }
      >
        {!hasActiveConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="rounded-full bg-black/20 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
              Select a chat, group, or Saved Messages to start messaging
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <header
              className="flex items-center justify-between border-b px-4 py-2.5 shadow-2xs"
              style={{ background: currentTheme.header, borderColor: currentTheme.border }}
            >
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setActiveChat(null);
                    setActiveGroup(null);
                    setActiveSaved(false);
                  }}
                  className="rounded-full p-1.5 md:hidden"
                  style={{ color: currentTheme.textMuted }}
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                {activeSaved ? (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4f46e5] text-white">
                      <Bookmark className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Saved Messages</div>
                      <div className="text-xs font-medium" style={{ color: currentTheme.textMuted }}>
                        Personal cloud notes
                      </div>
                    </div>
                  </>
                ) : activeGroup ? (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4f46e5]/15 text-[#4f46e5]">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">{activeGroup.name}</div>
                      <div className="text-xs font-medium" style={{ color: currentTheme.textMuted }}>
                        {activeGroup.members?.length || 0} members
                      </div>
                    </div>
                  </>
                ) : activeChat ? (
                  <>
                    <img
                      src={activeChat.avatar || avatarFallback(activeChat.displayName || activeChat.username)}
                      alt={activeChat.username}
                      onClick={() => setShowChatInfo((v) => !v)}
                      className="h-10 w-10 cursor-pointer rounded-full object-cover"
                    />
                    <div className="cursor-pointer" onClick={() => setShowChatInfo((v) => !v)}>
                      <div className="text-sm font-bold">{activeChat.displayName || activeChat.username}</div>
                      <div
                        className="text-xs font-medium"
                        style={{
                          color:
                            typingUsers[activeChat._id] || onlineStatuses[activeChat._id] === 'online'
                              ? '#4f46e5'
                              : currentTheme.textMuted,
                        }}
                      >
                        {typingUsers[activeChat._id]
                          ? 'typing...'
                          : onlineStatuses[activeChat._id] === 'online'
                            ? 'online'
                            : 'last seen recently'}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowMessageSearch((v) => !v)}
                  className="rounded-full p-2 transition hover:opacity-75"
                  style={{ color: currentTheme.textMuted }}
                >
                  <Search className="h-5 w-5" />
                </button>
                {activeChat && (
                  <>
                    <button
                      onClick={() => startCall(false)}
                      className="rounded-full p-2 transition hover:opacity-75"
                      style={{ color: currentTheme.textMuted }}
                    >
                      <Phone className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => startCall(true)}
                      className="rounded-full p-2 transition hover:opacity-75"
                      style={{ color: currentTheme.textMuted }}
                    >
                      <Video className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => setShowChatInfo((v) => !v)}
                      title="User Info & Shared Media"
                      className="rounded-full p-2 transition hover:opacity-75"
                      style={{ color: showChatInfo ? '#4f46e5' : currentTheme.textMuted }}
                    >
                      <Info className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </header>

            {/* Pinned Message Banner */}
            {pinnedMessage && (
              <div
                onClick={() =>
                  document.getElementById(`msg-${pinnedMessage._id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }
                className="flex cursor-pointer items-center justify-between border-b px-4 py-2 text-xs"
                style={{ background: currentTheme.header, borderColor: currentTheme.border }}
              >
                <div className="min-w-0 flex-1 border-l-2 border-[#4f46e5] pl-2.5">
                  <div className="font-bold text-[#4f46e5]">Pinned Message</div>
                  <div className="truncate opacity-80">
                    {pinnedMessage.type === 'text' ? pinnedMessage.content : `[${pinnedMessage.type}]`}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    socket.emit('pin_message', {
                      messageId: pinnedMessage._id,
                      receiverId: activeChat?._id || activeGroup?._id || user._id,
                    });
                  }}
                  className="p-1 opacity-60 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {showMessageSearch && (
              <div
                className="flex items-center gap-2 border-b px-4 py-2"
                style={{ background: currentTheme.header, borderColor: currentTheme.border }}
              >
                <Search className="h-4 w-4" style={{ color: currentTheme.textFaint }} />
                <input
                  type="text"
                  placeholder="Search messages in this chat..."
                  value={messageSearch}
                  onChange={(e) => setMessageSearch(e.target.value)}
                  className="flex-1 bg-transparent text-xs outline-none"
                />
                <button
                  onClick={() => {
                    setMessageSearch('');
                    setShowMessageSearch(false);
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Messages Feed */}
            <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4 sm:px-8">
              {visibleMessages.map((m, idx) => {
                const isMine = m.senderId === user._id;
                const reactionEntries = Object.entries(m.reactions || {});
                const msgDate = new Date(m.timestamp).toLocaleDateString();
                const prevDate = idx > 0 ? new Date(visibleMessages[idx - 1].timestamp).toLocaleDateString() : null;
                const showDateBadge = msgDate !== prevDate;
                return (
                  <React.Fragment key={m._id || idx}>
                    {showDateBadge && (
                      <div className="my-2 flex justify-center">
                        <span className="rounded-full bg-black/20 px-3 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                          {msgDate === new Date().toLocaleDateString() ? 'Today' : msgDate}
                        </span>
                      </div>
                    )}
                    <motion.div
                      id={`msg-${m._id}`}
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.18 }}
                      className={`group flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                    <div className="relative max-w-[82%] sm:max-w-[65%]">
                      {/* Hover Quick Actions */}
                      <div
                        className={`absolute top-0 z-10 hidden items-center gap-1 rounded-full border px-2 py-1 shadow-md group-hover:flex ${
                          isMine ? 'right-full mr-2' : 'left-full ml-2'
                        }`}
                        style={{ background: currentTheme.modalBg, borderColor: currentTheme.border }}
                      >
                        {QUICK_REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() =>
                              socket.emit('react_message', {
                                messageId: m._id,
                                userId: user._id,
                                emoji,
                                receiverId: activeChat?._id || activeGroup?._id || user._id,
                              })
                            }
                            className="text-sm transition hover:scale-125"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() =>
                            setReplyingTo({
                              _id: m._id,
                              senderId: m.senderId,
                              senderName: isMine
                                ? 'You'
                                : m.senderName || activeChat?.displayName || activeChat?.username || 'User',
                              content: m.content,
                              type: m.type,
                            })
                          }
                          title="Reply"
                          className="p-1 opacity-70 hover:opacity-100"
                        >
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setForwardingMsg(m)}
                          title="Forward"
                          className="p-1 opacity-70 hover:opacity-100"
                        >
                          <Forward className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            socket.emit('pin_message', {
                              messageId: m._id,
                              receiverId: activeChat?._id || activeGroup?._id || user._id,
                            })
                          }
                          title={m.isPinned ? 'Unpin' : 'Pin'}
                          className="p-1 opacity-70 hover:opacity-100"
                        >
                          <Pin className={`h-3.5 w-3.5 ${m.isPinned ? 'text-[#4f46e5]' : ''}`} />
                        </button>
                        {isMine && m.type === 'text' && (
                          <button
                            onClick={() => {
                              setEditingMessage(m);
                              setNewMessage(m.content);
                            }}
                            title="Edit"
                            className="p-1 opacity-70 hover:opacity-100"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {isMine && (
                          <button
                            onClick={() =>
                              socket.emit('delete_message', {
                                messageId: m._id,
                                receiverId: activeChat?._id || activeGroup?._id || user._id,
                                userId: user._id,
                              })
                            }
                            title="Delete"
                            className="p-1 text-red-500 opacity-75 hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Message Bubble */}
                      <div
                        className={`rounded-2xl px-3.5 py-2 shadow-xs ${
                          isMine ? 'rounded-br-xs' : 'rounded-bl-xs'
                        }`}
                        style={{
                          background: isMine ? currentTheme.bubbleMine : currentTheme.bubbleTheirs,
                          color: isMine ? currentTheme.bubbleMineText : currentTheme.bubbleTheirsText,
                        }}
                      >
                        {activeGroup && !isMine && m.senderName && (
                          <div className="mb-0.5 text-xs font-bold text-[#4f46e5]">{m.senderName}</div>
                        )}
                        {m.forwardedFrom && (
                          <div className="mb-1 flex items-center gap-1 text-[11px] font-medium opacity-75">
                            <Forward className="h-3 w-3" />
                            <span>Forwarded from {m.forwardedFrom}</span>
                          </div>
                        )}
                        {m.replyTo && (
                          <div className="mb-1.5 rounded-lg border-l-3 border-[#4f46e5] bg-black/5 px-2.5 py-1 text-xs">
                            <div className="font-bold text-[#4f46e5]">{m.replyTo.senderName}</div>
                            <div className="truncate opacity-80">{m.replyTo.content}</div>
                          </div>
                        )}

                        {m.type === 'image' ? (
                          <div className="relative cursor-pointer" onClick={() => setZoomedImage({ src: m.content, name: m.fileName || 'image.png' })}>
                            <img src={m.content} alt={m.fileName} className="max-h-64 rounded-xl object-cover" />
                            <Maximize2 className="absolute right-2 bottom-2 h-4 w-4 rounded bg-black/50 p-0.5 text-white" />
                          </div>
                        ) : m.type === 'video' ? (
                          <video src={m.content} controls className="max-h-64 rounded-xl" />
                        ) : m.type === 'audio' ? (
                          <audio src={m.content} controls className="max-w-xs" />
                        ) : m.type === 'application' ? (
                          <a
                            href={m.content}
                            download={m.fileName || 'attachment'}
                            className="flex items-center gap-2 rounded-xl bg-black/5 px-3 py-2 text-xs font-semibold"
                          >
                            <FileText className="h-4 w-4 text-[#4f46e5]" />
                            <span className="truncate">{m.fileName || 'File'}</span>
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <p
                            className="whitespace-pre-wrap break-words leading-snug"
                            style={{ fontSize: `${msgFontSize}px` }}
                          >
                            {m.content}
                          </p>
                        )}

                        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-65">
                          {m.isEdited && <span>edited</span>}
                          <span>
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMine && showReadTicks && <CheckCheck className="h-3.5 w-3.5 text-[#4dcd5e]" />}
                        </div>
                      </div>

                      {reactionEntries.length > 0 && (
                        <div className={`mt-1 flex flex-wrap gap-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                          {reactionEntries.map(([emoji, users]) => (
                            <button
                              key={emoji}
                              onClick={() =>
                                socket.emit('react_message', {
                                  messageId: m._id,
                                  userId: user._id,
                                  emoji,
                                  receiverId: activeChat?._id || activeGroup?._id || user._id,
                                })
                              }
                              className="rounded-full bg-white/90 px-2 py-0.5 text-xs text-zinc-900 shadow-xs"
                            >
                              {emoji} {users.length}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Composer */}
            <div className="relative mx-auto w-full max-w-4xl px-3 pb-3">
              {(replyingTo || editingMessage) && (
                <div
                  className="mb-1.5 flex items-center justify-between rounded-xl border-l-4 border-[#4f46e5] px-3.5 py-2 text-xs shadow-sm"
                  style={{ background: currentTheme.composerBg }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[#4f46e5]">
                      {editingMessage ? 'Edit message' : `Reply to ${replyingTo?.senderName}`}
                    </div>
                    <div className="truncate opacity-75">
                      {editingMessage ? editingMessage.content : replyingTo?.content}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setReplyingTo(null);
                      setEditingMessage(null);
                      setNewMessage('');
                    }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {showEmojiPicker && (
                <div className="absolute bottom-16 left-3 z-30">
                  <EmojiPicker
                    theme={isDark ? EmojiTheme.DARK : EmojiTheme.LIGHT}
                    onEmojiClick={(emojiData) => setNewMessage((prev) => prev + emojiData.emoji)}
                  />
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                {isRecording ? (
                  <div
                    className="flex flex-1 items-center justify-between rounded-2xl px-4 py-2.5 shadow-sm"
                    style={{ background: currentTheme.composerBg }}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-red-500">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                      Recording voice... 00:{String(recordingSec).padStart(2, '0')}
                    </div>
                    <button
                      type="button"
                      onClick={() => stopVoiceRecording(false)}
                      className="text-xs font-semibold opacity-70 hover:opacity-100"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div
                    className="flex flex-1 items-center gap-2 rounded-2xl px-3 py-2 shadow-sm"
                    style={{ background: currentTheme.composerBg }}
                  >
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((v) => !v)}
                      className="p-1 opacity-70 hover:opacity-100"
                    >
                      <Smile className="h-5 w-5" />
                    </button>
                    <input
                      type="text"
                      placeholder="Write a message..."
                      value={newMessage}
                      onChange={(e) => handleTyping(e.target.value)}
                      className="flex-1 bg-transparent text-sm outline-none"
                      style={{ color: currentTheme.textMain }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1 opacity-70 hover:opacity-100"
                    >
                      <Paperclip className="h-5 w-5" />
                    </button>
                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
                  </div>
                )}

                {isRecording ? (
                  <button
                    type="button"
                    onClick={() => stopVoiceRecording(true)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500 text-white shadow-md hover:bg-red-600"
                    title="Send Voice Message"
                  >
                    <Square className="h-4 w-4 fill-white" />
                  </button>
                ) : newMessage.trim() || editingMessage ? (
                  <button
                    type="submit"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4f46e5] text-white shadow-md transition hover:bg-[#2b7fd4]"
                  >
                    <Send className="h-5 w-5 -translate-x-0.5 translate-y-0.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4f46e5] text-white shadow-md transition hover:bg-[#2b7fd4]"
                    title="Record Voice Message"
                  >
                    <Mic className="h-5 w-5" />
                  </button>
                )}
              </form>
            </div>
          </>
        )}
      </main>

      <AnimatePresence>
        {showChatInfo && activeChat && (
          <ChatInfoDrawer
            contact={activeChat}
            isOnline={onlineStatuses[activeChat._id] === 'online'}
            messages={messages}
            theme={currentTheme}
            onClose={() => setShowChatInfo(false)}
            onStartCall={startCall}
            onZoomImage={setZoomedImage}
          />
        )}

        {showSettings && (
          <SettingsModal
            user={user}
            token={token}
            theme={currentTheme}
            themes={themes}
            setTheme={setCurrentTheme}
            newUsername={newUsername}
            setNewUsername={setNewUsername}
            usernameError={usernameError}
            onUpdateUsername={handleUpdateUsername}
            onAvatarChange={handleAvatarChange}
            onUserUpdated={(u) => setUser(u)}
            onLogout={handleLogout}
            onClose={() => setShowSettings(false)}
          />
        )}

        {showNewGroup && (
          <NewGroupModal
            contacts={contacts}
            theme={currentTheme}
            onClose={() => setShowNewGroup(false)}
            onCreate={handleCreateGroup}
          />
        )}

        {forwardingMsg && (
          <ForwardModal
            contacts={contacts}
            groups={groups}
            theme={currentTheme}
            onSelectTarget={handleForwardMessage}
            onClose={() => setForwardingMsg(null)}
          />
        )}
      </AnimatePresence>

      <CallOverlay
        incomingCall={incomingCall}
        inCall={inCall}
        isVideoCall={isVideoCall}
        activeChat={activeChat}
        isMuted={isMuted}
        isVideoOff={isVideoOff}
        onAcceptCall={() => {
          if (!incomingCall) return;
          socket.emit('accept_call', { callerId: incomingCall.callerId, channelName: incomingCall.channelName });
          joinAgoraChannel(incomingCall.channelName, true);
        }}
        onRejectCall={() => {
          if (incomingCall) socket.emit('end_call', { receiverId: incomingCall.callerId });
          setIncomingCall(null);
        }}
        onToggleMute={() => {
          localTracksRef.current.audioTrack?.setEnabled(isMuted);
          setIsMuted(!isMuted);
        }}
        onToggleVideo={() => {
          localTracksRef.current.videoTrack?.setEnabled(isVideoOff);
          setIsVideoOff(!isVideoOff);
        }}
        onEndCall={() => {
          if (activeChat) socket.emit('end_call', { receiverId: activeChat._id });
          cleanupAgora();
        }}
        zoomedImage={zoomedImage}
        onCloseZoomed={() => setZoomedImage(null)}
      />
    </div>
  );
}
