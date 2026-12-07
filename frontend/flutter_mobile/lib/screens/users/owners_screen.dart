import 'package:material_ui/material_ui.dart';

import '../../models/user_model.dart';
import '../../services/user_service.dart';
import '../../widgets/responsive_content.dart';

class OwnersScreen extends StatefulWidget {
  const OwnersScreen({super.key, this.userService});

  final UserService? userService;

  @override
  State<OwnersScreen> createState() => _OwnersScreenState();
}

class _OwnersScreenState extends State<OwnersScreen> {
  late final UserService _service;
  late Future<List<UserModel>> _owners;
  final Set<int> _requestingOwnerIds = {};

  @override
  void initState() {
    super.initState();
    _service = widget.userService ?? UserService();
    _owners = _service.getOwners();
  }

  Future<void> _reload() async {
    final owners = _service.getOwners();
    setState(() {
      _owners = owners;
    });
    try {
      await owners;
    } catch (_) {
      // FutureBuilder displays the loading error.
    }
  }

  Future<void> _requestToJoin(UserModel owner) async {
    setState(() {
      _requestingOwnerIds.add(owner.id);
    });
    try {
      final message = await _service.requestToJoinOwner(owner.id);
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
          _requestingOwnerIds.remove(owner.id);
        });
      }
    }
  }

  Future<void> _requestToLeave(UserModel owner) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Minta memutuskan hubungan?'),
        content: const Text(
          'Permintaan akan dikirim ke Owner. Hubungan akun tetap aktif '
          'sampai Owner menyetujuinya.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Batal'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Kirim permintaan'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() {
      _requestingOwnerIds.add(owner.id);
    });
    try {
      final message = await _service.requestToLeaveOwner(owner.id);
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
          _requestingOwnerIds.remove(owner.id);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Daftar Owner')),
      body: ResponsiveContent(
        maxWidth: 1040,
        mobilePadding: 0,
        desktopPadding: 24,
        child: FutureBuilder<List<UserModel>>(
          future: _owners,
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
            final owners = snapshot.data ?? [];
            if (owners.isEmpty) {
              return const Center(child: Text('Belum ada akun Owner.'));
            }
            return RefreshIndicator(
              onRefresh: () async => _reload(),
              child: ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: owners.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final owner = owners[index];
                  final status = owner.relationshipStatus ?? 'available';
                  final isRequesting = _requestingOwnerIds.contains(owner.id);
                  return Card(
                    child: ListTile(
                      leading: const CircleAvatar(
                        child: Icon(Icons.store_outlined),
                      ),
                      title: Text(owner.name),
                      subtitle: Text(owner.email),
                      trailing: status == 'joined'
                          ? OutlinedButton(
                              onPressed: isRequesting
                                  ? null
                                  : () => _requestToLeave(owner),
                              child: isRequesting
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : const Text('Minta putus'),
                            )
                          : status == 'available' ||
                                status == 'pending_elsewhere'
                          ? OutlinedButton(
                              onPressed: isRequesting
                                  ? null
                                  : () => _requestToJoin(owner),
                              child: isRequesting
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : Text(
                                      status == 'pending_elsewhere'
                                          ? 'Ganti permintaan'
                                          : 'Minta bergabung',
                                    ),
                            )
                          : Text(switch (status) {
                              'joined' => 'Owner Anda',
                              'pending' => 'Menunggu persetujuan',
                              'leave_pending' => 'Menunggu persetujuan keluar',
                              _ => '',
                            }, textAlign: TextAlign.end),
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
