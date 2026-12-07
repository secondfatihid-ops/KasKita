import 'package:flutter_mobile/models/transaction_model.dart';
import 'package:flutter_mobile/models/category_model.dart';
import 'package:flutter_mobile/models/user_model.dart';
import 'package:flutter_mobile/models/notification_model.dart';
import 'package:flutter_mobile/controllers/category_controller.dart';
import 'package:flutter_mobile/controllers/auth_controller.dart';
import 'package:flutter_mobile/screens/categories/category_form_screen.dart';
import 'package:flutter_mobile/screens/transactions/transaction_form_screen.dart';
import 'package:flutter_mobile/controllers/transaction_controller.dart';
import 'package:flutter_mobile/screens/auth/register_screen.dart';
import 'package:flutter_mobile/screens/users/users_screen.dart';
import 'package:flutter_mobile/screens/users/owners_screen.dart';
import 'package:flutter_mobile/screens/notifications/notifications_screen.dart';
import 'package:flutter_mobile/services/category_service.dart';
import 'package:flutter_mobile/services/user_service.dart';
import 'package:flutter_mobile/widgets/summary_card.dart';
import 'package:flutter_mobile/widgets/transaction_item_card.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:flutter_mobile/main.dart';
import 'package:flutter_mobile/services/api_client.dart';

