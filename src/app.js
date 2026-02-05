import dotenv from 'dotenv';
dotenv.config();

import express from "express";
import cors from "cors";
import routes from "./routes/route.js";
import { handleWebhook } from "./controller/webhookController.js";
import { connectRedis } from "./helper/redis.js";
import { startWorker } from "./workers/batchWorker.js";

const app = express();

app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    maxAge: 600
}));

app.post('/webhook', express.raw({ type: ['application/json', 'application/webhook+json'] }), handleWebhook);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use("/", routes);

async function startServer() {
    try {
        await connectRedis();
        const PORT = process.env.PORT || 8080;
        const HOST = '0.0.0.0';

        app.listen(PORT, HOST, () => {
            console.log(`Server running on http://${HOST}:${PORT}`);
        });

        // Start worker in background
        startWorker().catch(err => console.error("Worker failed:", err));

    } catch (error) {
        console.error('Error starting server:', error);
        process.exit(1);
    }
}

startServer();