import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/widgets/app_loader.dart';
import '../../../data/sources/support_remote_source.dart';

final supportRemoteSourceProvider = Provider<SupportRemoteSource>((ref) {
  return SupportRemoteSource();
});

class SupportTicketsScreen extends ConsumerStatefulWidget {
  const SupportTicketsScreen({super.key});

  static const routePath = '/user/support';

  @override
  ConsumerState<SupportTicketsScreen> createState() => _SupportTicketsScreenState();
}

class _SupportTicketsScreenState extends ConsumerState<SupportTicketsScreen> {
  List<SupportTicketModel> _tickets = [];
  bool _loading = true;
  String? _error;
  final _subjectController = TextEditingController();
  final _messageController = TextEditingController();
  bool _submitting = false;
  bool _showForm = false;

  @override
  void initState() {
    super.initState();
    _loadTickets();
  }

  @override
  void dispose() {
    _subjectController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _loadTickets() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await ref.read(supportRemoteSourceProvider).listTickets();
      if (mounted) setState(() => _tickets = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _createTicket() async {
    final subject = _subjectController.text.trim();
    final message = _messageController.text.trim();
    if (subject.isEmpty || message.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Subject and message required')),
      );
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref.read(supportRemoteSourceProvider).createTicket(
            subject: subject,
            message: message,
          );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Ticket created'), backgroundColor: Colors.green),
        );
        _subjectController.clear();
        _messageController.clear();
        setState(() => _showForm = false);
        _loadTickets();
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
      appBar: AppBar(
        title: const Text('Help & Support'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : _loadTickets,
          ),
        ],
      ),
      body: _loading && _tickets.isEmpty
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
                        FilledButton(onPressed: _loadTickets, child: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadTickets,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_showForm) ...[
                          TextField(
                            controller: _subjectController,
                            decoration: const InputDecoration(
                              labelText: 'Subject',
                              border: OutlineInputBorder(),
                            ),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _messageController,
                            decoration: const InputDecoration(
                              labelText: 'Message',
                              border: OutlineInputBorder(),
                              alignLabelWithHint: true,
                            ),
                            maxLines: 4,
                          ),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              FilledButton(
                                onPressed: _submitting ? null : _createTicket,
                                child: _submitting
                                    ? const SizedBox(
                                        width: 20,
                                        height: 20,
                                        child: CircularProgressIndicator(strokeWidth: 2),
                                      )
                                    : const Text('Submit'),
                              ),
                              const SizedBox(width: 8),
                              TextButton(
                                onPressed: () => setState(() => _showForm = false),
                                child: const Text('Cancel'),
                              ),
                            ],
                          ),
                          const SizedBox(height: 24),
                        ] else
                          FilledButton.icon(
                            onPressed: () => setState(() => _showForm = true),
                            icon: const Icon(Icons.add),
                            label: const Text('New ticket'),
                          ),
                        const SizedBox(height: 16),
                        if (_tickets.isEmpty)
                          const Center(
                            child: Padding(
                              padding: EdgeInsets.all(24),
                              child: Text('No support tickets yet.'),
                            ),
                          )
                        else
                          ..._tickets.map((t) => Card(
                                margin: const EdgeInsets.only(bottom: 8),
                                child: ListTile(
                                  title: Text(t.subject),
                                  subtitle: Text(
                                    '${t.status}${t.adminReply != null ? " · Has reply" : ""}',
                                    style: Theme.of(context).textTheme.bodySmall,
                                  ),
                                  trailing: const Icon(Icons.chevron_right),
                                  onTap: () => _showTicketDetail(t),
                                ),
                              )),
                      ],
                    ),
                  ),
                ),
    );
  }

  void _showTicketDetail(SupportTicketModel t) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        expand: false,
        builder: (_, scrollController) => SingleChildScrollView(
          controller: scrollController,
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t.subject, style: Theme.of(ctx).textTheme.titleLarge),
              const SizedBox(height: 8),
              Text('Status: ${t.status}', style: Theme.of(ctx).textTheme.bodySmall),
              const SizedBox(height: 16),
              const Text('Your message:', style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 4),
              Text(t.description),
              if (t.adminReply != null && t.adminReply!.isNotEmpty) ...[
                const SizedBox(height: 20),
                const Text('Admin reply:', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Theme.of(ctx).colorScheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(t.adminReply!),
                ),
              ],
              const SizedBox(height: 24),
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Close'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
