import { createApp } from './app.ts';

const { server, env } = createApp();

server.listen(env.port, () => {
  console.log(
    JSON.stringify({
      event: 'server.started',
      service: 'voltiq-backend',
      port: env.port,
      url: `http://localhost:${env.port}`,
      apiBase: `http://localhost:${env.port}/api/v1`,
      database: env.databaseUrl ? 'postgres' : 'memory-dev',
    })
  );
});
