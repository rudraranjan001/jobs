import { Router } from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { pool } from "../utils/db.js";
import { history, saveTurn } from "../models/chat.model.js";
import { createAssistant, respond } from "../utils/jobAssistant.js";

const router = Router();
const active = new Set();

router.use(isAuthenticated, async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    try {
        const { rows } = await pool.query(
            "SELECT profile->'skills' AS skills FROM users WHERE _id = $1 AND role = 'student'", [req.id]);
        if (!rows.length) return res.status(403).json({ message: "Sign in with a job seeker account." });
        req.skills = Array.isArray(rows[0].skills) ? rows[0].skills : [];
        next();
    } catch {
        res.status(503).json({ message: "Couldn’t load your profile. Please try again." });
    }
});

router.get("/", async (req, res) => {
    try {
        res.json({ turns: await history(req.id), configured: Boolean(process.env.GEMINI_API_KEY) });
    } catch {
        res.status(503).json({ message: "Chat history is unavailable. Please try again." });
    }
});

router.post("/", async (req, res) => {
    const question = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!question || question.length > 2000) return res.status(400).json({ message: "Enter 1 to 2,000 characters." });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ message: "The assistant needs a Gemini API key on the server." });
    if (active.has(req.id)) return res.status(429).json({ message: "Please wait for your previous reply." });
    active.add(req.id);
    try {
        const turns = await history(req.id);
        const answer = await respond({ seeker: req.id, skills: req.skills, turns, question }, createAssistant());
        await saveTurn(req.id, question, answer);
        res.json({ question, answer });
    } catch (error) {
        console.error("Chat request failed", error.status || error.code || error.name);
        res.status(503).json({ message: "I couldn’t finish that request. Please try again shortly." });
    } finally {
        active.delete(req.id);
    }
});

router.delete("/", async (req, res) => {
    if (active.has(req.id)) return res.status(409).json({ message: "Wait for the reply before clearing chat." });
    try {
        await pool.query("DELETE FROM chat_turns WHERE seeker = $1", [req.id]);
        res.sendStatus(204);
    } catch {
        res.status(503).json({ message: "Couldn’t clear the conversation. Please try again." });
    }
});

export default router;
