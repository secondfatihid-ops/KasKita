import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/user_model.dart';
import '../models/notification_model.dart';
import 'api_client.dart';

class UserService {
  final ApiClient _apiClient = ApiClient.instance;

  Future<List<UserModel>> getUsers() async {
    final response = await _apiClient.get('users');
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      throw Exception(body['message'] ?? 'Gagal memuat pengguna.');
    }

    final users = body['data'] as List<dynamic>;
    return users
        .map((user) => UserModel.fromJson(user as Map<String, dynamic>))
        .toList();
  }

  Future<List<UserModel>> getOwners() async {
    final response = await _apiClient.get('join-requests/owners');
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      throw Exception(body['message'] ?? 'Gagal memuat daftar Owner.');
    }
    final owners = body['data'] as List<dynamic>;
    return owners
        .map((owner) => UserModel.fromJson(owner as Map<String, dynamic>))
        .toList();
  }

  Future<String> deleteCurrentAccount() async {
    final response = await _apiClient.delete('users/me');
    return _messageFor(response, 'Akun berhasil dihapus.');
  }

  Future<String> requestToJoinOwner(int ownerId) async {
    final response = await _apiClient.postJson(
      'join-requests/owners/$ownerId/request',
      const {},
    );
    return _messageFor(response, 'Permintaan bergabung berhasil dikirim.');
  }

  Future<String> requestToLeaveOwner(int ownerId) async {
    final response = await _apiClient.postJson(
      'join-requests/owners/$ownerId/leave-request',
      const {},
    );
    return _messageFor(
      response,
      'Permintaan memutuskan hubungan berhasil dikirim.',
    );
  }

  Future<List<Map<String, dynamic>>> getJoinRequests() async {
    final response = await _apiClient.get('join-requests');
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      throw Exception(body['message'] ?? 'Gagal memuat permintaan Cashier.');
    }
    return (body['data'] as List<dynamic>).cast<Map<String, dynamic>>();
  }

  Future<List<NotificationModel>> getNotifications() async {
    final response = await _apiClient.get('join-requests/notifications');
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      throw Exception(body['message'] ?? 'Gagal memuat notifikasi.');
    }
    return (body['data'] as List<dynamic>)
        .map((item) => NotificationModel.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<String> respondToJoinRequest(
    int requestId, {
    required bool approved,
  }) async {
    final response = await _apiClient.postJson(
      'join-requests/$requestId/respond',
      {'approved': approved},
    );
    return _messageFor(
      response,
      approved ? 'Permintaan disetujui.' : 'Permintaan ditolak.',
    );
  }

  Future<String> createUser({
    required String name,
    required String email,
    required String password,
    required String role,
  }) async {
    final response = await _apiClient.postJson('users', {
      'name': name,
      'email': email,
      'password': password,
      'role': role,
    });
    return _messageFor(response, 'Pengguna berhasil dibuat.');
  }

  Future<String> updateUser(
    int id, {
    required String name,
    required String email,
    required String role,
    String? password,
  }) async {
    final fields = <String, dynamic>{
      'name': name,
      'email': email,
      'role': role,
    };
    if (password != null && password.isNotEmpty) {
      fields['password'] = password;
    }
    final response = await _apiClient.putJson('users/$id', fields);
    return _messageFor(response, 'Pengguna berhasil diperbarui.');
  }

  Future<String> deleteUser(int id) async {
    final response = await _apiClient.delete('users/$id');
    return _messageFor(response, 'Pengguna berhasil dihapus.');
  }

  String _messageFor(http.Response response, String successMessage) {
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(body['message'] ?? 'Permintaan gagal.');
    }
    return body['message']?.toString() ?? successMessage;
  }
}
