import { pool } from "../utils/db.js";

export const Company = {
    async create({ name, userId }) {
        const result = await pool.query(`INSERT INTO companies (name, "userId") VALUES ($1,$2)
            ON CONFLICT (name) DO NOTHING RETURNING *`, [name, userId]);
        return result.rows[0];
    },
    async byOwner(id) {
        return (await pool.query('SELECT * FROM companies WHERE "userId" = $1', [id])).rows;
    },
    async byId(id) {
        return (await pool.query("SELECT * FROM companies WHERE _id = $1", [id])).rows[0];
    },
    async update(id, { name, description, website, location, logo }) {
        const result = await pool.query(`UPDATE companies SET name = COALESCE($2,name),
            description = COALESCE($3,description), website = COALESCE($4,website),
            location = COALESCE($5,location), logo = COALESCE($6,logo), "updatedAt" = now()
            WHERE _id = $1 RETURNING *`, [id, name, description, website, location, logo]);
        return result.rows[0];
    }
};
