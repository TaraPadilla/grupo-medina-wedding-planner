import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...\n');

  // ============================================
  // 1. Company Profile
  // ============================================
  const existingCompany = await prisma.companyProfile.findFirst();
  if (!existingCompany) {
    await prisma.companyProfile.create({
      data: {
        name: 'Grupo Medina',
        legalName: 'Grupo Medina S.A.S.',
        email: 'hola@grupomedina.co',
        country: 'Colombia',
        defaultCurrency: 'COP',
        defaultLanguage: 'es',
        defaultTimezone: 'America/Bogota',
        brandColors: {
          primary: '#D49585',
          secondary: '#B8954A',
          accent: '#7D9670',
        },
      },
    });
    console.log('✓ CompanyProfile creado');
  }

  // ============================================
  // 2. Usuario admin inicial
  // ============================================
  const adminEmail = 'admin@grupomedina.co';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const hashed = await bcrypt.hash('cambiame123', 12);
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Paola Medina',
        password: hashed,
        role: 'SUPER_ADMIN',
        active: true,
      },
    });
    console.log('✓ Usuario admin creado');
    console.log(`  Email: ${adminEmail}`);
    console.log('  Password: cambiame123  ← CAMBIAR EN PRIMER LOGIN');
  }

  // ============================================
  // 3. Plantilla de checklist - Boda Standard
  // ============================================
  const existingTemplate = await prisma.checklistTemplate.findFirst({
    where: { name: 'Boda Standard' },
  });

  if (!existingTemplate) {
    await prisma.checklistTemplate.create({
      data: {
        name: 'Boda Standard',
        type: 'WEDDING',
        description: 'Plantilla base para una boda con 6-12 meses de planificación',
        sections: {
          create: [
            {
              title: '12 meses antes',
              order: 0,
              daysBeforeEvent: 365,
              items: {
                create: [
                  {
                    title: 'Definir presupuesto total',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 365,
                    order: 0,
                  },
                  {
                    title: 'Elegir fecha tentativa',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 365,
                    order: 1,
                  },
                  {
                    title: 'Definir lista preliminar de invitados',
                    priority: 'HIGH',
                    daysBeforeEvent: 360,
                    order: 2,
                  },
                  {
                    title: 'Buscar y reservar venue',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 350,
                    order: 3,
                  },
                  {
                    title: 'Contratar wedding planner',
                    priority: 'HIGH',
                    daysBeforeEvent: 340,
                    order: 4,
                  },
                ],
              },
            },
            {
              title: '6 meses antes',
              order: 1,
              daysBeforeEvent: 180,
              items: {
                create: [
                  {
                    title: 'Reservar fotógrafo y videógrafo',
                    priority: 'HIGH',
                    daysBeforeEvent: 180,
                    order: 0,
                  },
                  {
                    title: 'Contratar catering y degustación',
                    priority: 'HIGH',
                    daysBeforeEvent: 180,
                    order: 1,
                  },
                  {
                    title: 'Elegir vestido y accesorios de la novia',
                    priority: 'HIGH',
                    daysBeforeEvent: 180,
                    order: 2,
                  },
                  {
                    title: 'Reservar música/DJ/banda',
                    priority: 'MEDIUM',
                    daysBeforeEvent: 175,
                    order: 3,
                  },
                  {
                    title: 'Contratar diseño floral',
                    priority: 'MEDIUM',
                    daysBeforeEvent: 170,
                    order: 4,
                  },
                  {
                    title: 'Enviar save the date',
                    priority: 'HIGH',
                    daysBeforeEvent: 180,
                    order: 5,
                  },
                ],
              },
            },
            {
              title: '3 meses antes',
              order: 2,
              daysBeforeEvent: 90,
              items: {
                create: [
                  {
                    title: 'Enviar invitaciones formales',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 90,
                    order: 0,
                  },
                  {
                    title: 'Definir menú final con catering',
                    priority: 'HIGH',
                    daysBeforeEvent: 80,
                    order: 1,
                  },
                  {
                    title: 'Probar peinado y maquillaje',
                    priority: 'MEDIUM',
                    daysBeforeEvent: 75,
                    order: 2,
                  },
                  {
                    title: 'Última prueba de vestido',
                    priority: 'HIGH',
                    daysBeforeEvent: 60,
                    order: 3,
                  },
                ],
              },
            },
            {
              title: '1 mes antes',
              order: 3,
              daysBeforeEvent: 30,
              items: {
                create: [
                  {
                    title: 'Confirmar todos los proveedores',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 30,
                    order: 0,
                  },
                  {
                    title: 'Cierre de RSVP',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 25,
                    order: 1,
                  },
                  {
                    title: 'Distribución de mesas y seating chart',
                    priority: 'HIGH',
                    daysBeforeEvent: 20,
                    order: 2,
                  },
                  {
                    title: 'Compartir cronograma con todos los proveedores',
                    priority: 'HIGH',
                    daysBeforeEvent: 14,
                    order: 3,
                  },
                ],
              },
            },
            {
              title: 'Semana del evento',
              order: 4,
              daysBeforeEvent: 7,
              items: {
                create: [
                  {
                    title: 'Reunión final con planner',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 7,
                    order: 0,
                  },
                  {
                    title: 'Recoger vestido y traje',
                    priority: 'HIGH',
                    daysBeforeEvent: 5,
                    order: 1,
                  },
                  {
                    title: 'Empacar maleta de luna de miel',
                    priority: 'MEDIUM',
                    daysBeforeEvent: 3,
                    order: 2,
                  },
                  {
                    title: 'Confirmar asistencia de proveedores',
                    priority: 'CRITICAL',
                    daysBeforeEvent: 2,
                    order: 3,
                  },
                ],
              },
            },
          ],
        },
      },
    });
    console.log('✓ Plantilla "Boda Standard" creada');
  }

  // ============================================
  // 4. Tasas de cambio iniciales (manuales)
  // ============================================
  const existingRates = await prisma.exchangeRate.count();
  if (existingRates === 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ⚠️ Tasas de referencia — actualizar con valores reales antes de producción
    await prisma.exchangeRate.createMany({
      data: [
        { fromCurrency: 'USD', toCurrency: 'COP', rate: '4100', date: today, source: 'manual-seed' },
        { fromCurrency: 'EUR', toCurrency: 'COP', rate: '4500', date: today, source: 'manual-seed' },
        { fromCurrency: 'AUD', toCurrency: 'COP', rate: '2700', date: today, source: 'manual-seed' },
      ],
    });
    console.log('✓ Tasas de cambio iniciales creadas (revisar antes de producción)');
  }

  console.log('\n✅ Seed completado.\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
