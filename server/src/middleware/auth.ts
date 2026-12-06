import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import type { IUserDocument } from '../models/User.js';

export interface AuthenticatedRequest extends Request {
  user?: string | jwt.JwtPayload;
}

export function generateToken(user: IUserDocument): string {
  return jwt.sign({ id: user._id.toString(), username: user.username }, ENV.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function sanitizeUser(user: IUserDocument) {
  return {
    _id: user._id.toString(),
    username: user.username,
    displayName: user.displayName || user.username,
    bio: user.bio || 'Available on EchoChat',
    avatar: user.avatar || '',
    lastSeen: user.lastSeen,
    settings: user.settings || {
      showOnlineStatus: true,
      readReceipts: true,
      notificationsSound: true,
      enterToSend: true,
      fontSize: 14,
      wallpaper: 'pattern',
      twoFactorEnabled: false,
    },
  };
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access token required.' });
  }

  jwt.verify(token, ENV.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = decoded;
    return next();
  });
}
