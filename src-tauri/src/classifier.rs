//! Content classification (colors, links, code, files) and 25-format color conversion.
//! Ports `src/main/classifier.ts` to pure Rust.

use std::collections::HashSet;
use std::path::Path;
use std::sync::OnceLock;

use regex::Regex;
use url::Url;

use crate::models::{ColorFormatOption, FileEntryMeta, FileKind, ItemColumn};

const IMAGE_EXTENSIONS: &[&str] = &[
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg", ".ico", ".avif", ".tiff", ".tif",
    ".heic",
];
const VIDEO_EXTENSIONS: &[&str] = &[
    ".mp4", ".mkv", ".mov", ".avi", ".webm", ".wmv", ".flv", ".m4v", ".mpeg", ".mpg",
];
const AUDIO_EXTENSIONS: &[&str] = &[
    ".mp3", ".wav", ".flac", ".aac", ".ogg", ".m4a", ".wma", ".opus", ".aiff",
];

fn tracking_params() -> &'static HashSet<&'static str> {
    static SET: OnceLock<HashSet<&'static str>> = OnceLock::new();
    SET.get_or_init(|| {
        [
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_term",
            "utm_content",
            "utm_id",
            "utm_source_platform",
            "utm_creative_format",
            "utm_marketing_tactic",
            "fbclid",
            "gclid",
            "gclsrc",
            "dclid",
            "gbraid",
            "wbraid",
            "msclkid",
            "mc_cid",
            "mc_eid",
            "igshid",
            "igsh",
            "si",
            "ref_src",
            "ref_url",
            "s_kwcid",
            "yclid",
            "_hsenc",
            "_hsmi",
            "mkt_tok",
            "vero_conv",
            "vero_id",
            "oly_enc_id",
            "oly_anon_id",
            "twclid",
            "ttclid",
            "li_fat_id",
            "epik",
            "pp",
            "feature",
        ]
        .into_iter()
        .collect()
    })
}

// ---------------------------------------------------------------------------
// Color detection & 25-format conversion
// ---------------------------------------------------------------------------

#[derive(Debug, Clone)]
pub struct DetectedColor {
    pub hex: String,
    pub format: String,
    pub original: String,
}

fn parse_cmyk_string(input: &str) -> Option<(f64, f64, f64, f64)> {
    static CMYK_RE: OnceLock<Regex> = OnceLock::new();
    let re = CMYK_RE.get_or_init(|| {
        Regex::new(
            r"(?i)^(?:device-)?cmyk\(\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?\s*[,\s]\s*([\d.]+)%?(?:\s*[/,]\s*([\d.]+)%?)?\s*\)$",
        )
        .unwrap()
    });
    let caps = re.captures(input.trim())?;
    let norm = |idx: usize| -> Option<f64> {
        let n: f64 = caps.get(idx)?.as_str().parse().ok()?;
        Some(if n > 1.0 { (n / 100.0).min(1.0) } else { n.max(0.0) })
    };
    let c = norm(1)?;
    let m = norm(2)?;
    let y = norm(3)?;
    let k = norm(4)?;
    let r = (1.0 - c) * (1.0 - k);
    let g = (1.0 - m) * (1.0 - k);
    let b = (1.0 - y) * (1.0 - k);
    let a = if caps.get(5).is_some() { norm(5)? } else { 1.0 };
    Some((r, g, b, a))
}

fn parse_any_color(raw: &str) -> Option<(f64, f64, f64, f64)> {
    let trimmed = raw.trim();
    if let Ok(c) = csscolorparser::parse(trimmed) {
        return Some((c.r as f64, c.g as f64, c.b as f64, c.a as f64));
    }
    parse_cmyk_string(trimmed)
}

