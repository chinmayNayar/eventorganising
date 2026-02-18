import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../domain/entities/service_listing.dart';
import '../../controllers/booking_controller.dart';
import '../../providers/app_providers.dart';

class BookServiceScreen extends ConsumerWidget {
  const BookServiceScreen({super.key});

  static const routePath = '/user/book-service';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final servicesAsync = ref.watch(listedServicesProvider);
    final bookingState = ref.watch(bookingControllerProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Book a Service')),
      body: servicesAsync.when(
        data: (services) => ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: services.length,
          itemBuilder: (context, index) {
            final service = services[index];
            return Card(
              child: ListTile(
                leading: Icon(_iconForListingType(service.listingType)),
                title: Text(service.title),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(service.description),
                    const SizedBox(height: 4),
                    Text('Location: ${service.location}'),
                  ],
                ),
                trailing: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text('₹${service.price.toStringAsFixed(2)}'),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: () => _openBookingDialog(context, ref, service),
                      child: const Text('Book'),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
        loading: () => const Center(child: AppLoader()),
        error: (err, _) => Center(child: Text('Failed to load services: $err')),
      ),
      bottomNavigationBar: bookingState.status == BookingStatusState.success
          ? Padding(
              padding: const EdgeInsets.all(16),
              child: Card(
                color: Colors.green.withOpacity(0.1),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Text(
                    'Booking confirmed for ${bookingState.lastBooking?.scheduledDate.toLocal().toString().split(' ').first ?? ''}',
                    style: TextStyle(color: Colors.green.shade800),
                  ),
                ),
              ),
            )
          : null,
    );
  }

  static IconData _iconForListingType(String? type) {
    switch (type?.toUpperCase()) {
      case 'HOTEL_RESORT':
        return Icons.hotel_outlined;
      case 'CONSULTATION':
        return Icons.event_available_outlined;
      default:
        return Icons.home_work_outlined;
    }
  }

  Future<void> _openBookingDialog(
    BuildContext context,
    WidgetRef ref,
    ServiceListingEntity service,
  ) async {
    final controller = TextEditingController();
    final formKey = GlobalKey<FormState>();
    final bookingType = _bookingTypeFromListing(service.listingType);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Schedule booking'),
        content: Form(
          key: formKey,
          child: TextFormField(
            controller: controller,
            decoration: const InputDecoration(
              labelText: 'Preferred date (YYYY-MM-DD)',
            ),
            validator: (value) {
              if (value == null || value.isEmpty) {
                return 'Enter a date';
              }
              if (DateTime.tryParse(value) == null) {
                return 'Enter date in YYYY-MM-DD format';
              }
              return null;
            },
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () async {
              if (!formKey.currentState!.validate()) return;
              final scheduledDate = DateTime.parse(controller.text.trim());
              final success = await ref
                  .read(bookingControllerProvider.notifier)
                  .createBooking(
                    serviceId: service.id,
                    scheduledDate: scheduledDate,
                    bookingType: bookingType,
                  );
              if (success && ctx.mounted) {
                Navigator.of(ctx).pop();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Booking created')),
                );
              }
            },
            child: const Text('Confirm'),
          ),
        ],
      ),
    );
  }

  static String? _bookingTypeFromListing(String? listingType) {
    switch (listingType?.toUpperCase()) {
      case 'HOTEL_RESORT':
        return 'HOTEL_STAY';
      case 'CONSULTATION':
        return 'CONSULTATION';
      case 'EVENT_VENUE':
      default:
        return 'EVENT';
    }
  }
}
