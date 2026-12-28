const GEMINI_MODEL = "gemini-3.5-flash-lite";

const VALID_CATEGORIES = new Set([
  "tops",
  "jackets",
  "bottoms",
  "dresses",
  "shoes",
  "accessories",
  "other",
]);

const VALID_SEASONS = new Set(["Everyday", "Summer", "Layering", "Evening"]);

function clampCoord(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(1000, Math.round(num)));
}

function extractJsonTextFromGeminiResponse(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  const nonThought = parts.find((p) => !p.thought && typeof p.text === "string");
  const raw = (nonThought?.text ?? parts[0]?.text ?? "").trim();
  return raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}

/**
 * Calls Gemini 2.5 Flash (thinkingBudget: 0 for low-latency structured JSON) to:
 * 1) Verify the image contains a real garment
 * 2) Return a tight garmentBox [ymin, xmin, ymax, xmax] (0..1000)
 * 3) Return a coarse outer garmentPolygon [[y, x], ...] (0..1000) to exclude surrounding clutter
 * 4) Extract clean wardrobe metadata (name, category, subcategory, color, swatchHex, pattern, style, season)
 */
export async function analyzeGarmentWithGemini(
  imageBuffer,
  mimeType = "image/jpeg",
  requestedCategory = "",
  requestedMode = "flat-lay",
) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return { available: false };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const categoryHint = requestedCategory
    ? `The user selected category "${requestedCategory}". Focus ONLY on the primary garment matching that category.`
    : "Identify the primary garment in the photo.";

  const modeHint =
    requestedMode === "worn"
      ? "The user selected Worn / Selfie mode. Apply STRICT framing validation: the target garment MUST be the main, dominant subject of the photo (fully visible, well-framed). REJECT (isGarment: false) any face/head-dominant selfie where only the top collar or a small portion of the shirt appears at the bottom, or where the garment is far away/cropped off. For garmentBox and garmentPolygon, strictly EXCLUDE the person's head, face, hair, and neck."
      : "The target garment must be the clear, dominant subject filling most of the photo. Reject if it is tiny, far away, or mostly a person's face/head.";

  const prompt = [
    "You are a strict fashion wardrobe image analyzer for AUREVA.",
    categoryHint,
    modeHint,
    "Analyze the image and return strict JSON with these fields:",
    '- "isGarment": boolean (true ONLY if the target garment is clearly visible as the main subject filling most of the frame; false for face-dominant selfies, tiny/distant garments, blank images, or non-clothing objects).',
    '- "rejectionReason": string or null (if isGarment is false, explain briefly why in 1 sentence).',
    '- "photoType": "flat-lay" or "worn" ("worn" if a person is wearing the item; "flat-lay" if laid flat, on a hanger, mannequin, or catalog shot).',
    '- "category": one of "tops", "jackets", "bottoms", "dresses", "shoes", "accessories", "other".',
    '- "subcategory": short garment type like "Polo Shirt", "T-shirt", "Shirt", "Hoodie", "Jacket", "Jeans", "Trousers", "Skirt", "Mini Dress", "Sneakers", "Bag".',
    '- "suggestedName": concise 2-4 word editorial item name (e.g. "White Navy-Trim Polo", "Black Zip Hoodie").',
    '- "color": main colour name (e.g. "White", "Black", "Navy", "Olive", "Cream").',
    '- "swatchHex": valid 6-digit hex colour matching the garment (e.g. "#F4F2ED").',
    '- "pattern": one of "Plain", "Striped", "Floral", "Checked", "Graphic", "Textured".',
    '- "style": one of "Casual", "Minimal", "Tailored", "Streetwear", "Evening", "Sporty".',
    '- "season": one of "Everyday", "Summer", "Layering", "Evening".',
    '- "garmentBox": [ymin, xmin, ymax, xmax] integers in 0..1000 tightly bounding ONLY the target garment itself (exclude face, head, neck, bare arms/legs outside the garment, and surrounding background).',
    '- "garmentPolygon": array of 16-24 [y, x] integer points in 0..1000 in clockwise order tightly tracing the exact outer edge of the garment (collar, left shoulder, left sleeve, underarm, left torso, bottom hem, right torso, right underarm, right sleeve, right shoulder). Keep points closely hugging the fabric edge.',
  ].join("\n");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType || "image/jpeg",
                data: imageBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const payload = await response.json();
  const rawText = extractJsonTextFromGeminiResponse(payload);
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText);

  let garmentBox = null;
  if (Array.isArray(parsed.garmentBox) && parsed.garmentBox.length === 4) {
    const [ymin, xmin, ymax, xmax] = parsed.garmentBox.map(clampCoord);
    if (
      ymin !== null &&
      xmin !== null &&
      ymax !== null &&
      xmax !== null &&
      ymax > ymin + 40 &&
      xmax > xmin + 40
    ) {
      garmentBox = [ymin, xmin, ymax, xmax];
    }
  }

  let garmentPolygon = null;
  if (Array.isArray(parsed.garmentPolygon) && parsed.garmentPolygon.length >= 6) {
    const pts = parsed.garmentPolygon
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length !== 2) return null;
        const y = clampCoord(pt[0]);
        const x = clampCoord(pt[1]);
        return y !== null && x !== null ? [y, x] : null;
      })
      .filter(Boolean);
    if (pts.length >= 6) {
      garmentPolygon = pts;
    }
  }

  const resolvedCategory = VALID_CATEGORIES.has(parsed.category)
    ? parsed.category
    : requestedCategory && VALID_CATEGORIES.has(requestedCategory)
      ? requestedCategory
      : "tops";

  return {
    available: true,
    isGarment: Boolean(parsed.isGarment),
    rejectionReason:
      typeof parsed.rejectionReason === "string" && parsed.rejectionReason.trim()
        ? parsed.rejectionReason.trim()
        : null,
    photoType: parsed.photoType === "worn" ? "worn" : "flat-lay",
    category: resolvedCategory,
    subcategory:
      typeof parsed.subcategory === "string" ? parsed.subcategory.trim() : "",
    suggestedName:
      typeof parsed.suggestedName === "string"
        ? parsed.suggestedName.trim()
        : "",
    color: typeof parsed.color === "string" ? parsed.color.trim() : "",
    swatchHex:
      typeof parsed.swatchHex === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(parsed.swatchHex.trim())
        ? parsed.swatchHex.trim()
        : "#535B3D",
    pattern: typeof parsed.pattern === "string" ? parsed.pattern.trim() : "",
    style: typeof parsed.style === "string" ? parsed.style.trim() : "",
    season: VALID_SEASONS.has(parsed.season) ? parsed.season : "Everyday",
    garmentBox,
    garmentPolygon,
  };
}

