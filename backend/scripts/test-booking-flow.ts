/**
 * Test: create user, create vendor, create booking, fetch booking.
 * Run with: npx tsx scripts/test-booking-flow.ts
 * Ensure backend is running on http://localhost:3000
 */
const BASE = process.env.API_URL || 'http://localhost:3000';

async function request(method: string, path: string, body?: object, token?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(data)}`);
  return data as Record<string, unknown>;
}

async function main() {
  console.log('1. Create user (register)...');
  const register = await request('POST', '/auth/register', {
    email: `testuser_${Date.now()}@example.com`,
    password: 'Pass@1234',
    fullName: 'Test User',
    role: 'USER',
  });
  const accessToken = register.accessToken as string;
  if (!accessToken) throw new Error('No accessToken');
  console.log('   User created, got token');

  console.log('2. Create vendor (register + onboard)...');
  const vendorEmail = `vendor_${Date.now()}@example.com`;
  await request('POST', '/auth/register', {
    email: vendorEmail,
    password: 'Pass@1234',
    fullName: 'Test Vendor',
    role: 'PROVIDER',
  });
  const vendorLogin = await request('POST', '/auth/login', { email: vendorEmail, password: 'Pass@1234' });
  const vendorToken = vendorLogin.accessToken as string;
  await request('POST', '/service/provider/onboard', {
    kycDocumentUrl: 'https://example.com/kyc.pdf',
    pricingDetails: 'Test pricing',
  }, vendorToken);
  console.log('   Vendor onboarded');

  console.log('3. Get published service (as customer)...');
  const services = await request('GET', '/service/public') as unknown as { id: string; title: string }[];
  if (!Array.isArray(services) || services.length === 0) throw new Error('No published services');
  const serviceId = services[0].id;
  console.log('   Service:', serviceId, services[0].title);

  console.log('4. Create booking (as user)...');
  const scheduledDate = new Date(Date.now() + 86400000).toISOString();
  const createBooking = await request('POST', '/booking/create', {
    serviceId,
    bookingType: 'EVENT',
    scheduledDate,
  }, accessToken) as { id: string };
  const bookingId = createBooking.id;
  if (!bookingId) throw new Error('No booking id');
  console.log('   Booking created:', bookingId);

  console.log('5. Fetch booking...');
  const booking = await request('GET', `/booking/${bookingId}`, undefined, accessToken) as { id: string; status: string };
  if (booking.id !== bookingId) throw new Error('Booking id mismatch');
  console.log('   Fetched booking status:', booking.status);

  console.log('\nAll tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
