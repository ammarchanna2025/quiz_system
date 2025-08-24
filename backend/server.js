// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// MySQL connection configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'quiz_system',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database and tables
async function initializeDatabase() {
    try {
        // Create database if it doesn't exist
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password
        });
        
        await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        await connection.end();

        // Create tables
        await createTables();
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Error initializing database:', error);
    }
}

async function createTables() {
    try {
        // Create questions table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS questions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                question_text TEXT NOT NULL,
                option_a VARCHAR(255) NOT NULL,
                option_b VARCHAR(255) NOT NULL,
                option_c VARCHAR(255) NOT NULL,
                option_d VARCHAR(255) NOT NULL,
                correct_option INT NOT NULL CHECK (correct_option IN (0,1,2,3)),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Create quiz_results table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS quiz_results (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_name VARCHAR(255) NOT NULL,
                user_email VARCHAR(255) NOT NULL,
                score INT NOT NULL,
                correct_answers INT NOT NULL,
                wrong_answers INT NOT NULL,
                total_questions INT NOT NULL,
                time_taken INT NOT NULL,
                answers JSON,
                completed_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Insert sample questions if table is empty
        const [rows] = await pool.execute('SELECT COUNT(*) as count FROM questions');
        if (rows[0].count === 0) {
            await insertSampleQuestions();
        }

        console.log('Tables created successfully');
    } catch (error) {
        console.error('Error creating tables:', error);
    }
}

async function insertSampleQuestions() {
    const sampleQuestions = [
        {
            question: "What is the capital of France?",
            options: ["London", "Berlin", "Paris", "Madrid"],
            correct: 2
        },
        {
            question: "Which programming language is known as the 'language of the web'?",
            options: ["Python", "JavaScript", "Java", "C++"],
            correct: 1
        },
        {
            question: "What does HTML stand for?",
            options: ["Hyperlink Text Markup Language", "Home Tool Markup Language", "HyperText Markup Language", "Hyperlink Tool Markup Language"],
            correct: 2
        },
        {
            question: "Which planet is known as the Red Planet?",
            options: ["Venus", "Mars", "Jupiter", "Saturn"],
            correct: 1
        },
        {
            question: "What is the largest mammal in the world?",
            options: ["Elephant", "Blue Whale", "Giraffe", "Hippopotamus"],
            correct: 1
        },
        {
            question: "What is the chemical symbol for gold?",
            options: ["Go", "Gd", "Au", "Ag"],
            correct: 2
        },
        {
            question: "Which year did World War II end?",
            options: ["1944", "1945", "1946", "1947"],
            correct: 1
        },
        {
            question: "What is the smallest unit of matter?",
            options: ["Molecule", "Atom", "Electron", "Proton"],
            correct: 1
        },
        {
            question: "Who painted the Mona Lisa?",
            options: ["Vincent van Gogh", "Pablo Picasso", "Leonardo da Vinci", "Michelangelo"],
            correct: 2
        },
        {
            question: "What is the speed of light in vacuum?",
            options: ["300,000 km/s", "150,000 km/s", "450,000 km/s", "600,000 km/s"],
            correct: 0
        }
    ];

    for (const q of sampleQuestions) {
        await pool.execute(
            'INSERT INTO questions (question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?)',
            [q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.correct]
        );
    }
    
    console.log('Sample questions inserted');
}

// Routes

// Get all questions
app.get('/api/questions', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM questions ORDER BY RAND() LIMIT 5');
        
        const questions = rows.map(row => ({
            id: row.id,
            question: row.question_text,
            options: [row.option_a, row.option_b, row.option_c, row.option_d],
            correct: row.correct_option
        }));
        
        res.json({
            success: true,
            data: questions
        });
    } catch (error) {
        console.error('Error fetching questions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching questions',
            error: error.message
        });
    }
});

// Get specific question by ID
app.get('/api/questions/:id', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM questions WHERE id = ?', [req.params.id]);
        
        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Question not found'
            });
        }
        
        const question = {
            id: rows[0].id,
            question: rows[0].question_text,
            options: [rows[0].option_a, rows[0].option_b, rows[0].option_c, rows[0].option_d],
            correct: rows[0].correct_option
        };
        
        res.json({
            success: true,
            data: question
        });
    } catch (error) {
        console.error('Error fetching question:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching question',
            error: error.message
        });
    }
});

