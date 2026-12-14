"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap } from "leaflet";
import { BAND_COLORS, rankBand } from "@/lib/grid";
import type { TopEntry } from "@/lib/types";

export interface MapPoint {
  idx: number;
  lat: number;
  lng: number;
  rank: number | null;
  top: TopEntry[];
  status: string;
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Leaflet üzerinde sıra noktaları. Karo: MapTiler anahtarı varsa MapTiler, yoksa OSM (yalnızca geliştirme). */
export function GridMap({
  points,
  center,
  title,
  height = 440,
}: {
  points: MapPoint[];
  center: { lat: number; lng: number };
  title: string;
  height?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      if (!mapRef.current) {
        mapRef.current = L.map(el.current, { scrollWheelZoom: false, attributionControl: true });
        const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
        if (key) {
          L.tileLayer(`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${key}`, {
            attribution: '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> &copy; OpenStreetMap',
            maxZoom: 19,
          }).addTo(mapRef.current);
        } else {
          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
          }).addTo(mapRef.current);
        }
      }
      const map = mapRef.current;
      map.eachLayer((layer) => {
        if ((layer as unknown as { options?: { pane?: string } }).options?.pane === "markerPane") map.removeLayer(layer);
      });
      const bounds = L.latLngBounds([]);
      for (const p of points) {
        const done = p.status === "done";
        const color = done ? BAND_COLORS[rankBand(p.rank)] : "#9aa5b1";
        const label = !done ? "…" : p.rank === null || p.rank > 20 ? "20+" : String(p.rank);
        const icon = L.divIcon({
          className: "",
          html: `<div class="rank-pin" style="width:30px;height:30px;background:${color}">${label}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });
        const top = p.top
          .slice(0, 3)
          .map((t, i) => `<li>${i + 1}. ${esc(t.title)}${t.rating ? ` <small>★${t.rating}</small>` : ""}</li>`)
          .join("");
        L.marker([p.lat, p.lng], { icon })
          .bindPopup(`<b>${label === "20+" ? "20+" : `#${label}`}</b><ol style="margin:6px 0 0;padding-left:0;list-style:none">${top}</ol>`)
          .addTo(map);
        bounds.extend([p.lat, p.lng]);
      }
      const home = L.divIcon({
        className: "",
        html: `<div title="${esc(title)}" style="width:14px;height:14px;border-radius:50%;background:#0B1B2B;border:3px solid #fff;box-shadow:0 0 0 2px #0B1B2B"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([center.lat, center.lng], { icon: home, zIndexOffset: 1000 }).bindPopup(esc(title)).addTo(map);
      if (bounds.isValid()) map.fitBounds(bounds.pad(0.12));
      else map.setView([center.lat, center.lng], 14);
    })();
    return () => {
      cancelled = true;
    };
  }, [points, center.lat, center.lng, title]);

  useEffect(
    () => () => {
      mapRef.current?.remove();
      mapRef.current = null;
    },
    [],
  );

  return <div ref={el} style={{ height }} className="w-full overflow-hidden rounded-2xl border border-line bg-canvas" />;
}
