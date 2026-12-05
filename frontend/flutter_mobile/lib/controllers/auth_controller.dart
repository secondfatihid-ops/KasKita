import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/user_model.dart';
import '../services/auth_service.dart';

class AuthController extends ChangeNotifier {
  final AuthService _authService = AuthService();

  UserModel? _currentUser;
  bool _isLoading = false;

  UserModel? get currentUser => _currentUser;
  bool get isLoading => _isLoading;

  Future<void> checkLoginStatus() async {
    final prefs = await SharedPreferences.getInstance();
    final userStr = prefs.getString('user');
    if (userStr != null) {
      _currentUser = UserModel.fromJson(
        jsonDecode(userStr) as Map<String, dynamic>,
      );
      notifyListeners();
    }
  }

  Future<bool> login(
    String email,
    String password,
    Function(String) onError, {
    required String role,
  }) => _runAuthentication(
    () => _authService.login(email, password, role: role),
    onError,
  );

  Future<bool> register({
    required String name,
    required String email,
    required String password,
    required Function(String) onError,
  }) => _runAuthentication(
    () => _authService.register(name: name, email: email, password: password),
    onError,
  );

  Future<bool> _runAuthentication(
    Future<Map<String, dynamic>> Function() request,
    Function(String) onError,
  ) async {
    _isLoading = true;
    notifyListeners();

    late final Map<String, dynamic> result;
    try {
      result = await request();
    } finally {
      _isLoading = false;
      notifyListeners();
    }

    if (result['success'] == true) {
      final prefs = await SharedPreferences.getInstance();
      final userStr = prefs.getString('user');
      if (userStr != null) {
        _currentUser = UserModel.fromJson(
          jsonDecode(userStr) as Map<String, dynamic>,
        );
        notifyListeners();
      }
      return true;
    }
    onError(result['message']?.toString() ?? 'Authentication failed.');
    return false;
  }

  Future<void> logout() async {
    await _authService.logout();
    _currentUser = null;
    notifyListeners();
  }
}
