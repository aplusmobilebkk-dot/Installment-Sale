import express from 'express';

const app = express();
app.use(express.json());

// OAuth Token Proxy Route for Workspace Integration
app.get('/api/auth/google/token', async (_req, res) => {
  const tokenUrl = process.env.SERVICE_ACCOUNT_TOKEN_URL;
  if (!tokenUrl) {
    return res.status(500).json({ error: 'SERVICE_ACCOUNT_TOKEN_URL environment variable is not configured' });
  }
  try {
    const response = await fetch(tokenUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch token: ${response.statusText}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Healthcheck endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

export default app;
