import express from "express";
import cors from "cors";
import routes from "./routes/route.js";

const app = express();
app.use(cors({
    origin: "*"
}));

// For webhook endpoint, we need raw body for signature verification
app.use('/webhook', express.raw({ type: 'application/json' }));

// For all other routes, use JSON parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use("/", routes);

async function startServer() {
    try {
        const PORT = process.env.PORT || 3000;
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Error starting server:', error);
        process.exit(1);
    }
}

startServer();