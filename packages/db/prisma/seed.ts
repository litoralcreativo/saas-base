import { prisma } from "../src/client";

const NOTIFICATION_TYPES = ["billing", "security", "product", "system"] as const;

async function main() {
  const users = await prisma.user.findMany({ select: { id: true } });

  for (const user of users) {
    for (const type of NOTIFICATION_TYPES) {
      await prisma.notificationPreference.upsert({
        where: { userId_type: { userId: user.id, type } },
        update: {},
        create: { id: crypto.randomUUID(), userId: user.id, type },
      });
    }
  }

  console.log(`Seed complete — notification preferences ensured for ${users.length} user(s).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
