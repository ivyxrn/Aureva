import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function normalizeOrigin(raw = "") {
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return "";
  }
}

const supabaseUrl = normalizeOrigin(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "",
);
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const anonKey = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ""
).trim();

const BUCKET_NAME = "wardrobe-images";

test("Supabase integration: storage bucket and wardrobe_items schema", async (t) => {
  if (!supabaseUrl || !serviceRoleKey) {
    t.skip(
      anonKey
        ? "SUPABASE_SERVICE_ROLE_KEY not set — skipping live bucket/DB integration test"
        : "Supabase credentials not configured — skipping integration test",
    );
    return;
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const uploadedPaths = [];
  let insertedItemId = null;

  t.after(async () => {
    if (insertedItemId) {
      await adminClient
        .from("wardrobe_items")
        .delete()
        .eq("id", insertedItemId);
    }
    if (uploadedPaths.length > 0) {
      await adminClient.storage.from(BUCKET_NAME).remove(uploadedPaths);
    }
  });

  // 1. Verify storage bucket exists and is reachable
  const { data: buckets, error: bucketErr } =
    await adminClient.storage.listBuckets();
  assert.equal(bucketErr, null, `listBuckets failed: ${bucketErr?.message}`);
  const wardrobeBucket = (buckets || []).find((b) => b.id === BUCKET_NAME);
  assert.ok(
    wardrobeBucket,
    `Expected storage bucket "${BUCKET_NAME}" to exist`,
  );

  // 2. Upload a tiny dummy WebP buffer, create a signed URL, and verify it
  const dummyWebp = await sharp({
    create: {
      width: 16,
      height: 16,
      channels: 4,
      background: { r: 83, g: 91, b: 61, alpha: 1 },
    },
  })
    .webp()
    .toBuffer();

  const testItemId = crypto.randomUUID();
  const testObjectPath = `ci-test/wardrobe/${testItemId}/original.webp`;

  const { error: uploadErr } = await adminClient.storage
    .from(BUCKET_NAME)
    .upload(testObjectPath, dummyWebp, {
      contentType: "image/webp",
      upsert: false,
    });
  assert.equal(uploadErr, null, `Storage upload failed: ${uploadErr?.message}`);
  uploadedPaths.push(testObjectPath);

  const { data: signedData, error: signedErr } = await adminClient.storage
    .from(BUCKET_NAME)
    .createSignedUrl(testObjectPath, 60);
  assert.equal(signedErr, null, `createSignedUrl failed: ${signedErr?.message}`);
  assert.ok(
    typeof signedData?.signedUrl === "string" &&
      signedData.signedUrl.startsWith("https://"),
    "Expected a valid HTTPS signed URL",
  );

  // 3. Insert a temporary wardrobe_items record, SELECT it back, and clean up in after()
  const { data: usersData, error: usersErr } =
    await adminClient.auth.admin.listUsers({ page: 1, perPage: 1 });
  assert.equal(usersErr, null, `listUsers failed: ${usersErr?.message}`);

  const testUser = usersData?.users?.[0];
  if (!testUser) {
    t.skip("No auth.users record found to satisfy user_id foreign key");
    return;
  }

  const { data: inserted, error: insertErr } = await adminClient
    .from("wardrobe_items")
    .insert({
      id: testItemId,
      user_id: testUser.id,
      name: "CI Integration Test Item",
      category: "tops",
      image_path: testObjectPath,
      thumbnail_path: testObjectPath,
      image_mime_type: "image/webp",
      processing_status: "processed",
    })
    .select("*")
    .single();

  assert.equal(insertErr, null, `DB insert failed: ${insertErr?.message}`);
  insertedItemId = inserted.id;

  const { data: selected, error: selectErr } = await adminClient
    .from("wardrobe_items")
    .select("id, user_id, name, category, image_path, processing_status")
    .eq("id", insertedItemId)
    .single();

  assert.equal(selectErr, null, `DB select failed: ${selectErr?.message}`);
  assert.equal(selected.id, testItemId);
  assert.equal(selected.category, "tops");
  assert.equal(selected.image_path, testObjectPath);
});
