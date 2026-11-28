import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(serverDirectory, '../../.env.local') });
dotenv.config({ path: path.resolve(serverDirectory, '../../.env') });
dotenv.config({ path: path.resolve(serverDirectory, '../.env') });

const [{ default: app }, { connectDB }] = await Promise.all([
  import('./app.js'),
  import('./config/db.js'),
]);

const port = Number(process.env.PORT) || 5000;

if (!process.env.DATABASE_URL || !process.env.DATABASE_URL_UNPOOLED || !process.env.JWT_SECRET || !process.env.NEON_REALTIME_SECRET) {
  throw new Error('DATABASE_URL, DATABASE_URL_UNPOOLED, JWT_SECRET, and NEON_REALTIME_SECRET must be set in the environment.');
}

await connectDB();
app.listen(port, () => console.log(`SplitEase API listening on port ${port}`));
