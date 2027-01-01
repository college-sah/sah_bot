import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors'
import { connectDB } from './config/db.js';
import cookieParser from "cookie-parser";

import dns from 'node:dns';
import router from './routes/user.routes.js';
import conversionRouter from './routes/conversionRoutes.js';

dotenv.config();

dns.setServers([
    '8.8.8.8',
    '8.8.4.4'
]);

const app = express();

// CORS
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

// Middleware
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/conversations', conversionRouter);
app.use('/api/auth', router);

// Home route
// app.get('/', (req, res) => {
//     res.send("hello world");
// });

// Error middleware (after routes)
app.use((error, req, res, next) => {
    console.error("Request failed:", error);

    if (res.headersSent) return next(error);

    res.status(error.status || 500).json({
        success: false,
        message: error.message || "Internal Server Error"
    });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.log("Server error:", error.message);
    }
};

startServer();