fn detect_color_format_name(raw: &str) -> &'static str {
    let s = raw.trim().to_lowercase();
    if let Some(hex) = s.strip_prefix('#') {
        if (hex.len() == 3 || hex.len() == 6) && hex.chars().all(|c| c.is_ascii_hexdigit()) {
            return "HEX";
        }
        if (hex.len() == 4 || hex.len() == 8) && hex.chars().all(|c| c.is_ascii_hexdigit()) {
            return "HEX8";
        }
    }
    if s.starts_with("rgba(") { return "RGBA"; }
    if s.starts_with("rgb(") { return "RGB"; }
    if s.starts_with("hsla(") { return "HSLA"; }
    if s.starts_with("hsl(") { return "HSL"; }
    if s.starts_with("hwb(") { return "HWB"; }
    if s.starts_with("oklch(") { return "OKLCH"; }
    if s.starts_with("oklab(") { return "OKLAB"; }
    if s.starts_with("lab(") { return "LAB"; }
    if s.starts_with("lch(") { return "LCH"; }
    if s.starts_with("cmyk(") || s.starts_with("device-cmyk(") { return "CMYK"; }
    if s.starts_with("color(display-p3") { return "Display P3"; }
    if s.starts_with("color(a98-rgb") { return "A98 RGB"; }
    if s.starts_with("color(prophoto-rgb") { return "ProPhoto RGB"; }
    if s.starts_with("color(rec2020") { return "Rec2020"; }
    if s.starts_with("color(xyz-d50") { return "XYZ-D50"; }
    if s.starts_with("color(xyz") { return "XYZ-D65"; }
    if s.starts_with("color(srgb-linear") { return "Linear sRGB"; }
    if s.starts_with("color(") { return "CSS Color"; }
    "CSS Named"
}

pub fn detect_color(raw: &str) -> Option<DetectedColor> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 80 || trimmed.contains('\n') {
        return None;
    }
    let (r, g, b, _) = parse_any_color(trimmed)?;
    let r8 = (r.clamp(0.0, 1.0) * 255.0).round() as u8;
    let g8 = (g.clamp(0.0, 1.0) * 255.0).round() as u8;
    let b8 = (b.clamp(0.0, 1.0) * 255.0).round() as u8;
    Some(DetectedColor {
        hex: format!("#{r8:02X}{g8:02X}{b8:02X}"),
        format: detect_color_format_name(trimmed).to_string(),
        original: trimmed.to_string(),
    })
}

fn round_dec(n: f64, decimals: i32) -> f64 {
    if !n.is_finite() {
        return 0.0;
    }
    let p = 10f64.powi(decimals);
    let r = (n * p).round() / p;
    if r == -0.0 { 0.0 } else { r }
}

fn srgb_to_linear(c: f64) -> f64 {
    if c <= 0.04045 {
        c / 12.92
    } else {
        ((c + 0.055) / 1.055).powf(2.4)
    }
}

fn linear_to_srgb(c: f64) -> f64 {
    if c <= 0.0031308 {
        12.92 * c
    } else {
        1.055 * c.powf(1.0 / 2.4) - 0.055
    }
}

fn fmt_alpha_css(a: f64) -> String {
    if a < 0.9999 {
        format!(" / {}", round_dec(a, 3))
    } else {
        String::new()
    }
}

