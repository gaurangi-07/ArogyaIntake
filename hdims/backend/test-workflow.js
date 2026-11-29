// test-workflow.js - Full End-to-End Workflow Verification
const BASE_URL = 'http://localhost:5001/api';

async function req(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `HTTP ${res.status}`);
  }
  return data;
}

async function run() {
  console.log('🚀 Starting Full HDIMS End-to-End Workflow Verification...\n');

  // STEP 1: Hospital Staff Login
  console.log('1. Logging in as Hospital Staff (Dr. Rajesh Kumar)...');
  const staffLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'staff@hdims.delhi.gov.in', password: 'Password@123' }),
  });
  const staffToken = staffLogin.token;
  console.log(`   ✓ Authenticated. Hospital: ${staffLogin.user.hospital.name}`);

  // STEP 2: Hospital Staff creates a draft report for December 2024
  console.log('2. Creating a Draft Healthcare Report for December 2024...');
  const createDraftRes = await req('/reports', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      reportingMonth: 'December',
      reportingYear: 2024,
      opdPatients: 16500,
      ipdAdmissions: 2200,
      emergencyCases: 1050,
      discharges: 2050,
      deaths: 48,
      pregnanciesRegistered: 710,
      antenatalCheckups: 1780,
      institutionalDeliveries: 490,
      immunizations: 2280,
      totalBeds: 2000,
      occupiedBeds: 1720,
      availableBeds: 280,
      doctors: 450,
      nurses: 820,
      equipmentAvailable: 200,
      beneficiariesRegistered: 4100,
      beneficiariesTreated: 3700,
      applicationsProcessed: 430,
      pendingApplications: 22,
      status: 'DRAFT',
    }),
  });
  const reportId = createDraftRes.report.id;
  console.log(`   ✓ Draft Report Created with ID: ${reportId} (Status: ${createDraftRes.report.status})`);

  // STEP 3: Hospital Staff Submits the report
  console.log('3. Hospital Staff Submits the report to District Authority...');
  const submitRes = await req(`/reports/${reportId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  console.log(`   ✓ Report Submitted. New Status: ${submitRes.report.status}`);

  // STEP 4: District Officer Login
  console.log('4. Logging in as District Officer (Dr. Sunita Mehra)...');
  const districtLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'district@hdims.delhi.gov.in', password: 'Password@123' }),
  });
  const districtToken = districtLogin.token;
  console.log(`   ✓ District Officer Authenticated. District: Central Delhi`);

  // STEP 5: District Officer checks pending approvals
  console.log('5. District Officer fetches pending approvals queue...');
  const pendingRes = await req('/approvals/pending', {
    headers: { Authorization: `Bearer ${districtToken}` },
  });
  const foundPending = pendingRes.reports.find((r) => r.id === reportId);
  if (!foundPending) throw new Error('Submitted report not found in District Officer pending queue!');
  console.log(`   ✓ Found report #${reportId.slice(0, 8)} in pending approvals queue.`);

  // STEP 6: District Officer rejects with remarks (Correction Workflow)
  console.log('6. District Officer requests correction with remarks...');
  const rejectRes = await req(`/approvals/${reportId}/reject`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${districtToken}` },
    body: JSON.stringify({
      remarks: 'Please recheck maternal immunizations register against Ward 2 log.',
    }),
  });
  console.log(`   ✓ Report Status updated to: ${rejectRes.report.status} with remarks.`);

  // STEP 7: Hospital Staff views correction request and resubmits
  console.log('7. Hospital Staff corrects figures and resubmits...');
  await req(`/reports/${reportId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      immunizations: 2310,
      remarks: 'Immunization count verified against Ward 2 physical register.',
    }),
  });
  const resubmitRes = await req(`/reports/${reportId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
  });
  console.log(`   ✓ Report Resubmitted. New Status: ${resubmitRes.report.status}`);

  // STEP 8: District Officer Approves the Report
  console.log('8. District Officer reviews corrected data and Approves...');
  const approveRes = await req(`/approvals/${reportId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${districtToken}` },
    body: JSON.stringify({
      remarks: 'Ward 2 figures verified. Performance report officially approved.',
    }),
  });
  console.log(`   ✓ Report Approved! Final Status: ${approveRes.report.status}`);

  // STEP 9: Super Admin Login & Statewide Metrics Check
  console.log('9. Logging in as Super Admin (Dr. Arvind Sen, DGHS)...');
  const adminLogin = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'admin@hdims.delhi.gov.in', password: 'Password@123' }),
  });
  const adminToken = adminLogin.token;
  const adminDash = await req('/dashboard/admin', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log(`   ✓ Super Admin Dashboard:`);
  console.log(`     - Total Hospitals: ${adminDash.dashboard.summary.totalHospitals}`);
  console.log(`     - Total Districts: ${adminDash.dashboard.summary.totalDistricts}`);
  console.log(`     - Total Reports in Registry: ${adminDash.dashboard.summary.totalReports}`);
  console.log(`     - Approved Reports: ${adminDash.dashboard.summary.approvedReports}`);
  console.log(`     - Statewide Cumulative OPD: ${adminDash.dashboard.performanceTotals.opdPatients}`);

  console.log('\n===============================================================');
  console.log('🎉 ALL WORKFLOWS PASSED: Hospital -> District -> State Level!');
  console.log('===============================================================\n');
}

run().catch((err) => {
  console.error('\n❌ Workflow Error:', err.message);
  process.exit(1);
});
