const mysql = require('mysql2/promise');

async function addAgeColumn() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'sai123',
      port: 3006,
      database: 'medicalaisystem'
    });

    console.log('Connected to database, adding age column...');

    // Check if age column exists
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'medicalaisystem' 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'age'
    `);

    if (columns.length === 0) {
      // Add age column
      await connection.execute(`
        ALTER TABLE users 
        ADD COLUMN age INT UNSIGNED NULL AFTER guardian_phone
      `);
      console.log('✓ Added age column to users table');
    } else {
      console.log('✓ Age column already exists');
    }

    // Check if date_of_birth column exists
    const [dobColumns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'medicalaisystem' 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'date_of_birth'
    `);

    if (dobColumns.length === 0) {
      // Add date_of_birth column
      await connection.execute(`
        ALTER TABLE users 
        ADD COLUMN date_of_birth DATE NULL AFTER guardian_phone
      `);
      console.log('✓ Added date_of_birth column to users table');
    } else {
      console.log('✓ date_of_birth column already exists');
    }

    await connection.end();
    console.log('Database schema updated successfully!');

  } catch (error) {
    console.error('Error updating database:', error);
    process.exit(1);
  }
}

addAgeColumn();
