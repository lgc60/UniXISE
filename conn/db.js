const mysql = require("mysql2/promise");


const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'nlearning',
    waitForConnections: true,
    connectionLimit: 10
});

// export del db
module.exports = db;