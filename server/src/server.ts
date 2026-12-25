import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { initSocket } from './lib/socket';

const app = createApp();
const server = http.createServer(app);
const io = initSocket(server);

server.listen(env.port, () => {
  console.log(`ROV Equipment Tracker API listening on http://localhost:${env.port}`);
});

const shutdown = async () => {
  console.log('Shutting down server...');
  io.close();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
