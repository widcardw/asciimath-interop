//! Minimal libc allocation entry points for the wasm32-unknown-unknown target.
//!
//! tree-sitter's C runtime allocates with malloc/calloc/realloc/free. The
//! plain wasm target has no libc, so these forward to Rust's allocator. The
//! native and WASI builds never compile this module.

use std::alloc::{alloc, alloc_zeroed, dealloc, realloc as alloc_realloc, Layout};
use std::ffi::c_void;

const HEADER: usize = 16;
const ALIGN: usize = 16;

unsafe fn allocation_layout(size: usize) -> Option<Layout> {
    Layout::from_size_align(size.checked_add(HEADER)?, ALIGN).ok()
}

#[no_mangle]
pub unsafe extern "C" fn malloc(size: usize) -> *mut c_void {
    let Some(layout) = allocation_layout(size) else {
        return core::ptr::null_mut();
    };
    let raw = alloc(layout);
    if raw.is_null() {
        return raw.cast();
    }
    *(raw as *mut usize) = size;
    raw.add(HEADER).cast()
}

#[no_mangle]
pub unsafe extern "C" fn calloc(count: usize, size: usize) -> *mut c_void {
    let Some(total) = count.checked_mul(size) else {
        return core::ptr::null_mut();
    };
    let Some(layout) = allocation_layout(total) else {
        return core::ptr::null_mut();
    };
    let raw = alloc_zeroed(layout);
    if raw.is_null() {
        return raw.cast();
    }
    *(raw as *mut usize) = total;
    raw.add(HEADER).cast()
}

#[no_mangle]
pub unsafe extern "C" fn free(pointer: *mut c_void) {
    if pointer.is_null() {
        return;
    }
    let base = pointer.cast::<u8>().sub(HEADER);
    let size = *(base as *const usize);
    if let Some(layout) = allocation_layout(size) {
        dealloc(base, layout);
    }
}

#[no_mangle]
pub unsafe extern "C" fn realloc(pointer: *mut c_void, size: usize) -> *mut c_void {
    if pointer.is_null() {
        return malloc(size);
    }
    let old_pointer = pointer.cast::<u8>();
    let old_size = *old_pointer.sub(HEADER).cast::<usize>();
    let Some(old_layout) = allocation_layout(old_size) else {
        return core::ptr::null_mut();
    };
    let Some(new_layout) = allocation_layout(size) else {
        return core::ptr::null_mut();
    };
    let raw = alloc_realloc(old_pointer.sub(HEADER), old_layout, new_layout.size());
    if raw.is_null() {
        return raw.cast();
    }
    *(raw as *mut usize) = size;
    raw.add(HEADER).cast()
}
