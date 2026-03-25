import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { db } from "./db.js";
import { siteSettings } from "./schema.js";
import { eq } from "drizzle-orm";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const uploadsDir = path.join(__dirname, "../public/uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `video-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
});

app.get("/api/settings/:key", async (req, res) => {
  try {
    const row = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, req.params.key))
      .then((r) => r[0] ?? null);
    if (!row) return res.json({ value: null });
    res.json({ value: row.value });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/api/upload-video", (req, res, next) => {
  upload.single("video")(req, res, (err) => {
    if (err) {
      console.error("Multer error:", err);
      return res.status(400).json({ error: err.message || "Upload failed" });
    }
    next();
  });
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const videoUrl = `/uploads/${req.file.filename}`;

  try {
    const existing = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, "video_url"))
      .then((r) => r[0] ?? null);

    if (existing) {
      const oldPath = path.join(uploadsDir, path.basename(existing.value));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);

      await db
        .update(siteSettings)
        .set({ value: videoUrl, updatedAt: new Date() })
        .where(eq(siteSettings.key, "video_url"));
    } else {
      await db.insert(siteSettings).values({ key: "video_url", value: videoUrl });
    }

    res.json({ url: videoUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.delete("/api/video", async (req, res) => {
  try {
    const row = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, "video_url"))
      .then((r) => r[0] ?? null);

    if (row) {
      const oldPath = path.join(uploadsDir, path.basename(row.value));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      await db.delete(siteSettings).where(eq(siteSettings.key, "video_url"));
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

const distPath = path.join(__dirname, "../dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use("/uploads", express.static(uploadsDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  app.use("/uploads", express.static(uploadsDir));
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
