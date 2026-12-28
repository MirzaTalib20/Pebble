//! Offline Free/Trial/Premium license verification.
//! Exact 1:1 port of `src/main/license.ts` — same HMAC salt, key format, and business rules.

use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use hmac::{Hmac, KeyInit, Mac};
use regex::Regex;
use serde::{Deserialize, Serialize};
use sha2::Sha256;

use crate::models::{
    ActivateLicenseResult, LicenseStatus, FREE_HISTORY_LIMIT, PREMIUM_HISTORY_LIMIT,
    TRIAL_DURATION_DAYS,
};

type HmacSha256 = Hmac<Sha256>;

const OFFLINE_KEY_SALT: &[u8] = b"ClipStack-Offline-License-v1-Salt-2025";
const MS_PER_DAY: i64 = 24 * 60 * 60 * 1000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StoredLicense {
    trial_started_at: i64,
    license_key: Option<String>,
    licensed_to: Option<String>,
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn license_path(data_dir: &Path) -> PathBuf {
    data_dir.join("license.json")
}

fn load_stored(data_dir: &Path) -> StoredLicense {
    let path = license_path(data_dir);
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(parsed) = serde_json::from_str::<StoredLicense>(&raw) {
            return parsed;
        }
    }
    let fresh = StoredLicense {
        trial_started_at: now_ms(),
        license_key: None,
        licensed_to: None,
    };
    save_stored(data_dir, &fresh);
    fresh
}

fn save_stored(data_dir: &Path, stored: &StoredLicense) {
    let path = license_path(data_dir);
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(stored) {
        let _ = fs::write(path, json);
    }
}

pub fn compute_key_checksum(payload: &str) -> String {
    let mut mac = HmacSha256::new_from_slice(OFFLINE_KEY_SALT).expect("HMAC accepts any key size");
    mac.update(payload.to_uppercase().as_bytes());
    let result = mac.finalize().into_bytes();
    hex::encode(result)[..4].to_uppercase()
}

pub fn verify_offline_license_key(raw_key: &str) -> (bool, String) {
    let normalized = raw_key.trim().to_uppercase();
    let re = Regex::new(r"^CLIP-([A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{4})$").unwrap();
    let Some(caps) = re.captures(&normalized) else {
        return (false, normalized);
    };
    let payload = &caps[1];
    let checksum = &caps[2];
    let expected = compute_key_checksum(payload);

    // Constant-time byte comparison
    let a = checksum.as_bytes();
    let b = expected.as_bytes();
    let valid = a.len() == b.len()
        && a.iter()
            .zip(b.iter())
            .fold(0u8, |acc, (x, y)| acc | (x ^ y))
            == 0;
    (valid, normalized)
}

pub fn get_license_status(data_dir: &Path) -> LicenseStatus {
    let stored = load_stored(data_dir);

    if let Some(ref key) = stored.license_key {
        let (valid, normalized) = verify_offline_license_key(key);
        if valid {
            return LicenseStatus {
                tier: "premium".to_string(),
                effective_tier: "premium".to_string(),
                trial_started_at: stored.trial_started_at,
                trial_days_remaining: 0,
                license_key: Some(normalized),
                licensed_to: Some(
                    stored
                        .licensed_to
                        .unwrap_or_else(|| "Local License Holder".to_string()),
                ),
                max_history_limit: PREMIUM_HISTORY_LIMIT,
            };
        }
    }

    let elapsed_ms = (now_ms() - stored.trial_started_at).max(0);
    let remaining_ms = (TRIAL_DURATION_DAYS as i64) * MS_PER_DAY - elapsed_ms;
    let trial_days_remaining = if remaining_ms <= 0 {
        0
    } else {
        ((remaining_ms + MS_PER_DAY - 1) / MS_PER_DAY) as u32
    };

    if trial_days_remaining > 0 {
        return LicenseStatus {
            tier: "trial".to_string(),
            effective_tier: "premium".to_string(),
            trial_started_at: stored.trial_started_at,
            trial_days_remaining,
            license_key: None,
            licensed_to: None,
            max_history_limit: PREMIUM_HISTORY_LIMIT,
        };
    }

    LicenseStatus {
        tier: "free".to_string(),
        effective_tier: "free".to_string(),
        trial_started_at: stored.trial_started_at,
        trial_days_remaining: 0,
        license_key: None,
        licensed_to: None,
        max_history_limit: FREE_HISTORY_LIMIT,
    }
}

pub fn activate_license(data_dir: &Path, raw_key: &str) -> ActivateLicenseResult {
    let (valid, normalized) = verify_offline_license_key(raw_key);
    if !valid {
        return ActivateLicenseResult {
            ok: false,
            error: Some(
                "Invalid license key. Expected format: CLIP-XXXX-XXXX-XXXX-XXXX".to_string(),
            ),
            status: get_license_status(data_dir),
        };
    }

    let mut stored = load_stored(data_dir);
    stored.license_key = Some(normalized);
    stored.licensed_to = Some("ClipStack Premium (Offline)".to_string());
    save_stored(data_dir, &stored);

    ActivateLicenseResult {
        ok: true,
        error: None,
        status: get_license_status(data_dir),
    }
}

pub fn deactivate_license(data_dir: &Path) -> LicenseStatus {
    let mut stored = load_stored(data_dir);
    stored.license_key = None;
    stored.licensed_to = None;
    save_stored(data_dir, &stored);
    get_license_status(data_dir)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verifies_offline_hmac_license_key() {
        let payload = "ABCD-1234-EF56";
        let checksum = compute_key_checksum(payload);
        let key = format!("CLIP-{payload}-{checksum}");
        let (valid, norm) = verify_offline_license_key(&key.to_lowercase());
        assert!(valid);
        assert_eq!(norm, key);

        let (invalid, _) = verify_offline_license_key("CLIP-ABCD-1234-EF56-0000");
        assert!(!invalid);
    }
}