pub fn convert_color_to_formats(input: &str, is_premium: bool) -> Vec<ColorFormatOption> {
    let Some((r, g, b, a)) = parse_any_color(input) else {
        return Vec::new();
    };

    let rn = r.clamp(0.0, 1.0);
    let gn = g.clamp(0.0, 1.0);
    let bn = b.clamp(0.0, 1.0);
    let an = a.clamp(0.0, 1.0);

    let r255 = (rn * 255.0).round() as u8;
    let g255 = (gn * 255.0).round() as u8;
    let b255 = (bn * 255.0).round() as u8;
    let a255 = (an * 255.0).round() as u8;
    let alpha = round_dec(an, 3);

    let hex = format!("#{r255:02X}{g255:02X}{b255:02X}");
    let hex8 = format!("#{r255:02X}{g255:02X}{b255:02X}{a255:02X}");

    let mut out = vec![
        ColorFormatOption { id: "hex".into(), label: "HEX".into(), value: hex.clone(), premium_only: None },
        ColorFormatOption { id: "hex-lower".into(), label: "HEX (lower)".into(), value: hex.to_lowercase(), premium_only: None },
        ColorFormatOption { id: "rgb".into(), label: "RGB".into(), value: format!("rgb({r255}, {g255}, {b255})"), premium_only: None },
        ColorFormatOption { id: "rgba".into(), label: "RGBA".into(), value: format!("rgba({r255}, {g255}, {b255}, {alpha})"), premium_only: None },
    ];

    if !is_premium {
        return out;
    }

    // HSL / HSV / HWB
    let max = rn.max(gn).max(bn);
    let min = rn.min(gn).min(bn);
    let delta = max - min;
    let hue = if delta == 0.0 {
        0.0
    } else if (max - rn).abs() < f64::EPSILON {
        60.0 * (((gn - bn) / delta).rem_euclid(6.0))
    } else if (max - gn).abs() < f64::EPSILON {
        60.0 * (((bn - rn) / delta) + 2.0)
    } else {
        60.0 * (((rn - gn) / delta) + 4.0)
    };
    let l_hsl = (max + min) / 2.0;
    let s_hsl = if delta == 0.0 {
        0.0
    } else {
        delta / (1.0 - (2.0 * l_hsl - 1.0).abs())
    };
    let s_hsv = if max == 0.0 { 0.0 } else { delta / max };
    let v_hsv = max;
    let w_hwb = min;
    let b_hwb = 1.0 - max;

    // Linear sRGB -> XYZ-D65
    let lr = srgb_to_linear(rn);
    let lg = srgb_to_linear(gn);
    let lb = srgb_to_linear(bn);

    let x65 = 0.4123907992659595 * lr + 0.357584339383878 * lg + 0.1804807884018343 * lb;
    let y65 = 0.21263900587151036 * lr + 0.715168678767756 * lg + 0.07219231536073371 * lb;
    let z65 = 0.01933081871559185 * lr + 0.11919477979462599 * lg + 0.9505321522496607 * lb;

    // Bradford chromatic adaptation D65 -> D50
    let x50 = 1.0479298208405488 * x65 + 0.022946793341019088 * y65 - 0.05019222954313557 * z65;
    let y50 = 0.029627815688159344 * x65 + 0.990434484573249 * y65 - 0.01707382502938514 * z65;
    let z50 = -0.009243058152591178 * x65 + 0.015055144896577895 * y65 + 0.7518742899580008 * z65;

    // CIE Lab (D50) & CIE LCH
    let lab_f = |t: f64| -> f64 {
        const EPS: f64 = 216.0 / 24389.0;
        const KAPPA: f64 = 24389.0 / 27.0;
        if t > EPS { t.cbrt() } else { (KAPPA * t + 16.0) / 116.0 }
    };
    let fx = lab_f(x50 / 0.96422);
    let fy = lab_f(y50 / 1.00000);
    let fz = lab_f(z50 / 0.82521);
    let cie_l = 116.0 * fy - 16.0;
    let cie_a = 500.0 * (fx - fy);
    let cie_b = 200.0 * (fy - fz);
    let cie_c = (cie_a * cie_a + cie_b * cie_b).sqrt();
    let cie_h = cie_b.atan2(cie_a).to_degrees().rem_euclid(360.0);

    // OKLab & OKLCH
    let l_ = (0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb).cbrt();
    let m_ = (0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb).cbrt();
    let s_ = (0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb).cbrt();
    let ok_l = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
    let ok_a = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
    let ok_b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
    let ok_c = (ok_a * ok_a + ok_b * ok_b).sqrt();
    let ok_h = ok_b.atan2(ok_a).to_degrees().rem_euclid(360.0);

    // CMYK
    let k_cmyk = 1.0 - max;
    let (c_cmyk, m_cmyk, y_cmyk) = if (1.0 - k_cmyk).abs() < f64::EPSILON {
        (0.0, 0.0, 0.0)
    } else {
        ((1.0 - rn - k_cmyk) / (1.0 - k_cmyk), (1.0 - gn - k_cmyk) / (1.0 - k_cmyk), (1.0 - bn - k_cmyk) / (1.0 - k_cmyk))
    };

    // Wide-gamut CSS Color 4 spaces
    let p3_r = linear_to_srgb((2.493496911941425 * x65 - 0.9313836179191239 * y65 - 0.40271078445071684 * z65).max(0.0));
    let p3_g = linear_to_srgb((-0.8294889695615747 * x65 + 1.9103516725216945 * y65 + 0.04175827801577234 * z65).max(0.0));
    let p3_b = linear_to_srgb((0.03584583024378447 * x65 - 0.07617238926804182 * y65 + 0.9568845240076872 * z65).max(0.0));

    let a98_enc = |v: f64| v.max(0.0).powf(256.0 / 563.0);
    let a98_r = a98_enc(2.0415879038107465 * x65 - 0.5650069742788596 * y65 - 0.34473135077832956 * z65);
    let a98_g = a98_enc(-0.9692436362808798 * x65 + 1.8759675015077206 * y65 + 0.04155505740717561 * z65);
    let a98_b = a98_enc(0.013444280632031142 * x65 - 0.11836239223101838 * y65 + 1.0151749943912054 * z65);

    let pro_enc = |v: f64| {
        let v = v.max(0.0);
        if v >= 1.0 / 512.0 { v.powf(1.0 / 1.8) } else { 16.0 * v }
    };
    let pro_r = pro_enc(1.3457989731028281 * x50 - 0.25558010007997534 * y50 - 0.05110628506753401 * z50);
    let pro_g = pro_enc(-0.5446224939028347 * x50 + 1.5082327413132781 * y50 + 0.02053603239147973 * z50);
    let pro_b = pro_enc(0.0 * x50 + 0.0 * y50 + 1.2119675456389454 * z50);

    let rec_enc = |v: f64| {
        let v = v.max(0.0);
        const A: f64 = 1.09929682680944;
        const B: f64 = 0.018053968510807;
        if v > B { A * v.powf(0.45) - (A - 1.0) } else { 4.5 * v }
    };
    let rec_r = rec_enc(1.7166511879712674 * x65 - 0.35567078377639233 * y65 - 0.25336628137365974 * z65);
    let rec_g = rec_enc(-0.6666843518324892 * x65 + 1.6164812366349395 * y65 + 0.01576854581391113 * z65);
    let rec_b = rec_enc(0.017639857445310783 * x65 - 0.042770613257808524 * y65 + 0.9421031212354738 * z65);

    let a_sfx = fmt_alpha_css(an);
    let hex_int = format!("{r255:02X}{g255:02X}{b255:02X}");

    let adv: Vec<(&str, &str, String)> = vec![
        ("hex8", "HEX8 (Alpha)", hex8),
        (
            "rgb-css4",
            "RGB (CSS4)",
            if alpha < 1.0 {
                format!("rgb({r255} {g255} {b255} / {}%)", round_dec(alpha * 100.0, 1))
            } else {
                format!("rgb({r255} {g255} {b255})")
            },
        ),
        ("hsl", "HSL", format!("hsl({}, {}%, {}%)", round_dec(hue, 1), round_dec(s_hsl * 100.0, 1), round_dec(l_hsl * 100.0, 1))),
        ("hsla", "HSLA", format!("hsla({}, {}%, {}%, {alpha})", round_dec(hue, 1), round_dec(s_hsl * 100.0, 1), round_dec(l_hsl * 100.0, 1))),
        ("hwb", "HWB", format!("hwb({} {}% {}%)", round_dec(hue, 1), round_dec(w_hwb * 100.0, 1), round_dec(b_hwb * 100.0, 1))),
        ("hsv", "HSV / HSB", format!("hsv({}, {}%, {}%)", round_dec(hue, 1), round_dec(s_hsv * 100.0, 1), round_dec(v_hsv * 100.0, 1))),
        ("oklch", "OKLCH", format!("oklch({}% {} {})", round_dec(ok_l * 100.0, 2), round_dec(ok_c, 4), round_dec(ok_h, 2))),
        ("oklab", "OKLAB", format!("oklab({}% {} {})", round_dec(ok_l * 100.0, 2), round_dec(ok_a, 4), round_dec(ok_b, 4))),
        ("lab", "CIE Lab", format!("lab({}% {} {})", round_dec(cie_l, 2), round_dec(cie_a, 2), round_dec(cie_b, 2))),
        ("lch", "CIE LCH", format!("lch({}% {} {})", round_dec(cie_l, 2), round_dec(cie_c, 2), round_dec(cie_h, 2))),
        ("cmyk", "CMYK", format!("cmyk({}%, {}%, {}%, {}%)", (c_cmyk * 100.0).round() as i32, (m_cmyk * 100.0).round() as i32, (y_cmyk * 100.0).round() as i32, (k_cmyk * 100.0).round() as i32)),
        ("p3", "Display P3", format!("color(display-p3 {} {} {}{})", round_dec(p3_r, 4), round_dec(p3_g, 4), round_dec(p3_b, 4), a_sfx)),
        ("a98", "A98 RGB", format!("color(a98-rgb {} {} {}{})", round_dec(a98_r, 4), round_dec(a98_g, 4), round_dec(a98_b, 4), a_sfx)),
        ("prophoto", "ProPhoto RGB", format!("color(prophoto-rgb {} {} {}{})", round_dec(pro_r, 4), round_dec(pro_g, 4), round_dec(pro_b, 4), a_sfx)),
        ("rec2020", "Rec.2020", format!("color(rec2020 {} {} {}{})", round_dec(rec_r, 4), round_dec(rec_g, 4), round_dec(rec_b, 4), a_sfx)),
        ("xyz65", "XYZ-D65", format!("color(xyz-d65 {} {} {}{})", round_dec(x65, 4), round_dec(y65, 4), round_dec(z65, 4), a_sfx)),
        ("xyz50", "XYZ-D50", format!("color(xyz-d50 {} {} {}{})", round_dec(x50, 4), round_dec(y50, 4), round_dec(z50, 4), a_sfx)),
        ("lrgb", "Linear sRGB", format!("color(srgb-linear {} {} {}{})", round_dec(lr, 4), round_dec(lg, 4), round_dec(lb, 4), a_sfx)),
        ("tailwind", "Tailwind Arbitrary", format!("[{hex}]")),
        ("swiftui", "SwiftUI Color", format!("Color(red: {}, green: {}, blue: {})", round_dec(rn, 3), round_dec(gn, 3), round_dec(bn, 3))),
        ("android", "Android ARGB", format!("0x{a255:02X}{hex_int}")),
    ];

    for (id, label, value) in adv {
        out.push(ColorFormatOption {
            id: id.into(),
            label: label.into(),
            value,
            premium_only: Some(true),
        });
    }

    out
}

