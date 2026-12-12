import express from "express";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import { pool } from "./utils/db.js";
import userRoute from "./routes/user.route.js";
import companyRoute from "./routes/company.route.js";
import jobRoute from "./routes/job.route.js";
import applicationRoute from "./routes/application.route.js";
import chatRoute from "./routes/chat.route.js";

dotenv.config({});

const app = express();

// middleware
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(cookieParser());
const corsOptions = {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials:true
}

app.use(cors(corsOptions));

const PORT = process.env.PORT || 3000;


// api's
app.use("/api/v1/user", userRoute);
app.use("/api/v1/company", companyRoute);
app.use("/api/v1/job", jobRoute);
app.use("/api/v1/application", applicationRoute);
app.use("/api/v1/chat", chatRoute);

if (process.env.SERVE_FRONTEND === "true") {
    const dist = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
    app.use("/api", (_req, res) => res.sendStatus(404));
    app.use(express.static(dist));
    app.get("*", (_req, res) => res.sendFile("index.html", { root: dist }));
}



await pool.query("SELECT 1 FROM applications LIMIT 0");
app.listen(PORT,()=>{
    console.log(`Server running at port ${PORT}`);
})
