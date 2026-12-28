import { PrismaClient, PlanningType } from '@prisma/client';
import { hashPassword } from 'better-auth/crypto';

const prisma = new PrismaClient();

async function main() {
  // 1. Seed supported languages (FR-048: English + Amharic)
  await prisma.supportedLanguage.upsert({
    where: { code: 'en' },
    update: {
      name: 'English',
      nativeName: 'English',
      enabled: true,
      isDefault: true,
    },
    create: {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      enabled: true,
      isDefault: true,
    },
  });

  await prisma.supportedLanguage.upsert({
    where: { code: 'am' },
    update: {
      name: 'Amharic',
      nativeName: 'አማርኛ',
      enabled: true,
      isDefault: false,
    },
    create: {
      code: 'am',
      name: 'Amharic',
      nativeName: 'አማርኛ',
      enabled: true,
      isDefault: false,
    },
  });

  // 2. Seed baseline system settings
  await prisma.systemSetting.upsert({
    where: { key: 'retention_policy' },
    update: {},
    create: {
      key: 'retention_policy',
      value: {
        planDeleteMode: 'cascade_with_non_content_audit',
        accountDeleteMode: 'cascade_immediate',
        auditRetentionDays: 365,
      },
    },
  });

  await prisma.systemSetting.upsert({
    where: { key: 'platform_info' },
    update: {},
    create: {
      key: 'platform_info',
      value: {
        name: 'MyPlane',
        version: '1.1.0',
        weekStartDay: 'MONDAY',
        defaultLocale: 'en',
      },
    },
  });

  // 3. Seed initial admin user if configured
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'MyPlane Admin';

  if (adminEmail && adminPassword) {
    let adminUser = await prisma.user.findUnique({
      where: { email: adminEmail },
    });
    if (!adminUser) {
      const hashedPassword = await hashPassword(adminPassword);
      adminUser = await prisma.user.create({
        data: {
          email: adminEmail,
          name: adminName,
          emailVerified: true,
          role: 'admin',
          accounts: {
            create: {
              accountId: adminEmail,
              providerId: 'credential',
              password: hashedPassword,
            },
          },
          profile: {
            create: {
              locale: 'en',
              timezone: 'UTC',
              onboardingCompleted: true,
            },
          },
          planningPreferences: {
            createMany: {
              data: [
                { planningType: PlanningType.DAILY, enabled: true },
                { planningType: PlanningType.WEEKLY, enabled: true },
                { planningType: PlanningType.MONTHLY, enabled: true },
                { planningType: PlanningType.ANNUAL, enabled: true },
              ],
            },
          },
        },
      });
      await prisma.auditEvent.create({
        data: {
          userId: adminUser.id,
          action: 'ADMIN_SEEDED',
          entityType: 'USER',
          entityId: adminUser.id,
          metadata: { role: 'admin' },
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Seed failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
