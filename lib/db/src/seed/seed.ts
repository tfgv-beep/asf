import { db, usersTable, rolePermissionsTable, permissionsTable } from "../index.js";
import { PERMISSIONS, DEFAULT_ROLE_PERMISSIONS, PERMISSION_LABELS } from "@workspace/permissions";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function seed() {
  console.log("🌱 Seeding database...");

  // 1. Seed CEO user
  const ceoEmail = process.env["CEO_EMAIL"] ?? "ceo@propos.app";
  const ceoPassword = process.env["CEO_PASSWORD"] ?? "Change@Me2026!";

  const existingCeo = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, ceoEmail))
    .limit(1);

  if (existingCeo.length === 0) {
    await db.insert(usersTable).values({
      name: "CEO",
      email: ceoEmail,
      passwordHash: await hashPassword(ceoPassword),
      role: "ceo",
      status: "active",
      emailVerifiedAt: new Date(),
      title: "Chief Executive Officer",
    });
    console.log(`✅ CEO user created: ${ceoEmail}`);
  } else {
    console.log(`ℹ️  CEO already exists: ${ceoEmail}`);
  }

  // 2. Seed permissions registry
  const permEntries = Object.entries(PERMISSION_LABELS);
  for (const [key, { label, module, description }] of permEntries) {
    await db
      .insert(permissionsTable)
      .values({ key, label, module, description })
      .onConflictDoNothing();
  }
  console.log(`✅ ${permEntries.length} permissions seeded`);

  // 3. Seed role-permission defaults
  const roles = ["ceo", "admin", "director", "team_leader", "sales"] as const;
  let rpCount = 0;
  for (const role of roles) {
    const defaults = DEFAULT_ROLE_PERMISSIONS[role] ?? {};
    for (const [key, isEnabled] of Object.entries(defaults)) {
      await db
        .insert(rolePermissionsTable)
        .values({ role, permissionKey: key, isEnabled })
        .onConflictDoNothing();
      rpCount++;
    }
  }
  console.log(`✅ ${rpCount} role permissions seeded`);
  console.log("🎉 Seed complete!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
