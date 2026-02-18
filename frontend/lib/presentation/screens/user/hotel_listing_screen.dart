import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/app_loader.dart';
import '../../../domain/entities/service_listing.dart';
import '../../providers/app_providers.dart';

class HotelListingScreen extends ConsumerWidget {
  const HotelListingScreen({super.key});

  static const routePath = '/hotels';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final hotelsAsync = ref.watch(hotelsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Hotels & Resorts')),
      body: hotelsAsync.when(
        data: (hotels) => _HotelsList(hotels: hotels),
        error: (error, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Failed to load hotels',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(color: Theme.of(context).colorScheme.error),
                ),
                const SizedBox(height: 12),
                Text(error.toString()),
              ],
            ),
          ),
        ),
        loading: () => const Center(child: AppLoader()),
      ),
    );
  }
}

class _HotelsList extends StatelessWidget {
  const _HotelsList({required this.hotels});

  final List<ServiceListingEntity> hotels;

  @override
  Widget build(BuildContext context) {
    if (hotels.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Text('No hotels or resorts listed yet.'),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(24),
      itemCount: hotels.length,
      itemBuilder: (context, index) {
        final h = hotels[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: AppCard(
            title: h.title,
            subtitle: '${h.location} • ₹${h.price.toStringAsFixed(2)}',
            icon: Icons.hotel_outlined,
            onTap: () {},
          ),
        );
      },
    );
  }
}
