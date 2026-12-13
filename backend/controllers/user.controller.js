import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";
import { discardResume, readResume, storeResume } from "../utils/resume.js";

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
});

export const register = async (req, res) => {
    try {
        const { fullname, email, phoneNumber, password, role } = req.body;
         
        if (!fullname || !email || !phoneNumber || !password || !role) {
            return res.status(400).json({
                message: "Something is missing",
                success: false
            });
        };
        const file = req.file;
        let cloudResponse;
        if (file) {
            const fileUri = getDataUri(file);
            cloudResponse = await cloudinary.uploader.upload(fileUri.content);
        }

        const user = await User.byEmail(email);
        if (user) {
            return res.status(400).json({
                message: 'User already exist with this email.',
                success: false,
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            fullname,
            email,
            phoneNumber,
            password: hashedPassword,
            role,
            profile:{
                profilePhoto: cloudResponse ? cloudResponse.secure_url : "",
            }
        });

        return res.status(201).json({
            message: "Account created successfully.",
            success: true
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(400).json({ message: "User already exists with this email.", success: false });
        }
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}

export const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;
        
        if (!email || !password || !role) {
            return res.status(400).json({
                message: "Something is missing",
                success: false
            });
        };
        let user = await User.byEmail(email);
        if (!user) {
            return res.status(400).json({
                message: "Incorrect email or password.",
                success: false,
            })
        }
        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(400).json({
                message: "Incorrect email or password.",
                success: false,
            })
        };
        // check role is correct or not
        if (role !== user.role) {
            return res.status(400).json({
                message: "Account doesn't exist with current role.",
                success: false
            })
        };

        const tokenData = {
            userId: user._id
        }
        const token = await jwt.sign(tokenData, process.env.SECRET_KEY, { expiresIn: '1d' });

        user = {
            _id: user._id,
            fullname: user.fullname,
            email: user.email,
            phoneNumber: user.phoneNumber,
            role: user.role,
            profile: user.profile
        }

        return res.status(200).cookie("token", token, { ...cookieOptions(), maxAge: 86400000 }).json({
            message: `Welcome back ${user.fullname}`,
            user,
            success: true
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}

export const logout = async (req, res) => {
    try {
        return res.status(200).clearCookie("token", cookieOptions()).json({
            message: "Logged out successfully.",
            success: true
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}

export const openResume = async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
        const resume = await User.resume(req.params.id, req.id);
        if (!resume?.url) return res.status(404).send("Resume unavailable.");
        const pdf = await readResume(resume.url);
        if (pdf) {
            return res.set({
                "Content-Type": "application/pdf",
                "Content-Disposition": 'inline; filename="resume.pdf"',
                "X-Content-Type-Options": "nosniff"
            }).send(pdf);
        }
    } catch (error) {
        console.error("Resume retrieval failed", error.code || error.name);
    }
    return res.status(502).type("text").send("Could not retrieve the PDF. Try again or have the candidate upload a new copy from Profile.");
};

export const updateProfile = async (req, res) => {
    let pendingResume;
    try {
        const { fullname, email, phoneNumber, bio, skills } = req.body;
        
        const file = req.file;
        const profile = {};
        if (bio) profile.bio = bio;
        if (skills) profile.skills = skills.split(",");
        if (file) {
            pendingResume = await storeResume(file.buffer);
            // Store the asset location without the reusable delivery signature.
            profile.resume = pendingResume.secure_url.replace(/\/authenticated\/s--[^/]+--\//, "/authenticated/");
            profile.resumeOriginalName = file.originalname;
        }
        const user = await User.update(req.id, { fullname, email, phoneNumber, profile });

        if (!user) {
            return res.status(400).json({
                message: "User not found.",
                success: false
            })
        }
        pendingResume = null;
        return res.status(200).json({
            message:"Profile updated successfully.",
            user,
            success:true
        })
    } catch (error) {
        if (error.code === "23505") {
            return res.status(400).json({ message: "User already exists with this email.", success: false });
        }
        console.error("Profile update failed", error.code || error.http_code || error.name);
        return res.status(500).json({ message: "Could not save your profile. Please try again.", success: false });
    } finally {
        if (pendingResume) await discardResume(pendingResume);
    }
}
