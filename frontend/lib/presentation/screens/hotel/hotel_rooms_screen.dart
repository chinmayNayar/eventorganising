import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../providers/app_providers.dart';

class HotelRoomsScreen extends ConsumerStatefulWidget {
  const HotelRoomsScreen({super.key});

  static const routePath = '/hotel/rooms';

  @override
  ConsumerState<HotelRoomsScreen> createState() => _HotelRoomsScreenState();
}

class _HotelRoomsScreenState extends ConsumerState<HotelRoomsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _serviceListingIdController = TextEditingController();
  final _nameController = TextEditingController();
  final _roomTypeController = TextEditingController();
  final _capacityController = TextEditingController();
  final _priceController = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _serviceListingIdController.dispose();
    _nameController.dispose();
    _roomTypeController.dispose();
    _capacityController.dispose();
    _priceController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final serviceListingId = _serviceListingIdController.text.trim();
    final name = _nameController.text.trim();
    final price = double.tryParse(_priceController.text.trim());
    if (serviceListingId.isEmpty || name.isEmpty || price == null || price <= 0) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Fill required fields')),
        );
      }
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref.read(hotelRemoteSourceProvider).addRoom(
            serviceListingId: serviceListingId,
            name: name,
            pricePerNight: price,
            roomType: _roomTypeController.text.trim().isEmpty
                ? null
                : _roomTypeController.text.trim(),
            capacity: int.tryParse(_capacityController.text.trim()),
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Room added'), backgroundColor: Colors.green),
        );
        _nameController.clear();
        _roomTypeController.clear();
        _capacityController.clear();
        _priceController.clear();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Add Room')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextFormField(
                controller: _serviceListingIdController,
                decoration: const InputDecoration(
                  labelText: 'Hotel / Service listing ID *',
                ),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _nameController,
                decoration: const InputDecoration(labelText: 'Room name *'),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _roomTypeController,
                decoration: const InputDecoration(
                  labelText: 'Room type (optional)',
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _capacityController,
                decoration: const InputDecoration(
                  labelText: 'Capacity (optional)',
                ),
                keyboardType: TextInputType.number,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _priceController,
                decoration: const InputDecoration(
                  labelText: 'Price per night (₹) *',
                ),
                keyboardType: TextInputType.number,
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Required';
                  if (double.tryParse(v.trim()) == null ||
                      double.parse(v.trim()) <= 0) return 'Invalid price';
                  return null;
                },
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: _submitting ? null : _submit,
                child: _submitting
                    ? const SizedBox(
                        height: 24,
                        width: 24,
                        child: Center(
                            child: CircularProgressIndicator(strokeWidth: 2)),
                      )
                    : const Text('Add Room'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
