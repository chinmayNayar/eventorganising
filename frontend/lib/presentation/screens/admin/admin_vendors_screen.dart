import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../data/models/service_provider_model.dart';
import '../../providers/app_providers.dart';

class AdminVendorsScreen extends ConsumerStatefulWidget {
  const AdminVendorsScreen({super.key});

  static const routePath = '/admin/vendors';

  @override
  ConsumerState<AdminVendorsScreen> createState() => _AdminVendorsScreenState();
}

class _AdminVendorsScreenState extends ConsumerState<AdminVendorsScreen> {
  List<ServiceProviderModel>? _vendors;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await ref.read(adminRemoteSourceProvider).fetchVendors();
      if (mounted) setState(() {
        _vendors = list;
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _approve(String vendorId) async {
    try {
      await ref.read(adminRemoteSourceProvider).approveVendor(vendorId);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Vendor approved'), backgroundColor: Colors.green),
        );
        _load();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Vendors Approval'),
        actions: [
          IconButton(icon: const Icon(Icons.refresh_outlined), onPressed: _load),
        ],
      ),
      body: _loading
          ? const Center(child: AppLoader())
          : _error != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _error!,
                          style: TextStyle(color: Theme.of(context).colorScheme.error),
                        ),
                        const SizedBox(height: 16),
                        FilledButton(onPressed: _load, child: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : (_vendors == null || _vendors!.isEmpty)
                  ? const Center(child: Text('No vendors to show.'))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _vendors!.length,
                        itemBuilder: (context, index) {
                          final v = _vendors![index];
                          final name = v.user?.fullName ?? 'Vendor';
                          final email = v.user?.email ?? '';
                          final isApproved = v.status.name.toUpperCase() == 'APPROVED';
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            child: ListTile(
                              leading: const Icon(Icons.store_outlined),
                              title: Text(name),
                              subtitle: Text('$email • ${v.status.name}'),
                              trailing: isApproved
                                  ? const Chip(label: Text('Approved'))
                                  : FilledButton(
                                      onPressed: () => _approve(v.id),
                                      child: const Text('Approve'),
                                    ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}
