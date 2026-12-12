import { pool } from "../utils/db.js";

const term = value => typeof value === "string" ? value.trim().slice(0, 80) : "";
const number = value => Number.isFinite(value) && value >= 0 ? value : null;

// Only the server constructs patterns. Boundaries keep Java distinct from JavaScript.
function skillPattern(skill) {
    const aliases = {
        react: "react([. ]?js)?", node: "node([. ]?js)?", vue: "vue([. ]?js)?",
        postgres: "postgres(ql)?", js: "(js|javascript)", ts: "(ts|typescript)"
    };
    const key = skill.toLowerCase().replace(/^(react|node|vue)[. ]?js$/, "$1").replace(/^postgresql$/, "postgres");
    const literal = skill.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
    const pattern = Object.hasOwn(aliases, key) ? aliases[key] : literal;
    return "(^|[^[:alnum:]])" + pattern + "($|[^[:alnum:]])";
}

export async function findJobs(filters, profileSkills) {
    const requested = Array.isArray(filters.skills) ? filters.skills.map(term).filter(Boolean) : [];
    const personalized = filters.useProfile === true && !requested.length;
    const skills = [...new Set((personalized ? profileSkills : requested).map(term).filter(Boolean))].slice(0, 20);
    if (personalized && !skills.length) {
        return { text: "Add your skills to your profile first, or tell me which technologies you know.", profile: true };
    }
    const role = term(filters.role).toLowerCase().replace(/[\s-]/g, "");
    const location = term(filters.location).toLowerCase().replace("bangalore", "bengaluru");
    const result = await pool.query(`
        SELECT j._id, j.title, c.name AS company, j.location, j.salary, j."experienceLevel",
               j."jobType", j.requirements[1:8] AS requirements, matches.score
        FROM jobs j JOIN companies c ON c._id = j.company
        CROSS JOIN LATERAL (
            SELECT count(*)::int AS score FROM unnest($1::text[]) AS skill(pattern)
            WHERE concat_ws(' ', j.title, array_to_string(j.requirements, ' '), j.description) ~* pattern
        ) matches
        WHERE j.position > 0
          AND strpos(regexp_replace(lower(j.title), '[[:space:]-]', '', 'g'), $2) > 0
          AND strpos(replace(lower(j.location), 'bangalore', 'bengaluru'), $3) > 0
          AND strpos(lower(c.name), lower($4)) > 0
          AND strpos(regexp_replace(lower(j."jobType"), '[[:space:]-]', '', 'g'), $5) > 0
          AND ($6::float8 IS NULL OR j.salary >= $6)
          AND ($7::float8 IS NULL OR j."experienceLevel" <= $7)
          AND (cardinality($1::text[]) = 0 OR matches.score >= $8)
        ORDER BY matches.score DESC, j."createdAt" DESC, j._id
        LIMIT 5`, [
        skills.map(skillPattern), role, location, term(filters.company),
        term(filters.jobType).toLowerCase().replace(/[- ]/g, ""),
        number(filters.minSalary), number(filters.experience),
        personalized || filters.matchAny ? 1 : skills.length
    ]);
    const jobs = result.rows;
    if (!jobs.length) return { text: "I couldn’t find a matching post. Try a broader role, fewer skills or another location." };
    return {
        text: personalized ? "Here are the closest matches to your saved skills." : "Here’s what I found in the latest job posts.",
        jobs
    };
}

export async function applications(seeker) {
    const { rows } = await pool.query(`
        SELECT j._id, j.title, c.name AS company, a.status
        FROM applications a JOIN jobs j ON j._id = a.job JOIN companies c ON c._id = j.company
        WHERE a.applicant = $1 ORDER BY a."createdAt" DESC LIMIT 5`, [seeker]);
    return {
        text: rows.length ? "Here are your most recent applications." : "You haven’t applied to any jobs yet.",
        jobs: rows, profile: true
    };
}

export async function history(seeker) {
    const { rows } = await pool.query(
        "SELECT question, answer FROM chat_turns WHERE seeker = $1 ORDER BY id DESC LIMIT 12", [seeker]);
    return rows.reverse();
}

export async function saveTurn(seeker, question, answer) {
    await pool.query(`
        WITH added AS (
            INSERT INTO chat_turns (seeker, question, answer) VALUES ($1, $2, $3)
        )
        DELETE FROM chat_turns WHERE id IN (
            SELECT id FROM chat_turns WHERE seeker = $1 ORDER BY id DESC OFFSET 11
        )`, [seeker, question, answer]);
}
