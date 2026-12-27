import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLng } from '../game/types';
import { ARRIVE_M } from '../game/geo';
import { symbolSvg } from './art';

export type Marker = LatLng & { id: string; name: string; solved: boolean; near?: boolean; order: number };
type Props = { centre: LatLng; zoom?: number; markers: Marker[]; me?: LatLng | null; /** Draw the reach around the family: false while the position is too vague to count. */ reach?: boolean; onTap?: (p: LatLng) => void; onMarker?: (id: string) => void; fitAll?: LatLng[]; display?: boolean };

/** Smaller pins when zoomed out, so all of Walthamstow stays readable. */
const pinSize = (zoom: number) => (zoom >= 17 ? 48 : zoom === 16 ? 42 : zoom === 15 ? 32 : 24);

export function MapView({ centre, zoom = 16, markers, me, reach = false, onTap, onMarker, fitAll, display = false }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const dot = useRef<L.Marker | null>(null);
  const ring = useRef<L.Circle | null>(null);
  const [level, setLevel] = useState(zoom);
  const latest = useRef({ onTap, onMarker }); latest.current = { onTap, onMarker };

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, ...(display ? { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false } : {}), minZoom: 13, maxZoom: 19, maxBounds: [[51.545, -0.085], [51.615, 0.03]] })
      .setView(centre, zoom);
    if (fitAll?.length) m.fitBounds(L.latLngBounds(fitAll.map((p) => [p.lat, p.lng])), { padding: [30, 30] });
    if (!display) L.control.zoom({ position: 'topright' }).addTo(m);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
    setLevel(m.getZoom());
    m.on('zoomend', () => setLevel(m.getZoom()));
    m.on('click', (e) => latest.current.onTap?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const ro = new ResizeObserver(() => { m.invalidateSize(); }); ro.observe(el.current!);
    return () => { ro.disconnect(); m.remove(); map.current = null; dot.current = null; ring.current = null; };
    // The map is built once; later changes arrive through the effects below.
  }, []);

  const size = display ? 28 : pinSize(level);
  const markerKey = `${size}:${markers.map((m) => m.id + (m.solved ? 's' : m.near ? 'n' : '')).join()}`;
  useEffect(() => {
    const g = layer.current; if (!g) return;
    g.clearLayers();
    for (const m of markers) {
      L.marker(m, { title: m.name, alt: m.name, keyboard: true, bubblingMouseEvents: false, interactive: !display, zIndexOffset: m.near ? 500 : m.solved ? -500 : 0,
        icon: L.divIcon({ className: `pin ${m.solved ? 'pin-solved' : m.near ? 'pin-near' : ''}`, iconSize: [size, size], html: m.solved ? symbolSvg(m.order, Math.round(size * 0.58)) : `<span style="font-size:${Math.round(size * 0.5)}px">?</span>` }) })
        .on('click', () => {
          // Slide the spot up out of the way of the card that opens below it.
          const v = map.current!, y = v.latLngToContainerPoint(m).y, top = v.getSize().y * 0.3;
          if (y > top) v.panBy([0, y - top], { animate: false });
          latest.current.onMarker?.(m.id);
        }).addTo(g);
    }
  }, [markerKey]);
  useEffect(() => {
    const m = map.current; if (!m || !me) return;
    if (!dot.current) dot.current = L.marker(me, { interactive: false, keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'me', iconSize: [24, 24] }) }).addTo(m);
    else dot.current.setLatLng(me);
    if (!reach) { ring.current?.remove(); ring.current = null; }
    else if (!ring.current) ring.current = L.circle(me, { radius: ARRIVE_M, interactive: false, color: '#007a52', weight: 3, dashArray: '6 6', fillColor: '#007a52', fillOpacity: 0.14 }).addTo(m);
    else ring.current.setLatLng(me);
    if (!m.getBounds().pad(-0.2).contains(me)) m.panTo(me, { animate: false });
  }, [me?.lat, me?.lng, reach]);

  return <div ref={el} className="h-full w-full" />;
}
