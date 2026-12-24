"""One fixed conversion, pinned by fixtures."""

import pytest

from codeality_py.units.to_snake_case import to_snake_case

CASES = [
    ("UserRepository", "user_repository"),
    ("HTTP2Client", "http2_client"),
    ("OAuthClient", "oauth_client"),
    ("IPv6Address", "ipv6_address"),
    ("APIKey", "api_key"),
    ("Parser", "parser"),
    ("parse_source", "parse_source"),
    ("A", "a"),
    ("HTTPServer", "http_server"),
    ("SQLiteStore", "sq_lite_store"),
    ("is_a_step", "is_a_step"),
    ("stage_x_positions", "stage_x_positions"),
    ("URLs", "urls"),
    ("DownloadedURLsSQL", "downloaded_urls_sql"),
    ("IDsToFetch", "ids_to_fetch"),
    ("Vector2D", "vector2d"),
    ("Vector2DArray", "vector2d_array"),
    ("Vector_2D", "vector_2d"),
    ("Point3D", "point3d"),
    ("B2BOrder", "b2b_order"),
    ("I18NText", "i18n_text"),
    ("UUIDv4", "uuidv4"),
    ("RandomUUIDv4Source", "random_uuidv4_source"),
    ("TLSv1Config", "tlsv1_config"),
    ("ParseIPv4", "parse_ipv4"),
    ("Base64URLEncoder", "base64_url_encoder"),
    ("Sha256HMAC", "sha256_hmac"),
    ("X509Certificate", "x509_certificate"),
    ("S3IOError", "s3_io_error"),
    ("_private_name", "_private_name"),
]


@pytest.mark.parametrize(("name", "expected"), CASES)
def test_to_snake_case(name: str, expected: str) -> None:
    assert to_snake_case(name) == expected
