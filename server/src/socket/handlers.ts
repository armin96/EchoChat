import type { Server, Socket } from 'socket.io';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { Group } from '../models/Group.js';
import { CallLog } from '../models/CallLog.js';

export function registerSocketHandlers(io: Server): void {
  const userSockets: Record<string, string> = {};
  const lastSeenData: Record<string, string | Date> = {};

  io.on('connection', (socket: Socket) => {
    socket.on('register_socket', async (userId: string) => {
      userSockets[userId] = socket.id;
      lastSeenData[userId] = 'online';
      io.emit('user_status_change', { userId, status: 'online' });
      try {
        const groups = await Group.find({ members: userId }).select('_id');
        for (const g of groups) {
          socket.join(`group:${g._id.toString()}`);
        }
      } catch {
        // ignore
      }
    });

    socket.on('join_group', (groupId: string) => {
      socket.join(`group:${groupId}`);
    });

    socket.on('get_all_statuses', () => {
      socket.emit('all_statuses', lastSeenData);
    });

    socket.on('private_message', async (data: any) => {
      try {
        const newMessage = new Message({
          senderId: data.senderId,
          senderName: data.senderName || '',
          receiverId: data.receiverId,
          content: data.content,
          type: data.type || 'text',
          fileName: data.fileName || '',
          forwardedFrom: data.forwardedFrom || '',
          replyTo: data.replyTo || null,
          timestamp: new Date(),
        });
        const savedMessage = await newMessage.save();
        socket.emit('message_saved', savedMessage);

        const receiverSocketId = userSockets[data.receiverId];
        if (receiverSocketId && data.receiverId !== data.senderId) {
          io.to(receiverSocketId).emit('receive_message', savedMessage);
        }
      } catch (err) {
        console.error('Socket private_message error:', err);
      }
    });

    socket.on('group_message', async (data: any) => {
      try {
        const newMessage = new Message({
          senderId: data.senderId,
          senderName: data.senderName || '',
          groupId: data.groupId,
          content: data.content,
          type: data.type || 'text',
          fileName: data.fileName || '',
          forwardedFrom: data.forwardedFrom || '',
          replyTo: data.replyTo || null,
          timestamp: new Date(),
        });
        const savedMessage = await newMessage.save();
        io.to(`group:${data.groupId}`).emit('receive_group_message', savedMessage);
      } catch (err) {
        console.error('Socket group_message error:', err);
      }
    });

    socket.on('typing', (data: { senderId: string; receiverId: string }) => {
      const receiverSocketId = userSockets[data.receiverId];
      if (receiverSocketId) io.to(receiverSocketId).emit('user_typing', { senderId: data.senderId });
    });

    socket.on('stop_typing', (data: { senderId: string; receiverId: string }) => {
      const receiverSocketId = userSockets[data.receiverId];
      if (receiverSocketId) io.to(receiverSocketId).emit('user_stop_typing', { senderId: data.senderId });
    });

    socket.on('react_message', async (data: { messageId: string; userId: string; emoji: string; receiverId: string }) => {
      try {
        const message = await Message.findById(data.messageId);
        if (!message) return;

        const reactions = message.reactions || {};
        const existingUsers: string[] = reactions[data.emoji] || [];
        if (existingUsers.includes(data.userId)) {
          reactions[data.emoji] = existingUsers.filter((id) => id !== data.userId);
          if (reactions[data.emoji].length === 0) delete reactions[data.emoji];
        } else {
          reactions[data.emoji] = [...existingUsers, data.userId];
        }

        message.reactions = reactions;
        message.markModified('reactions');
        await message.save();

        const payload = { messageId: data.messageId, reactions: message.reactions };
        socket.emit('message_reacted', payload);
        const receiverSocketId = userSockets[data.receiverId];
        if (receiverSocketId) io.to(receiverSocketId).emit('message_reacted', payload);
      } catch (err) {
        console.error('Socket react_message error:', err);
      }
    });

    socket.on('edit_message', async (data: { messageId: string; newContent: string; receiverId: string; userId: string }) => {
      try {
        const message = await Message.findById(data.messageId);
        if (!message || message.senderId !== data.userId) return;

        message.content = data.newContent;
        message.isEdited = true;
        await message.save();

        const payload = { messageId: data.messageId, content: data.newContent, isEdited: true };
        socket.emit('message_edited', payload);
        const receiverSocketId = userSockets[data.receiverId];
        if (receiverSocketId) io.to(receiverSocketId).emit('message_edited', payload);
      } catch (err) {
        console.error('Socket edit_message error:', err);
      }
    });

    socket.on('delete_message', async (data: { messageId: string; receiverId: string; userId: string }) => {
      try {
        const message = await Message.findById(data.messageId);
        if (!message || message.senderId !== data.userId) return;

        await Message.findByIdAndDelete(data.messageId);
        const payload = { messageId: data.messageId };
        socket.emit('message_deleted', payload);
        const receiverSocketId = userSockets[data.receiverId];
        if (receiverSocketId) io.to(receiverSocketId).emit('message_deleted', payload);
      } catch (err) {
        console.error('Socket delete_message error:', err);
      }
    });

    socket.on('pin_message', async (data: { messageId: string; receiverId: string }) => {
      try {
        const message = await Message.findById(data.messageId);
        if (!message) return;

        const nextPinned = !message.isPinned;
        if (nextPinned) {
          await Message.updateMany(
            {
              $or: [
                { senderId: message.senderId, receiverId: message.receiverId },
                { senderId: message.receiverId, receiverId: message.senderId },
              ],
            },
            { $set: { isPinned: false } }
          );
        }
        message.isPinned = nextPinned;
        await message.save();

        const payload = { messageId: data.messageId, isPinned: nextPinned };
        socket.emit('message_pinned', payload);
        const receiverSocketId = userSockets[data.receiverId];
        if (receiverSocketId) io.to(receiverSocketId).emit('message_pinned', payload);
      } catch (err) {
        console.error('Socket pin_message error:', err);
      }
    });

    socket.on('make_call', async (data: { receiverId: string; receiverName?: string; callerId: string; callerName: string; channelName: string; callType?: 'audio' | 'video' }) => {
      const receiverSocketId = userSockets[data.receiverId];
      try {
        await CallLog.create({
          callerId: data.callerId,
          callerName: data.callerName,
          receiverId: data.receiverId,
          receiverName: data.receiverName || 'Contact',
          callType: data.callType || 'audio',
          status: receiverSocketId ? 'completed' : 'missed',
        });
      } catch {
        // ignore logging failure
      }
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('incoming_call', {
          callerName: data.callerName,
          callerId: data.callerId,
          channelName: data.channelName,
        });
      } else {
        const echoBot = await User.findOne({ username: 'echo' });
        if (echoBot && echoBot._id.toString() === data.receiverId) {
          setTimeout(() => socket.emit('call_accepted', { channelName: data.channelName }), 1800);
        } else {
          socket.emit('call_rejected', { reason: 'User is currently offline' });
        }
      }
    });

    socket.on('accept_call', (data: { callerId: string; channelName: string }) => {
      const callerSocketId = userSockets[data.callerId];
      if (callerSocketId) io.to(callerSocketId).emit('call_accepted', { channelName: data.channelName });
    });

    socket.on('end_call', (data: { receiverId: string }) => {
      const receiverSocketId = userSockets[data.receiverId];
      if (receiverSocketId) io.to(receiverSocketId).emit('call_ended');
    });

    socket.on('disconnect', () => {
      const userId = Object.keys(userSockets).find((key) => userSockets[key] === socket.id);
      if (userId) {
        const now = new Date();
        lastSeenData[userId] = now;
        delete userSockets[userId];
        io.emit('user_status_change', { userId, status: now });
      }
    });
  });
}
