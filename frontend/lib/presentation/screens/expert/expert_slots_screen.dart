import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../providers/app_providers.dart';

class ExpertSlotsScreen extends ConsumerStatefulWidget {
  const ExpertSlotsScreen({super.key});

  static const routePath = '/expert/slots';

  @override
  ConsumerState<ExpertSlotsScreen> createState() => _ExpertSlotsScreenState();
}

class _ExpertSlotsScreenState extends ConsumerState<ExpertSlotsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _serviceListingIdController = TextEditingController();
  DateTime? _startTime;
  DateTime? _endTime;
  bool _submitting = false;

  @override
  void dispose() {
    _serviceListingIdController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final serviceListingId = _serviceListingIdController.text.trim();
    if (serviceListingId.isEmpty || _startTime == null || _endTime == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Fill service ID and pick start/end time')),
        );
      }
      return;
    }
    if (_endTime!.isBefore(_startTime!) || _endTime!.isAtSameMomentAs(_startTime!)) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('End time must be after start time')),
        );
      }
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref.read(expertRemoteSourceProvider).addSlot(
            serviceListingId: serviceListingId,
            startTime: _startTime!,
            endTime: _endTime!,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Slot added'), backgroundColor: Colors.green),
        );
        _serviceListingIdController.clear();
        setState(() {
          _startTime = null;
          _endTime = null;
        });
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
      appBar: AppBar(title: const Text('Add Slot')),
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
                  labelText: 'Consultation / Service listing ID *',
                ),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              ListTile(
                title: Text(
                  _startTime == null
                      ? 'Select start time *'
                      : 'Start: ${_startTime!.toLocal().toString().substring(0, 16)}',
                ),
                trailing: const Icon(Icons.calendar_today_outlined),
                onTap: () async {
                  final date = await showDatePicker(
                    context: context,
                    initialDate: DateTime.now(),
                    firstDate: DateTime.now(),
                    lastDate: DateTime.now().add(const Duration(days: 365)),
                  );
                  if (date == null || !mounted) return;
                  final time = await showTimePicker(
                    context: context,
                    initialTime: TimeOfDay.now(),
                  );
                  if (time == null || !mounted) return;
                  setState(() {
                    _startTime = DateTime(
                      date.year,
                      date.month,
                      date.day,
                      time.hour,
                      time.minute,
                    );
                  });
                },
              ),
              const SizedBox(height: 8),
              ListTile(
                title: Text(
                  _endTime == null
                      ? 'Select end time *'
                      : 'End: ${_endTime!.toLocal().toString().substring(0, 16)}',
                ),
                trailing: const Icon(Icons.calendar_today_outlined),
                onTap: () async {
                  final date = await showDatePicker(
                    context: context,
                    initialDate: _startTime ?? DateTime.now(),
                    firstDate: _startTime ?? DateTime.now(),
                    lastDate: DateTime.now().add(const Duration(days: 365)),
                  );
                  if (date == null || !mounted) return;
                  final time = await showTimePicker(
                    context: context,
                    initialTime: TimeOfDay.now(),
                  );
                  if (time == null || !mounted) return;
                  setState(() {
                    _endTime = DateTime(
                      date.year,
                      date.month,
                      date.day,
                      time.hour,
                      time.minute,
                    );
                  });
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
                    : const Text('Add Slot'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