// ---------------------------------------------------------------------------
// Link detection & tracking parameter cleaning
// ---------------------------------------------------------------------------

#[derive(Debug, Clone)]
pub struct DetectedLink {
    pub url: String,
    pub original_url: String,
    #[allow(dead_code)]
    pub cleaned: bool,
}

pub fn detect_link(raw: &str, clean_tracking: bool) -> Option<DetectedLink> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 || trimmed.chars().any(|c| c.is_whitespace()) {
        return None;
    }
    let lower = trimmed.to_lowercase();
    if !lower.starts_with("http://") && !lower.starts_with("https://") {
        return None;
    }

    let mut parsed = Url::parse(trimmed).ok()?;
    let host = parsed.host_str()?;
    if !host.contains('.') && host != "localhost" {
        return None;
    }

    let original_url = parsed.to_string();
    if !clean_tracking {
        return Some(DetectedLink {
            url: original_url.clone(),
            original_url,
            cleaned: false,
        });
    }

    let tracking = tracking_params();
    let kept: Vec<(String, String)> = parsed
        .query_pairs()
        .filter(|(k, _)| {
            let kl = k.to_lowercase();
            !tracking.contains(kl.as_str()) && !kl.starts_with("utm_")
        })
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect();

    let original_count = parsed.query_pairs().count();
    let removed = kept.len() < original_count;
    if removed {
        if kept.is_empty() {
            parsed.set_query(None);
        } else {
            let mut pairs = parsed.query_pairs_mut();
            pairs.clear();
            for (k, v) in kept {
                pairs.append_pair(&k, &v);
            }
        }
    }

    Some(DetectedLink {
        url: parsed.to_string(),
        original_url,
        cleaned: removed,
    })
}

