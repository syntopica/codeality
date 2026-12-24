import 'package:analyzer/dart/ast/ast.dart';

import 'superclass_name.dart';

/// Whether [member] extends a stateful widget class by name: Flutter's own
/// or a package's, such as Riverpod's `ConsumerStatefulWidget` and
/// `StatefulHookConsumerWidget`.
bool isStatefulWidget(CompilationUnitMember member) =>
    RegExp(r'Stateful\w*Widget$').hasMatch(superclassName(member) ?? '');
