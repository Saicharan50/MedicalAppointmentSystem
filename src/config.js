require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: () => process.env.JWT_SECRET || 'dev-insecure',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'medicalaisystem',
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
  },
  doctor: {
    email: process.env.DOCTOR_EMAIL || 'doctor@medicalai.com',
    password: process.env.DOCTOR_PASSWORD || 'doctor123',
  }
};
