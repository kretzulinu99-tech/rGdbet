/* Rgdbet — „Distribuție sporturi” 3D (React Three Fiber).
   Bundle IIFE încărcat leneș din script.js. API: window.rgSport3D.{supported, render(el, items, opts), destroy(el)}.
   items: [{ label, value (P/L), color }]. Randare „la cerere” (frameloop=demand): zero cost când nimic nu se mișcă. */
import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const TAU = Math.PI * 2, R_OUT = 1.55, R_IN = 0.95, GAP = 0.045;

function segGeometry(a0, a1, depth) {
  const s = new THREE.Shape();
  s.absarc(0, 0, R_OUT, a0, a1, false);
  s.absarc(0, 0, R_IN, a1, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.035, bevelSegments: 2, curveSegments: Math.max(6, Math.ceil((a1 - a0) * 10)) });
  return g;
}

function Segment({ a0, a1, color, neg, grow, idx }) {
  const mesh = useRef();
  const depth = neg ? 0.14 : 0.36;
  const geo = useMemo(() => segGeometry(a0, a1, depth), [a0, a1, depth]);
  useLayoutEffect(() => () => geo.dispose(), [geo]);
  const mid = (a0 + a1) / 2;
  useFrame(() => {
    if (!mesh.current) return;
    const k = Math.min(1, Math.max(0, grow.current * 1.4 - idx * 0.12));
    const e = 1 - Math.pow(1 - k, 3);
    mesh.current.scale.z = Math.max(0.001, e);
    mesh.current.position.set(Math.cos(mid) * 0.05 * e, Math.sin(mid) * 0.05 * e, 0);
  });
  return (
    <mesh ref={mesh} geometry={geo}>
      <meshStandardMaterial color={color} metalness={0.35} roughness={0.32} emissive={neg ? '#ff3b5c' : color} emissiveIntensity={neg ? 0.22 : 0.14} />
    </mesh>
  );
}

function Ring({ items, reduced, ptr }) {
  const group = useRef(), grow = useRef(reduced ? 1 : 0);
  const { invalidate } = useThree();
  const segs = useMemo(() => {
    const tot = items.reduce((a, i) => a + Math.abs(i.value), 0);
    const n = items.length;
    let a = Math.PI / 2;
    return items.map((it, i) => {
      const share = tot > 0 ? Math.abs(it.value) / tot : 1 / n;
      const span = Math.max(0.12, share * TAU);
      const a0 = a + GAP, a1 = a + span - GAP;
      a += span;
      return { a0, a1: Math.max(a1, a0 + 0.05), color: it.color, neg: it.value < 0, empty: tot === 0 };
    });
  }, [items]);
  useLayoutEffect(() => { invalidate(); }, [items, invalidate]);
  useFrame((_, dt) => {
    const g = group.current; if (!g) return;
    let busy = false;
    if (grow.current < 1) { grow.current = Math.min(1, grow.current + dt / 0.9); busy = true; }
    const tx = -1.0 + (reduced ? 0 : -ptr.current.y * 0.35), tz = reduced ? 0 : ptr.current.x * 0.5;
    const k = 1 - Math.pow(0.001, dt);
    g.rotation.x += (tx - g.rotation.x) * k;
    g.rotation.z += (tz - g.rotation.z) * k;
    if (Math.abs(tx - g.rotation.x) > 0.001 || Math.abs(tz - g.rotation.z) > 0.001) busy = true;
    if (busy) invalidate();
  });
  return (
    <group ref={group} rotation={[-1.0, 0, 0]}>
      {segs.map((s, i) => <Segment key={i} idx={i} grow={grow} a0={s.a0} a1={s.a1} color={s.empty ? '#33424a' : s.color} neg={s.neg} />)}
    </group>
  );
}

function Scene({ items, reduced }) {
  const ptr = useRef({ x: 0, y: 0 });
  const wrap = useRef();
  const move = (e) => {
    const r = wrap.current.getBoundingClientRect();
    ptr.current.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ptr.current.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    inv.current && inv.current();
  };
  const reset = () => { ptr.current.x = 0; ptr.current.y = 0; inv.current && inv.current(); };
  const inv = useRef(null);
  return (
    <div ref={wrap} onPointerMove={reduced ? undefined : move} onPointerLeave={reset} onPointerUp={reset} onPointerCancel={reset}
      style={{ width: '100%', height: '100%', touchAction: 'pan-y' }}>
      <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ position: [0, 0.4, 5.2], fov: 38 }} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        onCreated={({ invalidate }) => { inv.current = invalidate; }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <pointLight position={[-4, 1, 3]} intensity={18} color="#36e6f2" />
        <pointLight position={[4, -2, 2]} intensity={10} color="#2dffa6" />
        <Ring items={items} reduced={reduced} ptr={ptr} />
      </Canvas>
    </div>
  );
}

function Legend({ items, cur }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 14px', marginTop: 4, fontFamily: 'Rajdhani,sans-serif', fontSize: 12, color: '#fff' }}>
      {items.map((it, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <i style={{ width: 9, height: 9, borderRadius: 3, background: it.color, display: 'inline-block' }} />
          {it.label} <b style={{ color: it.value < 0 ? '#ff5c7a' : '#cfe', fontWeight: 600 }}>{it.value.toFixed(2)} {cur}</b>
        </span>
      ))}
    </div>
  );
}

const roots = new WeakMap(), live = new Set();
const reducedNow = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

window.rgSport3D = {
  supported() {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  },
  render(el, items, opts) {
    /* curăță rădăcinile rămase fără gazdă în DOM (pagina Acasă reconstruită): eliberează WebGL și React */
    live.forEach((h) => { if (!h.isConnected) { const x = roots.get(h); if (x) { try { x.root.unmount(); } catch (e) {} roots.delete(h); } live.delete(h); } });
    live.add(el);
    let r = roots.get(el);
    if (!r) { const mount = document.createElement('div'); mount.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column'; el.appendChild(mount); r = { mount, root: createRoot(mount) }; roots.set(el, r); }
    const cur = (opts && opts.cur) || '';
    r.root.render(<>
      <div style={{ flex: 1, minHeight: 0 }} role="img" aria-label={items.map(i => i.label + ' ' + i.value.toFixed(2)).join(', ')}><Scene items={items} reduced={reducedNow()} /></div>
      <Legend items={items} cur={cur} />
    </>);
  },
  destroy(el) { const r = roots.get(el); live.delete(el); if (!r) return; r.root.unmount(); r.mount.remove(); roots.delete(el); }
};
