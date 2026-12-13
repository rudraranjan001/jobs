import express from "express";
import { login, logout, register, updateProfile, openResume } from "../controllers/user.controller.js";
import { uploadResume } from "../utils/resume.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { singleUpload } from "../middlewares/mutler.js";
 
const router = express.Router();

router.route("/register").post(singleUpload,register);
router.route("/login").post(login);
router.route("/logout").get(logout);
router.post("/profile/update", isAuthenticated, uploadResume, updateProfile);
router.get("/resume/:id", isAuthenticated, openResume);

export default router;

