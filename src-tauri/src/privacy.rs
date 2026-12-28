//! Privacy filters and foreground application detection.
//! Ports `src/main/privacy.ts` 1:1, replacing `get-windows` with direct Win32 calls.

use std::sync::OnceLock;

use regex::Regex;
use url::Url;

use crate::models::AppSettings;

struct SecretPattern {
    name: &'static str,
    regex: Regex,
}

fn secret_patterns() -> &'static [SecretPattern] {
    static PATTERNS: OnceLock<Vec<SecretPattern>> = OnceLock::new();
    PATTERNS.get_or_init(|| {
        let specs: &[(&str, &str)] = &[
            // AWS Access Key IDs
            ("AWS Access Key", r"\b(?:AKIA|ASIA|AIDA|AROA|ANPA|ANVA)[0-9A-Z]{16}\b"),
            // AWS Secret Access Key in env/config form
            ("AWS Secret Key", r#"(?i)aws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*['"]?[A-Za-z0-9/+=]{40}['"]?"#),
            // OpenAI API Keys
            ("OpenAI API Key", r"\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}\b"),
            // Anthropic API Keys
            ("Anthropic API Key", r"\bsk-ant-(?:api\d{2}-)?[A-Za-z0-9_-]{20,}\b"),
            // GitHub Tokens
            ("GitHub Token", r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b"),
            ("GitHub PAT", r"\bgithub_pat_[A-Za-z0-9_]{22,}\b"),
            // Stripe Keys & Webhook Secrets
            ("Stripe Key", r"\b(?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{24,}\b"),
            ("Stripe Webhook Secret", r"\bwhsec_[0-9a-zA-Z]{24,}\b"),
            // Google API Keys
            ("Google API Key", r"\bAIza[0-9A-Za-z_-]{35}\b"),
            // Slack Tokens & Webhooks
            ("Slack Token", r"\bxox[baprs]-[0-9A-Za-z-]{10,}\b"),
            ("Slack Webhook", r"https://hooks\.slack\.com/services/T[A-Z0-9]+/B[A-Z0-9]+/[A-Za-z0-9]+"),
            // JWTs
            ("JWT", r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"),
            // Private Keys (PEM / OpenSSH / PGP)
            ("Private Key", r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY-----"),
            // SendGrid / npm / HuggingFace / PyPI / DigitalOcean
            ("SendGrid Key", r"\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b"),
            ("npm Token", r"\bnpm_[A-Za-z0-9]{36}\b"),
            ("HuggingFace Token", r"\bhf_[A-Za-z0-9]{30,}\b"),
            ("PyPI Token", r"\bpypi-AgEIcHlwaS5vcmc[A-Za-z0-9_-]{50,}\b"),
            ("DigitalOcean Token", r"\bdop_v1_[a-f0-9]{64}\b"),
            // Database URLs with embedded passwords
            ("Database Credential URL", r"(?i)\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis)://[^:\s]+:[^@\s]{6,}@[^\s]+"),
        ];

        specs
            .iter()
            .filter_map(|(name, pat)| {
                Regex::new(pat).ok().map(|regex| SecretPattern { name, regex })
            })
            .collect()
    })
}

/// Returns the matched secret type name if `text` looks like an API key, token, or private key.
/// Always runs regardless of Free/Premium tier.
pub fn detect_secret(text: &str) -> Option<&'static str> {
    if text.len() < 16 {
        return None;
    }
    // Scan only up to the first 16 KB (respecting UTF-8 char boundaries)
    let sample = if text.len() > 16_384 {
        let mut end = 16_384;
        while !text.is_char_boundary(end) && end > 0 {
            end -= 1;
        }
        &text[..end]
    } else {
        text
    };

    for pattern in secret_patterns() {
        if pattern.regex.is_match(sample) {
            return Some(pattern.name);
        }
    }
    None
}

pub fn is_app_excluded(app_name: Option<&str>, settings: &AppSettings) -> bool {
    let Some(name) = app_name else {
        return false;
    };
    if settings.excluded_apps.is_empty() {
        return false;
    }
    let lower = name.to_lowercase();
    settings.excluded_apps.iter().any(|excluded| {
        let target = excluded
            .trim()
            .to_lowercase()
            .trim_end_matches(".exe")
            .to_string();
        !target.is_empty() && (lower == target || lower.contains(&target))
    })
}

pub fn is_url_excluded(url_str: Option<&str>, settings: &AppSettings) -> bool {
    let Some(raw) = url_str else {
        return false;
    };
    if settings.excluded_urls.is_empty() {
        return false;
    }
    let lower_url = raw.to_lowercase();
    let hostname = Url::parse(raw)
        .ok()
        .and_then(|u| u.host_str().map(|h| h.to_lowercase()))
        .unwrap_or_default();

    settings.excluded_urls.iter().any(|rule| {
        let pattern = rule.trim().to_lowercase();
        if pattern.is_empty() {
            return false;
        }
        if pattern.contains('*') {
            let escaped = regex::escape(&pattern).replace(r"\*", ".*");
            let full_re = Regex::new(&format!("(?i)^{escaped}$")).ok();
            let host_re = Regex::new(&format!("(?i){escaped}")).ok();
            let url_hit = full_re.is_some_and(|re| re.is_match(&lower_url));
            let host_hit = !hostname.is_empty() && host_re.is_some_and(|re| re.is_match(&hostname));
            url_hit || host_hit
        } else {
            lower_url.contains(&pattern) || (!hostname.is_empty() && hostname.contains(&pattern))
        }
    })
}

/// Returns `(process_name_without_exe, full_exe_path)` for the active foreground window.
#[cfg(windows)]
pub fn get_foreground_app_info() -> (Option<String>, Option<String>) {
    use std::path::Path;
    use windows::core::PWSTR;
    use windows::Win32::Foundation::CloseHandle;
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};

    // SAFETY: Standard Win32 read-only queries; every opened HANDLE is closed before returning.
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return (None, None);
        }

        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 {
            return (None, None);
        }

        let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
            return (None, None);
        };

        let mut buf = vec![0u16; 1024];
        let mut len = buf.len() as u32;
        let ok = QueryFullProcessImageNameW(
            handle,
            PROCESS_NAME_WIN32,
            PWSTR(buf.as_mut_ptr()),
            &mut len,
        )
        .is_ok();
        let _ = CloseHandle(handle);

        if !ok || len == 0 {
            return (None, None);
        }

        let exe_path = String::from_utf16_lossy(&buf[..len as usize]);
        let name = Path::new(&exe_path)
            .file_stem()
            .and_then(|s| s.to_str())
            .map(|s| s.to_string());

        (name, Some(exe_path))
    }
}

