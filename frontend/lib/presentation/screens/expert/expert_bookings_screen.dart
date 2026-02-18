import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../data/models/booking_model.dart';
import '../../providers/app_providers.dart';

class ExpertBookingsScreen extends ConsumerStatefulWidget {
  const ExpertBookingsScreen({super.key});

  static const routePath = '/expert/bookings';

  @override
  ConsumerState<ExpertBookingsScreen> createState() => _ExpertBookingsScreenState();
}

class _ExpertBookingsScreenState extends ConsumerState<ExpertBookingsScreen> {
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
      final list = await ref.read(expertRemoteSourceProvider).fetchExpertBookings();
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Manage Sessions'),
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
              : (_bookings == null || _bookings!.isEmpty)
                  ? const Center(child: Text('No sessions booked yet.'))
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
                              leading: const Icon(Icons.event_available_outlined),
                              title: Text(
                                'Session ${b.id.length > 8 ? b.id.substring(b.id.length - 8) : b.id}',
                              ),
                              subtitle: Text(
                                '${b.scheduledDate.toLocal().toString().split(' ').first} • ${b.status.name}',
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}
