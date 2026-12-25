import 'dotenv/config';
import { PrismaClient, EquipmentStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_USERNAME = process.env.DEMO_USERNAME || 'operator';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'rov-password-123';

const INITIAL_EQUIPMENT: Array<{
  name: string;
  type: string;
  status: EquipmentStatus;
}> = [
  { name: 'Triton-01', type: 'Work-Class ROV', status: EquipmentStatus.IN_USE },
  { name: 'Nautilus-04', type: 'Observation-Class ROV', status: EquipmentStatus.AVAILABLE },
  { name: 'Marlin-02', type: 'Inspection ROV', status: EquipmentStatus.MAINTENANCE },
  { name: 'TMS-Alpha', type: 'Tether Management System', status: EquipmentStatus.IN_USE },
  { name: 'Sonardyne Ranger 2', type: 'USBL Acoustic Beacon', status: EquipmentStatus.AVAILABLE },
  { name: 'Schilling Titan 4', type: 'Manipulator Arm', status: EquipmentStatus.MAINTENANCE },
  { name: 'Tritech Micron DST', type: 'Multibeam Sonar', status: EquipmentStatus.AVAILABLE },
  { name: 'Pelican-01', type: 'Legacy Observation ROV', status: EquipmentStatus.RETIRED },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.user.upsert({
    where: { username: DEMO_USERNAME },
    update: { passwordHash },
    create: {
      username: DEMO_USERNAME,
      passwordHash,
    },
  });

  const existingCount = await prisma.equipment.count();
  if (existingCount === 0) {
    await prisma.equipment.createMany({
      data: INITIAL_EQUIPMENT,
    });
    console.log(`Seeded ${INITIAL_EQUIPMENT.length} equipment items.`);
  } else {
    console.log(`Equipment table already has ${existingCount} items; skipping equipment seed.`);
  }

  console.log(`Seeded demo user "${DEMO_USERNAME}".`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
