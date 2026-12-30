import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initDb } from './config/db';
import authRouter from './routes/auth';
import cropsRouter from './routes/crops';
import knowledgeRouter from './routes/knowledge';
import scansRouter from './routes/scans';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'krishisetu-backend' });
});

app.use('/api/auth', authRouter);
app.use('/api/crops', cropsRouter);
app.use('/api/knowledge', knowledgeRouter);
app.use('/api/scans', scansRouter);

async function start(): Promise<void> {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`KrishiSetu backend listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
