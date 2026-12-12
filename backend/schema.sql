BEGIN;
CREATE TABLE IF NOT EXISTS users (
    _id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    fullname text NOT NULL,
    email text NOT NULL UNIQUE,
    "phoneNumber" double precision NOT NULL,
    password text NOT NULL,
    role text NOT NULL CHECK (role IN ('student', 'recruiter')),
    profile jsonb NOT NULL DEFAULT '{"skills":[],"profilePhoto":""}',
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS companies (
    _id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name text NOT NULL UNIQUE,
    description text, website text, location text, logo text,
    "userId" text NOT NULL REFERENCES users,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS jobs (
    _id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title text NOT NULL, description text NOT NULL,
    requirements text[] NOT NULL DEFAULT '{}',
    salary double precision NOT NULL, "experienceLevel" double precision NOT NULL,
    location text NOT NULL, "jobType" text NOT NULL, position double precision NOT NULL,
    company text NOT NULL REFERENCES companies, created_by text NOT NULL REFERENCES users,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS applications (
    _id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    job text NOT NULL REFERENCES jobs, applicant text NOT NULL REFERENCES users,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now(),
    UNIQUE (job, applicant)
);
CREATE INDEX IF NOT EXISTS companies_user_idx ON companies ("userId");
CREATE INDEX IF NOT EXISTS jobs_creator_idx ON jobs (created_by);
CREATE INDEX IF NOT EXISTS applications_applicant_idx ON applications (applicant);
CREATE TABLE IF NOT EXISTS chat_turns (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    seeker text NOT NULL REFERENCES users ON DELETE CASCADE,
    question text NOT NULL,
    answer jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_seeker_idx ON chat_turns (seeker, id DESC);
COMMIT;
