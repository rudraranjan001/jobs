import { pool } from "../utils/db.js";

export const applicationIds = `ARRAY(SELECT a._id FROM applications a
    WHERE a.job = j._id ORDER BY a."createdAt", a._id)`;
const listQuery = `SELECT j.*, to_jsonb(c) AS company, ${applicationIds} AS applications
    FROM jobs j JOIN companies c ON c._id = j.company`;

export const Job = {
    async create({ title, description, requirements, salary, location, jobType, experienceLevel, position, company, created_by }) {
        const result = await pool.query(`INSERT INTO jobs (title,description,requirements,salary,
            location,"jobType","experienceLevel",position,company,created_by)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
            [title,description,requirements,salary,location,jobType,experienceLevel,position,company,created_by]);
        return { ...result.rows[0], applications: [] };
    },
    async search(keyword) {
        return (await pool.query(`${listQuery} WHERE j.title ~* $1 OR j.description ~* $1
            ORDER BY j."createdAt" DESC`, [keyword])).rows;
    },
    async byOwner(id) {
        return (await pool.query(`${listQuery} WHERE j.created_by = $1 ORDER BY j."createdAt" DESC`, [id])).rows;
    },
    async byId(id) {
        const result = await pool.query(`SELECT j.*, ARRAY(SELECT to_jsonb(a) FROM applications a
            WHERE a.job = j._id ORDER BY a."createdAt", a._id) AS applications FROM jobs j WHERE j._id = $1`, [id]);
        return result.rows[0];
    }
};
