class NotificationModel {
  const NotificationModel({
    required this.id,
    required this.type,
    required this.message,
    this.createdAt,
    this.readAt,
  });

  final int id;
  final String type;
  final String message;
  final DateTime? createdAt;
  final DateTime? readAt;

  factory NotificationModel.fromJson(Map<String, dynamic> json) {
    return NotificationModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      type: json['type']?.toString() ?? '',
      message: json['message']?.toString() ?? '',
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? ''),
      readAt: DateTime.tryParse(json['readAt']?.toString() ?? ''),
    );
  }
}
