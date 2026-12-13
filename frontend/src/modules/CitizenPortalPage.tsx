import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Eye,
  LocateFixed,
  MapPin,
  RefreshCw,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api, resolveMediaUrl } from "../services/api";
import { useNotifications } from "../context/NotificationContext";
import { CATEGORIES, type Complaint, type ComplaintCategory } from "../types";
import { LocationPickerMap } from "../components/LeafletMapPicker";
import { StatusBadge } from "../components/StatusBadges";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

const PUNE_LOCALITIES: Array<{ name: string; lat: number; lng: number }> = [
  { name: "Kothrud", lat: 18.5074, lng: 73.8077 },
  { name: "Shivajinagar", lat: 18.5314, lng: 73.8446 },
  { name: "Deccan Gymkhana", lat: 18.5226, lng: 73.8412 },
  { name: "Baner", lat: 18.559, lng: 73.7868 },
  { name: "Wakad", lat: 18.5987, lng: 73.7618 },
  { name: "Viman Nagar", lat: 18.5679, lng: 73.9143 },
  { name: "Hadapsar", lat: 18.5018, lng: 73.926 },
  { name: "Swargate", lat: 18.5018, lng: 73.8636 },
  { name: "Aundh", lat: 18.5602, lng: 73.8037 },
];

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const CitizenPortalPage: React.FC = () => {
  const { refreshNotifications } = useNotifications();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Complaint form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ComplaintCategory>("Road/Pothole");
  const [locationName, setLocationName] = useState("Karve Road, Kothrud, Pune");
  const [latitude, setLatitude] = useState(18.5074);
  const [longitude, setLongitude] = useState(73.8077);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // Camera capture modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);

  const loadMyComplaints = useCallback(async () => {
    try {
      const res = await api.get<{ items: Complaint[] }>("/complaints/my");
      setComplaints(res.data.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyComplaints();
  }, [loadMyComplaints]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handlePhotoFile = (file: File | null) => {
    setError("");
    if (!file) {
      setPhoto(null);
      setPhotoPreview(null);
      return;
    }
    if (file.type && !ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setError("Invalid photo type. Please choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Photo size exceeds the 5 MB limit.");
      return;
    }
    setPhoto(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const openCamera = async () => {
    setError("");
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        streamRef.current = stream;
        setCameraOpen(true);
        window.setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        }, 50);
        return;
      } catch {
        // Fallback to native file camera capture input
      }
    }
    cameraInputRef.current?.click();
  };

  const captureFromVideo = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const captured = new File([blob], `camera-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });
          handlePhotoFile(captured);
        }
        stopCamera();
      },
      "image/jpeg",
      0.9
    );
  };

  const handleUseCurrentLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser. Click the map to choose a location.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setLocationName(`Current GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError("Location permission denied. You can click anywhere on the Pune map to pin your issue.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleLocalitySelect = (name: string) => {
    const found = PUNE_LOCALITIES.find((l) => l.name === name);
    if (found) {
      setLatitude(found.lat);
      setLongitude(found.lng);
      setLocationName(`${found.name}, Pune, Maharashtra`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmittedComplaint(null);

    if (title.trim().length < 4) {
      setError("Complaint title must be at least 4 characters.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Description must be at least 10 characters.");
      return;
    }
    if (!category) {
      setError("Please select a complaint category.");
      return;
    }
    if (locationName.trim().length < 3) {
      setError("Please enter a valid location or landmark.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("location_name", locationName.trim());
      formData.append("latitude", String(latitude));
      formData.append("longitude", String(longitude));
      if (photo) {
        formData.append("photo", photo);
      }

      const res = await api.post<{ complaint: Complaint }>("/complaints", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSubmittedComplaint(res.data.complaint);
      setTitle("");
      setDescription("");
      removePhoto();
      await loadMyComplaints();
      await refreshNotifications();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = complaints.filter((c) => c.status === "Pending").length;
  const inProgressCount = complaints.filter((c) => c.status === "In Progress").length;
  const resolvedCount = complaints.filter((c) => c.status === "Resolved").length;

  return (
    <div className="space-y-6">
      {/* Citizen Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "My Complaints", value: complaints.length, color: "text-[#3985D6]" },
          { label: "Pending", value: pendingCount, color: "text-red-500" },
          { label: "In Progress", value: inProgressCount, color: "text-amber-500" },
          { label: "Resolved", value: resolvedCount, color: "text-emerald-600" },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{card.label}</div>
            <div className={`text-2xl font-extrabold mt-1 ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Submit Complaint Form */}
        <div className="xl:col-span-6 p-6 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#0F1E36] dark:text-white">
              Submit a New Complaint
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Attach a photograph and select the exact Pune location on the interactive map.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {submittedComplaint && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Complaint Submitted! ID: {submittedComplaint.complaint_number}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Status initialized to <b>{submittedComplaint.status}</b>. You can track progress in
                My Complaints below.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="complaint-title" className="block text-xs font-semibold mb-1">
                Complaint Title *
              </label>
              <input
                id="complaint-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole near Kothrud bus stand"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="complaint-category" className="block text-xs font-semibold mb-1">
                  Category *
                </label>
                <select
                  id="complaint-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                  className="w-full px-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Quick Pune Locality</label>
                <select
                  defaultValue="Kothrud"
                  onChange={(e) => handleLocalitySelect(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
                >
                  {PUNE_LOCALITIES.map((loc) => (
                    <option key={loc.name} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="complaint-desc" className="block text-xs font-semibold mb-1">
                Description *
              </label>
              <textarea
                id="complaint-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the civic issue, severity, and landmark..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="complaint-location" className="block text-xs font-semibold">
                  Location / Address *
                </label>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#3985D6] dark:text-[#79B8FF] hover:underline"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  {locating ? "Locating..." : "Use Current Location"}
                </button>
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="complaint-location"
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Street, landmark, Pune"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
                />
              </div>
            </div>

            {/* Interactive Map Location Picker */}
            <div>
              <div className="flex flex-wrap items-center justify-between text-xs font-semibold mb-1.5 gap-2">
                <span>Click Map or Drag Marker to Pin Exact Location</span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Lat: {latitude.toFixed(5)} | Lng: {longitude.toFixed(5)}
                </span>
              </div>
              <LocationPickerMap
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                heightClass="h-48"
              />
            </div>

            {/* Photo Upload & Camera Capture */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                Complaint Photograph (PNG/JPG/WEBP, max 5 MB)
              </label>

              <input
                ref={fileInputRef}
                data-testid="photo-file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handlePhotoFile(e.target.files?.[0] || null)}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handlePhotoFile(e.target.files?.[0] || null)}
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] hover:border-[#3985D6] text-xs font-semibold"
                >
                  <Upload className="w-3.5 h-3.5 text-[#3985D6]" />
                  {photo ? "Replace Photo" : "Upload Photo"}
                </button>

                <button
                  type="button"
                  onClick={openCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] hover:border-[#3985D6] text-xs font-semibold"
                >
                  <Camera className="w-3.5 h-3.5 text-[#3985D6]" />
                  Take Photo (Camera)
                </button>

                {photoPreview && (
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Photo
                  </button>
                )}
              </div>

              {cameraOpen && (
                <div className="p-3 rounded-xl border border-[#3985D6] bg-slate-900 space-y-2">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-48 object-cover rounded-lg"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                    <button
                      type="button"
                      onClick={captureFromVideo}
                      className="px-3 py-1.5 rounded-lg bg-[#3985D6] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Capture Photo
                    </button>
                  </div>
                </div>
              )}

              {photoPreview && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                  <img
                    src={photoPreview}
                    alt="Complaint preview"
                    className="w-full h-36 object-cover"
                  />
                  <div className="px-3 py-1.5 bg-slate-50 dark:bg-[#0B1220] text-[11px] text-slate-600 dark:text-slate-300 flex justify-between">
                    <span className="truncate">{photo?.name}</span>
                    {photo && <span>{(photo.size / 1024).toFixed(0)} KB</span>}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#3985D6] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-[#3985D6]/25 transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting Complaint..." : "Submit Complaint"}
            </button>
          </form>
        </div>

        {/* My Complaints List */}
        <div className="xl:col-span-6 p-6 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F1E36] dark:text-white">
                My Complaints ({complaints.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personal complaint history with live administrative status updates
              </p>
            </div>
            <button
              onClick={loadMyComplaints}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading your complaints...</p>
          ) : complaints.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">
              No complaints submitted yet. Use the form on the left to report an issue.
            </p>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[760px] pr-1">
              {complaints.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/70 hover:border-[#3985D6] bg-slate-50/70 dark:bg-[#0B1220]/50 transition flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {c.photo_path && (
                      <img
                        src={resolveMediaUrl(c.photo_path)}
                        alt={c.title}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#3985D6] dark:text-[#79B8FF]">
                          {c.complaint_number}
                        </span>
                        <StatusBadge status={c.status} />
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {c.category}
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-[#0F1E36] dark:text-white truncate">
                        {c.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {c.location_name} • {new Date(c.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedId(c.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ComplaintDetailModal
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={loadMyComplaints}
      />
    </div>
  );
};
