import bcrypt from 'bcryptjs';
import { prisma } from './db/prisma';
import { env } from './config/env';

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  const adminPasswordHash = await bcrypt.hash(env.adminPassword, 10);
  const userPasswordHash = await bcrypt.hash('UserPassword123!', 10);

  await prisma.user.upsert({
    where: { email: env.adminEmail },
    update: {},
    create: {
      name: 'System Admin',
      email: env.adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN'
    }
  });

  await prisma.user.upsert({
    where: { email: 'user@eventhub.local' },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: 'user@eventhub.local',
      passwordHash: userPasswordHash,
      role: 'USER'
    }
  });

  const sampleEvents = [
    {
      eventCode: 'CONC-2026',
      name: 'Midnight Indie Synth Concert',
      venue: 'Mumbai Dome Arena',
      category: 'concert',
      dateTime: daysFromNow(7),
      ticketPrice: 1299,
      totalSeats: 120,
      seatsAvailable: 120
    },
    {
      eventCode: 'TECH-2026',
      name: 'Cloud & Distributed Systems Summit',
      venue: 'Bengaluru Convention Center',
      category: 'conference',
      dateTime: daysFromNow(14),
      ticketPrice: 2499,
      totalSeats: 200,
      seatsAvailable: 4
    },
    {
      eventCode: 'SPRT-2026',
      name: 'Premier City Derby Finals',
      venue: 'Delhi National Stadium',
      category: 'sports',
      dateTime: daysFromNow(21),
      ticketPrice: 899,
      totalSeats: 500,
      seatsAvailable: 500
    },
    {
      eventCode: 'THTR-2026',
      name: 'The Glass Stage Play',
      venue: 'Pune Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(10),
      ticketPrice: 650,
      totalSeats: 60,
      seatsAvailable: 0
    }
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event
    });
  }

  console.log('Seed completed: admin@eventhub.local, user@eventhub.local, and 4 sample events.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
