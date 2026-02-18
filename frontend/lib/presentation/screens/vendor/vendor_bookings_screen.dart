import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../data/models/booking_model.dart';
import '../../providers/app_providers.dart';

class VendorBookingsScreen extends ConsumerStatefulWidget {
  const VendorBookingsScreen({super.key});

  static const routePath = '/vendor/bookings';

  @override
  ConsumerState<VendorBookingsScreen> createState() => _VendorBookingsScreenState();
}

class _VendorBookingsScreenState extends ConsumerState<VendorBookingsScreen> {
  List<BookingModel>? _bookings;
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
      final list = await ref.read(vendorRemoteSourceProvider).fetchVendorBookings();
      if (mounted) setState(() {
        _bookings = list;
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _updateStatus(String bookingId, String status) async {
    try {
      await ref.read(vendorRemoteSourceProvider).updateVendorBooking(bookingId, status: status);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Booking updated'), backgroundColor: Colors.green),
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
        title: const Text('Manage Bookings'),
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
                        Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                        const SizedBox(height: 16),
                        FilledButton(onPressed: _load, child: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : (_bookings == null || _bookings!.isEmpty)
                  ? const Center(child: Text('No bookings yet.'))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _bookings!.length,
                        itemBuilder: (context, index) {
                          final b = _bookings![index];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            child: ListTile(
                              title: Text('Booking ${b.id.substring(b.id.length > 8 ? b.id.length - 8 : 0)}'),
                              subtitle: Text(
                                '${b.scheduledDate.toLocal().toString().split(' ').first} • ${b.status.name}',
                              ),
                              trailing: PopupMenuButton<String>(
                                onSelected: (value) => _updateStatus(b.id, value),
                                itemBuilder: (context) => [
                                  const PopupMenuItem(value: 'CONFIRMED', child: Text('Confirm')),
                                  const PopupMenuItem(value: 'COMPLETED', child: Text('Complete')),
                                  const PopupMenuItem(value: 'CANCELLED', child: Text('Cancel')),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}
