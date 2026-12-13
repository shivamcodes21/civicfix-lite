import React, { useEffect, useRef } from "react";
import L from "leaflet";
import type { Complaint } from "../types";

export function getStatusMarkerColor(status: string): string {
  if (status === "Pending") return "#EF4444"; // Red
  if (status === "In Progress") return "#F59E0B"; // Orange
  if (status === "Resolved") return "#16A36A"; // Green
  if (status === "Rejected") return "#64748B"; // Grey
  return "#3985D6";
}

function createPinIcon(color: string, pulse = false) {
  const html = `
    <div style="position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
      ${
        pulse
          ? `<span style="position:absolute;width:28px;height:28px;border-radius:9999px;background:${color};opacity:0.28;"></span>`
          : ""
      }
      <span style="width:16px;height:16px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></span>
    </div>
  `;
  return L.divIcon({
    html,
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

interface LocationPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

export const LocationPickerMap: React.FC<LocationPickerProps> = ({
  latitude,
  longitude,
  onChange,
  heightClass = "h-60",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([latitude, longitude], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([latitude, longitude], {
      draggable: true,
      icon: createPinIcon("#3985D6", true),
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on("click", (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      marker.setLatLng([lat, lng]);
      onChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([latitude, longitude]);
      mapRef.current.panTo([latitude, longitude], { animate: true });
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700`}
    />
  );
};

interface CityComplaintsMapProps {
  complaints: Complaint[];
  onSelectComplaint?: (id: number) => void;
  heightClass?: string;
}

export const CityComplaintsMap: React.FC<CityComplaintsMapProps> = ({
  complaints,
  onSelectComplaint,
  heightClass = "h-[520px]",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView([18.5204, 73.8567], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    complaints.forEach((item) => {
      const color = getStatusMarkerColor(item.status);
      const marker = L.marker([item.latitude, item.longitude], {
        icon: createPinIcon(color, item.status === "Pending"),
      });

      const popupContainer = document.createElement("div");
      popupContainer.style.minWidth = "220px";
      popupContainer.innerHTML = `
        <div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.45;color:#0F1E36;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <strong style="color:#3985D6;">${item.complaint_number}</strong>
            <span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${color}22;color:${color};">${item.status}</span>
          </div>
          <div style="font-weight:600;margin-bottom:4px;">${item.title}</div>
          <div><b>Category:</b> ${item.category}</div>
          <div><b>Location:</b> ${item.location_name}</div>
          ${
            onSelectComplaint
              ? `<button data-cid="${item.id}" style="margin-top:8px;width:100%;padding:6px 8px;border-radius:8px;background:#3985D6;color:#fff;font-weight:600;border:none;cursor:pointer;">View Complaint Details</button>`
              : ""
          }
        </div>
      `;

      if (onSelectComplaint) {
        const btn = popupContainer.querySelector("button[data-cid]");
        if (btn) {
          btn.addEventListener("click", () => onSelectComplaint(item.id));
        }
      }

      marker.bindPopup(popupContainer);
      marker.addTo(group);
    });
  }, [complaints, onSelectComplaint]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700`}
    />
  );
};
