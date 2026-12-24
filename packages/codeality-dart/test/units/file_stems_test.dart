import 'package:codeality_dart/src/units/file_stems.dart';
import 'package:test/test.dart';

void main() {
  test('a mixed-case initialism is one word; the case split comes second', () {
    for (final MapEntry(key: name, value: stems) in {
      'IPv4Range': ['ipv4_range', 'i_pv4_range'],
      '_IPv4Range': ['ipv4_range', 'i_pv4_range'],
      'ParseIPv6': ['parse_ipv6', 'parse_i_pv6'],
      'IPv4OrIPv6': ['ipv4_or_ipv6', 'i_pv4_or_i_pv6'],
      'iPv4Range': ['ipv4_range', 'i_pv4_range'],
      'UUIDv7': ['uuidv7', 'uui_dv7'],
      'OAuth': ['oauth', 'o_auth'],
      'OAuth2Client': ['oauth2_client', 'o_auth2_client'],
      'UserOAuthFlow': ['user_oauth_flow', 'user_o_auth_flow'],
      'oAuthToken': ['oauth_token', 'o_auth_token'],
    }.entries) {
      expect(fileStems(name), stems, reason: name);
    }
  });

  test('every other name has one stem', () {
    for (final MapEntry(key: name, value: stem) in {
      'FooBar': 'foo_bar',
      'HTTPClient': 'http_client',
      'HTTPValue': 'http_value',
      'IsATest': 'is_a_test',
      'PlanBTask': 'plan_b_task',
      'PlanBv2': 'plan_bv2',
      'V2Client': 'v2_client',
      'IOAuth': 'io_auth',
      'OAuthor': 'o_author',
      'NoAuth': 'no_auth',
    }.entries) {
      expect(fileStems(name), [stem], reason: name);
    }
  });
}
