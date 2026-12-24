import 'package:codeality_dart/src/rules/one_primary_unit.dart';
import 'package:test/test.dart';

import '../support/source.dart';

void main() {
  late FixtureProject project;
  setUp(() => project = FixtureProject());
  tearDown(() => project.dispose());

  List<String> messages(String path, String text) => [
    for (final finding in OnePrimaryUnit().check(
      project.file(path, text),
      project.loaded,
    ))
      '${finding.code.code}: ${finding.message}',
  ];

  test('two public classes is a finding naming both', () {
    final found = messages('lib/a.dart', 'class A {}\nclass B {}\n');
    expect(found.single, startsWith('BDT001'));
    expect(found.single, allOf(contains('A'), contains('B')));
  });

  test('a StatefulWidget with its State is one unit', () {
    const text = '''
class Counter extends StatefulWidget {
  @override
  State<Counter> createState() => _CounterState();
}
class _CounterState extends State<Counter> {}
''';
    expect(messages('lib/counter.dart', text), isEmpty);
  });

  test('a State of another widget is a second unit', () {
    const text = '''
class Counter extends StatefulWidget {}
class _OtherState extends State<Other> {}
''';
    expect(messages('lib/counter.dart', text), hasLength(1));
  });

  test('a widget from a package with its state is one unit', () {
    for (final (widget, state) in [
      ('ConsumerStatefulWidget', 'ConsumerState<Counter>'),
      ('StatefulHookConsumerWidget', 'ConsumerState<Counter>'),
      ('riverpod.ConsumerStatefulWidget', 'riverpod.ConsumerState<Counter>'),
      ('BaseStatefulWidget', 'BaseState<Counter, CounterCubit>'),
    ]) {
      final text =
          'class Counter extends $widget {}\n'
          'class _CounterState extends $state {}\n';
      expect(messages('lib/counter.dart', text), isEmpty, reason: widget);
    }
  });

  test('a state-like class over a plain class is a second unit', () {
    for (final text in [
      'class User {}\nclass UserState extends DataState<User> {}\n',
      'class Page extends StatelessWidget {}\nclass PageState extends ViewState<Page> {}\n',
      'class Counter extends ConsumerStatefulWidget {}\nclass Counters extends Iterable<Counter> {}\n',
    ]) {
      expect(messages('lib/a.dart', text), hasLength(1), reason: text);
    }
  });

  test('a sealed class and its direct subtypes are one unit', () {
    const text = '''
class Circle extends Shape {}
sealed class Shape {}
class Square implements Shape {}
class Alias = Shape with Named;
enum Preset implements Shape { small }
mixin Rounded on Shape {}
sealed class Polygon extends Shape {}
class Triangle<T> extends Polygon {}
extension on Circle {}
''';
    expect(messages('lib/shape.dart', text), isEmpty);
  });

  test('only the direct subtypes of a sealed class join it', () {
    for (final other in [
      'class Unit extends Circle {}',
      'class Drawer { Shape? shape; }',
      'class Shapes extends Iterable<Shape> {}',
      'sealed class Color {}',
      'void draw(Shape shape) {}',
    ]) {
      final text =
          'sealed class Shape {}\nclass Circle extends Shape {}\n$other\n';
      expect(messages('lib/shape.dart', text), hasLength(1), reason: other);
    }
    for (final kind in ['abstract class', 'base class', 'class']) {
      final text = '$kind Shape {}\nclass Circle extends Shape {}\n';
      expect(messages('lib/shape.dart', text), hasLength(1), reason: kind);
    }
  });

  test('a private helper next to a public class is a finding', () {
    expect(
      messages('lib/a.dart', 'class A {}\nclass _Helper {}\n'),
      hasLength(1),
    );
  });

  test('an extension on the primary counts with it', () {
    expect(messages('lib/a.dart', 'class A {}\nextension on A {}\n'), isEmpty);
    expect(
      messages('lib/a.dart', 'class A {}\nextension AX on A {}\n'),
      isEmpty,
    );
  });

  test('each top-level variable is its own unit', () {
    expect(messages('lib/a.dart', 'final a = 1, b = 2;\n'), hasLength(1));
  });

  test('top-level functions, typedefs, enums and mixins count', () {
    expect(
      messages('lib/a.dart', 'void f() {}\ntypedef T = int;\n'),
      hasLength(1),
    );
    expect(messages('lib/a.dart', 'enum E { a }\nmixin M {}\n'), hasLength(1));
  });

  test('tests and barrels are exempt', () {
    expect(messages('test/a_test.dart', 'class A {}\nclass B {}\n'), isEmpty);
  });

  test('a data file may hold only variables', () {
    project.config('roles:\n  data: [lib/consts.dart]\n');
    expect(
      messages('lib/consts.dart', 'const a = 1;\nconst b = 2;\n'),
      isEmpty,
    );
    expect(
      messages('lib/consts.dart', 'const a = 1;\nvoid f() {}\n'),
      hasLength(1),
    );
  });

  test('a data file may not hold a mutable variable', () {
    project.config('roles:\n  data: [lib/consts.dart]\n');
    for (final mutable in [
      'var total = 0;',
      'int total = 0;',
      'late int total;',
      'int? total, other;',
    ]) {
      expect(
        messages('lib/consts.dart', 'const a = 1;\n$mutable\n').single,
        allOf(startsWith('BDT001'), contains('change or move total')),
        reason: mutable,
      );
    }
    for (final constant in [
      'const a = 1, b = 2;',
      'final Map<String, int> a = {};',
      'final a = compute();',
      'late final int a = compute();',
      'final routes = {"/": () => home()};',
    ]) {
      expect(
        messages('lib/consts.dart', '$constant\nconst z = 1;\n'),
        isEmpty,
        reason: constant,
      );
    }
  });

  test('an entrypoint holds only main', () {
    expect(messages('lib/main.dart', 'void main() {}\n'), isEmpty);
    expect(
      messages('lib/main.dart', 'void main() {}\nclass App {}\n'),
      hasLength(1),
    );
  });

  test('a file with only imports has nothing to count', () {
    expect(messages('lib/a.dart', "import 'b.dart';\n"), isEmpty);
  });
}
