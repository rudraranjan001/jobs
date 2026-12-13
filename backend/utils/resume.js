import multer from "multer";
import { randomUUID } from "node:crypto";
import cloudinary from "./cloudinary.js";

const maxBytes = 10 * 1024 * 1024;
const upload = multer({ limits: { fileSize: maxBytes } }).single("file");
const storage = { resource_type: "raw", type: "authenticated" };

export function storeResume(buffer) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({
            ...storage,
            public_id: `resumes/${randomUUID()}.pdf`,
            overwrite: false
        }, (error, asset) => error ? reject(error) : resolve(asset));
        stream.on("error", reject);
        stream.end(buffer);
    });
}

export async function discardResume(asset) {
    try {
        await cloudinary.uploader.destroy(asset.public_id, storage);
    } catch {
        console.error("Could not remove unlinked resume.");
    }
}

function looksLikePdf(buffer) {
    return buffer.subarray(0, 5).toString() === "%PDF-" &&
        buffer.subarray(-2048).includes("%%EOF");
}

export function uploadResume(req, res, next) {
    upload(req, res, error => {
        if (error?.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ message: "Choose a PDF up to 10 MB.", success: false });
        }
        if (error || (req.file && !looksLikePdf(req.file.buffer))) {
            return res.status(400).json({ message: "Choose a valid PDF resume.", success: false });
        }
        next();
    });
}

async function fetchPdf(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000), redirect: "error" });
    if (!response.ok || Number(response.headers.get("content-length")) > maxBytes) {
        await response.body?.cancel();
        return null;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
        size += chunk.length;
        if (size > maxBytes) return null;
        chunks.push(chunk);
    }
    const pdf = Buffer.concat(chunks);
    return looksLikePdf(pdf) ? pdf : null;
}

export async function readResume(value) {
    const url = new URL(value);
    const match = url.pathname.match(/^\/([^/]+)\/(image|raw)\/(upload|authenticated)\/(?:v\d+\/)?(.+)\.pdf$/i);
    if (url.origin !== "https://res.cloudinary.com" || !match) return null;
    const [, cloud, resourceType, type, name] = match;
    if (type === "upload") {
        const pdf = await fetchPdf(url).catch(() => null);
        if (pdf) return pdf;
    }
    if (cloud !== process.env.CLOUD_NAME) return null;

    // Some accounts restrict public PDF delivery. Request the original server-side.
    const raw = resourceType === "raw";
    const download = cloudinary.utils.private_download_url(
        decodeURIComponent(name) + (raw ? ".pdf" : ""), raw ? null : "pdf",
        { resource_type: resourceType, type, expires_at: Math.floor(Date.now() / 1000) + 60 }
    );
    return fetchPdf(download);
}