// ---------------------------------------------------------------------------
// Code detection (structural heuristics + fast Rust language scorer)
// ---------------------------------------------------------------------------

fn strong_code_regexes() -> &'static [Regex] {
    static RE: OnceLock<Vec<Regex>> = OnceLock::new();
    RE.get_or_init(|| {
        let pats = [
            r"(?m)^\s*(?:import|export|from|const|let|var|function|class|interface|type|async|return)\b",
            r"(?m)^\s*(?:def|class|import|from|elif|lambda|yield|async def)\b",
            r"(?m)^\s*(?:public|private|protected|static|void|namespace|using|package)\b",
            r"(?m)^\s*(?:fn|pub|struct|enum|impl|trait|match|mod|crate)\b",
            r"(?im)^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE TABLE|ALTER TABLE|WITH)\b",
            r"^\s*<[a-zA-Z][\w-]*(?:\s+[^>]*)?>[\s\S]*</[a-zA-Z][\w-]*>\s*$",
            r#"^\s*\{[\s\S]*"[^"]+"\s*:[\s\S]*\}\s*$"#,
            r#"^\s*\[[\s\S]*\{[\s\S]*"[^"]+"\s*:[\s\S]*\}[\s\S]*\]\s*$"#,
            r"^\s*#!\s*/(?:usr/bin/env|bin)/",
            r"=>\s*\{|\bfunction\s*\(|\bconsole\.\w+\(|\bSystem\.out\.",
            r"(?m)^\s*(?:FROM|RUN|COPY|WORKDIR|CMD|ENTRYPOINT)\s+",
        ];
        pats.iter().filter_map(|p| Regex::new(p).ok()).collect()
    })
}

