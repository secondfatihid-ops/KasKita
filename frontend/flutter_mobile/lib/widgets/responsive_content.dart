import 'package:material_ui/material_ui.dart';

class ResponsiveContent extends StatelessWidget {
  const ResponsiveContent({
    super.key,
    required this.child,
    this.maxWidth = 1200,
    this.mobilePadding = 16,
    this.desktopPadding = 32,
  });

  final Widget child;
  final double maxWidth;
  final double mobilePadding;
  final double desktopPadding;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final isWide = constraints.maxWidth >= 900;
        final horizontalPadding = isWide ? desktopPadding : mobilePadding;
        return Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: maxWidth),
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: horizontalPadding,
                vertical: isWide ? 28 : 16,
              ),
              child: child,
            ),
          ),
        );
      },
    );
  }
}