function normalizeParsedAnalysis(parsed, requestedCategory = "") {
  let garmentBox = null;
  if (Array.isArray(parsed?.garmentBox) && parsed.garmentBox.length === 4) {
    const [ymin, xmin, ymax, xmax] = parsed.garmentBox.map(clampCoord);
    if (
      ymin !== null &&
      xmin !== null &&
      ymax !== null &&
      xmax !== null &&
      ymax > ymin + 40 &&
      xmax > xmin + 40
    ) {
      garmentBox = [ymin, xmin, ymax, xmax];
    }
  }

  let garmentPolygon = null;
  if (
    Array.isArray(parsed?.garmentPolygon) &&
    parsed.garmentPolygon.length >= 6
  ) {
    const pts = parsed.garmentPolygon
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length !== 2) return null;
        const y = clampCoord(pt[0]);
        const x = clampCoord(pt[1]);
        return y !== null && x !== null ? [y, x] : null;
      })
      .filter(Boolean);
    if (pts.length >= 6) {
      garmentPolygon = pts;
    }
  }

  const resolvedCategory = VALID_CATEGORIES.has(parsed?.category)
    ? parsed.category
    : requestedCategory && VALID_CATEGORIES.has(requestedCategory)
      ? requestedCategory
      : "tops";

  return {
    available: true,
    isGarment: Boolean(parsed?.isGarment),
    rejectionReason:
      typeof parsed?.rejectionReason === "string" &&
      parsed.rejectionReason.trim()
        ? parsed.rejectionReason.trim()
        : null,
    photoType: parsed?.photoType === "worn" ? "worn" : "flat-lay",
    category: resolvedCategory,
    subcategory:
      typeof parsed?.subcategory === "string" ? parsed.subcategory.trim() : "",
    suggestedName:
      typeof parsed?.suggestedName === "string"
        ? parsed.suggestedName.trim()
        : "",
    color: typeof parsed?.color === "string" ? parsed.color.trim() : "",
    swatchHex:
      typeof parsed?.swatchHex === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(parsed.swatchHex.trim())
        ? parsed.swatchHex.trim()
        : "#535B3D",
    pattern: typeof parsed?.pattern === "string" ? parsed.pattern.trim() : "",
    style: typeof parsed?.style === "string" ? parsed.style.trim() : "",
    season: VALID_SEASONS.has(parsed?.season) ? parsed.season : "Everyday",
    garmentBox,
    garmentPolygon,
  };
}

/**
 * Batched Gemini 3.5 Flash-Lite analysis: processes up to 5 images per API call
 * (so 15 images = 3 Gemini calls instead of 15, saving prompt tokens & RPM quota).
 */
