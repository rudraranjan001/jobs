import { pool } from "../utils/db.js";

export const User = {
    async byEmail(email) {
        const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        return result.rows[0];
    },
    async create({ fullname, email, phoneNumber, password, role, profile }) {
        await pool.query(`INSERT INTO users (fullname,email,"phoneNumber",password,role,profile)
            VALUES ($1,$2,$3,$4,$5,$6)`, [fullname,email,phoneNumber,password,role,{ skills: [], ...profile }]);
    },
    async resume(owner, viewer) {
        const result = await pool.query(`SELECT u.profile->>'resume' AS url
            FROM users u
            WHERE u._id = $1 AND ($1 = $2 OR EXISTS (
                SELECT 1 FROM applications a JOIN jobs j ON a.job = j._id
                JOIN users recruiter ON recruiter._id = j.created_by
                WHERE a.applicant = u._id AND j.created_by = $2 AND recruiter.role = 'recruiter'
            ))`, [owner, viewer]);
        return result.rows[0];
    },
    async update(id, { fullname, email, phoneNumber, profile }) {
        const result = await pool.query(`UPDATE users SET fullname = COALESCE($2, fullname),
            email = COALESCE($3, email), "phoneNumber" = COALESCE($4, "phoneNumber"),
            profile = profile || $5::jsonb, "updatedAt" = now() WHERE _id = $1
            RETURNING _id, fullname, email, "phoneNumber", role, profile`,
            [id, fullname || null, email || null, phoneNumber || null, profile]);
        return result.rows[0];
    }
};
