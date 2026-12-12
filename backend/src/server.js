require('dotenv').config();
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5001;

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`GoPratle backend API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
