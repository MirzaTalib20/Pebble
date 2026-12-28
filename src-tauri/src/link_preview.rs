//! Optional link title & favicon fetcher.
//! Gated BOTH at compile time (`#[cfg(feature = "link-preview")]`) AND at runtime
//! (`settings.fetch_link_titles`). Zero network calls when disabled.

#[cfg(feature = "link-preview")]
pub async fn fetch_link_preview(url_str: &str) -> (Option<String>, Option<String>) {
    use regex::Regex;
    use std::time::Duration;
    use url::Url;

    let Ok(parsed) = Url::parse(url_str) else {
        return (None, None);
    };
    let origin = parsed.origin().ascii_serialization();
    let fallback_favicon = format!("{origin}/favicon.ico");

    let client = match reqwest::Client::builder()
        .timeout(Duration::from_millis(3500))
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Pebble/1.0")
        .build()
    {
        Ok(c) => c,
        Err(_) => return (None, Some(fallback_favicon)),
    };

    let Ok(mut resp) = client
        .get(url_str)
        .header("Accept", "text/html,application/xhtml+xml")
        .send()
        .await
    else {
        return (None, Some(fallback_favicon));
    };

    if !resp.status().is_success() {
        return (None, Some(fallback_favicon));
    }

    let is_html = resp
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|ct| ct.to_lowercase().contains("text/html"));
    if !is_html {
        return (None, Some(fallback_favicon));
    }

    // Read at most 32 KB of HTML (stopping early after </head>)
    let mut buf = Vec::with_capacity(8192);
    while buf.len() < 32_768 {
        match resp.chunk().await {
            Ok(Some(chunk)) => {
                let take = (32_768 - buf.len()).min(chunk.len());
                buf.extend_from_slice(&chunk[..take]);
                if String::from_utf8_lossy(&buf)
                    .to_lowercase()
                    .contains("</head>")
                {
                    break;
                }
            }
            _ => break,
        }
    }

    let html = String::from_utf8_lossy(&buf);

    let title = Regex::new(r"(?is)<title[^>]*>([\s\S]*?)</title>")
        .ok()
        .and_then(|re| re.captures(&html))
        .and_then(|c| c.get(1))
        .map(|m| {
            let clean = m
                .as_str()
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ")
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&#39;", "'");
            if clean.chars().count() > 160 {
                let truncated: String = clean.chars().take(157).collect();
                format!("{truncated}...")
            } else {
                clean
            }
        })
        .filter(|t| !t.is_empty());

    let mut favicon = fallback_favicon.clone();
    if let Ok(link_re) = Regex::new(
        r#"(?i)<link[^>]+rel=["'][^"']*(?:icon|shortcut icon|apple-touch-icon)[^"']*["'][^>]*>"#,
    ) {
        if let Some(m) = link_re.find(&html) {
            if let Ok(href_re) = Regex::new(r#"(?i)href=["']([^"']+)["']"#) {
                if let Some(href) = href_re.captures(m.as_str()).and_then(|c| c.get(1)) {
                    if let Ok(resolved) = parsed.join(href.as_str()) {
                        favicon = resolved.to_string();
                    }
                }
            }
        }
    }

    (title, Some(favicon))
}

#[cfg(not(feature = "link-preview"))]
pub async fn fetch_link_preview(_url_str: &str) -> (Option<String>, Option<String>) {
    (None, None)
}
