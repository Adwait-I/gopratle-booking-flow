require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./services/seedService');

async function runSeed() {
  try {
    await connectDB();
    const requirements = await seedDatabase();
    console.log(`Seeded ${requirements.length} event requirements successfully.`);
    for (const req of requirements) {
      console.log(
        ` - ${req.title} (${req.city}) | Status: ${req.status} | Proposals: ${req.proposals.length} | Audit Logs: ${req.auditLogs.length}`
      );
    }
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

runSeed();