void main() {
  testWidgets('login screen renders at a phone-sized viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const MyApp(isLoggedIn: false));
    await tester.pumpAndSettle();

    expect(find.text('KasKita'), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
    expect(find.text('Owner'), findsOneWidget);
    expect(find.text('Kasir'), findsOneWidget);
    expect(find.text('Devloper'), findsNothing);
    expect(find.text('Belum punya akun? Daftar'), findsOneWidget);
    final exception = tester.takeException();
    expect(exception, isNull, reason: exception?.toString());
  });

  testWidgets('login screen stays compact on a laptop-sized viewport', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1440, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const MyApp(isLoggedIn: false));
    await tester.pumpAndSettle();

    expect(find.text('Login'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('login screen opens the cashier registration form', (
    tester,
  ) async {
    await tester.pumpWidget(const MyApp(isLoggedIn: false));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Belum punya akun? Daftar'));
    await tester.pumpAndSettle();

    expect(find.byType(RegisterScreen), findsOneWidget);
    expect(
      find.text('Akun baru akan terdaftar sebagai kasir.'),
      findsOneWidget,
    );
    expect(find.text('Konfirmasi password'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'login screen saves a custom API URL without a dialog lifecycle error',
    (tester) async {
      SharedPreferences.setMockInitialValues({});
      await tester.pumpWidget(const MyApp(isLoggedIn: false));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Atur URL Server'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byType(TextFormField).last,
        'http://localhost:5000',
      );
      await tester.tap(find.text('Simpan'));
      await tester.pumpAndSettle();

      expect(await ApiClient.savedBaseUrl(), 'http://localhost:5000');
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('dashboard cards fit on a narrow phone viewport', (tester) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final transaction = TransactionModel(
      id: 1,
      userId: 1,
      categoryId: 1,
      amount: 12500,
      categoryName: 'Pembelian bahan',
      categoryType: 'expense',
      description: 'Bahan baku produksi',
      createdAt: '2026-11-27T10:00:00.000Z',
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                const SummaryCard(
                  totalBalance: 1500000,
                  totalIncome: 2500000,
                  totalExpense: 1000000,
                ),
                TransactionItemCard(transaction: transaction, onDelete: () {}),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
  });

  testWidgets('summary card lays out metrics on a laptop-sized viewport', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1440, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 1200,
              child: SummaryCard(
                totalBalance: 1500000,
                totalIncome: 2500000,
                totalExpense: 1000000,
              ),
            ),
          ),
        ),
      ),
    );

    expect(find.text('Total Saldo Kas'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'category form selects an available type when expense is missing',
    (tester) async {
      final controller = CategoryController(
        categoryService: _FakeCategoryService([
          const CategoryTypeModel(id: 1, name: 'income'),
        ]),
      );
      addTearDown(controller.dispose);

      await tester.pumpWidget(
        ChangeNotifierProvider.value(
          value: controller,
          child: const MaterialApp(home: CategoryFormScreen()),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Pemasukan (Income)'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('category form uses unique IDs for repeated type names', (
    tester,
  ) async {
    final controller = CategoryController(
      categoryService: _FakeCategoryService([
        const CategoryTypeModel(id: 1, name: 'expense'),
        const CategoryTypeModel(id: 2, name: 'expense'),
      ]),
    );
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: controller,
        child: const MaterialApp(home: CategoryFormScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
  });

  testWidgets('category form offers only income and expense types', (
    tester,
  ) async {
    final controller = CategoryController(
      categoryService: _FakeCategoryService([
        const CategoryTypeModel(id: 1, name: 'no code type'),
        const CategoryTypeModel(id: 2, name: 'income'),
        const CategoryTypeModel(id: 3, name: 'expense'),
      ]),
    );
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      ChangeNotifierProvider.value(
        value: controller,
        child: MaterialApp(
          home: Scaffold(
            body: CategoryFormScreen(
              category: CategoryModel(
                id: 1,
                name: 'Pendapatan harian',
                typeId: 1,
                type: 'no code type',
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(DropdownButtonFormField<int>));
    await tester.pumpAndSettle();

    expect(find.text('Pemasukan (Income)'), findsOneWidget);
    expect(find.text('Pengeluaran (Expense)'), findsOneWidget);
    expect(find.text('no code type'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('expense transaction form shows localized expense categories', (
    tester,
  ) async {
    final controller = CategoryController(
      categoryService: _FakeCategoryService(
        const [],
        categories: [
          CategoryModel.fromJson({
            'id': 1,
            'name': 'Iuran Bulanan',
            'typeId': 2,
            'transactionType': {'id': 2, 'name': ' Pengeluaran '},
          }),
        ],
      ),
    );
    addTearDown(controller.dispose);

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider.value(value: controller),
          ChangeNotifierProvider(create: (_) => TransactionController()),
        ],
        child: const MaterialApp(home: TransactionFormScreen()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(DropdownButtonFormField<int>));
    await tester.pumpAndSettle();

    expect(find.text('Iuran Bulanan'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('owner can add a cashier without a dialog lifecycle error', (
    tester,
  ) async {
    final service = _FakeUserService();

    await tester.pumpWidget(
      ChangeNotifierProvider(
        create: (_) => AuthController(),
        child: MaterialApp(home: UsersScreen(userService: service)),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Tambah'));
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Kasir Baru');
    await tester.enterText(fields.at(1), 'kasir.baru@example.com');
    await tester.enterText(fields.at(2), 'KasirPass123!');
    await tester.tap(find.text('Simpan'));
    await tester.pumpAndSettle();

    expect(find.text('Kasir Baru'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'Cashier can submit a join request without setState Future error',
    (tester) async {
      final service = _FakeOwnerService();
      await tester.pumpWidget(
        MaterialApp(home: OwnersScreen(userService: service)),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Minta bergabung'));
      await tester.pumpAndSettle();

      expect(service.requestedOwnerId, 11);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Owner can approve a Cashier request from notifications', (
    tester,
  ) async {
    final service = _FakeNotificationsService();
    await tester.pumpWidget(
      MaterialApp(
        home: NotificationsScreen(isOwner: true, userService: service),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Riwayat notifikasi'), findsOneWidget);
    expect(find.text('Riwayat pesan contoh'), findsOneWidget);
    await tester.tap(find.text('Setujui putus'));
    await tester.pumpAndSettle();

    expect(service.respondedRequestId, 24);
    expect(service.approvedDecision, isTrue);
    expect(tester.takeException(), isNull);
  });

  test('transaction model reads the API response fields', () {
    final transaction = TransactionModel.fromJson({
      'id': 12,
      'user_id': 3,
      'category_id': 7,
      'amount': '12500',
      'description': 'Bahan baku',
      'created_at': '2026-11-27T10:00:00.000Z',
      'user_name': 'Kasir',
      'category_name': 'Belanja',
      'category_type': 'expense',
    });

    expect(transaction.id, 12);
    expect(transaction.amount, 12500);
    expect(transaction.categoryName, 'Belanja');
    expect(transaction.categoryType, 'expense');
  });

  test('category model reads nested transaction type from the API', () {
    final category = CategoryModel.fromJson({
      'id': 8,
      'name': 'Belanja bahan',
      'typeId': 2,
      'createdAt': '2026-11-27T10:00:00.000Z',
      'transactionType': {'id': 2, 'name': 'expense'},
    });

    expect(category.id, 8);
    expect(category.typeId, 2);
    expect(category.type, 'expense');
  });

  test('user model reads role objects from owner user API', () {
    final user = UserModel.fromJson({
      'id': 3,
      'name': 'Pemilik',
      'email': 'owner@example.com',
      'role': {'id': 1, 'name': 'owner'},
    });

    expect(user.role, 'owner');
  });
}

class _FakeCategoryService extends CategoryService {
  _FakeCategoryService(this.types, {this.categories = const []});

  final List<CategoryTypeModel> types;
  final List<CategoryModel> categories;

  @override
  Future<List<CategoryTypeModel>> getCategoryTypes() async => types;

  @override
  Future<List<CategoryModel>> getCategories() async => categories;
}

class _FakeUserService extends UserService {
  final users = <UserModel>[];

  @override
  Future<List<UserModel>> getUsers() async => List.of(users);

  @override
  Future<String> createUser({
    required String name,
    required String email,
    required String password,
    required String role,
  }) async {
    users.add(
      UserModel(id: users.length + 1, name: name, email: email, role: role),
    );
    return 'Pengguna berhasil dibuat.';
  }
}

class _FakeOwnerService extends UserService {
  int? requestedOwnerId;

  @override
  Future<List<UserModel>> getOwners() async => [
    UserModel(
      id: 11,
      name: 'Owner Contoh',
      email: 'owner@example.com',
      role: 'owner',
      relationshipStatus: 'available',
    ),
  ];

  @override
  Future<String> requestToJoinOwner(int ownerId) async {
    requestedOwnerId = ownerId;
    return 'Permintaan dikirim.';
  }
}

class _FakeNotificationsService extends UserService {
  int? respondedRequestId;
  bool? approvedDecision;

  @override
  Future<List<NotificationModel>> getNotifications() async => [
    NotificationModel(
      id: 1,
      type: 'cashier_leave_request',
      message: 'Riwayat pesan contoh',
      createdAt: DateTime(2026),
    ),
  ];

  @override
  Future<List<Map<String, dynamic>>> getJoinRequests() async => [
    {
      'id': 24,
      'action': 'leave',
      'cashier': {
        'id': 7,
        'name': 'Kasir Contoh',
        'email': 'cashier@example.com',
      },
    },
  ];

  @override
  Future<String> respondToJoinRequest(
    int requestId, {
    required bool approved,
  }) async {
    respondedRequestId = requestId;
    approvedDecision = approved;
    return 'Permintaan diproses.';
  }
}
