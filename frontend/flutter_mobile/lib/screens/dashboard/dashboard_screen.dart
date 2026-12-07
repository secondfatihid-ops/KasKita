import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/auth_controller.dart';
import '../../controllers/transaction_controller.dart';
import '../../widgets/summary_card.dart';
import '../../widgets/transaction_item_card.dart';
import '../auth/login_screen.dart';
import '../categories/category_list_screen.dart';
import '../transactions/transaction_form_screen.dart';
import '../transactions/transaction_list_screen.dart';
import '../transactions/transaction_detail_screen.dart';
import '../settings/account_screen.dart';
import '../notifications/notifications_screen.dart';
import '../../widgets/responsive_content.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with WidgetsBindingObserver {
  bool _isLoadingSession = true;
  bool _isSyncingTransactions = false;
  Timer? _syncTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadDashboard();
    });
  }

  @override
  void dispose() {
    _syncTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && !_isLoadingSession && mounted) {
      _refreshSharedTransactions();
      _startSyncTimer();
    } else if (state == AppLifecycleState.inactive ||
        state == AppLifecycleState.hidden ||
        state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      _syncTimer?.cancel();
      _syncTimer = null;
    }
  }

  void _startSyncTimer() {
    _syncTimer?.cancel();
    _syncTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) _refreshSharedTransactions();
    });
  }

  Future<void> _refreshSharedTransactions() async {
    if (_isSyncingTransactions || !mounted) return;
    _isSyncingTransactions = true;
    try {
      await context.read<TransactionController>().fetchTransactions();
    } finally {
      _isSyncingTransactions = false;
    }
  }

  Future<void> _loadDashboard() async {
    final authController = Provider.of<AuthController>(context, listen: false);
    await authController.checkLoginStatus();
    if (!mounted) return;

    await _refreshSharedTransactions();

    if (mounted) {
      setState(() => _isLoadingSession = false);
      _startSyncTimer();
    }
  }

  void _handleLogout() async {
    final authController = Provider.of<AuthController>(context, listen: false);
    await authController.logout();
    if (mounted) {
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (context) => const LoginScreen()),
        (route) => false,
      );
    }
  }

  Widget _recentTransactions(
    BuildContext context,
    TransactionController controller,
  ) {
    final count = controller.transactions.length > 5
        ? 5
        : controller.transactions.length;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Transaksi Terbaru',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            TextButton(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const TransactionListScreen(),
                ),
              ),
              child: const Text('Lihat Semua'),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (controller.transactions.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(28),
              child: Center(child: Text('Belum ada transaksi tercatat')),
            ),
          )
        else
          ListView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: count,
            itemBuilder: (context, index) {
              final transaction = controller.transactions[index];
              return TransactionItemCard(
                transaction: transaction,
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) =>
                        TransactionDetailScreen(transaction: transaction),
                  ),
                ),
              );
            },
          ),
      ],
    );
  }

  Widget _desktopShortcuts(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Akses cepat', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            const Text(
              'Kelola pencatatan dan akun dari satu tempat.',
              style: TextStyle(color: Colors.black54),
            ),
            const SizedBox(height: 18),
            FilledButton.icon(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const TransactionFormScreen(),
                ),
              ),
              icon: const Icon(Icons.add),
              label: const Text('Tambah transaksi'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const CategoryListScreen()),
              ),
              icon: const Icon(Icons.category_outlined),
              label: const Text('Lihat kategori'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AccountScreen()),
              ),
              icon: const Icon(Icons.manage_accounts_outlined),
              label: const Text('Akun & koneksi'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthController>().currentUser;
    final isOwner = user?.role?.toLowerCase() == 'owner';
    final canManageCategories = isOwner;

    return Scaffold(
      appBar: AppBar(
        title: const Text('KasKita Dashboard'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            tooltip: 'Notifikasi',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => NotificationsScreen(isOwner: isOwner),
                ),
              ).then((_) {
                if (mounted) {
                  _refreshSharedTransactions();
                  _startSyncTimer();
                }
              });
            },
          ),
          IconButton(
            icon: const Icon(Icons.category),
            tooltip: canManageCategories ? 'Kelola Kategori' : 'Lihat Kategori',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => const CategoryListScreen(),
                ),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.manage_accounts_outlined),
            tooltip: 'Akun & koneksi',
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const AccountScreen()),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            tooltip: 'Logout',
            onPressed: _handleLogout,
          ),
        ],
      ),
      body: _isLoadingSession
          ? const Center(child: CircularProgressIndicator())
          : Consumer<TransactionController>(
              builder: (context, transactionController, child) {
                if (transactionController.isLoading &&
                    transactionController.transactions.isEmpty) {
                  return const Center(child: CircularProgressIndicator());
                }

                if (transactionController.error != null &&
                    transactionController.transactions.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Gagal memuat transaksi: ${transactionController.error}',
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 12),
                          ElevatedButton(
                            onPressed: transactionController.fetchTransactions,
                            child: const Text('Coba lagi'),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () => transactionController.fetchTransactions(),
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    child: ResponsiveContent(
                      maxWidth: 1440,
                      child: LayoutBuilder(
                        builder: (context, constraints) {
                          final isWide = constraints.maxWidth >= 1000;
                          final recent = _recentTransactions(
                            context,
                            transactionController,
                          );
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SummaryCard(
                                totalBalance:
                                    transactionController.totalBalance,
                                totalIncome: transactionController.totalIncome,
                                totalExpense:
                                    transactionController.totalExpense,
                              ),
                              const SizedBox(height: 28),
                              if (isWide)
                                Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Expanded(flex: 3, child: recent),
                                    const SizedBox(width: 24),
                                    Expanded(
                                      flex: 1,
                                      child: _desktopShortcuts(context),
                                    ),
                                  ],
                                )
                              else
                                recent,
                            ],
                          );
                        },
                      ),
                    ),
                  ),
                );
              },
            ),
      floatingActionButton: _isLoadingSession
          ? null
          : FloatingActionButton(
              backgroundColor: Colors.blue,
              foregroundColor: Colors.white,
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => const TransactionFormScreen(),
                  ),
                );
              },
              child: const Icon(Icons.add),
            ),
    );
  }
}
