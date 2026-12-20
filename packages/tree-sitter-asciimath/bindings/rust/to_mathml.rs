use math_core::{LatexToMathML, MathCoreConfig, MathDisplay};

const TEXT_BACKSLASH: &str = r"\text{\\}";
const TEXT_BACKSLASH_REPLACEMENT: &str = r"\text{\textbackslash}";

fn normalize_hex_colors(latex: &str) -> String {
    const PREFIX: &str = r"\color{#";

    let mut output = String::with_capacity(latex.len());
    let mut rest = latex;

    while let Some(start) = rest.find(PREFIX) {
        output.push_str(&rest[..start]);
        let after_prefix = &rest[start + PREFIX.len()..];
        let Some(end) = after_prefix.find('}') else {
            output.push_str(&rest[start..]);
            return output;
        };
        let color = &after_prefix[..end];
        let valid_hex = (color.len() == 3 || color.len() == 6)
            && color.bytes().all(|byte| byte.is_ascii_hexdigit());

        if valid_hex {
            output.push_str(r"\color[HTML]{");
            if color.len() == 3 {
                for component in color.chars() {
                    output.push(component);
                    output.push(component);
                }
            } else {
                output.push_str(&color.to_ascii_uppercase());
            }
            output.push('}');
            rest = &after_prefix[end + 1..];
        } else {
            output.push_str(PREFIX);
            rest = after_prefix;
        }
    }

    output.push_str(rest);
    output
}

/// Translate the LaTeX emitted by the main Rust converter into Presentation
/// MathML (MathML Core).
pub fn latex_to_mathml(latex: &str) -> Result<String, String> {
    let prepared = normalize_hex_colors(latex)
        .replace(TEXT_BACKSLASH, TEXT_BACKSLASH_REPLACEMENT)
        .replace(r"\LaTeX", r"\text{LaTeX}");

    let converter = LatexToMathML::new(MathCoreConfig {
        xml_namespace: true,
        ..Default::default()
    })
    .map_err(|(error, index, definition)| {
        format!("Failed to initialize the MathML converter (macro {index}, {definition}): {error}")
    })?;

    converter
        .convert_with_local_state(&prepared, MathDisplay::Block)
        .map(|result| result.mathml)
        .map_err(|error| format!("MathML conversion failed: {error}"))
}
