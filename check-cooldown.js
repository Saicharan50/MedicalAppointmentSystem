require('dotenv').config();
const { pool } = require('./src/db');

async function checkCooldownStatus() {
    const conn = await pool.getConnection();
    try {
        console.log('🔍 Checking Emergency Cooldown Status...\n');
        
        // Check recent emergency events
        const [events] = await conn.query(`
            SELECT user_id, full_name, reason, source, created_at,
                   TIMESTAMPDIFF(MINUTE, created_at, NOW()) as minutes_ago
            FROM emergency_events ee
            JOIN users u ON ee.user_id = u.id
            ORDER BY created_at DESC
            LIMIT 10
        `);
        
        console.log('📋 Recent Emergency Events:');
        events.forEach(event => {
            const status = event.minutes_ago < 15 ? '🔥 IN COOLDOWN' : '✅ Ready';
            console.log(`${status} ${event.full_name}: ${event.reason} (${event.minutes_ago} min ago)`);
        });
        
        // Check user phone numbers
        const [users] = await conn.query(`
            SELECT id, full_name, phone, guardian_phone 
            FROM users 
            WHERE phone LIKE 'undef%' OR guardian_phone LIKE 'undef%'
        `);
        
        if (users.length > 0) {
            console.log('\n❌ Users with Invalid Phone Numbers:');
            users.forEach(user => {
                console.log(`📵 ${user.full_name} (ID: ${user.id})`);
                console.log(`   Phone: ${user.phone}`);
                console.log(`   Guardian: ${user.guardian_phone}`);
            });
        } else {
            console.log('\n✅ All phone numbers look valid');
        }
        
    } catch (error) {
        console.error('Error:', error);
    } finally {
        conn.release();
    }
}

checkCooldownStatus();