export async function analyzeGarmentBatchWithGemini(items) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return items.map(() => ({ available: false }));
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const CHUNK_SIZE = 5;
  const allResults = new Array(items.length).fill(null);

  for (let start = 0; start < items.length; start += CHUNK_SIZE) {
    const chunk = items.slice(start, start + CHUNK_SIZE);
    const metaLines = chunk
      .map(
        (it, idx) =>
          `Image ${idx}: category="${it.category || "any"}", mode="${it.mode || "flat-lay"}"`,
      )
      .join("\n");

    const prompt = [
      `You are a strict fashion wardrobe image analyzer for AUREVA. Analyze the ${chunk.length} images in order.`,
      metaLines,
      "For EACH image (0 to N-1), return strict JSON: { \"results\": [ ... ] } where each item has:",
      '- "index": integer (0..N-1)',
      '- "isGarment": boolean (true ONLY if the target garment is clearly visible as the main subject filling most of the frame; false for face-dominant selfies, tiny/distant garments, blank images, or non-clothing objects)',
      '- "rejectionReason": string or null',
      '- "photoType": "flat-lay" or "worn"',
      '- "category": "tops" | "jackets" | "bottoms" | "dresses" | "shoes" | "accessories" | "other"',
      '- "subcategory": short garment type',
      '- "suggestedName": 2-4 word editorial item name',
      '- "color": main colour name',
      '- "swatchHex": 6-digit hex colour',
      '- "pattern": "Plain" | "Striped" | "Floral" | "Checked" | "Graphic" | "Textured"',
      '- "style": "Casual" | "Minimal" | "Tailored" | "Streetwear" | "Evening" | "Sporty"',
      '- "season": "Everyday" | "Summer" | "Layering" | "Evening"',
      '- "garmentBox": [ymin, xmin, ymax, xmax] (0..1000) tightly bounding ONLY the target garment (exclude head, face, hair, neck)',
      '- "garmentPolygon": 12-18 [y, x] points (0..1000) tracing the garment outer edge',
    ].join("\n");

    const parts = [{ text: prompt }];
    for (const it of chunk) {
      parts.push({
        inlineData: {
          mimeType: it.mimeType || "image/jpeg",
          data: it.buffer.toString("base64"),
        },
      });
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        `Gemini batch API error (${response.status}): ${errText.slice(0, 200)}`,
      );
    }

    const payload = await response.json();
    const rawText = extractJsonTextFromGeminiResponse(payload);
    if (!rawText) {
      throw new Error("Gemini batch returned empty response.");
    }

    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed?.results) ? parsed.results : [];
    for (let idx = 0; idx < chunk.length; idx++) {
      const matched =
        list.find((r) => Number(r?.index) === idx) ?? list[idx] ?? null;
      allResults[start + idx] = matched
        ? normalizeParsedAnalysis(matched, chunk[idx].category)
        : { available: false };
    }
  }

  return allResults;
}

/**
 * Strict final quality gate using gemini-3.5-flash-lite:
 * Inspects the extracted cutout (composited on magenta #FF00FF) and rejects
 * cutouts with missing sleeves/shoulders, large holes, remaining face/neck/body
 * parts, or heavy background clutter.
 */
export async function validateCutoutWithGemini(
  previewJpegBuffer,
  category = "garment",
  photoMode = "flat-lay",
) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return { available: false, isClean: true, reason: null };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    `You are the final quality gate for an extracted ${category} cutout (${photoMode} mode), rendered on a warm ivory (#EFE7DB) background.`,
    "Inspect the cutout for MAJOR defects only (do NOT penalize fabric prints/patterns, normal wrinkles, or subtle edge anti-aliasing):",
    "1. Is the garment mostly intact (not missing an entire sleeve/shoulder, not shredded into tiny scraps)?",
    "2. Are human face, hair, neck, and large unrelated background chunks removed?",
    'Return strict JSON: { "isClean": boolean, "reason": string or null }.',
    "Default to isClean: true if it looks like a normal usable garment cutout. Set isClean: false ONLY for obvious major defects.",
  ].join("\n");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: previewJpegBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.05,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    return { available: false, isClean: true, reason: null };
  }

  const payload = await response.json();
  const rawText = extractJsonTextFromGeminiResponse(payload);
  if (!rawText) {
    return { available: false, isClean: true, reason: null };
  }

  try {
    const parsed = JSON.parse(rawText);
    const isClean = Boolean(parsed.isClean);
    return {
      available: true,
      isClean,
      reason:
        !isClean && typeof parsed.reason === "string" && parsed.reason.trim()
          ? parsed.reason.trim()
          : !isClean
            ? "Cutout is incomplete or contains background/body artifacts. Please retake in clearer lighting."
            : null,
    };
  } catch {
    return { available: false, isClean: true, reason: null };
  }
}