struct LangRule {
    language: &'static str,
    patterns: Vec<(Regex, u32)>,
}

fn language_rules() -> &'static [LangRule] {
    static RULES: OnceLock<Vec<LangRule>> = OnceLock::new();
    RULES.get_or_init(|| {
        let defs: &[(&str, &[(&str, u32)])] = &[
            ("typescript", &[
                (r"\binterface\s+[A-Z]\w*", 5),
                (r"\btype\s+[A-Z]\w*\s*=", 5),
                (r":\s*(?:string|number|boolean|unknown|never|void|Promise<|Record<|Array<)", 4),
                (r"\b(?:export|import)\s+(?:type\s+)?\{", 3),
                (r"\bas\s+(?:const|string|number|unknown)\b", 3),
                (r"\b(?:const|let|async|await)\b", 1),
            ]),
            ("javascript", &[
                (r"\bconsole\.(?:log|warn|error|info)\(", 5),
                (r"\bmodule\.exports\b|\brequire\(", 5),
                (r"\b(?:const|let|var)\s+\w+\s*=", 3),
                (r"=>\s*\{", 3),
                (r"\bfunction\s+\w*\s*\(", 3),
                (r"\b(?:async|await|document\.|window\.)\b", 2),
            ]),
            ("rust", &[
                (r"\bpub\s+(?:fn|struct|enum|mod|trait|use)\b", 6),
                (r"\bfn\s+\w+\s*\(", 5),
                (r"\bimpl(?:<[^>]+>)?\s+\w+", 5),
                (r"\b(?:let\s+mut|match\s+\w+|println!|format!|vec!|Option<|Result<|&str|&mut)\b", 4),
                (r"#\[derive\(", 6),
                (r"::", 2),
            ]),
            ("python", &[
                (r"(?m)^\s*(?:async\s+)?def\s+\w+\s*\(", 6),
                (r"(?m)^\s*from\s+[\w.]+\s+import\s+", 5),
                (r"\b(?:elif|None|True|False|self\.|__init__|isinstance)\b", 3),
                (r"(?m)^\s*@\w+", 2),
                (r":\s*$", 1),
            ]),
            ("go", &[
                (r"(?m)^package\s+\w+", 6),
                (r"\bfunc\s+(?:\([^)]+\)\s*)?\w+\s*\(", 6),
                (r":=", 4),
                (r"\bfmt\.(?:Print|Sprintf|Errorf)", 5),
                (r"\b(?:chan|defer|go\s+\w+|struct\s*\{|interface\s*\{)\b", 3),
            ]),
            ("sql", &[
                (r"(?i)\bSELECT\b[\s\S]*\bFROM\b", 7),
                (r"(?i)\b(?:INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE)\b", 6),
                (r"(?i)\b(?:WHERE|GROUP\s+BY|ORDER\s+BY|INNER\s+JOIN|LEFT\s+JOIN|HAVING)\b", 3),
            ]),
            ("html", &[
                (r"(?i)<!DOCTYPE\s+html>", 8),
                (r"<(?:div|span|section|header|footer|main|html|head|body|script|style|a|p|ul|li|button|input)\b[^>]*>", 4),
                (r"</(?:div|span|section|html|body|script|style|button)>", 4),
            ]),
            ("css", &[
                (r"[.#]?[\w-]+\s*\{[^}]*:\s*[^;]+;", 5),
                (r"@(?:media|keyframes|import|supports|layer)\b", 5),
                (r"\b(?:display|flex|grid|padding|margin|background|color|font-size|border-radius)\s*:", 3),
            ]),
            ("bash", &[
                (r"^#!\s*/(?:usr/bin/env\s+)?(?:ba|z|da)?sh\b", 8),
                (r"\b(?:echo|grep|awk|sed|chmod|chown|mkdir|export|sudo|curl|wget)\s+", 3),
                (r"\$\(\w+|\$\{\w+\}|\|\s*\w+", 3),
                (r"(?m)^\s*(?:fi|done|esac)\s*$", 4),
            ]),
            ("powershell", &[
                (r"\$(?:env:|PSVersionTable|LASTEXITCODE|\w+)\b", 4),
                (r"\b(?:Get|Set|New|Remove|Invoke|Write|Select|Where|ForEach)-[A-Z]\w+\b", 6),
                (r"-(?:eq|ne|gt|lt|match|like|replace)\b", 4),
            ]),
            ("dockerfile", &[
                (r"(?m)^FROM\s+\S+", 7),
                (r"(?m)^(?:RUN|COPY|ADD|WORKDIR|EXPOSE|ENV|CMD|ENTRYPOINT)\s+", 4),
            ]),
            ("java", &[
                (r"\bpublic\s+(?:static\s+)?(?:class|interface|void|enum)\b", 6),
                (r"\bSystem\.out\.println\b", 6),
                (r"\b(?:extends|implements|@Override|ArrayList|HashMap)\b", 4),
            ]),
            ("csharp", &[
                (r"\bnamespace\s+[\w.]+", 6),
                (r"\busing\s+System(?:\.\w+)*;", 6),
                (r"\bConsole\.WriteLine\b", 6),
                (r"\b(?:async\s+Task|IEnumerable<|var\s+\w+\s*=\s*new)\b", 4),
            ]),
            ("cpp", &[
                (r"#include\s*<[\w./]+>", 6),
                (r"\bstd::(?:cout|cin|string|vector|map|unique_ptr|shared_ptr)\b", 6),
                (r"\b(?:nullptr|template\s*<|constexpr)\b", 4),
            ]),
            ("c", &[
                (r"#include\s*<(?:stdio|stdlib|string|stdint|stdbool)\.h>", 7),
                (r"\b(?:printf|malloc|calloc|sizeof|typedef\s+struct)\b", 4),
                (r"\bint\s+main\s*\(", 5),
            ]),
            ("php", &[
                (r"<\?php", 9),
                (r"\$\w+\s*->\s*\w+", 5),
                (r"\bfunction\s+\w+\s*\(\s*\$\w+", 5),
            ]),
            ("ruby", &[
                (r"(?m)^\s*def\s+\w+", 4),
                (r"(?m)^\s*end\s*$", 3),
                (r"\b(?:puts|attr_accessor|require_relative|do\s*\|)\b", 5),
            ]),
            ("yaml", &[
                (r"(?m)^[a-zA-Z_][\w-]*:\s*(?:\S.*)?$", 2),
                (r"(?m)^\s+-\s+[a-zA-Z_][\w-]*:", 4),
                (r"(?m)^---\s*$", 4),
            ]),
            ("toml", &[
                (r"(?m)^\[[a-zA-Z_][\w.-]*\]\s*$", 5),
                (r#"(?m)^[a-zA-Z_][\w-]*\s*=\s*(?:"[^"]*"|\[|true|false|\d+)"#, 3),
            ]),
            ("diff", &[
                (r"(?m)^(?:diff --git|---\s+a/|\+\+\+\s+b/|@@\s+-\d+)", 7),
            ]),
        ];

        defs.iter()
            .map(|(lang, pats)| LangRule {
                language: lang,
                patterns: pats
                    .iter()
                    .filter_map(|(p, w)| Regex::new(p).ok().map(|r| (r, *w)))
                    .collect(),
            })
            .collect()
    })
}

