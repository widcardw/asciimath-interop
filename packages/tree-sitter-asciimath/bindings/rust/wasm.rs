use wasm_bindgen::prelude::*;

#[wasm_bindgen(js_name = toLatex)]
pub fn to_latex(input: &str) -> Result<String, JsError> {
    crate::convert_to_latex(input).map_err(|error| JsError::new(&error))
}

#[wasm_bindgen(js_name = toMathML)]
pub fn to_mathml(input: &str) -> Result<String, JsError> {
    crate::convert_to_mathml(input).map_err(|error| JsError::new(&error))
}

#[path = "wasm_alloc.rs"]
mod wasm_alloc;
