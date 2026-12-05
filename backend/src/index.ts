import { createApp } from './app.ts';

const app = createApp();

app.server.listen(app.env.port, () => {
  console.log(
    JSON.stringify({
      event: 'server.started',
      service: 'voltiq-backend',
      port: app.env.port,
      url: `http://localhost:${app.env.port}`,
      apiBase: `http://localhost:${app.env.port}/api/v1`,
      database: app.repo.driver,
    })
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(JSON.stringify({ event: 'server.shutdown', signal }));
  await app.close();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
