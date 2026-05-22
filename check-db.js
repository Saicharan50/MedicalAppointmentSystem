const { pool } = require('./src/db');

async function checkDatabase() {
    try {
        console.log('🔍 Checking database connection...');
        
        // Check if doctors table exists
        const [tables] = await pool.execute("SHOW TABLES LIKE 'doctors'");
        console.log('Doctors table exists:', tables.length > 0);
        
        if (tables.length > 0) {
            // Check doctors count
            const [count] = await pool.execute('SELECT COUNT(*) as count FROM doctors');
            console.log('Doctors in database:', count[0].count);
            
            // Show all doctors
            const [doctors] = await pool.execute('SELECT * FROM doctors ORDER BY name');
            console.log('All doctors:', doctors);
            
            // If no doctors, let's add them
            if (count[0].count === 0) {
                console.log('No doctors found, adding sample doctors...');
                await pool.execute(`
                    INSERT INTO doctors (name, specialty, hospital, phone, email, bio) VALUES
                    ('Dr. Ananya Sharma', 'General Medicine', 'City General Hospital', '+91-9000010001', 'ananya.sharma@hospital.in', 'Primary care and preventive health.'),
                    ('Dr. Rohit Verma', 'Cardiology', 'Heart Care Institute', '+91-9000010002', 'rohit.verma@hospital.in', 'Chest pain, hypertension, and heart health.'),
                    ('Dr. Priya Nair', 'Dermatology', 'Skin & Wellness Clinic', '+91-9000010003', 'priya.nair@clinic.in', 'Skin conditions and allergies.'),
                    ('Dr. Amit Kumar', 'Orthopedics', 'Bone & Joint Hospital', '+91-9000010004', 'amit.kumar@hospital.in', 'Bone injuries and joint problems.'),
                    ('Dr. Sneha Reddy', 'Pediatrics', 'Childrens Medical Center', '+91-9000010005', 'sneha.reddy@hospital.in', 'Child healthcare and vaccinations.'),
                    ('Dr. Vikram Singh', 'Neurology', 'Brain & Spine Institute', '+91-9000010006', 'vikram.singh@hospital.in', 'Neurological disorders and brain health.')
                `);
                console.log('Sample doctors added successfully!');
            }
        }
        
        // Check users table
        const [userTables] = await pool.execute("SHOW TABLES LIKE 'users'");
        console.log('Users table exists:', userTables.length > 0);
        
        if (userTables.length > 0) {
            const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
            console.log('Users in database:', userCount[0].count);
        }
        
        console.log('✅ Database check complete!');
        process.exit(0);
        
    } catch (error) {
        console.error('Database check error:', error);
        process.exit(1);
    }
}

checkDatabase();
