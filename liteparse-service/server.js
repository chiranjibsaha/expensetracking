const express = require("express");
const multer = require("multer");
const fs = require("fs");
const { createWorker } = require("tesseract.js");

const app = express();
const PORT = process.env.PORT || 3001;

const upload = multer({
  dest: "/tmp/liteparse-uploads/",
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/tiff",
      "image/bmp",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "liteparse-ocr", mode: "tesseract" });
});

app.post("/ocr", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const filePath = req.file.path;
  let worker = null;

  try {
    worker = await createWorker("eng", 1, {
      // Suppress verbose tesseract logging
      logger: () => {},
    });

    const { data } = await worker.recognize(filePath);

    res.json({
      text: data.text.trim(),
      confidence: Math.round(data.confidence),
      fileName: req.file.originalname,
    });
  } catch (err) {
    console.error("OCR error:", err);
    res.status(500).json({ error: "OCR processing failed", detail: err.message });
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
    fs.unlink(filePath, () => {});
  }
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`LiteParse OCR service running on port ${PORT} (tesseract.js)`);
});
