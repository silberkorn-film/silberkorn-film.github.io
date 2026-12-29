
import * as d2FzbTpqcy1zdHJpbmc from './kern.js-builtins.mjs';

const wasmJsTag = WebAssembly.JSTag;
const wasmTag = wasmJsTag ?? new WebAssembly.Tag({ parameters: ['externref'] });

// Placed here to give access to it from externals (js_code)
let wasmExports;
let require;

if (typeof process !== 'undefined' && process.release.name === 'node') {
    const module = await import(/* webpackIgnore: true */'node:module');
    const importMeta = import.meta;
    require = module.default.createRequire(importMeta.url);
}

export function setWasmExports(exports) {
    wasmExports = exports;
}

const cachedJsObjects = new WeakMap();
function getCachedJsObject(ref, ifNotCached) {
    if (typeof ref !== 'object' && typeof ref !== 'function') return ifNotCached;
    const cached = cachedJsObjects.get(ref);
    if (cached !== void 0) return cached;
    cachedJsObjects.set(ref, ifNotCached);
    return ifNotCached;
}

const js_code = {
    'kotlin.createJsError' : (message, cause) => new Error(message, { cause }),
    'kotlin.wasm.internal.jsThrow' : wasmTag === wasmJsTag ? (e) => { throw e; } : () => {},
    'kotlin.wasm.internal.getJsEmptyString' : () => '',
    'kotlin.wasm.internal.externrefToString' : (ref) => String(ref),
    'kotlin.wasm.internal.externrefEquals' : (lhs, rhs) => lhs === rhs,
    'kotlin.wasm.internal.externrefHashCode' : 
    (() => {
    const dataView = new DataView(new ArrayBuffer(8));
    function numberHashCode(obj) {
        if ((obj | 0) === obj) {
            return obj | 0;
        } else {
            dataView.setFloat64(0, obj, true);
            return (dataView.getInt32(0, true) * 31 | 0) + dataView.getInt32(4, true) | 0;
        }
    }

    const hashCodes = new WeakMap();
    function getObjectHashCode(obj) {
        const res = hashCodes.get(obj);
        if (res === undefined) {
            const POW_2_32 = 4294967296;
            const hash = (Math.random() * POW_2_32) | 0;
            hashCodes.set(obj, hash);
            return hash;
        }
        return res;
    }

    function getStringHashCode(str) {
        var hash = 0;
        for (var i = 0; i < str.length; i++) {
            var code  = str.charCodeAt(i);
            hash  = (hash * 31 + code) | 0;
        }
        return hash;
    }

    return (obj) => {
        if (obj == null) {
            return 0;
        }
        switch (typeof obj) {
            case "object":
            case "function":
                return getObjectHashCode(obj);
            case "number":
                return numberHashCode(obj);
            case "boolean":
                return obj ? 1231 : 1237;
            default:
                return getStringHashCode(String(obj)); 
        }
    }
    })(),
    'kotlin.wasm.internal.isNullish' : (ref) => ref == null,
    'kotlin.wasm.internal.getJsTrue' : () => true,
    'kotlin.wasm.internal.getJsFalse' : () => false,
    'kotlin.wasm.internal.kotlinUIntToJsNumberUnsafe' : (x) => x >>> 0,
    'kotlin.wasm.internal.kotlinULongToJsBigIntUnsafe' : (x) => x & 0xFFFFFFFFFFFFFFFFn,
    'kotlin.wasm.internal.getCachedJsObject_$external_fun' : (p0, p1) => getCachedJsObject(p0, p1),
    'kotlin.wasm.internal.itoa32_$external_fun' : (p0) => String(p0),
    'kotlin.wasm.internal.itoa64_$external_fun' : (p0) => String(p0),
    'kotlin.wasm.internal.utoa64_$external_fun' : (p0) => String(p0),
    'kotlin.wasm.internal.utoa32_$external_fun' : (p0) => String(p0),
    'kotlin.js.stackPlaceHolder_js_code' : () => (''),
    'kotlin.js.message_$external_prop_getter' : (_this) => _this.message,
    'kotlin.js.name_$external_prop_setter' : (_this, v) => _this.name = v,
    'kotlin.js.kotlinException_$external_prop_getter' : (_this) => _this.kotlinException,
    'kotlin.js.kotlinException_$external_prop_setter' : (_this, v) => _this.kotlinException = v,
    'kotlin.js.JsError_$external_class_instanceof' : (x) => x instanceof Error,
    'kotlin.random.initialSeed' : () => ((Math.random() * Math.pow(2, 32)) | 0),
    'kotlin.wasm.internal.getJsClassName' : (jsKlass) => jsKlass.name,
    'kotlin.wasm.internal.getConstructor' : (obj) => obj.constructor,
    'android.graphics.canvas' : (w, h) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }),
    'android.graphics.save' : (c) => c.save(),
    'android.graphics.restore' : (c) => c.restore(),
    'android.graphics.wipe' : (c, w, h) => { c.resetTransform(); c.clearRect(0, 0, w, h); },
    'android.graphics.transform' : (c, a, b, d, e, x, y) => c.transform(a, b, d, e, x, y),
    'android.graphics.clipOut' : (c, x, y, w, h) => { c.beginPath(); c.rect(-1e6, -1e6, 2e6, 2e6); c.rect(x, y, w, h); c.clip('evenodd'); },
    'android.graphics.pen' : (c, r, g, b, a, wide, round, blur, shadow) => { c.fillStyle = c.strokeStyle = `rgba(${r},${g},${b},${a})`; c.lineWidth = wide; c.lineCap = round ? 'round' : 'butt'; c.shadowBlur = blur; c.shadowColor = `rgba(0,0,0,${shadow})`; },
    'android.graphics.fillRect' : (c, x, y, w, h) => c.fillRect(x, y, w, h),
    'android.graphics.strokeRect' : (c, x, y, w, h) => c.strokeRect(x, y, w, h),
    'android.graphics.dot' : (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
    'android.graphics.line' : (c, x, y, u, v) => { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); },
    'android.graphics.outline' : (d) => new Path2D(d),
    'android.graphics.fillPath' : (c, p, inverse) => { if (inverse) { const q = new Path2D(); q.rect(-1e6, -1e6, 2e6, 2e6); q.addPath(p); c.fill(q, 'evenodd'); } else c.fill(p); },
    'android.graphics.font' : (c, f) => { c.font = f; },
    'android.graphics.text' : (c, t, x) => c.fillText(t, x, 0),
    'android.graphics.advance' : (c, t) => c.measureText(t).width,
    'android.graphics.extent' : (c, t, side) => { const m = c.measureText(t); return [-m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent][side]; },
    'android.graphics.read' : (c, x, y, w, h, to) => new Uint8Array(wasmExports.memory.buffer, to, w * h * 4).set(c.getImageData(x, y, w, h).data),
    'de.silberkorn.engine.open' : (wasm) => { try { globalThis.schnell = new WebAssembly.Instance(new WebAssembly.Module(wasm), { env: { memory: wasmExports.memory } }).exports; return true; } catch { return false; } },
    'de.silberkorn.engine.mul' : (o, os, x, xs, w, n, d, m) => schnell.mul(o, os, x, xs, w, n, d, m),
    'de.silberkorn.engine.soft' : (s, n, f) => schnell.soft(s, n, f),
    'de.silberkorn.engine.conv' : (o, x, k, c, ws, rows, m) => schnell.conv(o, x, k, c, ws, rows, m),
    'de.silberkorn.app.__callJsClosure_((Float)->Unit)' : (f, p0) => f(p0),
    'de.silberkorn.app.__callJsClosure_((Int,Int,Int,Int,Js)->Unit)' : (f, p0, p1, p2, p3, p4) => f(p0, p1, p2, p3, p4),
    'de.silberkorn.app.__callJsClosure_((Double,Js)->Unit)' : (f, p0, p1) => f(p0, p1),
    'de.silberkorn.app.__callJsClosure_((Js)->Unit)' : (f, p0) => f(p0),
    'de.silberkorn.app.size' : (a) => a.length,
    'de.silberkorn.app.into' : (a, from, n, to) => new Uint8Array(wasmExports.memory.buffer, to, n).set(a.subarray(from, from + n)),
    'de.silberkorn.app.bytes' : (n) => new Uint8Array(n),
    'de.silberkorn.app.outof' : (a, at, n, from) => a.set(new Uint8Array(wasmExports.memory.buffer, from, n), at)
}

const StringConstantsProxy = new Proxy({}, {
  get(_, prop) { return prop; }
});

export { wasmTag as __TAG };

export const importObject = {
    js_code,
    intrinsics: {
        tag: wasmTag
    },
    "'": StringConstantsProxy,
    'wasm:js-string': d2FzbTpqcy1zdHJpbmc,
};
    