#[cfg(not(windows))]
pub fn get_foreground_app_info() -> (Option<String>, Option<String>) {
    (None, None)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_common_secrets() {
        assert_eq!(
            detect_secret("AKIAIOSFODNN7EXAMPLE"),
            Some("AWS Access Key")
        );
        assert_eq!(
            detect_secret("ghp_1234567890abcdefghijklmnopqrstuvwxyz"),
            Some("GitHub Token")
        );
        assert_eq!(
            detect_secret("-----BEGIN OPENSSH PRIVATE KEY-----\nabc"),
            Some("Private Key")
        );
        assert_eq!(detect_secret("just some regular text"), None);
    }

    #[test]
    fn excludes_apps_and_urls() {
        let mut settings = AppSettings::default();
        settings.excluded_urls = vec!["*.internal.corp".into(), "secret-site.com".into()];

        assert!(is_app_excluded(Some("1Password"), &settings));
        assert!(is_app_excluded(Some("bitwarden"), &settings));
        assert!(!is_app_excluded(Some("Code"), &settings));

        assert!(is_url_excluded(Some("https://admin.internal.corp/login"), &settings));
        assert!(is_url_excluded(Some("https://secret-site.com/page"), &settings));
        assert!(!is_url_excluded(Some("https://example.com"), &settings));
    }
}
