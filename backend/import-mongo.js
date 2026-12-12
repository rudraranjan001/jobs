import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pool } from "./utils/db.js";

// mongoexport --jsonArray uses relaxed Extended JSON for ObjectIds and dates.
function unwrap(_key, value) {
    if (value && typeof value === "object" && Object.keys(value).length === 1) {
        if (typeof value.$oid === "string") return value.$oid;
        if (typeof value.$date === "string") return value.$date;
    }
    return value;
}

const columns = {
    users: ["fullname", "email", "phoneNumber", "password", "role", "profile"],
    companies: ["name", "description", "website", "location", "logo", "userId"],
    jobs: ["title", "description", "requirements", "salary", "experienceLevel", "location", "jobType", "position", "company", "created_by"],
    applications: ["job", "applicant", "status"]
};

const directory = process.argv[2];
if (!directory) throw new Error("Usage: npm run db:import -- <export-directory>");
const client = await pool.connect();
try {
    await client.query("BEGIN");
    await client.query("LOCK TABLE users, companies, jobs, applications IN SHARE ROW EXCLUSIVE MODE");
    for (const [table, fields] of Object.entries(columns)) {
        if ((await client.query(`SELECT 1 FROM ${table} LIMIT 1`)).rowCount) {
            throw new Error(`Import requires an empty destination. ${table} already contains records.`);
        }
        const contents = await readFile(join(directory, table + ".json"), "utf8");
        const documents = JSON.parse(contents.replace(/^\uFEFF/, ""), unwrap);
        if (!Array.isArray(documents)) throw new Error(`Expected an array in ${table}.json`);
        for (const doc of documents) {
            if (typeof doc._id !== "string" || !doc._id) throw new Error(`Missing document ID in ${table}`);
            const keys = ["_id", ...fields, "createdAt", "updatedAt"].filter(key => doc[key] !== undefined);
            if (table === "users") doc.profile = { skills: [], profilePhoto: "", ...doc.profile };
            const names = keys.map(key => '"' + key + '"').join(", ");
            const params = keys.map((_, index) => "$" + (index + 1)).join(", ");
            await client.query(`INSERT INTO ${table} (${names}) VALUES (${params})`, keys.map(key => doc[key]));
        }
        console.log(`Staged ${documents.length} ${table}.`);
    }
    await client.query("COMMIT");
    console.log("Import committed.");
} catch (error) {
    await client.query("ROLLBACK");
    console.error("Import rolled back.", error.code || error.name, error.constraint || error.message);
    process.exitCode = 1;
} finally {
    client.release();
    await pool.end();
}
