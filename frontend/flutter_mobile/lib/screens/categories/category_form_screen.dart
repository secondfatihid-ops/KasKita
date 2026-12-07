import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../controllers/category_controller.dart';
import '../../models/category_model.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_textfield.dart';
import '../../widgets/responsive_content.dart';

class CategoryFormScreen extends StatefulWidget {
  final CategoryModel?
  category; // Jika null berarti Mode Tambah, jika ada isi berarti Mode Edit

  const CategoryFormScreen({super.key, this.category});

  @override
  State<CategoryFormScreen> createState() => _CategoryFormScreenState();
}

class _CategoryFormScreenState extends State<CategoryFormScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();

  int? _selectedTypeId;

  @override
  void initState() {
    super.initState();
    // Jika dalam mode edit, isi form dengan data yang sudah ada
    if (widget.category != null) {
      _nameController.text = widget.category!.name;
      if (widget.category!.type == 'income' ||
          widget.category!.type == 'expense') {
        _selectedTypeId = widget.category!.typeId;
      }
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        context.read<CategoryController>().fetchTypes();
      }
    });
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  void _handleSave() async {
    if (_formKey.currentState!.validate()) {
      final typeId = _selectedTypeId;
      if (typeId == null) {
        _showSnackBar(
          'Jenis transaksi belum tersedia dari backend.',
          Colors.red,
        );
        return;
      }
      final categoryController = Provider.of<CategoryController>(
        context,
        listen: false,
      );

      bool success;
      if (widget.category == null) {
        // Logika Tambah Kategori Baru
        success = await categoryController.addCategory(
          _nameController.text.trim(),
          typeId,
          (message, succeeded) {
            if (!succeeded) _showSnackBar(message, Colors.red);
          },
        );
      } else {
        // Logika Edit Kategori
        success = await categoryController.updateCategory(
          widget.category!.id, // Pastikan model kategori memiliki properti 'id'
          _nameController.text.trim(),
          typeId,
          (message, succeeded) {
            if (!succeeded) _showSnackBar(message, Colors.red);
          },
        );
      }

      if (success && mounted) {
        _showSnackBar(
          widget.category == null
              ? 'Kategori berhasil ditambahkan'
              : 'Kategori berhasil diperbarui',
          Colors.green,
        );
        Navigator.pop(context); // Kembali ke halaman sebelumnya (List Kategori)
      }
    }
  }

  void _showSnackBar(String message, Color color) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message), backgroundColor: color));
  }

  @override
  Widget build(BuildContext context) {
    final categoryController = Provider.of<CategoryController>(context);
    final isEdit = widget.category != null;
    final typesById = <int, CategoryTypeModel>{
      for (final type in categoryController.types)
        if (type.name == 'income' || type.name == 'expense') type.id: type,
    };
    if (!isEdit && _selectedTypeId == null && typesById.isNotEmpty) {
      _selectedTypeId = typesById.values
          .firstWhere(
            (type) => type.name == 'expense',
            orElse: () => typesById.values.first,
          )
          .id;
    }
    final selectedTypeId = typesById.containsKey(_selectedTypeId)
        ? _selectedTypeId
        : null;

    return Scaffold(
      appBar: AppBar(
        title: Text(isEdit ? 'Edit Kategori' : 'Tambah Kategori'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          child: ResponsiveContent(
            maxWidth: 640,
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isEdit
                        ? 'Perbarui Informasi Kategori'
                        : 'Buat Kategori Baru',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Colors.blue,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Tentukan nama dan jenis kategori untuk pencatatan keuanganmu.',
                    style: TextStyle(color: Colors.grey, fontSize: 14),
                  ),
                  const SizedBox(height: 24),
                  CustomTextField(
                    controller: _nameController,
                    label: 'Nama Kategori',
                    icon: Icons.category,
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return 'Nama kategori tidak boleh kosong';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  // Pilihan Tipe Kategori (Pemasukan / Pengeluaran)
                  DropdownButtonFormField<int>(
                    initialValue: selectedTypeId,
                    decoration: InputDecoration(
                      labelText: 'Jenis Kategori',
                      prefixIcon: const Icon(
                        Icons.swap_vert,
                        color: Colors.blue,
                      ),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    items: typesById.values.map((type) {
                      return DropdownMenuItem<int>(
                        value: type.id,
                        child: Text(
                          type.name == 'income'
                              ? 'Pemasukan (Income)'
                              : 'Pengeluaran (Expense)',
                        ),
                      );
                    }).toList(),
                    onChanged: (value) {
                      if (value != null) {
                        setState(() {
                          _selectedTypeId = value;
                        });
                      }
                    },
                    validator: (value) =>
                        value == null ? 'Pilih jenis kategori.' : null,
                  ),
                  if (typesById.isEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      categoryController.error ??
                          'Jenis transaksi belum tersedia dari backend.',
                      style: TextStyle(color: Colors.red),
                    ),
                  ],
                  const SizedBox(height: 32),
                  CustomButton(
                    text: isEdit ? 'Simpan Perubahan' : 'Tambah Kategori',
                    isLoading: categoryController.isLoading,
                    onPressed: _handleSave,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
