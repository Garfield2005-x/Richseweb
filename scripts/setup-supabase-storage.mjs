// scripts/setup-supabase-storage.mjs
// รันด้วย: node scripts/setup-supabase-storage.mjs

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Missing SUPABASE_URL or key in environment");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

async function setup() {
  console.log("🚀 Setting up Supabase Storage...\n");

  // 1. สร้าง bucket
  const { data: bucket, error: bucketErr } = await supabase.storage.createBucket(
    "expenses",
    { public: true, allowedMimeTypes: ["image/*"], fileSizeLimit: 10485760 }
  );

  if (bucketErr) {
    if (bucketErr.message?.includes("already exists") || bucketErr.message?.includes("Duplicate")) {
      console.log('✅ Bucket "expenses" already exists — OK');
    } else {
      console.error("❌ Failed to create bucket:", bucketErr.message);
      console.log(
        '\n⚠️  ต้องใช้ SUPABASE_SERVICE_ROLE_KEY เพื่อสร้าง bucket\n' +
        '   1. ไปที่ https://supabase.com/dashboard/project/cstxoqgmpiinnalfzfdo/settings/api\n' +
        '   2. คัดลอก "service_role" key\n' +
        '   3. เพิ่มใน .env.local: SUPABASE_SERVICE_ROLE_KEY=eyJ...\n' +
        '   4. รันสคริปต์นี้ใหม่: node scripts/setup-supabase-storage.mjs\n'
      );
      process.exit(1);
    }
  } else {
    console.log('✅ Bucket "expenses" created successfully');
  }

  // 2. ตรวจสอบ bucket
  const { data: buckets } = await supabase.storage.listBuckets();
  const expensesBucket = buckets?.find((b) => b.id === "expenses");
  if (expensesBucket) {
    console.log(`✅ Bucket public: ${expensesBucket.public}`);
  }

  console.log("\n🎉 Supabase Storage setup complete!");
  console.log('   พนักงานสามารถอัปสลิปได้แล้ว\n');
}

setup().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});
