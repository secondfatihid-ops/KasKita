import 'package:material_ui/material_ui.dart';

import '../../models/notification_model.dart';
import '../../services/user_service.dart';
import '../../widgets/responsive_content.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({
    super.key,
    required this.isOwner,
    this.userService,
  });

  final bool isOwner;
  final UserService? userService;

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationPageData {
  const _NotificationPageData(this.notifications, this.requests);

  final List<NotificationModel> notifications;
  final List<Map<String, dynamic>> requests;
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  late final UserService _service;
  late Future<_NotificationPageData> _pageData;
  final Set<int> _processingRequests = {};

  @override
  void initState() {
    super.initState();
    _service = widget.userService ?? UserService();
    _pageData = _loadData();
  }

  Future<_NotificationPageData> _loadData() async {
    final notificationsFuture = _service.getNotifications();
    final requestsFuture = widget.isOwner
        ? _service.getJoinRequests()
        : Future.value(<Map<String, dynamic>>[]);
    return _NotificationPageData(
      await notificationsFuture,
      await requestsFuture,
    );
  }

  Future<void> _reload() async {
    final pageData = _loadData();
    setState(() {
      _pageData = pageData;
    });
    try {
      await pageData;
    } catch (_) {
      // The FutureBuilder displays the loading error.
    }
  }

  Future<void> _respond(int requestId, bool approved) async {
    setState(() {
      _processingRequests.add(requestId);
    });
    try {
      final message = await _service.respondToJoinRequest(
        requestId,
        approved: approved,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(message), backgroundColor: Colors.green),
      );
      await _reload();
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(error.toString().replaceFirst('Exception: ', '')),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _processingRequests.remove(requestId);
        });
      }
    }
  }

  String _notificationTitle(String type) => switch (type) {
    'cashier_join_request' => 'Permintaan bergabung',
    'cashier_leave_request' => 'Permintaan memutuskan hubungan',
    'cashier_join_cancelled' => 'Permintaan bergabung dibatalkan',
    'cashier_join_approved' => 'Permintaan bergabung disetujui',
    'cashier_join_rejected' => 'Permintaan bergabung ditolak',
    'cashier_leave_approved' => 'Permintaan keluar disetujui',
    'cashier_leave_rejected' => 'Permintaan keluar ditolak',
    _ => 'Notifikasi',
  };

  String _dateLabel(DateTime? date) {
    if (date == null) return '';
    final local = date.toLocal();
    String twoDigit(int value) => value.toString().padLeft(2, '0');
    return '${twoDigit(local.day)}/${twoDigit(local.month)}/${local.year} '
        '${twoDigit(local.hour)}:${twoDigit(local.minute)}';
  }

  Widget _buildRequestCard(Map<String, dynamic> request) {
    final id = (request['id'] as num).toInt();
    final cashier = request['cashier'] as Map<String, dynamic>? ?? {};
    final isLeave = request['action']?.toString() == 'leave';
    final isProcessing = _processingRequests.contains(id);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          children: [
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const CircleAvatar(child: Icon(Icons.person_outline)),
              title: Text(cashier['name']?.toString() ?? 'Cashier'),
              subtitle: Text(
                '${cashier['email'] ?? ''}\n'
                '${isLeave ? 'Meminta keluar dari Owner' : 'Meminta bergabung'}',
              ),
              isThreeLine: true,
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: isProcessing ? null : () => _respond(id, false),
                  child: const Text('Tolak'),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: isProcessing ? null : () => _respond(id, true),
                  child: isProcessing
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : Text(isLeave ? 'Setujui putus' : 'Setujui'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNotificationCard(NotificationModel notification) {
    return Card(
      child: ListTile(
        leading: CircleAvatar(
          child: Icon(
            notification.type.contains('leave')
                ? Icons.link_off
                : Icons.notifications_outlined,
          ),
        ),
        title: Text(_notificationTitle(notification.type)),
        subtitle: Text(notification.message),
        isThreeLine: true,
        trailing: Text(
          _dateLabel(notification.createdAt),
          textAlign: TextAlign.end,
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notifikasi')),
      body: ResponsiveContent(
        maxWidth: 1280,
        child: FutureBuilder<_NotificationPageData>(
          future: _pageData,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      snapshot.error.toString(),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: _reload,
                      child: const Text('Coba lagi'),
                    ),
                  ],
                ),
              );
            }

            final data = snapshot.data!;
            return RefreshIndicator(
              onRefresh: _reload,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(16),
                children: [
                  if (widget.isOwner) ...[
                    Text(
                      'Permintaan Cashier',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 8),
                    if (data.requests.isEmpty)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 12),
                        child: Text('Tidak ada permintaan yang menunggu.'),
                      )
                    else
                      ...data.requests.map(_buildRequestCard),
                    const SizedBox(height: 20),
                  ],
                  Text(
                    'Riwayat notifikasi',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  if (data.notifications.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Text('Belum ada notifikasi.'),
                    )
                  else
                    ...data.notifications.map(_buildNotificationCard),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
