import { Router, type Request, type Response } from 'express';
import type { Server } from 'socket.io';
import { User } from '../models/User.js';
import { authenticateToken, generateToken, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.js';

export function createAuthRouter(io: Server): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'echochat', timestamp: new Date().toISOString() });
  });

  router.post('/register', async (req: Request, res: Response) => {
    try {
      const { username, password, displayName } = req.body ?? {};
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
      }
      if (String(username).trim().length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
      }

      const normalizedUsername = String(username).trim().toLowerCase();
      const existing = await User.findOne({ username: normalizedUsername });
      if (existing) {
        return res.status(400).json({ error: 'Username already taken.' });
      }

      const newUser = new User({
        username: normalizedUsername,
        password: String(password),
        displayName: displayName ? String(displayName).trim() : String(username).trim(),
      });
      await newUser.save();

      return res.status(201).json({
        token: generateToken(newUser),
        user: sanitizeUser(newUser),
      });
    } catch (err) {
      console.error('Registration error:', err);
      return res.status(500).json({ error: 'Failed to register user.' });
    }
  });

  router.post('/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body ?? {};
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
      }

      const normalizedUsername = String(username).trim().toLowerCase();
      const user = await User.findOne({ username: normalizedUsername });
      if (!user || !(await user.comparePassword(String(password)))) {
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      return res.json({
        token: generateToken(user),
        user: sanitizeUser(user),
      });
    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  router.post('/update-profile', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { userId, avatar } = req.body ?? {};
      const updatedUser = await User.findByIdAndUpdate(userId, { avatar }, { new: true }).select('-password');
      if (!updatedUser) {
        return res.status(404).json({ error: 'User not found.' });
      }
      io.emit('profile_updated', { userId: updatedUser._id, avatar: updatedUser.avatar });
      return res.json(updatedUser);
    } catch (err) {
      console.error('Profile update error:', err);
      return res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  router.post('/update-username', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { userId, newUsername } = req.body ?? {};
      if (!newUsername || String(newUsername).trim().length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
      }
      const normalizedUsername = String(newUsername).trim().toLowerCase();
      const existing = await User.findOne({ username: normalizedUsername });
      if (existing && existing._id.toString() !== userId) {
        return res.status(400).json({ error: 'Username already taken.' });
      }

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { username: normalizedUsername },
        { new: true }
      ).select('-password');
      if (!updatedUser) {
        return res.status(404).json({ error: 'User not found.' });
      }

      io.emit('profile_updated', {
        userId: updatedUser._id,
        avatar: updatedUser.avatar,
        username: updatedUser.username,
      });
      return res.json(updatedUser);
    } catch (err) {
      console.error('Username update error:', err);
      return res.status(500).json({ error: 'Failed to update username.' });
    }
  });

  router.post('/update-settings', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { userId, displayName, bio, settings } = req.body ?? {};
      const user = await User.findById(userId);
      if (!user) return res.status(404).json({ error: 'User not found.' });

      if (typeof displayName === 'string' && displayName.trim()) user.displayName = displayName.trim();
      if (typeof bio === 'string') user.bio = bio.trim();
      if (settings && typeof settings === 'object') {
        user.settings = { ...(user.settings || {}), ...settings };
        user.markModified('settings');
      }
      await user.save();

      return res.json(sanitizeUser(user));
    } catch (err) {
      console.error('Settings update error:', err);
      return res.status(500).json({ error: 'Failed to update settings.' });
    }
  });

  router.post('/change-password', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { userId, currentPassword, newPassword } = req.body ?? {};
      if (!currentPassword || !newPassword || String(newPassword).length < 3) {
        return res.status(400).json({ error: 'Valid current and new password (min 3 chars) required.' });
      }
      const user = await User.findById(userId);
      if (!user || !(await user.comparePassword(String(currentPassword)))) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      user.password = String(newPassword);
      await user.save();
      return res.json({ ok: true });
    } catch (err) {
      console.error('Change password error:', err);
      return res.status(500).json({ error: 'Failed to change password.' });
    }
  });

  return router;
}
