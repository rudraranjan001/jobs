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
    async update(id, { fullname, email, phoneNumber, profile }) {
        const result = await pool.query(`UPDATE users SET fullname = COALESCE($2, fullname),
            email = COALESCE($3, email), "phoneNumber" = COALESCE($4, "phoneNumber"),
            profile = profile || $5::jsonb, "updatedAt" = now() WHERE _id = $1
            RETURNING _id, fullname, email, "phoneNumber", role, profile`,
            [id, fullname || null, email || null, phoneNumber || null, profile]);
        return result.rows[0];
    }
};
