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

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  bool _isLoadingSession = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadDashboard();
    });
  }

  Future<void> _loadDashboard() async {
    final authController = Provider.of<AuthController>(context, listen: false);
    await authController.checkLoginStatus();
    if (!mounted) return;

    await Provider.of<TransactionController>(
      context,
      listen: false,
    ).fetchTransactions();

    if (mounted) setState(() => _isLoadingSession = false);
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
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Kartu Ringkasan Keuangan (Menggunakan summary_card.dart)
                        SummaryCard(
                          totalBalance: transactionController.totalBalance,
                          totalIncome: transactionController.totalIncome,
                          totalExpense: transactionController.totalExpense,
                        ),
                        const SizedBox(height: 24),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Transaksi Terbaru',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            TextButton(
                              onPressed: () {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (context) =>
                                        const TransactionListScreen(),
                                  ),
                                );
                              },
                              child: const Text('Lihat Semua'),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        transactionController.transactions.isEmpty
                            ? const Center(
                                child: Padding(
                                  padding: EdgeInsets.all(32.0),
                                  child: Text(
                                    'Belum ada transaksi tercatat',
                                    style: TextStyle(color: Colors.grey),
                                  ),
                                ),
                              )
                            : ListView.builder(
                                shrinkWrap: true,
                                physics: const NeverScrollableScrollPhysics(),
                                itemCount:
                                    transactionController.transactions.length >
                                        5
                                    ? 5
                                    : transactionController.transactions.length, // Batasi 5 transaksi terbaru di dashboard
                                itemBuilder: (context, index) {
                                  final transaction =
                                      transactionController.transactions[index];
                                  return TransactionItemCard(
                                    transaction: transaction,
                                    onTap: () => Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) => TransactionDetailScreen(
                                          transaction: transaction,
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                      ],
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
