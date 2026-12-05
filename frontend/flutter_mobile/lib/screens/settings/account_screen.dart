import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/auth_controller.dart';
import '../../services/api_client.dart';
import '../users/users_screen.dart';

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _urlController = TextEditingController();
  bool _isLoading = true;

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
      body: ListView(
        padding: const EdgeInsets.all(20),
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
          ],
        ],
      ),
    );
  }
}
