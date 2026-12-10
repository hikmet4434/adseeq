import { MediaType, PrismaClient } from "@prisma/client";
import { spawn } from "node:child_process";

const prisma = new PrismaClient();

function looksLikeImageUrl(value: string) {
  try {
    const parsed = new URL(value, "https://adseeq.com");
    const host = parsed.hostname.toLowerCase();
    if (host === "placehold.co" || host === "via.placeholder.com") return true;
    const lowerPath = parsed.pathname.toLowerCase();
    if (/\.(mp4|webm|mov|m4v|m3u8)$/i.test(lowerPath)) return false;
    return /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(lowerPath);
  } catch {
    return false;
  }
}

const STUDIO_THUMBS = [
  "/images/landing/stream-smart-collar.png",
  "/images/landing/stream-led-sculptor.png",
  "/images/landing/stream-matcha-blend.png",
  "/images/landing/stream-aroma-diffuser.png"
];

async function repairLegacyMedia() {
  const placeholderDemoCreatives = await prisma.adCreative.findMany({
    where: {
      ad: { externalAdId: { startsWith: "demo_" } },
      OR: [{ url: { contains: "placehold.co" } }, { thumbnailUrl: { contains: "placehold.co" } }]
    },
    select: { id: true, type: true, url: true, thumbnailUrl: true }
  });

  for (let i = 0; i < placeholderDemoCreatives.length; i += 1) {
    const row = placeholderDemoCreatives[i]!;
    const thumb = STUDIO_THUMBS[i % STUDIO_THUMBS.length]!;
    await prisma.adCreative.update({
      where: { id: row.id },
      data: row.type === MediaType.VIDEO
        ? { url: "/media/demo-ad.mp4", thumbnailUrl: thumb }
        : { url: thumb, thumbnailUrl: thumb }
    });
  }

  const videoCreatives = await prisma.adCreative.findMany({
    where: { type: MediaType.VIDEO },
    select: { id: true, url: true },
    take: 5000
  });
  const mislabeledIds = videoCreatives.filter((row) => looksLikeImageUrl(row.url)).map((row) => row.id);
  if (mislabeledIds.length > 0) {
    await prisma.adCreative.updateMany({
      where: { id: { in: mislabeledIds } },
      data: { type: MediaType.IMAGE }
    });
  }

  let catalogRepaired = 0;
  const legacyStores = await prisma.store.findMany({
    where: { logoUrl: { contains: "placehold.co" } },
    select: { id: true }
  });
  for (let i = 0; i < legacyStores.length; i += 1) {
    await prisma.store.update({
      where: { id: legacyStores[i]!.id },
      data: { logoUrl: STUDIO_THUMBS[i % STUDIO_THUMBS.length]! }
    });
    catalogRepaired += 1;
  }

  const legacyBrands = await prisma.brandPage.findMany({
    where: { logoUrl: { contains: "placehold.co" } },
    select: { id: true }
  });
  for (let i = 0; i < legacyBrands.length; i += 1) {
    await prisma.brandPage.update({
      where: { id: legacyBrands[i]!.id },
      data: { logoUrl: STUDIO_THUMBS[i % STUDIO_THUMBS.length]! }
    });
    catalogRepaired += 1;
  }

  const legacyStoreProducts = await prisma.storeProduct.findMany({
    where: { imageUrl: { contains: "placehold.co" } },
    select: { id: true }
  });
  for (let i = 0; i < legacyStoreProducts.length; i += 1) {
    await prisma.storeProduct.update({
      where: { id: legacyStoreProducts[i]!.id },
      data: { imageUrl: STUDIO_THUMBS[i % STUDIO_THUMBS.length]! }
    });
    catalogRepaired += 1;
  }

  const legacyLanders = await prisma.lander.findMany({
    where: { screenshotUrl: { contains: "placehold.co" } },
    select: { id: true }
  });
  for (let i = 0; i < legacyLanders.length; i += 1) {
    await prisma.lander.update({
      where: { id: legacyLanders[i]!.id },
      data: { screenshotUrl: STUDIO_THUMBS[i % STUDIO_THUMBS.length]! }
    });
    catalogRepaired += 1;
  }

  const legacyTikTok = await prisma.tikTokProduct.findMany({
    where: { imageUrl: { contains: "placehold.co" } },
    select: { id: true }
  });
  for (let i = 0; i < legacyTikTok.length; i += 1) {
    await prisma.tikTokProduct.update({
      where: { id: legacyTikTok[i]!.id },
      data: { imageUrl: STUDIO_THUMBS[i % STUDIO_THUMBS.length]! }
    });
    catalogRepaired += 1;
  }

  if (placeholderDemoCreatives.length > 0 || mislabeledIds.length > 0 || catalogRepaired > 0) {
    console.log(
      `🔧 Repaired legacy media: ${placeholderDemoCreatives.length} demo creative(s), ${mislabeledIds.length} mislabeled VIDEO row(s), ${catalogRepaired} catalog asset(s).`
    );
  }
}

async function runSeed() {
  await new Promise<void>((resolve, reject) => {
    const child = spawn("npx", ["tsx", "prisma/seed.ts"], {
      stdio: "inherit",
      shell: true
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Seed failed with exit code ${code}`));
    });
  });
}

async function main() {
  if (process.env.ENABLE_DEMO_ACCOUNTS !== "true") {
    const removed = await prisma.user.deleteMany({
      where: { email: { in: ["demo@winninghunter.local", "admin@winninghunter.local"] } }
    });
    if (removed.count > 0) console.log(`🔒 ${removed.count} public demo account(s) removed.`);
  }

  const [plans, users, ads] = await Promise.all([
    prisma.plan.count(),
    prisma.user.count(),
    prisma.ad.count()
  ]);

  if (plans > 0 && users > 0 && ads > 0) {
    try {
      await repairLegacyMedia();
    } catch (error) {
      console.error("⚠️ Legacy media repair skipped:", error);
    }
    console.log("✅ Database already seeded. Skipping demo seed.");
    return;
  }

  console.log("🌱 Empty database detected. Running demo seed...");
  await runSeed();
  if (process.env.ENABLE_DEMO_ACCOUNTS !== "true") {
    await prisma.user.deleteMany({ where: { email: { in: ["demo@winninghunter.local", "admin@winninghunter.local"] } } });
    console.log("🔒 Public demo accounts removed.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
