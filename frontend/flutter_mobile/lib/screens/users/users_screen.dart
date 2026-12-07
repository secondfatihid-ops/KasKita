import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/auth_controller.dart';
import '../../models/user_model.dart';
import '../../services/user_service.dart';
import '../../widgets/responsive_content.dart';

class UsersScreen extends StatefulWidget {
  const UsersScreen({super.key, this.userService});

  final UserService? userService;

  @override
  State<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends State<UsersScreen> {
  late final UserService _service;
  late Future<List<UserModel>> _users;

  @override
  void initState() {
    super.initState();
    _service = widget.userService ?? UserService();
    _users = _service.getUsers();
  }

  void _reload() {
    setState(() {
      _users = _service.getUsers();
    });
  }

  Future<void> _editUser([UserModel? user]) async {
    var nameValue = user?.name ?? '';
    var emailValue = user?.email ?? '';
    var passwordValue = '';
    var passwordVisible = false;
    const role = 'cashier';
    final formKey = GlobalKey<FormState>();

    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setDialogState) => AlertDialog(
          title: Text(user == null ? 'Tambah pengguna' : 'Edit pengguna'),
          content: SizedBox(
            width: 420,
            child: Form(
              key: formKey,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    TextFormField(
                      initialValue: user?.name ?? '',
                      decoration: const InputDecoration(labelText: 'Nama'),
                      onSaved: (value) => nameValue = value?.trim() ?? '',
                      validator: (value) =>
                          value == null || value.trim().isEmpty
                          ? 'Nama wajib diisi.'
                          : null,
                    ),
                    TextFormField(
                      initialValue: user?.email ?? '',
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Email'),
                      onSaved: (value) => emailValue = value?.trim() ?? '',
                      validator: (value) =>
                          value == null ||
                              !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
                                  .hasMatch(value.trim())
                          ? 'Masukkan email yang valid.'
                          : null,
                    ),
                    const InputDecorator(
                      decoration: InputDecoration(labelText: 'Peran'),
                      child: Text('Kasir'),
                    ),
                    TextFormField(
                      obscureText: !passwordVisible,
                      decoration: InputDecoration(
                        labelText: user == null
                            ? 'Password (min. 8 karakter)'
                            : 'Password baru (opsional)',
                        suffixIcon: IconButton(
                          tooltip: passwordVisible
                              ? 'Sembunyikan password'
                              : 'Tampilkan password',
                          icon: Icon(
                            passwordVisible
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                          ),
                          onPressed: () => setDialogState(
                            () => passwordVisible = !passwordVisible,
                          ),
                        ),
                      ),
                      onSaved: (value) => passwordValue = value ?? '',
                      validator: (value) {
                        if (user == null && (value?.length ?? 0) < 8) {
                          return 'Password minimal 8 karakter.';
                        }
                        if (value != null &&
                            value.isNotEmpty &&
                            value.length < 8) {
                          return 'Password minimal 8 karakter.';
                        }
                        return null;
                      },
                    ),
                  ],
                ),
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('Batal'),
            ),
            FilledButton(
              onPressed: () async {
                if (!formKey.currentState!.validate()) return;
                formKey.currentState!.save();
                try {
                  final message = user == null
                      ? await _service.createUser(
                          name: nameValue,
                          email: emailValue,
                          password: passwordValue,
                          role: role,
                        )
                      : await _service.updateUser(
                          user.id,
                          name: nameValue,
                          email: emailValue,
                          role: role,
                          password: passwordValue,
                        );
                  if (dialogContext.mounted) {
                    Navigator.pop(dialogContext, true);
                  }
                  if (mounted) _showMessage(message);
                } catch (error) {
                  if (mounted) _showMessage(error.toString(), isError: true);
                }
              },
              child: const Text('Simpan'),
            ),
          ],
        ),
      ),
    );

    if (saved == true && mounted) _reload();
  }

  Future<void> _deleteUser(UserModel user) async {
    final currentUserId = context.read<AuthController>().currentUser?.id;
    if (user.id == currentUserId) {
      _showMessage(
        'Akun yang sedang digunakan tidak dapat dihapus.',
        isError: true,
      );
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Hapus pengguna?'),
        content: Text('Akun ${user.name} akan dihapus.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Batal'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Hapus', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      _showMessage(await _service.deleteUser(user.id));
      _reload();
    } catch (error) {
      _showMessage(error.toString(), isError: true);
    }
  }

  void _showMessage(String message, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message.replaceFirst('Exception: ', '')),
        backgroundColor: isError ? Colors.red : Colors.green,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Kelola pengguna')),
      body: ResponsiveContent(
        maxWidth: 1120,
        mobilePadding: 0,
        desktopPadding: 24,
        child: FutureBuilder<List<UserModel>>(
          future: _users,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return _LoadError(
                message: snapshot.error.toString(),
                onRetry: _reload,
              );
            }
            final users = snapshot.data ?? [];
            if (users.isEmpty) {
              return const Center(child: Text('Belum ada pengguna.'));
            }
            return RefreshIndicator(
              onRefresh: () async => _reload(),
              child: ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: users.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final user = users[index];
                  return Card(
                    child: ListTile(
                      leading: CircleAvatar(
                        child: Text(user.name.isEmpty ? '?' : user.name[0]),
                      ),
                      title: Text(user.name),
                      subtitle: Text(
                        '${user.email} · ${user.role == 'owner' ? 'Owner' : 'Kasir'}',
                      ),
                      trailing: PopupMenuButton<String>(
                        onSelected: (action) {
                          if (action == 'edit') _editUser(user);
                          if (action == 'delete') _deleteUser(user);
                        },
                        itemBuilder: (_) => const [
                          PopupMenuItem(value: 'edit', child: Text('Edit')),
                          PopupMenuItem(value: 'delete', child: Text('Hapus')),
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
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _editUser(),
        icon: const Icon(Icons.person_add_alt_1),
        label: const Text('Tambah'),
      ),
    );
  }
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 12),
            FilledButton(onPressed: onRetry, child: const Text('Coba lagi')),
          ],
        ),
      ),
    );
  }
}
