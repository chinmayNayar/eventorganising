import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/app_empty_view.dart';
import '../../../core/widgets/app_error_view.dart';
import '../../../core/widgets/app_loader.dart';
import '../../../domain/entities/service_provider.dart';
import '../../providers/app_providers.dart';

class VendorListingScreen extends ConsumerWidget {
  const VendorListingScreen({super.key});

  static const routePath = '/vendors';

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final vendorsAsync = ref.watch(vendorsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Vendors')),
      body: vendorsAsync.when(
        data: (vendors) => _VendorsList(vendors: vendors),
        error: (error, _) => AppErrorView(
          message: error.toString().replaceFirst(RegExp(r'^Exception:?\s*'), ''),
          onRetry: () => ref.invalidate(vendorsProvider),
        ),
        loading: () => const Center(child: AppLoader()),
      ),
    );
  }
}

class _VendorsList extends StatelessWidget {
  const _VendorsList({required this.vendors});

  final List<ServiceProviderEntity> vendors;

  @override
  Widget build(BuildContext context) {
    if (vendors.isEmpty) {
      return const AppEmptyView(message: 'No approved vendors yet.');
    }
    return ListView.builder(
      padding: const EdgeInsets.all(24),
      itemCount: vendors.length,
      itemBuilder: (context, index) {
        final v = vendors[index];
        final name = v.user?.fullName ?? 'Vendor';
        final email = v.user?.email ?? '';
        return Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: AppCard(
            title: name,
            subtitle: email,
            icon: Icons.store_outlined,
            onTap: () {},
          ),
        );
      },
    );
  }
}
