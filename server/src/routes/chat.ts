import { Router, type Response } from 'express';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { Group } from '../models/Group.js';
import { CallLog } from '../models/CallLog.js';
import { authenticateToken, type AuthenticatedRequest } from '../middleware/auth.js';

export function createChatRouter(): Router {
  const router = Router();

  router.get('/my-chats/:userId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const myId = req.params.userId;
      const users = await User.find({ _id: { $ne: myId } })
        .select('-password')
        .sort({ lastSeen: -1 })
        .lean();

      const enriched = await Promise.all(
        users.map(async (u: any) => {
          const otherId = u._id.toString();
          const lastMsg = await Message.findOne({
            $or: [
              { senderId: myId, receiverId: otherId },
              { senderId: otherId, receiverId: myId },
            ],
          })
            .sort({ timestamp: -1 })
            .lean();
          return {
            ...u,
            lastMessage: lastMsg
              ? {
                  content: lastMsg.type === 'text' ? lastMsg.content : `[${lastMsg.type}]`,
                  timestamp: lastMsg.timestamp,
                  senderId: lastMsg.senderId,
                }
              : null,
          };
        })
      );

      return res.json(enriched);
    } catch (err) {
      console.error('Fetch chats error:', err);
      return res.status(500).json({ error: 'Failed to fetch contacts.' });
    }
  });

  router.get('/messages/:userId/:otherId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    const { userId, otherId } = req.params;
    try {
      const messages = await Message.find({
        $or: [
          { senderId: userId, receiverId: otherId },
          { senderId: otherId, receiverId: userId },
        ],
      }).sort({ timestamp: 1 });
      return res.json(messages);
    } catch (err) {
      console.error('Fetch messages error:', err);
      return res.json([]);
    }
  });

  router.get('/groups/:userId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const groups = await Group.find({ members: req.params.userId }).sort({ updatedAt: -1 }).lean();
      const enriched = await Promise.all(
        groups.map(async (g: any) => {
          const lastMsg = await Message.findOne({ groupId: g._id.toString() }).sort({ timestamp: -1 }).lean();
          return {
            ...g,
            lastMessage: lastMsg
              ? {
                  content: lastMsg.type === 'text' ? lastMsg.content : `[${lastMsg.type}]`,
                  timestamp: lastMsg.timestamp,
                  senderId: lastMsg.senderId,
                }
              : null,
          };
        })
      );
      return res.json(enriched);
    } catch (err) {
      console.error('Fetch groups error:', err);
      return res.status(500).json({ error: 'Failed to fetch groups.' });
    }
  });

  router.post('/groups', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { name, description, members, createdBy, isChannel } = req.body ?? {};
      if (!name || !createdBy) {
        return res.status(400).json({ error: 'Group name and creator are required.' });
      }
      const uniqueMembers = Array.from(new Set([createdBy, ...(Array.isArray(members) ? members : [])]));
      const group = await Group.create({
        name: String(name).trim(),
        description: description ? String(description).trim() : '',
        members: uniqueMembers,
        createdBy,
        isChannel: Boolean(isChannel),
      });
      return res.status(201).json(group);
    } catch (err) {
      console.error('Create group error:', err);
      return res.status(500).json({ error: 'Failed to create group.' });
    }
  });

  router.get('/group-messages/:groupId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const messages = await Message.find({ groupId: req.params.groupId }).sort({ timestamp: 1 });
      return res.json(messages);
    } catch (err) {
      console.error('Fetch group messages error:', err);
      return res.json([]);
    }
  });

  router.get('/calls/:userId', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const calls = await CallLog.find({
        $or: [{ callerId: req.params.userId }, { receiverId: req.params.userId }],
      })
        .sort({ timestamp: -1 })
        .limit(30);
      return res.json(calls);
    } catch (err) {
      console.error('Fetch calls error:', err);
      return res.json([]);
    }
  });

  return router;
}
