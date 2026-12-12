import { pool } from "../utils/db.js";
import { applicationIds } from "./job.model.js";

export const Application = {
    async apply(job, applicant) {
        const result = await pool.query(`INSERT INTO applications (job, applicant) VALUES ($1,$2)
            ON CONFLICT (job, applicant) DO NOTHING RETURNING _id`, [job, applicant]);
        return result.rowCount === 1;
    },
    async byApplicant(id) {
        const result = await pool.query(`SELECT a.*, to_jsonb(j) || jsonb_build_object(
            'company', to_jsonb(c), 'applications', ${applicationIds}) AS job
            FROM applications a JOIN jobs j ON j._id = a.job JOIN companies c ON c._id = j.company
            WHERE a.applicant = $1 ORDER BY a."createdAt" DESC`, [id]);
        return result.rows;
    },
    async applicants(jobId) {
        const result = await pool.query(`SELECT j.*, ARRAY(SELECT to_jsonb(a) ||
            jsonb_build_object('applicant', to_jsonb(u) - 'password') FROM applications a
            JOIN users u ON u._id = a.applicant WHERE a.job = j._id ORDER BY a."createdAt" DESC)
            AS applications FROM jobs j WHERE j._id = $1`, [jobId]);
        return result.rows[0];
    },
    async updateStatus(id, status) {
        const result = await pool.query(`UPDATE applications SET status = $2, "updatedAt" = now()
            WHERE _id = $1`, [id,status]);
        return result.rowCount === 1;
    }
};
