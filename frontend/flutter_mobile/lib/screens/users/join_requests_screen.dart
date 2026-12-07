import 'package:material_ui/material_ui.dart';

import '../../services/user_service.dart';
import '../../widgets/responsive_content.dart';

class JoinRequestsScreen extends StatefulWidget {
  const JoinRequestsScreen({super.key, this.userService});

  final UserService? userService;

  @override
  State<JoinRequestsScreen> createState() => _JoinRequestsScreenState();
}

class _JoinRequestsScreenState extends State<JoinRequestsScreen> {
  late final UserService _service;
  late Future<List<Map<String, dynamic>>> _requests;
  final Set<int> _processing = {};

  @override
  void initState() {
    super.initState();
    _service = widget.userService ?? UserService();
    _requests = _service.getJoinRequests();
  }

  Future<void> _reload() async {
    final requests = _service.getJoinRequests();
    setState(() {
      _requests = requests;
    });
    try {
      await requests;
    } catch (_) {
      // FutureBuilder displays the error.
    }
  }

  Future<void> _respond(int id, bool approved) async {
    setState(() {
      _processing.add(id);
    });
    try {
      final message = await _service.respondToJoinRequest(
        id,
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
          _processing.remove(id);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Permintaan Cashier')),
      body: ResponsiveContent(
        maxWidth: 1040,
        mobilePadding: 0,
        desktopPadding: 24,
        child: FutureBuilder<List<Map<String, dynamic>>>(
          future: _requests,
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
            final requests = snapshot.data ?? [];
            if (requests.isEmpty) {
              return const Center(
                child: Text('Tidak ada permintaan yang menunggu.'),
              );
            }
            return RefreshIndicator(
              onRefresh: _reload,
              child: ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: requests.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final request = requests[index];
                  final id = (request['id'] as num).toInt();
                  final action = request['action']?.toString() ?? 'join';
                  final cashier =
                      request['cashier'] as Map<String, dynamic>? ?? {};
                  final isLeaveRequest = action == 'leave';
                  final isProcessing = _processing.contains(id);
                  return Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: const CircleAvatar(
                              child: Icon(Icons.person_outline),
                            ),
                            title: Text(
                              cashier['name']?.toString() ?? 'Cashier',
                            ),
                            subtitle: Text(
                              '${cashier['email'] ?? ''}\n'
                              '${isLeaveRequest ? 'Meminta keluar dari Owner' : 'Meminta bergabung'}',
                            ),
                            isThreeLine: true,
                          ),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              TextButton(
                                onPressed: isProcessing
                                    ? null
                                    : () => _respond(id, false),
                                child: const Text('Tolak'),
                              ),
                              const SizedBox(width: 8),
                              FilledButton(
                                onPressed: isProcessing
                                    ? null
                                    : () => _respond(id, true),
                                child: isProcessing
                                    ? const SizedBox(
                                        width: 18,
                                        height: 18,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                        ),
                                      )
                                    : Text(
                                        isLeaveRequest
                                            ? 'Setujui putus'
                                            : 'Setujui',
                                      ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            );
          },
        ),
      ),
    );
  }
}
