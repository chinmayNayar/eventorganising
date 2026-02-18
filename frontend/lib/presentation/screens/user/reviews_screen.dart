import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../domain/entities/booking.dart';
import '../../controllers/auth_controller.dart';
import '../../providers/app_providers.dart';

class ReviewsScreen extends ConsumerStatefulWidget {
  const ReviewsScreen({super.key});

  static const routePath = '/user/reviews';

  @override
  ConsumerState<ReviewsScreen> createState() => _ReviewsScreenState();
}

class _ReviewsScreenState extends ConsumerState<ReviewsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _ratingController = TextEditingController();
  final _commentController = TextEditingController();
  BookingEntity? _selectedBooking;
  bool _submitting = false;

  @override
  void dispose() {
    _ratingController.dispose();
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _submitReview() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedBooking == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Select a completed booking to review')),
        );
      }
      return;
    }
    final rating = int.tryParse(_ratingController.text.trim());
    if (rating == null || rating < 1 || rating > 5) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Rating must be 1–5')),
        );
      }
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref.read(reviewRemoteSourceProvider).createReview(
            bookingId: _selectedBooking!.id,
            rating: rating,
            comment: _commentController.text.trim().isEmpty
                ? null
                : _commentController.text.trim(),
            serviceId: _selectedBooking!.serviceId,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Review submitted'), backgroundColor: Colors.green),
        );
        _ratingController.clear();
        _commentController.clear();
        setState(() => _selectedBooking = null);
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
    final authState = ref.watch(authControllerProvider);
    final userId = authState.user?.id;
    if (userId == null || userId.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: const Text('Submit a Review')),
        body: const Center(child: Text('Please sign in to submit a review')),
      );
    }
    final bookingsAsync = ref.watch(myBookingsProvider(userId));

    return Scaffold(
      appBar: AppBar(title: const Text('Submit a Review')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'You can only review completed bookings. Select a booking below.',
                style: TextStyle(fontSize: 14),
              ),
              const SizedBox(height: 16),
              bookingsAsync.when(
                data: (bookings) {
                  final completed = bookings
                      .where((b) => b.status == BookingStatus.completed)
                      .toList();
                  if (completed.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 16),
                      child: Text(
                        'No completed bookings to review yet.',
                        style: TextStyle(fontSize: 14, fontStyle: FontStyle.italic),
                      ),
                    );
                  }
                  return DropdownButtonFormField<BookingEntity>(
                    value: _selectedBooking,
                    decoration: const InputDecoration(
                      labelText: 'Completed booking',
                      border: OutlineInputBorder(),
                    ),
                    items: completed
                        .map((b) => DropdownMenuItem(
                              value: b,
                              child: Text(
                                b.serviceTitle != null
                                    ? '${b.serviceTitle} (${b.scheduledDate.toString().substring(0, 10)})'
                                    : 'Booking ${b.id.substring(0, 8)}...',
                                overflow: TextOverflow.ellipsis,
                              ),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selectedBooking = v),
                    validator: (v) =>
                        v == null ? 'Select a booking to review' : null,
                  );
                },
                loading: () => const Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(child: AppLoader()),
                ),
                error: (_, __) => const Text(
                  'Failed to load bookings',
                  style: TextStyle(color: Colors.red),
                ),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _ratingController,
                decoration: const InputDecoration(
                  labelText: 'Rating (1–5)',
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.number,
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Enter rating';
                  final n = int.tryParse(v.trim());
                  if (n == null || n < 1 || n > 5) return 'Rating must be 1–5';
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _commentController,
                decoration: const InputDecoration(
                  labelText: 'Comment (optional)',
                  border: OutlineInputBorder(),
                ),
                maxLines: 3,
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: _submitting ? null : _submitReview,
                child: _submitting
                    ? const SizedBox(
                        height: 24,
                        width: 24,
                        child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
                      )
                    : const Text('Submit Review'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
