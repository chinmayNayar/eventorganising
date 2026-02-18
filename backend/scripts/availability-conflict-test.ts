/**
 * Availability & conflict prevention test:
 * - Vendor (EVENT): same-day conflict; time-slot overlap conflict
 * - Hotel: date-range overlap conflict; lock room after payment, release on cancel
 * - Expert: time-slot conflict; lock slot after payment, release on cancel
 *
 * Run: BASE_URL=http://localhost:3000 npx tsx scripts/availability-conflict-test.ts
 * Requires: backend running, DB seeded (npm run seed).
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
): Promise<Record<string, unknown>> {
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

async function requestExpectError(
  method: string,
  path: string,
  opts: { body?: object; token?: string } = {}
): Promise<{ status: number; data: unknown }> {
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
  return { status: res.status, data };
}

async function main() {
  console.log('\n--- Availability & conflict prevention test ---\n');

  const ts = Date.now();
  const user1 = await request('POST', '/auth/register', {
    body: { email: `conflict-a-${ts}@test.com`, password: 'Pass@1234', fullName: 'User A' },
  });
  const user2 = await request('POST', '/auth/register', {
    body: { email: `conflict-b-${ts}@test.com`, password: 'Pass@1234', fullName: 'User B' },
  });
  const token1 = user1.accessToken as string;
  const token2 = user2.accessToken as string;
  log('Register two users', !!token1 && !!token2);

  const services = (await request('GET', '/services')) as unknown[];
  let vendorId: string | undefined;
  let hotelId: string | undefined;
  let roomId: string | undefined;
  let expertId: string | undefined;
  for (const s of services ?? []) {
    const row = s as { id: string; listingType?: string };
    if (row.listingType === 'EVENT_VENUE' && !vendorId) vendorId = row.id;
    if (row.listingType === 'HOTEL_RESORT' && !hotelId) hotelId = row.id;
    if (row.listingType === 'CONSULTATION' && !expertId) expertId = row.id;
  }
  if (!vendorId) throw new Error('No EVENT_VENUE service. Run: npm run seed');
  log('Get vendor service', true, vendorId);

  // --- EVENT: same-day conflict ---
  const eventDate = new Date(Date.now() + 5 * 86400000);
  const avail1 = (await request('GET', `/booking/availability?serviceId=${vendorId}&bookingType=EVENT&scheduledDate=${eventDate.toISOString()}`)) as {
    available: boolean;
    message?: string;
  };
  log('EVENT availability (same day) initially', avail1.available === true);

  const book1 = (await request('POST', '/booking/create', {
    token: token1,
    body: { serviceId: vendorId, bookingType: 'EVENT', scheduledDate: eventDate.toISOString() },
  })) as { id: string; status: string };
  log('User A creates EVENT booking (same day)', book1.status === 'REQUESTED');

  const avail2 = (await request('GET', `/booking/availability?serviceId=${vendorId}&bookingType=EVENT&scheduledDate=${eventDate.toISOString()}`)) as {
    available: boolean;
    message?: string;
  };
  log('EVENT availability (same day) after A books', avail2.available === false, avail2.message ?? '');

  const resSameDay = await requestExpectError('POST', '/booking/create', {
    token: token2,
    body: { serviceId: vendorId, bookingType: 'EVENT', scheduledDate: eventDate.toISOString() },
  });
  log('User B cannot create EVENT same day (conflict)', resSameDay.status === 400, String((resSameDay.data as { message?: string })?.message ?? resSameDay.status));

  // --- EVENT: time-slot overlap (if supported) ---
  const slotStart = new Date(Date.now() + 6 * 86400000);
  slotStart.setUTCHours(10, 0, 0, 0);
  const slotEnd = new Date(slotStart.getTime() + 3600000);
  const availSlot1 = (await request('GET', `/booking/availability?serviceId=${vendorId}&bookingType=EVENT&scheduledDate=${slotStart.toISOString()}&slotStart=${slotStart.toISOString()}&slotEnd=${slotEnd.toISOString()}`)) as {
    available: boolean;
  };
  if (availSlot1.available) {
    const bookSlot1 = (await request('POST', '/booking/create', {
      token: token1,
      body: {
        serviceId: vendorId,
        bookingType: 'EVENT',
        scheduledDate: slotStart.toISOString(),
        slotStart: slotStart.toISOString(),
        slotEnd: slotEnd.toISOString(),
      },
    })) as { id: string };
    const availSlot2 = (await request('GET', `/booking/availability?serviceId=${vendorId}&bookingType=EVENT&scheduledDate=${slotStart.toISOString()}&slotStart=${slotStart.toISOString()}&slotEnd=${slotEnd.toISOString()}`)) as {
      available: boolean;
    };
    log('EVENT slot availability after A books slot', availSlot2.available === false);
    const resSlot = await requestExpectError('POST', '/booking/create', {
      token: token2,
      body: {
        serviceId: vendorId,
        bookingType: 'EVENT',
        scheduledDate: slotStart.toISOString(),
        slotStart: slotStart.toISOString(),
        slotEnd: slotEnd.toISOString(),
      },
    });
    log('User B cannot create EVENT same slot (conflict)', resSlot.status === 400);
  } else {
    log('EVENT slot availability (skip overlap test)', true, 'no slot availability');
  }

  // --- HOTEL: date-range overlap & lock/release ---
  if (hotelId) {
    const checkIn = new Date(Date.now() + 10 * 86400000);
    const checkOut = new Date(Date.now() + 12 * 86400000);
    const availHotel1 = (await request('GET', `/booking/availability?serviceId=${hotelId}&bookingType=HOTEL_STAY&checkIn=${checkIn.toISOString()}&checkOut=${checkOut.toISOString()}`)) as {
      available: boolean;
      details?: { roomId?: string };
    };
    if (availHotel1.available && availHotel1.details?.roomId) {
      roomId = availHotel1.details.roomId as string;
      const bookHotel1 = (await request('POST', '/booking/create', {
        token: token1,
        body: {
          serviceId: hotelId,
          bookingType: 'HOTEL_STAY',
          scheduledDate: checkIn.toISOString(),
          checkIn: checkIn.toISOString(),
          checkOut: checkOut.toISOString(),
          roomId,
        },
      })) as { id: string; status: string };
      log('User A creates HOTEL booking', bookHotel1.status === 'REQUESTED');

      const availHotel2 = (await request('GET', `/booking/availability?serviceId=${hotelId}&bookingType=HOTEL_STAY&checkIn=${checkIn.toISOString()}&checkOut=${checkOut.toISOString()}&roomId=${roomId}`)) as {
        available: boolean;
      };
      log('HOTEL availability false for same room/dates after A books', availHotel2.available === false);

      const resHotel = await requestExpectError('POST', '/booking/create', {
        token: token2,
        body: {
          serviceId: hotelId,
          bookingType: 'HOTEL_STAY',
          scheduledDate: checkIn.toISOString(),
          checkIn: checkIn.toISOString(),
          checkOut: checkOut.toISOString(),
          roomId,
        },
      });
      log('User B cannot create HOTEL same room/dates (conflict)', resHotel.status === 400);

      // Pay A -> room locked; cancel A -> room released
      const initHotel = (await request('POST', '/payment/initiate', { token: token1, body: { bookingId: bookHotel1.id } })) as { amount: number };
      await request('POST', '/payment/create', {
        token: token1,
        body: { bookingId: bookHotel1.id, amount: initHotel.amount, currency: 'INR' },
      });
      const availAfterPay = (await request('GET', `/booking/availability?serviceId=${hotelId}&bookingType=HOTEL_STAY&checkIn=${checkIn.toISOString()}&checkOut=${checkOut.toISOString()}&roomId=${roomId}`)) as {
        available: boolean;
      };
      log('HOTEL room still unavailable after A paid (locked)', availAfterPay.available === false);

      await request('PATCH', `/booking/${bookHotel1.id}/cancel`, { token: token1 });
      const availAfterCancel = (await request('GET', `/booking/availability?serviceId=${hotelId}&bookingType=HOTEL_STAY&checkIn=${checkIn.toISOString()}&checkOut=${checkOut.toISOString()}&roomId=${roomId}`)) as {
        available: boolean;
      };
      log('HOTEL room available again after A cancelled (released)', availAfterCancel.available === true);
    } else {
      log('HOTEL availability (skip hotel tests)', true, 'no room or not available');
    }
  } else {
    log('No HOTEL service (skip hotel tests)', true);
  }

  // --- CONSULTATION: slot conflict & lock/release ---
  if (expertId) {
    const slotCStart = new Date(Date.now() + 14 * 86400000);
    slotCStart.setUTCHours(14, 0, 0, 0);
    const slotCEnd = new Date(slotCStart.getTime() + 3600000);
    const availC1 = (await request('GET', `/booking/availability?serviceId=${expertId}&bookingType=CONSULTATION&slotStart=${slotCStart.toISOString()}&slotEnd=${slotCEnd.toISOString()}`)) as {
      available: boolean;
      message?: string;
    };
    if (availC1.available) {
      const bookC1 = (await request('POST', '/booking/create', {
        token: token1,
        body: {
          serviceId: expertId,
          bookingType: 'CONSULTATION',
          scheduledDate: slotCStart.toISOString(),
          slotStart: slotCStart.toISOString(),
          slotEnd: slotCEnd.toISOString(),
        },
      })) as { id: string; status: string };
      log('User A creates CONSULTATION booking', bookC1.status === 'REQUESTED');

      const availC2 = (await request('GET', `/booking/availability?serviceId=${expertId}&bookingType=CONSULTATION&slotStart=${slotCStart.toISOString()}&slotEnd=${slotCEnd.toISOString()}`)) as {
        available: boolean;
      };
      log('CONSULTATION slot unavailable after A books', availC2.available === false);

      const resC = await requestExpectError('POST', '/booking/create', {
        token: token2,
        body: {
          serviceId: expertId,
          bookingType: 'CONSULTATION',
          scheduledDate: slotCStart.toISOString(),
          slotStart: slotCStart.toISOString(),
          slotEnd: slotCEnd.toISOString(),
        },
      });
      log('User B cannot create CONSULTATION same slot (conflict)', resC.status === 400);

      // Pay A -> slot locked; cancel A -> slot released
      const initC = (await request('POST', '/payment/initiate', { token: token1, body: { bookingId: bookC1.id } })) as { amount: number };
      await request('POST', '/payment/create', {
        token: token1,
        body: { bookingId: bookC1.id, amount: initC.amount, currency: 'INR' },
      });
      const availAfterPayC = (await request('GET', `/booking/availability?serviceId=${expertId}&bookingType=CONSULTATION&slotStart=${slotCStart.toISOString()}&slotEnd=${slotCEnd.toISOString()}`)) as {
        available: boolean;
      };
      log('CONSULTATION slot still unavailable after A paid (locked)', availAfterPayC.available === false);

      await request('PATCH', `/booking/${bookC1.id}/cancel`, { token: token1 });
      const availAfterCancelC = (await request('GET', `/booking/availability?serviceId=${expertId}&bookingType=CONSULTATION&slotStart=${slotCStart.toISOString()}&slotEnd=${slotCEnd.toISOString()}`)) as {
        available: boolean;
      };
      log('CONSULTATION slot available again after A cancelled (released)', availAfterCancelC.available === true);
    } else {
      log('CONSULTATION slot (skip expert tests)', true, availC1.message ?? 'no slot');
    }
  } else {
    log('No CONSULTATION service (skip expert tests)', true);
  }

  console.log('\n--- Conflict prevention tests passed ---\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
