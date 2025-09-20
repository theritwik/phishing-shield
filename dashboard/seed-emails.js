#!/usr/bin/env node

/**
 * Phishing Shield - Email Seeding Script
 * Seeds the scan history with sample legitimate and phishing emails
 */

const fs = require('fs');
const path = require('path');

// Configuration
const API_BASE = process.env.API_BASE || 'http://localhost:8080';
const SEED_FILE = path.join(__dirname, 'seed-emails.json');
const DELAY_BETWEEN_REQUESTS = 1000; // 1 second delay between requests

/**
 * Sleep utility function
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * POST email content to /scan endpoint
 */
async function scanEmail(email) {
    const content = `${email.subject}\n\n${email.body}`;
    
    try {
        const response = await fetch(`${API_BASE}/scan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                content,
                metadata: {
                    from: email.from,
                    subject: email.subject,
                    seedId: email.id,
                    type: email.type
                }
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        return result;
    } catch (error) {
        console.error(`❌ Failed to scan email ${email.id}:`, error.message);
        return null;
    }
}

/**
 * Load and process seed emails
 */
async function seedEmails() {
    console.log('🌱 Starting email seeding process...\n');

    // Load seed data
    let seedEmails;
    try {
        const seedData = fs.readFileSync(SEED_FILE, 'utf8');
        seedEmails = JSON.parse(seedData);
        console.log(`📧 Loaded ${seedEmails.length} seed emails`);
    } catch (error) {
        console.error('❌ Failed to load seed emails:', error.message);
        process.exit(1);
    }

    // Check API connectivity
    try {
        console.log(`🔗 Testing connection to ${API_BASE}...`);
        const healthResponse = await fetch(`${API_BASE}/health`);
        if (healthResponse.ok) {
            console.log('✅ API connection successful\n');
        } else {
            console.log('⚠️  API health check failed, but proceeding...\n');
        }
    } catch (error) {
        console.log('⚠️  Could not connect to API, but proceeding...\n');
    }

    // Process emails
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < seedEmails.length; i++) {
        const email = seedEmails[i];
        const progress = `[${i + 1}/${seedEmails.length}]`;
        
        console.log(`${progress} Processing: ${email.subject}`);
        console.log(`   From: ${email.from}`);
        console.log(`   Type: ${email.type} (expected: ${email.expectedLevel})`);
        
        const result = await scanEmail(email);
        
        if (result) {
            console.log(`   Result: ${result.level} risk level`);
            console.log(`   Reasons: ${result.reasons?.slice(0, 2).join(', ')}${result.reasons?.length > 2 ? '...' : ''}`);
            console.log('   ✅ Successfully seeded\n');
            successCount++;
        } else {
            console.log('   ❌ Failed to seed\n');
            failCount++;
        }

        // Add delay between requests to avoid overwhelming the API
        if (i < seedEmails.length - 1) {
            await sleep(DELAY_BETWEEN_REQUESTS);
        }
    }

    // Summary
    console.log('🎯 Seeding Summary:');
    console.log(`   ✅ Successfully seeded: ${successCount}`);
    console.log(`   ❌ Failed: ${failCount}`);
    console.log(`   📊 Success rate: ${Math.round((successCount / seedEmails.length) * 100)}%`);

    if (successCount > 0) {
        console.log(`\n🚀 Visit your dashboard at http://localhost:3000/dashboard to see the seeded scan history!`);
        console.log(`📬 Demo mailbox available at http://localhost:3000/demo-mailbox`);
    }
}

/**
 * Main execution
 */
async function main() {
    console.log('====================================');
    console.log('🛡️  Phishing Shield Email Seeder');
    console.log('====================================\n');

    try {
        await seedEmails();
        console.log('\n✅ Seeding process completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Seeding process failed:', error.message);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n⚠️  Seeding interrupted by user');
    process.exit(1);
});

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
    console.error('❌ This script requires Node.js 18+ with built-in fetch support');
    console.error('   Please upgrade your Node.js version or install node-fetch');
    process.exit(1);
}

// Run the seeder
if (require.main === module) {
    main();
}

module.exports = { seedEmails, scanEmail };