const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting HDIMS Database Seeding...');

  // Clean existing tables in reverse order of foreign keys
  await prisma.notification.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.reportHistory.deleteMany();
  await prisma.healthReport.deleteMany();
  await prisma.user.deleteMany();
  await prisma.hospital.deleteMany();
  await prisma.district.deleteMany();

  console.log('✓ Cleared previous database records.');

  // 1. Create Districts
  const centralDelhi = await prisma.district.create({
    data: { name: 'Central Delhi' },
  });
  const northDelhi = await prisma.district.create({
    data: { name: 'North Delhi' },
  });
  const southDelhi = await prisma.district.create({
    data: { name: 'South Delhi' },
  });
  const eastDelhi = await prisma.district.create({
    data: { name: 'East Delhi' },
  });
  const westDelhi = await prisma.district.create({
    data: { name: 'West Delhi' },
  });
  const newDelhi = await prisma.district.create({
    data: { name: 'New Delhi' },
  });

  console.log('✓ Seeded Districts: Central, North, South, East, West, New Delhi');

  // 2. Create Hospitals
  const lnjp = await prisma.hospital.create({
    data: {
      name: 'Lok Nayak Jai Prakash Narayan Hospital (LNJP)',
      facilityCode: 'DL-HOS-001',
      districtId: centralDelhi.id,
      address: 'Jawaharlal Nehru Marg, Delhi Gate, New Delhi - 110002',
      totalBeds: 2000,
      isActive: true,
    },
  });

  const gtb = await prisma.hospital.create({
    data: {
      name: 'Guru Teg Bahadur Hospital (GTB)',
      facilityCode: 'DL-HOS-002',
      districtId: eastDelhi.id,
      address: 'Taharpur Road, Dilshad Garden, Delhi - 110095',
      totalBeds: 1800,
      isActive: true,
    },
  });

  const ddu = await prisma.hospital.create({
    data: {
      name: 'Deen Dayal Upadhyay Hospital (DDU)',
      facilityCode: 'DL-HOS-003',
      districtId: westDelhi.id,
      address: 'Clock Tower, Hari Nagar, New Delhi - 110064',
      totalBeds: 1200,
      isActive: true,
    },
  });

  const bsa = await prisma.hospital.create({
    data: {
      name: 'Dr. Baba Saheb Ambedkar Hospital',
      facilityCode: 'DL-HOS-004',
      districtId: northDelhi.id,
      address: 'Sector 6, Rohini, Delhi - 110085',
      totalBeds: 800,
      isActive: true,
    },
  });

  const mmh = await prisma.hospital.create({
    data: {
      name: 'Pt. Madan Mohan Malaviya Hospital',
      facilityCode: 'DL-HOS-005',
      districtId: southDelhi.id,
      address: 'Malviya Nagar, New Delhi - 110017',
      totalBeds: 400,
      isActive: true,
    },
  });

  // Seeded prompt table hospitals (H001, H002, H003)
  await prisma.hospital.create({
    data: {
      name: 'City Hospital',
      facilityCode: 'H001',
      districtId: northDelhi.id,
      address: 'Civil Lines, North Delhi - 110054',
      totalBeds: 150,
      isActive: true,
    },
  });

  await prisma.hospital.create({
    data: {
      name: 'Green Hospital',
      facilityCode: 'H002',
      districtId: southDelhi.id,
      address: 'Green Park, South Delhi - 110016',
      totalBeds: 200,
      isActive: true,
    },
  });

  await prisma.hospital.create({
    data: {
      name: 'Metro Hospital',
      facilityCode: 'H003',
      districtId: eastDelhi.id,
      address: 'Preet Vihar, East Delhi - 110092',
      totalBeds: 100,
      isActive: true,
    },
  });

  console.log('✓ Seeded major Government Hospitals and Regional Centers (including H001, H002, H003).');

  // 3. Create Users
  const defaultPassword = await bcrypt.hash('Password@123', 10);

  // Demo User 1: Hospital Staff
  const staffUser = await prisma.user.create({
    data: {
      name: 'Dr. Rajesh Kumar',
      email: 'staff@hdims.delhi.gov.in',
      employeeId: 'EMP-HOS-101',
      password: defaultPassword,
      role: 'HOSPITAL_STAFF',
      designation: 'Senior Medical Officer / Health Data Admin',
      hospitalId: lnjp.id,
      districtId: centralDelhi.id,
    },
  });

  // Demo User 2: District Officer (Central Delhi)
  const districtOfficer = await prisma.user.create({
    data: {
      name: 'Dr. Sunita Mehra',
      email: 'district@hdims.delhi.gov.in',
      employeeId: 'EMP-DIS-201',
      password: defaultPassword,
      role: 'DISTRICT_OFFICER',
      designation: 'Chief District Medical Officer (CDMO)',
      districtId: centralDelhi.id,
    },
  });

  // Demo User 3: Super Admin
  const superAdmin = await prisma.user.create({
    data: {
      name: 'Dr. Arvind Sen',
      email: 'admin@hdims.delhi.gov.in',
      employeeId: 'EMP-ADM-301',
      password: defaultPassword,
      role: 'SUPER_ADMIN',
      designation: 'Director General of Health Services (DGHS)',
    },
  });

  console.log('✓ Seeded 3 Demo Users:');
  console.log('  1. Hospital Staff:   staff@hdims.delhi.gov.in (EMP-HOS-101) / Password@123');
  console.log('  2. District Officer: district@hdims.delhi.gov.in (EMP-DIS-201) / Password@123');
  console.log('  3. Super Admin:      admin@hdims.delhi.gov.in (EMP-ADM-301) / Password@123');

  // 4. Create Sample Healthcare Reports
  // Report 1: LNJP Hospital - September 2024 (Approved)
  const reportSeptLNJP = await prisma.healthReport.create({
    data: {
      hospitalId: lnjp.id,
      reportingMonth: 'September',
      reportingYear: 2024,
      opdPatients: 14200,
      ipdAdmissions: 1850,
      emergencyCases: 940,
      discharges: 1720,
      deaths: 45,
      pregnanciesRegistered: 620,
      antenatalCheckups: 1540,
      institutionalDeliveries: 410,
      immunizations: 1890,
      totalBeds: 2000,
      occupiedBeds: 1680,
      availableBeds: 320,
      doctors: 450,
      nurses: 820,
      equipmentAvailable: 195,
      beneficiariesRegistered: 3400,
      beneficiariesTreated: 2950,
      applicationsProcessed: 320,
      pendingApplications: 25,
      status: 'APPROVED',
      submittedAt: new Date('2024-10-02T10:30:00Z'),
    },
  });

  await prisma.approval.create({
    data: {
      reportId: reportSeptLNJP.id,
      officerId: districtOfficer.id,
      status: 'APPROVED',
      remarks: 'All institutional delivery and OPD metrics verified against physical registers. Approved.',
      createdAt: new Date('2024-10-04T14:15:00Z'),
    },
  });

  await prisma.reportHistory.create({
    data: {
      reportId: reportSeptLNJP.id,
      changedBy: districtOfficer.id,
      previousStatus: 'SUBMITTED',
      newStatus: 'APPROVED',
      remarks: 'Approved by Dr. Sunita Mehra (CDMO Central Delhi).',
      createdAt: new Date('2024-10-04T14:15:00Z'),
    },
  });

  // Report 2: LNJP Hospital - October 2024 (SUBMITTED, Pending Review by District Officer)
  const reportOctLNJP = await prisma.healthReport.create({
    data: {
      hospitalId: lnjp.id,
      reportingMonth: 'October',
      reportingYear: 2024,
      opdPatients: 15800,
      ipdAdmissions: 2100,
      emergencyCases: 1120,
      discharges: 1980,
      deaths: 52,
      pregnanciesRegistered: 680,
      antenatalCheckups: 1690,
      institutionalDeliveries: 450,
      immunizations: 2150,
      totalBeds: 2000,
      occupiedBeds: 1750,
      availableBeds: 250,
      doctors: 450,
      nurses: 820,
      equipmentAvailable: 198,
      beneficiariesRegistered: 3900,
      beneficiariesTreated: 3450,
      applicationsProcessed: 410,
      pendingApplications: 30,
      status: 'SUBMITTED',
      submittedAt: new Date('2024-11-02T09:15:00Z'),
    },
  });

  await prisma.reportHistory.create({
    data: {
      reportId: reportOctLNJP.id,
      changedBy: staffUser.id,
      previousStatus: 'DRAFT',
      newStatus: 'SUBMITTED',
      remarks: 'Monthly performance data entered and submitted by Dr. Rajesh Kumar.',
      createdAt: new Date('2024-11-02T09:15:00Z'),
    },
  });

  // Report 3: GTB Hospital - October 2024 (APPROVED)
  await prisma.healthReport.create({
    data: {
      hospitalId: gtb.id,
      reportingMonth: 'October',
      reportingYear: 2024,
      opdPatients: 18200,
      ipdAdmissions: 2450,
      emergencyCases: 1350,
      discharges: 2310,
      deaths: 61,
      pregnanciesRegistered: 790,
      antenatalCheckups: 1940,
      institutionalDeliveries: 530,
      immunizations: 2400,
      totalBeds: 1800,
      occupiedBeds: 1560,
      availableBeds: 240,
      doctors: 410,
      nurses: 760,
      equipmentAvailable: 180,
      beneficiariesRegistered: 4200,
      beneficiariesTreated: 3890,
      applicationsProcessed: 450,
      pendingApplications: 40,
      status: 'APPROVED',
      submittedAt: new Date('2024-11-01T11:00:00Z'),
    },
  });

  // Report 4: DDU Hospital - October 2024 (SUBMITTED)
  await prisma.healthReport.create({
    data: {
      hospitalId: ddu.id,
      reportingMonth: 'October',
      reportingYear: 2024,
      opdPatients: 12400,
      ipdAdmissions: 1600,
      emergencyCases: 870,
      discharges: 1520,
      deaths: 38,
      pregnanciesRegistered: 540,
      antenatalCheckups: 1320,
      institutionalDeliveries: 380,
      immunizations: 1650,
      totalBeds: 1200,
      occupiedBeds: 980,
      availableBeds: 220,
      doctors: 290,
      nurses: 540,
      equipmentAvailable: 140,
      beneficiariesRegistered: 2800,
      beneficiariesTreated: 2490,
      applicationsProcessed: 280,
      pendingApplications: 18,
      status: 'SUBMITTED',
      submittedAt: new Date('2024-11-03T16:20:00Z'),
    },
  });

  // Report 5: BSA Hospital - October 2024 (REJECTED with remarks to demonstrate rejection & correction workflow)
  const reportBSARejected = await prisma.healthReport.create({
    data: {
      hospitalId: bsa.id,
      reportingMonth: 'October',
      reportingYear: 2024,
      opdPatients: 9800,
      ipdAdmissions: 1100,
      emergencyCases: 620,
      discharges: 1050,
      deaths: 28,
      pregnanciesRegistered: 410,
      antenatalCheckups: 920,
      institutionalDeliveries: 260,
      immunizations: 1100,
      totalBeds: 800,
      occupiedBeds: 750,
      availableBeds: 50,
      doctors: 180,
      nurses: 340,
      equipmentAvailable: 95,
      beneficiariesRegistered: 1900,
      beneficiariesTreated: 1650,
      applicationsProcessed: 180,
      pendingApplications: 12,
      status: 'REJECTED',
      submittedAt: new Date('2024-11-04T12:00:00Z'),
    },
  });

  await prisma.approval.create({
    data: {
      reportId: reportBSARejected.id,
      officerId: districtOfficer.id,
      status: 'REJECTED',
      remarks: 'Discrepancy noted in IPD admissions versus bed occupancy records. Please verify Ward 3 register and resubmit.',
      createdAt: new Date('2024-11-05T10:00:00Z'),
    },
  });

  // 5. Create Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: staffUser.id,
        title: 'Report Submitted Successfully',
        message: 'Your health performance report for October 2024 has been submitted to the District Officer.',
        isRead: false,
      },
      {
        userId: staffUser.id,
        title: 'Report Approved ✓',
        message: 'September 2024 report was approved by Dr. Sunita Mehra (CDMO).',
        isRead: true,
      },
      {
        userId: districtOfficer.id,
        title: 'New Report Pending Review',
        message: 'Lok Nayak Hospital submitted healthcare report for October 2024.',
        isRead: false,
      },
      {
        userId: superAdmin.id,
        title: 'Monthly Summary Ready',
        message: 'Statewide reporting for October 2024 has reached 80% completion across all 6 districts.',
        isRead: false,
      },
    ],
  });

  console.log('✓ Seeded Notifications.');
  console.log('🚀 HDIMS Database Seeding Completed Successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
