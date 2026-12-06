import 'dotenv/config';
import { ENV } from './config/env.js';
import { connectDatabase, server } from './app.js';

connectDatabase().then(() => {
  server.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`🚀 EchoChat Modular TypeScript Server running on 0.0.0.0:${ENV.PORT}`);
  });
});