// Submit quiz result
app.post('/api/quiz/submit', async (req, res) => {
    try {
        const {
            userName,
            userEmail,
            score,
            correctAnswers,
            wrongAnswers,
            totalQuestions,
            timeTaken,
            answers,
            completedAt
        } = req.body;

        // Validate required fields
        if (!userName || !userEmail || score === undefined || !answers) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        // Format the datetime for MySQL
        const formatDateForMySQL = (dateValue) => {
            const date = dateValue ? new Date(dateValue) : new Date();
            // Convert to MySQL DATETIME format: YYYY-MM-DD HH:MM:SS
            return date.toISOString().slice(0, 19).replace('T', ' ');
        };

        const [result] = await pool.execute(
            `INSERT INTO quiz_results
             (user_name, user_email, score, correct_answers, wrong_answers, total_questions, time_taken, answers, completed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userName,
                userEmail,
                score,
                correctAnswers || 0,
                wrongAnswers || 0,
                totalQuestions || 0,
                timeTaken || 0,
                JSON.stringify(answers),
                formatDateForMySQL(completedAt)
            ]
        );

        res.json({
            success: true,
            message: 'Quiz result saved successfully',
            data: {
                resultId: result.insertId,
                score: score,
                correctAnswers: correctAnswers
            }
        });
    } catch (error) {
        console.error('Error saving quiz result:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving quiz result',
            error: error.message
        });
    }
});

// Get quiz results by email
app.get('/api/results/:email', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM quiz_results WHERE user_email = ? ORDER BY completed_at DESC',
            [req.params.email]
        );
        
        res.json({
            success: true,
            data: rows
        });
    } catch (error) {
        console.error('Error fetching results:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching results',
            error: error.message
        });
    }
});

// Get all quiz results (admin endpoint)
app.get('/api/admin/results', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const [rows] = await pool.execute(
            'SELECT * FROM quiz_results ORDER BY completed_at DESC LIMIT ? OFFSET ?',
            [limit, offset]
        );
        
        const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM quiz_results');
        const total = countResult[0].total;
        
        res.json({
            success: true,
            data: rows,
            pagination: {
                page: page,
                limit: limit,
                total: total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching all results:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching results',
            error: error.message
        });
    }
});

// Add new question (admin endpoint)
app.post('/api/admin/questions', async (req, res) => {
    try {
        const { question, options, correct } = req.body;
        
        if (!question || !options || options.length !== 4 || correct === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Invalid question data. Question, 4 options, and correct answer index required.'
            });
        }

        const [result] = await pool.execute(
            'INSERT INTO questions (question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?)',
            [question, options[0], options[1], options[2], options[3], correct]
        );

        res.json({
            success: true,
            message: 'Question added successfully',
            data: {
                questionId: result.insertId
            }
        });
    } catch (error) {
        console.error('Error adding question:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding question',
            error: error.message
        });
    }
});

// Update question (admin endpoint)
app.put('/api/admin/questions/:id', async (req, res) => {
    try {
        const { question, options, correct } = req.body;
        const questionId = req.params.id;
        
        if (!question || !options || options.length !== 4 || correct === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Invalid question data. Question, 4 options, and correct answer index required.'
            });
        }

        const [result] = await pool.execute(
            'UPDATE questions SET question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_option = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [question, options[0], options[1], options[2], options[3], correct, questionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Question not found'
            });
        }

        res.json({
            success: true,
            message: 'Question updated successfully'
        });
    } catch (error) {
        console.error('Error updating question:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating question',
            error: error.message
        });
    }
});

// Delete question (admin endpoint)
app.delete('/api/admin/questions/:id', async (req, res) => {
    try {
        const [result] = await pool.execute('DELETE FROM questions WHERE id = ?', [req.params.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Question not found'
            });
        }

        res.json({
            success: true,
            message: 'Question deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting question:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting question',
            error: error.message
        });
    }
});

// Get quiz statistics
app.get('/api/stats', async (req, res) => {
    try {
        const [totalResults] = await pool.execute('SELECT COUNT(*) as total FROM quiz_results');
        const [totalQuestions] = await pool.execute('SELECT COUNT(*) as total FROM questions');
        const [avgScore] = await pool.execute('SELECT AVG(score) as average FROM quiz_results');
        const [topScores] = await pool.execute('SELECT user_name, score, completed_at FROM quiz_results ORDER BY score DESC, time_taken ASC LIMIT 10');
        
        res.json({
            success: true,
            data: {
                totalAttempts: totalResults[0].total,
                totalQuestions: totalQuestions[0].total,
                averageScore: Math.round(avgScore[0].average || 0),
                topScores: topScores
            }
        });
    } catch (error) {
        console.error('Error fetching statistics:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        await pool.execute('SELECT 1');
        res.json({
            success: true,
            message: 'Server and database are healthy',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: error.message
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Helper: try listening on a port and, if in use, try subsequent ports up to a limit
function listenWithRetries(startPort, maxAttempts = 5) {
    return new Promise((resolve, reject) => {
        let attemptsLeft = maxAttempts;
        let port = startPort;

        const tryListen = () => {
            const server = app.listen(port);

            server.once('listening', () => {
                server.removeAllListeners('error');
                resolve({ server, port });
            });

            server.once('error', (err) => {
                if (err && err.code === 'EADDRINUSE' && attemptsLeft > 0) {
                    console.warn(`Port ${port} is in use. Trying port ${port + 1}...`);
                    attemptsLeft -= 1;
                    port += 1;
                    // give a tiny delay before retrying
                    setTimeout(tryListen, 200);
                } else {
                    reject(err);
                }
            });
        };

        tryListen();
    });
}

// Start server with port-retry to avoid process crash when the port is already in use
async function startServer() {
    try {
        await initializeDatabase();

        const maxAttempts = 10; // configurable number of ports to try
        const { server, port: boundPort } = await listenWithRetries(Number(PORT), maxAttempts);

        console.log(`Quiz API Server running on port ${boundPort}`);
        console.log(`Health check: http://localhost:${boundPort}/api/health`);
        console.log(`Get questions: http://localhost:${boundPort}/api/questions`);
        console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);

        // If needed elsewhere, you can export or use `server` variable here.
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nReceived SIGINT. Gracefully shutting down...');
    await pool.end();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\nReceived SIGTERM. Gracefully shutting down...');
    await pool.end();
    process.exit(0);
});

startServer();