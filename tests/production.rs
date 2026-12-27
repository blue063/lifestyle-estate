//! Read-only integration checks for the site and public API. No administrative credentials required.
use serde_json::{Value, json};
use std::{env, process::Command};

fn request(url: &str, body: Option<Value>) -> (u16, String) {
    let mut curl = Command::new("curl");
    curl.args([
        "--silent",
        "--show-error",
        "--max-time",
        "20",
        "--write-out",
        "\n%{http_code}",
    ]);
    if let Some(data) = body {
        curl.args([
            "-H",
            "content-type: application/json",
            "--data-raw",
            &data.to_string(),
        ]);
    }
    let result = curl.arg(url).output().expect("curl must be available");
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let text = String::from_utf8(result.stdout).unwrap();
    let (body, status) = text.rsplit_once('\n').unwrap();
    (status.parse().unwrap(), body.to_string())
}
fn api(body: Option<Value>, expected: u16) -> Value {
    let base = env::var("NEXT_PUBLIC_SUPABASE_URL")
        .unwrap_or_else(|_| "https://lgooionfhaomhvdmhhro.supabase.co".to_string());
    let (status, text) = request(&format!("{base}/functions/v1/estate"), body);
    assert_eq!(status, expected);
    serde_json::from_str(&text).unwrap()
}
fn page(path: &str) -> String {
    let base = env::var("ESTATE_URL").unwrap_or_else(|_| "http://127.0.0.1:3417".to_string());
    let (status, body) = request(&format!("{base}{path}"), None);
    assert_eq!(status, 200, "{path}");
    body
}
#[test]
fn guest_data_has_only_public_configuration() {
    let data = api(None, 200);
    assert!(data["chatReady"].is_boolean());
    for key in [
        "key",
        "assistant",
        "requestsList",
        "faq",
        "inbox",
        "configured",
        "prompt",
        "audit",
        "admin",
    ] {
        assert!(data.get(key).is_none())
    }
    for id in ["rung", "rapee"] {
        let villa = &data["villas"][id];
        assert!(villa["rate"].as_u64().unwrap() > 0);
        assert!(
            villa["closed"]
                .as_array()
                .unwrap()
                .iter()
                .all(|slot| slot.as_object().unwrap().len() == 2)
        );
    }
}
#[test]
fn dashboard_requires_auth_and_malformed_guest_requests_fail() {
    assert_eq!(
        api(Some(json!({"action":"dashboard"})), 401)["error"],
        "auth"
    );
    assert_eq!(
        api(Some(json!({"action":"request","consent":false})), 400)["error"],
        "input"
    );
    assert_eq!(
        api(
            Some(json!({"action":"chat","messages":[{"role":"model","text":"Invalid role"}]})),
            400
        )["error"],
        "input"
    );
}
#[test]
fn staff_inbox_requires_an_admin_and_inquiry_requires_consent() {
    assert_eq!(api(Some(json!({"action":"inbox"})), 401)["error"], "auth");
    assert_eq!(
        api(
            Some(
                json!({"action":"inquiry","email":"sample@example.invalid","message":"Validation test","consent":false})
            ),
            400
        )["error"],
        "input"
    );
}
#[test]
fn live_chat_only_allows_scoped_reads_and_authorized_staff() {
    let id = "bd307c65-52f0-429f-b13b-a308f148b370";
    for action in [
        json!({"action":"rooms"}),
        json!({"action":"room","id":id}),
        json!({"action":"readRoom","id":id,"through":1}),
        json!({"action":"mode","id":id,"mode":"staff","revision":0}),
        json!({"action":"reply","id":id,"text":"test","messageId":id}),
        json!({"action":"chatStaff"}),
        json!({"action":"pushKey"}),
    ] {
        assert_eq!(api(Some(action), 401)["error"], "auth");
    }
    assert_eq!(
        api(Some(json!({"action":"visitorRoom","visitor":id})), 400)["error"],
        "input"
    );
    let missing = api(
        Some(json!({"action":"visitorRoom","visitor":"b".repeat(64)})),
        200,
    );
    assert_eq!(missing["messages"], json!([]));
    assert!(missing.get("signal").is_none());
}
#[test]
fn rendered_metadata_and_crawl_rules_match_configuration() {
    let config = api(None, 200);
    let seo = &config["seo"];
    let base = seo["url"].as_str().unwrap().trim_end_matches('/');
    let admin = page("/admin/");
    assert!(admin.contains("noindex"));
    assert!(page("/robots.txt").contains("Disallow: /admin/"));
    let map = page("/sitemap.xml");
    assert!(!map.contains("/admin/"));
    for path in [
        "/",
        "/villas/rung/",
        "/villas/rapee/",
        "/terrace/",
        "/gallery/",
    ] {
        let html = page(path);
        let canonical = if path.starts_with("/villas/") {
            path
        } else {
            "/"
        };
        assert!(
            html.contains(&format!("rel=\"canonical\" href=\"{base}{canonical}\"")),
            "wrong canonical at {path}"
        );
        if !seo["index"].as_bool().unwrap() || canonical != path {
            assert!(html.contains("noindex"));
        } else {
            assert!(map.contains(&format!("{base}{canonical}</loc>")));
        }
    }
}
