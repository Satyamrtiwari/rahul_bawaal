import { type ChangeEvent, type FormEvent, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Send,
  Tag,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import { TRANSLATIONS, type Language } from "../i18n/translations";
import type {
  BilingualOption,
  ComplaintPublicCreatedResponse,
} from "../types/portal";
import { CameraCaptureModal } from "./CameraCaptureModal";

interface ComplaintFormProps {
  lang: Language;
  wards: BilingualOption[];
  categories: BilingualOption[];
  maxUploadSizeMb: number;
  onSuccess: (receipt: ComplaintPublicCreatedResponse) => void;
  onError: (message: string) => void;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ComplaintForm({
  lang,
  wards,
  categories,
  maxUploadSizeMb,
  onSuccess,
  onError,
}: ComplaintFormProps) {
  const t = TRANSLATIONS[lang];

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [wardCode, setWardCode] = useState("");
  const [exactAddress, setExactAddress] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);

  const applySelectedPhoto = (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError(t.errPhotoType);
      onError(t.errPhotoType);
      return;
    }

    if (file.size > maxUploadSizeMb * 1024 * 1024) {
      const msg = t.errPhotoSize.replace("{max}", String(maxUploadSizeMb));
      setFormError(msg);
      onError(msg);
      return;
    }

    setFormError(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    applySelectedPhoto(file);
  };

  const handleTakePhotoClick = () => {
    const isTouchMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) &&
      !navigator.mediaDevices?.getUserMedia;
    if (isTouchMobile) {
      mobileCameraInputRef.current?.click();
    } else {
      setShowCamera(true);
    }
  };

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    if (galleryInputRef.current) galleryInputRef.current.value = "";
    if (mobileCameraInputRef.current) mobileCameraInputRef.current.value = "";
  };

  const validate = (): string | null => {
    if (fullName.trim().length < 2) return t.errName;

    const cleanDigits = mobileNumber.replace(/\D/g, "");
    const tenDigits =
      cleanDigits.length === 12 && cleanDigits.startsWith("91")
        ? cleanDigits.slice(2)
        : cleanDigits.length === 11 && cleanDigits.startsWith("0")
          ? cleanDigits.slice(1)
          : cleanDigits;
    if (!/^[6-9]\d{9}$/.test(tenDigits)) return t.errMobile;

    if (!wardCode) return t.errWard;
    if (exactAddress.trim().length < 5) return t.errAddress;
    if (!categoryCode) return t.errCategory;
    if (description.trim().length < 10) return t.errDesc;
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("full_name", fullName.trim());
      formData.append("mobile_number", mobileNumber.trim());
      formData.append("ward_code", wardCode);
      formData.append("exact_address", exactAddress.trim());
      formData.append("category_code", categoryCode);
      formData.append("description", description.trim());
      if (photo) {
        formData.append("photo", photo);
      }

      const receipt = await api.submitComplaint(formData);
      clearPhoto();
      setFullName("");
      setMobileNumber("");
      setWardCode("");
      setExactAddress("");
      setCategoryCode("");
      setDescription("");
      onSuccess(receipt);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t.errSubmitFallback;
      setFormError(msg);
      onError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="card-shadow rounded-2xl border border-orange-100 bg-white p-5 sm:p-7"
        noValidate
      >
        <div className="mb-5 border-b border-orange-100 pb-3.5">
          <h2 className="text-lg font-extrabold text-[#1E293B]">{t.formTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {t.formSubtitle}
          </p>
        </div>

        {formError && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Full Name */}
          <div>
            <label
              htmlFor="full_name"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]"
            >
              <User className="h-4 w-4 shrink-0 text-[#FF6F00]" />
              <span>{t.fullNameLabel}</span>
              <span className="text-red-500">*</span>
            </label>
            <input
              id="full_name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.fullNamePlaceholder}
              maxLength={120}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-[#1E293B] outline-none transition placeholder:text-slate-400 focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
              required
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label
              htmlFor="mobile_number"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]"
            >
              <Phone className="h-4 w-4 shrink-0 text-[#FF6F00]" />
              <span>{t.mobileLabel}</span>
              <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-slate-400">
                +91
              </span>
              <input
                id="mobile_number"
                type="tel"
                inputMode="numeric"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder={t.mobilePlaceholder}
                maxLength={15}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pr-3.5 pl-12 text-sm text-[#1E293B] outline-none transition placeholder:text-slate-400 focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
                required
              />
            </div>
          </div>

          {/* Ward & Category Grid - perfectly aligned single-line labels */}
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div className="flex flex-col">
              <label
                htmlFor="ward_code"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-[#1E293B]"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#FF6F00]" />
                <span>{t.wardLabel}</span>
                <span className="text-red-500">*</span>
              </label>
              <select
                id="ward_code"
                value={wardCode}
                onChange={(e) => setWardCode(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-[#1E293B] outline-none transition focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
                required
              >
                <option value="">{t.wardPlaceholder}</option>
                {wards.map((ward) => (
                  <option key={ward.code} value={ward.code}>
                    {lang === "mr" ? ward.label_mr : ward.label_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label
                htmlFor="category_code"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-[#1E293B]"
              >
                <Tag className="h-4 w-4 shrink-0 text-[#FF6F00]" />
                <span>{t.categoryLabel}</span>
                <span className="text-red-500">*</span>
              </label>
              <select
                id="category_code"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-[#1E293B] outline-none transition focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
                required
              >
                <option value="">{t.categoryPlaceholder}</option>
                {categories.map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {lang === "mr" ? cat.label_mr : cat.label_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Exact Address / Landmark (right below Ward / Area & above Description) */}
          <div>
            <label
              htmlFor="exact_address"
              className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#1E293B]"
            >
              <span className="flex items-center gap-1.5">
                <Navigation className="h-4 w-4 shrink-0 text-[#FF6F00]" />
                <span>{t.exactAddressLabel}</span>
                <span className="text-red-500">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">
                {exactAddress.length}/300
              </span>
            </label>
            <input
              id="exact_address"
              type="text"
              value={exactAddress}
              onChange={(e) => setExactAddress(e.target.value)}
              placeholder={t.exactAddressPlaceholder}
              maxLength={300}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-[#1E293B] outline-none transition placeholder:text-slate-400 focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#1E293B]"
            >
              <span className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 shrink-0 text-[#FF6F00]" />
                <span>{t.descriptionLabel}</span>
                <span className="text-red-500">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">
                {description.length}/2000
              </span>
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder={t.descriptionPlaceholder}
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-[#1E293B] outline-none transition placeholder:text-slate-400 focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
              required
            />
          </div>

          {/* Photo Upload: Camera + Gallery */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1E293B]">
                <Camera className="h-4 w-4 shrink-0 text-[#FF6F00]" />
                <span>{t.photoLabel}</span>
                <span className="text-xs font-normal text-slate-400">
                  {t.optional}
                </span>
              </span>
              <span className="text-[11px] text-slate-400">
                {t.photoHint.replace("{max}", String(maxUploadSizeMb))}
              </span>
            </div>

            {/* Hidden inputs for gallery and native mobile camera fallback */}
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={mobileCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {photoPreview ? (
              <div className="overflow-hidden rounded-xl border border-orange-200 bg-orange-50/40 p-2">
                <img
                  src={photoPreview}
                  alt="Complaint preview"
                  className="h-48 w-full rounded-lg object-cover"
                />
                <div className="mt-2 flex items-center justify-between gap-2 px-1">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#138808]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{photo?.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t.removePhoto}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleTakePhotoClick}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#FF6F00]/40 bg-[#FFF3E0]/70 px-3 text-sm font-bold text-[#E65100] transition hover:border-[#FF6F00] hover:bg-[#FFF3E0]"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  <span>{t.takePhotoBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/30 px-3 text-sm font-semibold text-[#E65100] transition hover:border-[#FF6F00] hover:bg-orange-50"
                >
                  <Upload className="h-4 w-4 shrink-0" />
                  <span>{t.uploadPhotoBtn}</span>
                </button>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="saffron-gradient flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-bold text-white shadow-md shadow-orange-500/25 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{t.submittingBtn}</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>{t.submitBtn}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {showCamera && (
        <CameraCaptureModal
          lang={lang}
          onCapture={(file) => {
            setShowCamera(false);
            applySelectedPhoto(file);
          }}
          onClose={() => setShowCamera(false)}
          onFallbackUpload={() => galleryInputRef.current?.click()}
        />
      )}
    </>
  );
}
