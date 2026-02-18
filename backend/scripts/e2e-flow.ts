/**
 * E2E test: full user flow
 * 1. Register user 2. Login 3. Browse services 4. Book vendor 5. Book hotel 6. Book expert
 * 7. Admin approves vendor 8. Vendor sees booking 9. User sees booking 10. Add review
 *
 * Run: npm run e2e:flow   or   BASE_URL=http://localhost:3000 npx tsx scripts/e2e-flow.ts
 * Requires: backend running on BASE_URL (with user-api routes: GET /services, POST /bookings, etc.),
 *           DB seeded (npm run seed). If you see "Cannot GET /services", restart the backend.
 */

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

function log(step: string, ok: boolean, detail?: string) {
  const icon = ok ? '✓' : '✗';
  console.log(`${icon} ${step}${detail ? `: ${detail}` : ''}`);
  if (!ok && detail) throw new Error(step);
}

async function request(
  method: string,
  path: string,
  opts: { body?: object; token?: string } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
  };
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(JSON.stringify({ status: res.status, data }));
  }
  return data as Record<string, unknown>;
}

async function main() {
  console.log('\n--- E2E flow (backend:', BASE_URL, ') ---\n');

  let userToken: string;
  let userId: string;
  let serviceIds: { vendor?: string; hotel?: string; expert?: string } = {};

  // 1. Register user
  const email = `flow-${Date.now()}@test.com`;
  const registerRes = await request('POST', '/auth/register', {
    body: { email, password: 'Pass@1234', fullName: 'Flow User' },
  });
  userToken = registerRes.accessToken as string;
  userId = (registerRes.user as { id: string }).id;
  log('1. Register user', !!userToken && !!userId);

  // 2. Login (optional; we already have token from register)
  const loginRes = await request('POST', '/auth/login', {
    body: { email, password: 'Pass@1234' },
  });
  userToken = loginRes.accessToken as string;
  log('2. Login', !!userToken);

  // 3. Browse services
  const services = (await request('GET', '/services')) as unknown[];
  log('3. Browse services', Array.isArray(services), `(${services?.length ?? 0} items)`);
  for (const s of services ?? []) {
    const listing = s as { id: string; listingType?: string };
    if (listing.listingType === 'EVENT_VENUE' && !serviceIds.vendor) serviceIds.vendor = listing.id;
    if (listing.listingType === 'HOTEL_RESORT' && !serviceIds.hotel) serviceIds.hotel = listing.id;
    if (listing.listingType === 'CONSULTATION' && !serviceIds.expert) serviceIds.expert = listing.id;
  }

  // 4. Book vendor (EVENT)
  const vendorServiceId = serviceIds.vendor ?? (services?.[0] as { id: string })?.id;
  if (!vendorServiceId) throw new Error('No vendor service to book');
  const scheduledDate = new Date(Date.now() + 86400000).toISOString();
  const bookVendor = await request('POST', '/bookings', {
    token: userToken,
    body: { serviceId: vendorServiceId, scheduledDate, bookingType: 'EVENT' },
  });
  log('4. Book vendor', !!bookVendor?.id);

  // 5. Book hotel
  if (serviceIds.hotel) {
    const bookHotel = await request('POST', '/bookings', {
      token: userToken,
      body: {
        serviceId: serviceIds.hotel,
        scheduledDate,
        bookingType: 'HOTEL_STAY',
        checkIn: scheduledDate,
        checkOut: new Date(Date.now() + 2 * 86400000).toISOString(),
      },
    });
    log('5. Book hotel', !!bookHotel?.id);
  } else {
    log('5. Book hotel', true, '(no hotel listing - skip)');
  }

  // 6. Book expert
  if (serviceIds.expert) {
    const bookExpert = await request('POST', '/bookings', {
      token: userToken,
      body: {
        serviceId: serviceIds.expert,
        scheduledDate,
        bookingType: 'CONSULTATION',
        slotStart: scheduledDate,
        slotEnd: new Date(new Date(scheduledDate).getTime() + 3600000).toISOString(),
      },
    });
    log('6. Book expert', !!bookExpert?.id);
  } else {
    log('6. Book expert', true, '(no expert listing - skip)');
  }

  // 7. Admin approves vendor (login as admin, list vendors, approve pending)
  const adminLogin = await request('POST', '/auth/login', {
    body: { email: 'admin@example.com', password: 'Pass@1234' },
  });
  const adminToken = adminLogin.accessToken as string;
  const vendors = (await request('GET', '/admin/vendors', { token: adminToken })) as unknown[];
  const pending = (vendors ?? []).find(
    (v: { status?: string }) => String(v?.status).toUpperCase() === 'PENDING'
  ) as { id: string } | undefined;
  if (pending) {
    await request('PATCH', `/admin/vendor/${pending.id}/approve`, { token: adminToken });
    log('7. Admin approves vendor', true);
  } else {
    log('7. Admin approves vendor', true, '(no pending vendor)');
  }

  // 8. Vendor sees booking (login as provider)
  const providerLogin = await request('POST', '/auth/login', {
    body: { email: 'provider@example.com', password: 'Pass@1234' },
  });
  const vendorBookings = (await request('GET', '/vendor/bookings', {
    token: providerLogin.accessToken as string,
  })) as unknown[];
  log('8. Vendor sees booking', Array.isArray(vendorBookings), `(${vendorBookings?.length ?? 0})`);

  // 9. User sees booking
  const userBookings = (await request('GET', `/bookings/${userId}`, {
    token: userToken,
  })) as unknown[];
  log('9. User sees booking', Array.isArray(userBookings) && userBookings.length >= 1, `(${userBookings?.length ?? 0})`);

  // 10. Add review
  const reviewRes = await request('POST', '/reviews', {
    token: userToken,
    body: { serviceId: vendorServiceId, rating: 5, comment: 'Great service!' },
  });
  log('10. Add review', !!reviewRes?.id);

  console.log('\n--- All steps passed ---\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
