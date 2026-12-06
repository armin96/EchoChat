import bcrypt from 'bcryptjs';
import { User, type IUserDocument } from './models/User.js';
import { Message } from './models/Message.js';
import { Group } from './models/Group.js';
import { CallLog } from './models/CallLog.js';
import { ENV } from './config/env.js';

export async function seedDemoData(): Promise<void> {
  try {
    const seedPassword = '123';
    const demoUsersData = [
      {
        username: 'armin',
        displayName: 'Armin Hosseini',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80',
      },
      {
        username: 'lukas',
        displayName: 'Lukas Weber',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      },
      {
        username: 'lena',
        displayName: 'Lena Hoffmann',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
      },
      {
        username: 'sofia',
        displayName: 'Sofia Becker',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      },
      {
        username: 'markus',
        displayName: 'Markus Klein',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
      },
      {
        username: 'echo',
        displayName: 'Echo Assistant',
        avatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80',
      },
    ];

    const usersMap: Record<string, IUserDocument> = {};
    for (const u of demoUsersData) {
      let userDoc = await User.findOne({ username: u.username });
      if (!userDoc) {
        userDoc = new User({
          username: u.username,
          password: seedPassword,
          displayName: u.displayName,
          avatar: u.avatar,
          lastSeen: new Date(Date.now() - Math.floor(Math.random() * 1800000)),
        });
        await userDoc.save();
      } else if (ENV.NODE_ENV !== 'production' && !(await userDoc.comparePassword(seedPassword))) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(seedPassword, salt);
        await User.updateOne({ _id: userDoc._id }, { $set: { password: hashedPassword } });
      }
      usersMap[u.username] = userDoc;
    }

    console.log('🌱 Demo accounts verified & seeded:', Object.keys(usersMap).join(', '));

    const messageCount = await Message.countDocuments();
    if (messageCount === 0 && usersMap.armin && usersMap.lukas && usersMap.lena && usersMap.sofia && usersMap.markus) {
      const arminId = usersMap.armin._id.toString();
      const lukasId = usersMap.lukas._id.toString();
      const lenaId = usersMap.lena._id.toString();
      const sofiaId = usersMap.sofia._id.toString();
      const markusId = usersMap.markus._id.toString();
      const echoId = usersMap.echo?._id.toString();
      const now = Date.now();

      await Message.insertMany([
        // Lukas Weber (Tech Lead)
        {
          senderId: lukasId,
          receiverId: arminId,
          content: 'Morning Armin! Just reviewed your PR refactoring the Socket.io handlers into modular TypeScript files.',
          type: 'text',
          timestamp: new Date(now - 7200000),
        },
        {
          senderId: arminId,
          receiverId: lukasId,
          content: 'Thanks Lukas! I also added automated API integration tests with mongodb-memory-server and GitHub Actions CI.',
          type: 'text',
          timestamp: new Date(now - 7000000),
        },
        {
          senderId: lukasId,
          receiverId: arminId,
          content: 'All 3 test suites passed in CI. Great work keeping the architecture clean.',
          type: 'text',
          reactions: { '👍': [arminId] },
          timestamp: new Date(now - 6800000),
        },

        // Sofia Becker (Tech Recruiter)
        {
          senderId: sofiaId,
          receiverId: arminId,
          content: 'Hi Armin! Our engineering team in Berlin reviewed your EchoChat & KiezEats repositories.',
          type: 'text',
          timestamp: new Date(now - 5400000),
        },
        {
          senderId: sofiaId,
          receiverId: arminId,
          content: 'Would you be available this Thursday at 14:00 for a 30-minute Working Student Full-Stack intro call?',
          type: 'text',
          timestamp: new Date(now - 5350000),
        },
        {
          senderId: arminId,
          receiverId: sofiaId,
          content: 'Hi Sofia! Yes, Thursday at 14:00 works great for me. Looking forward to speaking with the team!',
          type: 'text',
          timestamp: new Date(now - 5100000),
        },

        // Lena Hoffmann (Product Design)
        {
          senderId: lenaId,
          receiverId: arminId,
          content: 'The new Telegram Day & Night switcher feels super snappy on mobile and desktop!',
          type: 'text',
          timestamp: new Date(now - 3600000),
        },
        {
          senderId: arminId,
          receiverId: lenaId,
          content: 'Glad you like it! Feel free to test voice/video calls or file attachments too.',
          type: 'text',
          timestamp: new Date(now - 3400000),
        },

        // Markus Klein (DevOps)
        {
          senderId: markusId,
          receiverId: arminId,
          content: 'Multi-stage Docker image is live and health checks on /health are green.',
          type: 'text',
          timestamp: new Date(now - 1800000),
        },

        // Echo Assistant
        ...(echoId
          ? [
              {
                senderId: echoId,
                receiverId: arminId,
                content: 'Welcome to EchoChat! You can test real-time messaging, emoji reactions, file sharing, or click the Video Call icon to test WebRTC with me.',
                type: 'text',
                timestamp: new Date(now - 900000),
              },
            ]
          : []),
      ]);
    }

    const groupCount = await Group.countDocuments();
    if (groupCount === 0 && usersMap.armin && usersMap.lukas && usersMap.lena && usersMap.markus) {
      const allIds = Object.values(usersMap).map((u) => u._id.toString());
      const engGroup = await Group.create({
        name: 'Berlin Engineering',
        description: 'Architecture, PR reviews, and deployment syncs',
        members: allIds,
        createdBy: usersMap.armin._id.toString(),
        isChannel: false,
      });
      const designGroup = await Group.create({
        name: 'Product & Design',
        description: 'UI/UX updates, themes, and user feedback',
        members: [usersMap.armin._id.toString(), usersMap.lena._id.toString(), usersMap.lukas._id.toString()],
        createdBy: usersMap.lena._id.toString(),
        isChannel: false,
      });

      const now = Date.now();
      await Message.insertMany([
        {
          senderId: usersMap.lukas._id.toString(),
          senderName: 'Lukas Weber',
          groupId: engGroup._id.toString(),
          content: 'Team, v2.0 modular build and integration tests are green on main!',
          type: 'text',
          timestamp: new Date(now - 2400000),
        },
        {
          senderId: usersMap.armin._id.toString(),
          senderName: 'Armin Hosseini',
          groupId: engGroup._id.toString(),
          content: 'Awesome! Just added group rooms, voice notes, and call logs.',
          type: 'text',
          timestamp: new Date(now - 2000000),
        },
        {
          senderId: usersMap.lena._id.toString(),
          senderName: 'Lena Hoffmann',
          groupId: designGroup._id.toString(),
          content: 'Indigo & Slate palette looks super crisp in both Light and Midnight modes.',
          type: 'text',
          timestamp: new Date(now - 1500000),
        },
      ]);

      await CallLog.insertMany([
        {
          callerId: usersMap.lukas._id.toString(),
          callerName: 'Lukas Weber',
          receiverId: usersMap.armin._id.toString(),
          receiverName: 'Armin Hosseini',
          callType: 'video',
          status: 'completed',
          timestamp: new Date(now - 10800000),
        },
        {
          callerId: usersMap.sofia._id.toString(),
          callerName: 'Sofia Becker',
          receiverId: usersMap.armin._id.toString(),
          receiverName: 'Armin Hosseini',
          callType: 'audio',
          status: 'missed',
          timestamp: new Date(now - 5400000),
        },
      ]);
    }
  } catch (err) {
    console.error('Demo seeding error:', err);
  }
}
