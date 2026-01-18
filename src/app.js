import dotenv from 'dotenv';
dotenv.config();

import express from "express";
import cors from "cors";
import routes from "./routes/route.js";
import { handleWebhook } from "./controller/webhookController.js";

const app = express();
app.use(cors({
    origin: "*"
}));

app.post('/webhook', express.raw({ type: ['application/json', 'application/webhook+json'] }), handleWebhook);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use("/", routes);
 
async function startServer() {
    try {
        const PORT = process.env.PORT || 8080;
        const HOST = '0.0.0.0';
        
        app.listen(PORT, HOST, () => {
            console.log(`Server running on http://${HOST}:${PORT}`);
        });
    } catch (error) {
        console.error('Error starting server:', error);
        process.exit(1);
    }
}

startServer();