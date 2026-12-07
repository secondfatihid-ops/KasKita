import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';

class SummaryCard extends StatelessWidget {
  final double totalBalance;
  final double totalIncome;
  final double totalExpense;

  const SummaryCard({
    super.key,
    required this.totalBalance,
    required this.totalIncome,
    required this.totalExpense,
  });

  String _formatCurrency(double amount) {
    final formatter = NumberFormat.currency(
      locale: 'id_ID',
      symbol: 'Rp ',
      decimalDigits: 0,
    );
    return formatter.format(amount);
  }

  Widget _buildMetric({
    required String label,
    required double amount,
    required bool isIncome,
  }) {
    final color = isIncome ? Colors.green : Colors.red;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.2),
            shape: BoxShape.circle,
          ),
          child: Icon(
            isIncome ? Icons.arrow_downward : Icons.arrow_upward,
            color: isIncome ? Colors.greenAccent : Colors.redAccent,
            size: 18,
          ),
        ),
        const SizedBox(width: 10),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(color: Colors.white70, fontSize: 12),
              ),
              Text(
                _formatCurrency(amount),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Colors.blueAccent, Colors.indigo],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.blue.withValues(alpha: 0.3),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isWide = constraints.maxWidth >= 680;
          final balance = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Total Saldo Kas',
                style: TextStyle(
                  color: Colors.white70,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                _formatCurrency(totalBalance),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          );
          final metrics = isWide
              ? Row(
                  children: [
                    Expanded(
                      child: _buildMetric(
                        label: 'Pemasukan',
                        amount: totalIncome,
                        isIncome: true,
                      ),
                    ),
                    const SizedBox(width: 20),
                    Expanded(
                      child: _buildMetric(
                        label: 'Pengeluaran',
                        amount: totalExpense,
                        isIncome: false,
                      ),
                    ),
                  ],
                )
              : Wrap(
                  spacing: 24,
                  runSpacing: 12,
                  children: [
                    _buildMetric(
                      label: 'Pemasukan',
                      amount: totalIncome,
                      isIncome: true,
                    ),
                    _buildMetric(
                      label: 'Pengeluaran',
                      amount: totalExpense,
                      isIncome: false,
                    ),
                  ],
                );

          if (isWide) {
            return Row(
              children: [
                Expanded(flex: 2, child: balance),
                const SizedBox(width: 32),
                Expanded(flex: 3, child: metrics),
              ],
            );
          }
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [balance, const SizedBox(height: 20), metrics],
          );
        },
      ),
    );
  }
}
