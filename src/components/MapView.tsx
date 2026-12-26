import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLng } from '../game/types';
import { FOG_CLEAR_M } from '../game/geo';
import { symbolSvg } from './art';

export type Marker = LatLng & { id: string; name: string; solved: boolean; order: number };
type Props = { centre: LatLng; zoom?: number; clear: LatLng[]; markers: Marker[]; me?: LatLng | null; onTap?: (p: LatLng) => void; onMarker?: (id: string) => void; fitAll?: LatLng[]; display?: boolean };

const FEATHER = 1.18; // the soft edge sits outside the 120 m, so everything within it is fully clear

function drawFog(map: L.Map, canvas: HTMLCanvasElement, clear: LatLng[]) {
  const size = map.getSize();
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== size.x * dpr || canvas.height !== size.y * dpr) {
    canvas.width = size.x * dpr; canvas.height = size.y * dpr; canvas.style.width = `${size.x}px`; canvas.style.height = `${size.y}px`;
  }
  L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
  const c = canvas.getContext('2d'); if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, size.x, size.y);
  c.fillStyle = 'rgba(201,178,132,.96)'; c.fillRect(0, 0, size.x, size.y);
  // Slow blotches fixed to the ground, like an old photograph.
  const o = map.getPixelOrigin().subtract(map.containerPointToLayerPoint([0, 0]).multiplyBy(-1));
  const cell = 150;
  for (let gx = Math.floor(o.x / cell) - 1; gx * cell < o.x + size.x + cell; gx++) for (let gy = Math.floor(o.y / cell) - 1; gy * cell < o.y + size.y + cell; gy++) {
    const n = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
    const x = (gx + n) * cell - o.x, y = (gy + ((n * 7) % 1)) * cell - o.y, r = cell * (0.7 + n * 0.7);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const tone = n > 0.5 ? '246,232,200' : '128,98,52';
    g.addColorStop(0, `rgba(${tone},.2)`); g.addColorStop(1, `rgba(${tone},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'destination-out';
  const perPx = (40075016.686 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / 2 ** (map.getZoom() + 8);
  const r = (FOG_CLEAR_M / perPx) * FEATHER;
  for (const p of clear) {
    const { x, y } = map.latLngToContainerPoint(p);
    if (x < -r || y < -r || x > size.x + r || y > size.y + r) continue;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#000'); g.addColorStop(1 / FEATHER, '#000'); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}

export function MapView({ centre, zoom = 16, clear, markers, me, onTap, onMarker, fitAll, display = false }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const dot = useRef<L.Marker | null>(null);
  const latest = useRef({ clear, onTap, onMarker }); latest.current = { clear, onTap, onMarker };
  const redraw = useRef(() => {});

  useEffect(() => {
    // Zoom animation is off so the fog and the streets always move as one.
    const m = L.map(el.current!, { zoomControl: false, ...(display ? { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false } : {}), zoomAnimation: false, fadeAnimation: false, minZoom: 13, maxZoom: 19, maxBounds: [[51.545, -0.085], [51.615, 0.03]] })
      .setView(centre, zoom);
    if (fitAll?.length) m.fitBounds(L.latLngBounds(fitAll.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
    if (!display) L.control.zoom({ position: 'topright' }).addTo(m);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    const pane = m.createPane('fog'); pane.classList.add('fog-pane');
    const canvas = document.createElement('canvas'); pane.appendChild(canvas);
    redraw.current = () => drawFog(m, canvas, latest.current.clear);
    m.on('move zoom viewreset resize moveend zoomend', () => redraw.current());
    m.on('click', (e) => latest.current.onTap?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const ro = new ResizeObserver(() => { m.invalidateSize(); redraw.current(); }); ro.observe(el.current!);
    redraw.current();
    return () => { ro.disconnect(); m.remove(); map.current = null; dot.current = null; };
    // The map is built once; later changes arrive through the effects below.
  }, []);

  useEffect(() => { redraw.current(); }, [clear]);
  const markerKey = markers.map((m) => m.id + m.solved).join();
  useEffect(() => {
    const g = layer.current; if (!g) return;
    g.clearLayers();
    for (const m of markers) {
      L.marker(m, { title: m.name, alt: m.name, keyboard: true, bubblingMouseEvents: false, interactive: !display,
        icon: L.divIcon({ className: `pin ${m.solved ? 'pin-solved' : ''}`, iconSize: display ? [30, 30] : [48, 48], html: m.solved ? symbolSvg(m.order, display ? 18 : 28) : '?' }) })
        .on('click', () => latest.current.onMarker?.(m.id)).addTo(g);
    }
  }, [markerKey]);
  useEffect(() => {
    const m = map.current; if (!m || !me) return;
    if (!dot.current) dot.current = L.marker(me, { interactive: false, keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'me', iconSize: [24, 24] }) }).addTo(m);
    else dot.current.setLatLng(me);
    if (!m.getBounds().pad(-0.2).contains(me)) m.panTo(me, { animate: false });
  }, [me?.lat, me?.lng]);

  return <div ref={el} className="h-full w-full" />;
}
