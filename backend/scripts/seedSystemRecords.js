const mongoose = require('mongoose');
const Record = require('../models/Record');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function seedSystemRecords() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if system records already exist
    const existingCount = await Record.countDocuments({ recordType: 'SYSTEM' });
    if (existingCount > 0) {
      console.log(`⚠️  Found ${existingCount} existing system records`);
      const readline = require('readline').createInterface({
        input: process.stdin,
        output: process.stdout
      });

      readline.question('Do you want to delete existing records and re-seed? (yes/no): ', async (answer) => {
        if (answer.toLowerCase() === 'yes') {
          await Record.deleteMany({ recordType: 'SYSTEM' });
          console.log('🗑️  Deleted existing system records');
          await loadRecords();
        } else {
          console.log('❌ Seeding cancelled');
          process.exit(0);
        }
        readline.close();
      });
    } else {
      await loadRecords();
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

async function loadRecords() {
  const records = [];
  const csvPath = path.join(__dirname, '../sample-data/system-records.csv');

  if (!fs.existsSync(csvPath)) {
    console.error('❌ system-records.csv not found at:', csvPath);
    process.exit(1);
  }

  fs.createReadStream(csvPath)
    .pipe(csv())
    .on('data', (row) => {
      records.push({
        transactionId: row['Transaction ID'],
        amount: parseFloat(row.Amount),
        referenceNumber: row['Reference Number'],
        transactionDate: new Date(row.Date),
        recordType: 'SYSTEM',
        additionalData: new Map([
          ['description', row.Description],
          ['status', row.Status]
        ])
      });
    })
    .on('end', async () => {
      try {
        const result = await Record.insertMany(records);
        console.log(`✅ Successfully seeded ${result.length} system records`);
        process.exit(0);
      } catch (error) {
        console.error('❌ Error inserting records:', error);
        process.exit(1);
      }
    })
    .on('error', (error) => {
      console.error('❌ Error reading CSV:', error);
      process.exit(1);
    });
}

// Run the seeding
seedSystemRecords();