pub fn detect_code(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.len() < 12 || trimmed.len() > 100_000 {
        return None;
    }

    // JSON fast-path
    if (trimmed.starts_with('{') && trimmed.ends_with('}'))
        || (trimmed.starts_with('[') && trimmed.ends_with(']'))
    {
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(trimmed) {
            if val.is_object() || val.is_array() {
                return Some("json".to_string());
            }
        }
    }

    let line_count = trimmed.lines().count();
    let has_strong = strong_code_regexes().iter().any(|re| re.is_match(trimmed));

    let code_chars = trimmed
        .bytes()
        .filter(|b| matches!(b, b'{' | b'}' | b'(' | b')' | b';' | b'=' | b'<' | b'>' | b'[' | b']' | b'`'))
        .count();
    let ratio = code_chars as f64 / trimmed.len() as f64;

    if !has_strong && line_count == 1 && ratio < 0.08 {
        return None;
    }
    if !has_strong && ratio < 0.03 {
        return None;
    }

    let sample = if trimmed.len() > 6_000 {
        let mut end = 6_000;
        while !trimmed.is_char_boundary(end) && end > 0 {
            end -= 1;
        }
        &trimmed[..end]
    } else {
        trimmed
    };

    let mut best_lang: Option<&'static str> = None;
    let mut best_score: u32 = 0;

    for rule in language_rules() {
        let mut score: u32 = 0;
        for (re, weight) in &rule.patterns {
            if re.is_match(sample) {
                score += weight;
            }
        }
        if score > best_score {
            best_score = score;
            best_lang = Some(rule.language);
        }
    }

    let min_score = if has_strong { 4 } else { 7 };
    if best_score >= min_score {
        best_lang.map(|s| s.to_string())
    } else {
        None
    }
}

