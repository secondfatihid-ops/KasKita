class CategoryModel {
  final int id;
  final String name;
  final int typeId;
  final String type;
  final String? createdAt;

  CategoryModel({
    required this.id,
    required this.name,
    required this.typeId,
    required this.type,
    this.createdAt,
  });

  factory CategoryModel.fromJson(Map<String, dynamic> json) {
    final transactionType = json['transactionType'];
    final type = transactionType is Map<String, dynamic>
        ? transactionType['name']?.toString()
        : json['type']?.toString();
    final transactionTypeId = transactionType is Map<String, dynamic>
        ? (transactionType['id'] as num?)?.toInt()
        : null;
    return CategoryModel(
      id: (json['id'] as num?)?.toInt() ?? 0,
      name: json['name']?.toString() ?? '',
      typeId: (json['typeId'] as num?)?.toInt() ?? transactionTypeId ?? 0,
      type: _normalizeType(type),
      createdAt:
          json['createdAt']?.toString() ?? json['created_at']?.toString(),
    );
  }

  static String _normalizeType(String? value) {
    final normalized = value?.trim().toLowerCase() ?? '';
    if (normalized.contains('expense') || normalized.contains('pengeluaran')) {
      return 'expense';
    }
    if (normalized.contains('income') || normalized.contains('pemasukan')) {
      return 'income';
    }
    return normalized.isEmpty ? 'income' : normalized;
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'typeId': typeId,
      'type': type,
      'created_at': createdAt,
    };
  }
}

class CategoryTypeModel {
  final int id;
  final String name;

  const CategoryTypeModel({required this.id, required this.name});

  factory CategoryTypeModel.fromJson(Map<String, dynamic> json) {
    return CategoryTypeModel(
      id: (json['id'] as num).toInt(),
      name: json['name'].toString().toLowerCase(),
    );
  }
}
