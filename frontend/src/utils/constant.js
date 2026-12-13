const BASE_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? "http://localhost:8000" : "");
export const CHAT_API_END_POINT = `${BASE_URL}/api/v1/chat`;

export const USER_API_END_POINT = `${BASE_URL}/api/v1/user`;
export const resumeUrl = id => `${USER_API_END_POINT}/resume/${encodeURIComponent(id)}`;
export const JOB_API_END_POINT = `${BASE_URL}/api/v1/job`;
export const APPLICATION_API_END_POINT = `${BASE_URL}/api/v1/application`;
export const COMPANY_API_END_POINT = `${BASE_URL}/api/v1/company`;