// ---------------------------------------------------------------------------
// File inspection
// ---------------------------------------------------------------------------

pub fn inspect_files(file_paths: &[String]) -> (Vec<FileEntryMeta>, ItemColumn) {
    let mut file_meta = Vec::with_capacity(file_paths.len());
    let mut all_media = !file_paths.is_empty();

    for fp in file_paths {
        let p = Path::new(fp);
        let name = p
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(fp.as_str())
            .to_string();
        let ext = p
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| format!(".{}", e.to_lowercase()))
            .unwrap_or_default();

        let (is_directory, size) = match std::fs::metadata(p) {
            Ok(meta) => {
                let dir = meta.is_dir();
                (dir, if dir { 0 } else { meta.len() })
            }
            Err(_) => (false, 0),
        };

        let kind = if is_directory {
            all_media = false;
            FileKind::Folder
        } else if IMAGE_EXTENSIONS.contains(&ext.as_str()) {
            FileKind::Image
        } else if VIDEO_EXTENSIONS.contains(&ext.as_str()) {
            FileKind::Video
        } else if AUDIO_EXTENSIONS.contains(&ext.as_str()) {
            FileKind::Audio
        } else {
            all_media = false;
            FileKind::File
        };

        file_meta.push(FileEntryMeta {
            path: fp.clone(),
            name,
            ext,
            is_directory,
            size,
            kind,
        });
    }

    let column = if all_media {
        ItemColumn::Media
    } else {
        ItemColumn::Files
    };
    (file_meta, column)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_and_converts_colors() {
        let c = detect_color("#3b82f6").expect("should detect hex");
        assert_eq!(c.hex, "#3B82F6");
        assert_eq!(c.format, "HEX");

        let rgb = detect_color("rgb(59, 130, 246)").expect("should detect rgb");
        assert_eq!(rgb.hex, "#3B82F6");
        assert_eq!(rgb.format, "RGB");

        let cmyk = detect_color("cmyk(76%, 47%, 0%, 4%)").expect("should detect cmyk");
        assert_eq!(cmyk.format, "CMYK");

        let free_formats = convert_color_to_formats("#3B82F6", false);
        assert_eq!(free_formats.len(), 4);

        let prem_formats = convert_color_to_formats("#3B82F6", true);
        assert_eq!(prem_formats.len(), 25);
    }

    #[test]
    fn detects_and_cleans_links() {
        let l = detect_link("https://example.com/post?id=42&utm_source=x&fbclid=abc", true)
            .expect("should detect url");
        assert_eq!(l.url, "https://example.com/post?id=42");
        assert!(l.cleaned);

        assert!(detect_link("not a url at all", true).is_none());
    }

    #[test]
    fn detects_code_without_prose_false_positives() {
        assert_eq!(
            detect_code(r#"{"name": "pebble", "version": 2}"#),
            Some("json".to_string())
        );
        assert_eq!(
            detect_code("pub fn hello(name: &str) -> String {\n    format!(\"hi {name}\")\n}"),
            Some("rust".to_string())
        );
        assert_eq!(
            detect_code("SELECT id, name FROM items WHERE pinned = 1 ORDER BY updated_at DESC"),
            Some("sql".to_string())
        );
        assert_eq!(
            detect_code("This is just a normal English sentence with no code in it."),
            None
        );
    }
}
