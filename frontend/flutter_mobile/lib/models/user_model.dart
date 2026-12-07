class UserModel {
  final int id;
  final String name;
  final String email;
  final String? role;
  final String? relationshipStatus;

  UserModel({
    required this.id,
    required this.name,
    required this.email,
    this.role,
    this.relationshipStatus,
  });

  // Factory constructor untuk memetakan JSON dari response backend
  factory UserModel.fromJson(Map<String, dynamic> json) {
    final roleValue = json['role'];
    final role = roleValue is Map<String, dynamic>
        ? roleValue['name']?.toString()
        : roleValue?.toString();
    return UserModel(
      id:
          (json['id'] as num?)?.toInt() ??
          (json['userId'] as num?)?.toInt() ??
          0,
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: role,
      relationshipStatus: json['relationshipStatus']?.toString(),
    );
  }

  // Method untuk mengubah objek kembali menjadi JSON (jika diperlukan)
  Map<String, dynamic> toJson() {
    return {'id': id, 'name': name, 'email': email, 'role': role};
  }
}
