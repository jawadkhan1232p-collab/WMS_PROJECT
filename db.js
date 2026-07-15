const mysql = require('mysql2');

const db = mysql.createPool({
  host:     'localhost',
  user:     'root',         // Change to your MySQL username
  password: 'freefire1234',             // Change to your MySQL password
  database: 'warehouse_db', // Change to your DB name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
db.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
  } else {
    console.log('✅ Connected to MySQL database');
    connection.release();
  }
});

module.exports = db.promise(); // Use promise-based API



