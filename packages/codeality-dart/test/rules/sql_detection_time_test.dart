import 'package:codeality_dart/src/rules/looks_like_sql.dart';
import 'package:test/test.dart';

void main() {
  const units = [
    'var a={b:function(c){return d.from(c).select(e)}};select x from y where;',
    'select ',
    'SELECT ',
    'UPDATE a ',
    '; select a from b join c ',
    '; insert into a ( ',
    '; select [a ',
    '; select a, ',
    '=( select ',
    '/* ',
    'b="image/* ";',
  ];

  for (final unit in units) {
    test('a long string of "$unit" is checked quickly', () {
      final text =
          'a="*/*";${(unit * (200000 ~/ unit.length + 1)).substring(0, 200000)}';
      final watch = Stopwatch()..start();
      looksLikeSql(text);
      // The margin over an idle machine is for a loaded CI runner.
      expect(watch.elapsed, lessThan(const Duration(seconds: 5)));
    });
  }
}
