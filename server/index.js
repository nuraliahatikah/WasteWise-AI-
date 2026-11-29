import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.GEMINI_API_KEY) {
  console.error("Missing GEMINI_API_KEY in server/.env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Configure CORS and body parsers with limits suitable for base64 food images (up to 10MB)
app.use(
  cors({
    origin: isProduction ? true : ["http://localhost:5173", "http://127.0.0.1:5173"],
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health Check Endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "WasteWise AI backend is running!",
  });
});

// Gemini Connection Diagnostics Endpoint
app.get("/api/test-gemini", async (req, res) => {
  try {
    const candidateModels = ["gemini-2.5-flash", "gemini-3.5-flash", "gemini-3.6-flash"];
    let result = null;
    let usedModel = null;
    let lastError = null;

    for (const model of candidateModels) {
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents: "Reply exactly: WasteWise AI Gemini connection successful!",
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Gemini request timed out")), 20000)
          ),
        ]);
        if (response && response.text) {
          result = response.text.trim();
          usedModel = model;
          break;
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (!result) {
      throw lastError || new Error("Failed to connect to candidate Gemini models");
    }

    res.json({
      success: true,
      model: usedModel,
      message: result,
    });
  } catch (error) {
    console.error("Gemini test failed:", error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/**
 * Helper to call Gemini models with fallback across supported models.
 * Starts with gemini-2.5-flash as specified, then falls back to gemini-3.5-flash / gemini-3.6-flash if unavailable.
 */
async function generateFoodAnalysisWithGemini({ mimeType, base64Data, userPrompt }) {
  const candidateModels = [
    "gemini-2.5-flash",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
  ];

  const contents = [
    {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    },
    {
      text: userPrompt,
    },
  ];

  let lastError = null;

  for (const model of candidateModels) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Gemini analysis timed out after 30 seconds")), 30000)
        ),
      ]);

      if (response && response.text) {
        return {
          model,
          rawText: response.text,
        };
      }
    } catch (err) {
      lastError = err;
      // If 404 (model retired) or 429 (quota for this model), try next supported model
      const msg = err.message || "";
      if (msg.includes("404") || msg.includes("NOT_FOUND") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("All Gemini models were unavailable.");
}

/**
 * POST /api/analyze-food
 * Analyzes uploaded food image using Gemini AI vision model
 */
app.post("/api/analyze-food", async (req, res) => {
  try {
    const { image, mimeType } = req.body;

    // 1. Validation
    if (!image) {
      return res.status(400).json({
        success: false,
        error: "Missing image data. Please provide a base64 encoded image.",
      });
    }

    // Supported MIME types
    const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    let detectedMime = (mimeType || "").toLowerCase();
    let pureBase64 = image;

    // Handle data URL prefix if sent by browser (e.g. data:image/jpeg;base64,...)
    if (image.startsWith("data:")) {
      const matches = image.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
      if (matches) {
        detectedMime = matches[1].toLowerCase();
        pureBase64 = matches[2];
      } else {
        return res.status(400).json({
          success: false,
          error: "Invalid data URL format for image.",
        });
      }
    }

    if (!detectedMime || !allowedMimeTypes.includes(detectedMime)) {
      return res.status(400).json({
        success: false,
        error: `Unsupported image type: ${detectedMime || "unknown"}. Supported formats: JPG, PNG, WEBP, GIF.`,
      });
    }

    // Size validation: Approximate byte size from base64 string length
    const approxByteSize = Math.ceil((pureBase64.length * 3) / 4);
    const maxSizeBytes = 7 * 1024 * 1024; // 7MB max
    if (approxByteSize > maxSizeBytes) {
      return res.status(400).json({
        success: false,
        error: "Image exceeds maximum allowed size of 7MB. Please upload a smaller image.",
      });
    }

    // 2. Strict Structured Prompt adhering to food safety honesty requirements
    const prompt = `You are a food identification and waste reduction assistant for WasteWise AI.
Analyze the provided image and extract information about the food item shown.

CRITICAL INSTRUCTIONS & SAFETY RULES:
1. Never claim image analysis can guarantee food safety, microbiological safety, or freedom from pathogens/toxins.
2. Do not invent an exact expiry date. Use general shelf life guidance or observable visual status only.
3. Do not claim to know internal freshness or shelf life that cannot be established purely from a visual photo. Clearly distinguish visual observations from uncertain conclusions.
4. If the image is not food, or if the food item cannot be recognized or is unrecognizable, set "isFood": false and provide an honest, clear uncertainty message in "uncertaintyNotice".
5. Return ONLY a valid JSON object matching the schema below. Do not wrap in markdown quotes if possible.

Required JSON Structure:
{
  "isFood": boolean,
  "name": string (e.g., "Bananas", "Fresh Tomatoes", "Whole Wheat Bread", or "Unidentified Item"),
  "category": string (One of: "Vegetables", "Fruits", "Dairy", "Meat", "Seafood", "Bakery", "Pantry", "Prepared Food", "Other"),
  "condition": string (Concise description of visible exterior condition, e.g., "Ripe with minor skin spotting", "Firm and fresh exterior", "Visible surface discoloration"),
  "freshness": string (e.g., "Appears Fresh", "Ripe / Peak Consumption", "Advanced Ripeness", "Indeterminate from photo"),
  "spoilageSigns": string (Observable signs such as blemishes, bruising, wilting, or state "No obvious visual signs of spoilage detected"),
  "shelfLife": string (General storage estimate guidelines, e.g., "Typically 3-5 days when refrigerated", "Consume within 1-2 days"),
  "wasteRisk": string (One of: "Low", "Moderate", "High", "Unknown"),
  "recommendation": string (Specific, practical food waste prevention ideas or recipes, e.g., freeze slices for smoothies, bake into banana bread),
  "storageTip": string (Scientifically sound storage recommendation, e.g., keep away from ethylene-producing fruits, refrigerate in breathable container),
  "warning": string (Standard food safety disclaimer emphasizing that visual analysis cannot detect invisible bacteria or verify safety, and to inspect smell/texture before eating),
  "uncertaintyNotice": string or null (If not food or uncertain, explain what is seen and why certainty is low)
}`;

    // 3. Send to Gemini
    const { model, rawText } = await generateFoodAnalysisWithGemini({
      mimeType: detectedMime,
      base64Data: pureBase64,
      userPrompt: prompt,
    });

    // 4. Parse & Sanitize Result
    let parsedData;
    try {
      const cleanedText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
      parsedData = JSON.parse(cleanedText);
    } catch (parseErr) {
      console.error("Failed to parse Gemini JSON output:", rawText.slice(0, 200));
      return res.status(502).json({
        success: false,
        error: "Received an invalid format from Gemini AI. Please try again.",
      });
    }

    // Ensure mandatory disclaimer
    if (!parsedData.warning) {
      parsedData.warning =
        "Visual analysis cannot guarantee food safety or detect microscopic bacteria. Always check aroma, texture, and storage history before consuming.";
    }

    return res.json({
      success: true,
      modelUsed: model,
      data: parsedData,
    });
  } catch (error) {
    const errorMsg = error.message || "Unknown error occurred";
    console.error("Error in /api/analyze-food:", errorMsg);

    if (errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED") || errorMsg.includes("quota")) {
      return res.status(429).json({
        success: false,
        error: "Gemini API quota or rate limit exceeded. Please try again in a few moments.",
      });
    }

    if (errorMsg.includes("timed out")) {
      return res.status(504).json({
        success: false,
        error: "The analysis request timed out. Please try again with a clear photo.",
      });
    }

    return res.status(500).json({
      success: false,
      error: "An error occurred while analyzing the food image with Gemini AI.",
      details: errorMsg,
    });
  }
});

// Serve frontend static files in production if built
const clientDistPath = path.resolve(__dirname, "../client/dist");
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api/")) {
      return res.sendFile(path.join(clientDistPath, "index.html"));
    }
    next();
  });
}

app.listen(PORT, () => {
  console.log(`WasteWise AI backend running at http://localhost:${PORT}`);
});
