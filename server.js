// Loads variables from a local .env file into process.env (for local development).
require("dotenv").config();
// Imports Express to create an HTTP API server.
const express = require("express");
// Imports CORS middleware so your frontend can call this backend.
const cors = require("cors");
// Imports bcrypt for secure password hashing.
const bcrypt = require("bcryptjs");
// Imports mysql2 in promise mode for async/await database queries.
const mysql = require("mysql2/promise");

// Creates the Express application object.
const app = express();
// Reads PORT from environment or uses 3000 as default.
const PORT = Number(process.env.PORT) || 3000;
// Reads allowed frontend origin from environment (used by CORS).
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
// Reads whether MySQL SSL should be enabled.
const MYSQL_SSL_ENABLED = process.env.MYSQL_SSL === "true";

// Enables CORS for requests from your frontend domain.
app.use(cors({ origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN }));
// Parses JSON request bodies so req.body contains JavaScript objects.
app.use(express.json());

// Creates a reusable MySQL connection pool for better performance.
const pool = mysql.createPool({
    // MySQL server hostname (for example your university host).
    host: process.env.MYSQL_HOST,
    // MySQL server port (usually 3306).
    port: Number(process.env.MYSQL_PORT) || 3306,
    // MySQL user name.
    user: process.env.MYSQL_USER,
    // MySQL password for the selected user.
    password: process.env.MYSQL_PASSWORD,
    // Database name where user accounts will be stored.
    database: process.env.MYSQL_DATABASE,
    // Enables SSL when required by remote MySQL servers.
    ssl: MYSQL_SSL_ENABLED ? { rejectUnauthorized: false } : undefined,
    // Maximum number of open connections in the pool.
    connectionLimit: 10
});

// Validates a basic email format.
function validateEmail(email) {
    // Returns true only if email roughly looks like name@domain.tld.
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Ensures the users table exists before serving requests.
async function initializeDatabase() {
    // Creates the users table if it does not already exist.
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) NOT NULL UNIQUE,
            email VARCHAR(255) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

// Handles account creation requests from frontend.
app.post("/api/register", async (req, res) => {
    // Reads user data from JSON body.
    const { username, email, password } = req.body;

    // Rejects request when any required field is missing.
    if (!username || !email || !password) {
        // Sends HTTP 400 with a readable message.
        return res.status(400).json({ message: "Username, email and password are required." });
    }

    // Rejects short usernames.
    if (username.length < 3) {
        // Sends HTTP 400 for invalid username length.
        return res.status(400).json({ message: "Username must have at least 3 characters." });
    }

    // Rejects invalid email format.
    if (!validateEmail(email)) {
        // Sends HTTP 400 for invalid email.
        return res.status(400).json({ message: "Email format is invalid." });
    }

    // Rejects weak short passwords.
    if (password.length < 6) {
        // Sends HTTP 400 for invalid password length.
        return res.status(400).json({ message: "Password must have at least 6 characters." });
    }

    try {
        // Creates a secure hash from the plain password.
        const passwordHash = await bcrypt.hash(password, 10);
        // Inserts new user row into MySQL users table.
        const [result] = await pool.query(
            "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
            [username.trim(), email.trim(), passwordHash]
        );
        // Sends success response with newly created user id.
        return res.status(201).json({ message: "Account created successfully.", userId: result.insertId });
    } catch (error) {
        // Handles duplicate username or duplicate email errors.
        if (error && error.code === "ER_DUP_ENTRY") {
            // Sends HTTP 409 conflict when unique value already exists.
            return res.status(409).json({ message: "Username or email already exists." });
        }
        // Sends HTTP 500 for unexpected server/database errors.
        return res.status(500).json({ message: "Server/database error while creating account." });
    }
});

// Handles login requests from frontend.
app.post("/api/login", async (req, res) => {
    // Reads credentials from JSON body.
    const { username, password } = req.body;

    // Rejects request when username or password is missing.
    if (!username || !password) {
        // Sends HTTP 400 for incomplete login request.
        return res.status(400).json({ message: "Username and password are required." });
    }

    try {
        // Fetches matching user by username.
        const [rows] = await pool.query("SELECT * FROM users WHERE username = ? LIMIT 1", [username.trim()]);
        // Gets first row or undefined when no user exists.
        const user = rows[0];

        // Rejects when username is not found.
        if (!user) {
            // Sends HTTP 401 for invalid credentials.
            return res.status(401).json({ message: "Invalid username or password." });
        }

        // Compares provided password with stored hash.
        const passwordMatches = await bcrypt.compare(password, user.password_hash);

        // Rejects when password does not match hash.
        if (!passwordMatches) {
            // Sends HTTP 401 for invalid credentials.
            return res.status(401).json({ message: "Invalid username or password." });
        }

        // Sends success response with safe user fields only.
        return res.status(200).json({
            message: "Login successful.",
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        // Sends HTTP 500 for unexpected login errors.
        return res.status(500).json({ message: "Server/database error while logging in." });
    }
});

// Health-check endpoint for Render and quick diagnostics.
app.get("/api/health", async (req, res) => {
    try {
        // Runs a tiny test query to verify database connectivity.
        await pool.query("SELECT 1");
        // Responds with healthy status when DB works.
        return res.status(200).json({ status: "ok", database: "connected" });
    } catch (error) {
        // Responds with unhealthy status when DB is unreachable.
        return res.status(500).json({ status: "error", database: "disconnected" });
    }
});

// Starts the API server after database initialization succeeds.
initializeDatabase()
    .then(() => {
        // Starts listening for HTTP requests.
        app.listen(PORT, () => {
            // Prints startup info to logs.
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        // Logs initialization error for debugging.
        console.error("Failed to initialize database:", error);
        // Exits process because server cannot work without database.
        process.exit(1);
    });
