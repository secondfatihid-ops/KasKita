import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/auth_controller.dart';
import '../../services/api_client.dart';
import '../../services/user_service.dart';
import '../auth/login_screen.dart';
import '../users/owners_screen.dart';
import '../users/join_requests_screen.dart';
import '../users/users_screen.dart';
import '../../widgets/responsive_content.dart';

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _urlController = TextEditingController();
  bool _isLoading = true;
  bool _isDeletingAccount = false;

  @override
  void initState() {
    super.initState();
    _loadUrl();
  }

  Future<void> _loadUrl() async {
    final savedUrl = await ApiClient.savedBaseUrl();
    if (!mounted) return;
    _urlController.text = savedUrl ?? ApiClient.baseUri.toString();
    setState(() => _isLoading = false);
  }

  Future<void> _saveUrl() async {
    try {
      await ApiClient.saveBaseUrl(_urlController.text);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Alamat backend berhasil disimpan.'),
          backgroundColor: Colors.green,
        ),
      );
    } on FormatException catch (error) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.message), backgroundColor: Colors.red),
      );
    }
  }

  Future<void> _deleteAccount() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Hapus akun sendiri?'),
        content: const Text(
          'Akun Anda akan dinonaktifkan dan nama pada riwayat transaksi '
          'akan diganti menjadi “Akun dihapus”. Tindakan ini tidak dapat dibatalkan.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Batal'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Hapus akun'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _isDeletingAccount = true);
    try {
      await UserService().deleteCurrentAccount();
      if (!mounted) return;
      await context.read<AuthController>().logout();
      if (!mounted) return;
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (_) => false,
      );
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
      if (mounted) setState(() => _isDeletingAccount = false);
    }
  }

  @override
  void dispose() {
    _urlController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthController>().currentUser;
    final role = user?.role?.toLowerCase();
    final canManageUsers = role == 'owner';
    final roleLabel = switch (role) {
      'owner' => 'Owner',
      _ => 'Kasir',
    };

    return Scaffold(
      appBar: AppBar(title: const Text('Akun & koneksi')),
      body: ResponsiveContent(
        maxWidth: 820,
        child: ListView(
          children: [
            Card(
              child: ListTile(
                leading: const CircleAvatar(child: Icon(Icons.person_outline)),
                title: Text(user?.name ?? 'Pengguna'),
                subtitle: Text('${user?.email ?? ''}\n$roleLabel'),
                isThreeLine: true,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Koneksi backend',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            const Text(
              'Gunakan URL backend yang dapat dijangkau dari perangkat. '
              'Contoh emulator Android: http://10.0.2.2:5000/api. '
              'Untuk website produksi gunakan URL HTTPS backend.',
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _urlController,
              keyboardType: TextInputType.url,
              decoration: const InputDecoration(
                labelText: 'URL API',
                hintText: 'https://api.example.com/api',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: _isLoading ? null : _saveUrl,
              child: const Text('Simpan alamat API'),
            ),
            if (canManageUsers) ...[
              const SizedBox(height: 24),
              OutlinedButton.icon(
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const UsersScreen()),
                ),
                icon: const Icon(Icons.manage_accounts_outlined),
                label: const Text('Kelola pengguna'),
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const JoinRequestsScreen()),
                ),
                icon: const Icon(Icons.group_add_outlined),
                label: const Text('Permintaan Cashier'),
              ),
            ] else ...[
              const SizedBox(height: 24),
              OutlinedButton.icon(
                onPressed: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const OwnersScreen()),
                ),
                icon: const Icon(Icons.store_outlined),
                label: const Text('Daftar akun Owner'),
              ),
            ],
            const SizedBox(height: 32),
            OutlinedButton.icon(
              onPressed: _isDeletingAccount ? null : _deleteAccount,
              icon: _isDeletingAccount
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.person_remove_outlined),
              label: Text(
                _isDeletingAccount ? 'Menghapus akun...' : 'Hapus akun sendiri',
              ),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.red,
                side: const BorderSide(color: Colors.red),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
