const { pool: db } = require('./src/db');

async function checkDatabase() {
    try {
        console.log('🔍 Checking database connection...');
        
        // Check if doctors table exists
        const [tables] = await db.execute("SHOW TABLES LIKE 'doctors'");
        console.log('Doctors table exists:', tables.length > 0);
        
        if (tables.length > 0) {
            // Check doctors count
            const [count] = await db.execute('SELECT COUNT(*) as count FROM doctors');
            console.log('Doctors in database:', count[0].count);
            
            // Show all doctors
            const [doctors] = await db.execute('SELECT * FROM doctors ORDER BY name');
            console.log('All doctors:', doctors);
        }
        
        // Check users table
        const [userTables] = await db.execute("SHOW TABLES LIKE 'users'");
        console.log('Users table exists:', userTables.length > 0);
        
        if (userTables.length > 0) {
            const [userCount] = await db.execute('SELECT COUNT(*) as count FROM users');
            console.log('Users in database:', userCount[0].count);
        }
        
        process.exit(0);
        
    } catch (error) {
        console.error('Database check error:', error);
        process.exit(1);
    }
}

checkDatabase();
