import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/app_empty_view.dart';
import '../../../core/widgets/app_error_view.dart';
import '../../../core/widgets/app_loader.dart';
import '../../../domain/entities/service_listing.dart';
import '../../providers/app_providers.dart';
import 'vendor_listing_screen.dart';
import 'hotel_listing_screen.dart';
import 'book_service_screen.dart';
import 'my_bookings_screen.dart';
import 'reviews_screen.dart';

class BrowseServicesScreen extends ConsumerWidget {
  const BrowseServicesScreen({super.key});

  static const routePath = '/browse';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final servicesAsync = ref.watch(listedServicesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Browse Verified Services'),
        actions: [
          TextButton.icon(
            onPressed: () => context.push(VendorListingScreen.routePath),
            icon: const Icon(Icons.store_outlined, size: 20),
            label: const Text('Vendors'),
          ),
          TextButton.icon(
            onPressed: () => context.push(HotelListingScreen.routePath),
            icon: const Icon(Icons.hotel_outlined, size: 20),
            label: const Text('Hotels'),
          ),
          TextButton(
            onPressed: () => context.push(BookServiceScreen.routePath),
            child: const Text('Book'),
          ),
          TextButton(
            onPressed: () => context.push(MyBookingsScreen.routePath),
            child: const Text('My Bookings'),
          ),
          TextButton(
            onPressed: () => context.push(ReviewsScreen.routePath),
            child: const Text('Reviews'),
          ),
        ],
      ),
      body: servicesAsync.when(
        data: (services) => _ServicesList(services: services),
        error: (error, _) => AppErrorView(
          message: error.toString().replaceFirst(RegExp(r'^Exception:?\s*'), ''),
          onRetry: () => ref.invalidate(listedServicesProvider),
        ),
        loading: () => const Center(child: AppLoader()),
      ),
    );
  }
}

class _ServicesList extends StatelessWidget {
  const _ServicesList({required this.services});

  final List<ServiceListingEntity> services;

  @override
  Widget build(BuildContext context) {
    if (services.isEmpty) {
      return const AppEmptyView(
        message: 'No verified services yet.',
        subtitle: 'Check back soon!',
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(24),
      itemCount: services.length,
      itemBuilder: (context, index) {
        final service = services[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: AppCard(
            title: service.title,
            subtitle:
                '${service.location} • ₹${service.price.toStringAsFixed(2)}',
            icon: Icons.place_outlined,
            onTap: () {},
          ),
        );
      },
    );
  }
}
