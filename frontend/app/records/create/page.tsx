"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  Files,
  Hash,
  LockKeyhole,
  Send,
  UploadCloud,
  UserRound,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import SubmissionProgressOverlay, {
  type SubmissionStage,
} from "@/components/SubmissionProgressOverlay";
import { apiRequest } from "@/lib/api";
import {
  defaultClientSystemSettings,
  loadClientSystemSettings,
} from "@/lib/system-settings";

type Department = {
  id: number;
  name: string;
};

type Category = {
  id: number;
  name: string;
};

type User = {
  id: number;
  name: string;
  department_id?: number | null;
  department?: Department | null;
  role?: {
    id: number;
    name: string;
  } | null;
};

type SelectedFile = {
  id: string;
  file: File;
};

function createFileId(file: File) {
  const fallbackId = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  const randomId =
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : fallbackId;

  return `${file.name}-${file.size}-${file.lastModified}-${randomId}`;
}

export default function CreateRecordPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [fileError, setFileError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submissionStage, setSubmissionStage] =
    useState<SubmissionStage>("preparing");
  const [systemSettings, setSystemSettings] = useState(
    defaultClientSystemSettings
  );

  const [form, setForm] = useState({
    title: "",
    description: "",
    category_id: "",
    department_id: "",
    date_received: "",
    source: "",
    storage_location: "",
    remarks: "",
  });

  const isStaff = user?.role?.name === "Staff";
  const maxFiles = systemSettings.files.max_files_per_submission;
  const effectiveMaxFileSizeMb = Math.min(
    systemSettings.files.max_upload_size_mb,
    systemSettings.files.max_submission_size_mb
  );
  const maxFileSize =
    effectiveMaxFileSizeMb * 1024 * 1024;
  const maxSubmissionSize =
    systemSettings.files.max_submission_size_mb * 1024 * 1024;
  const allowedExtensions =
    systemSettings.files.allowed_extensions;

  const totalFileSize = selectedFiles.reduce(
    (total, selectedFile) => total + selectedFile.file.size,
    0
  );
  const remainingSubmissionSize = Math.max(
    0,
    maxSubmissionSize - totalFileSize
  );
  const uploadUsagePercent = Math.min(
    100,
    maxSubmissionSize > 0
      ? (totalFileSize / maxSubmissionSize) * 100
      : 0
  );
  const uploadDisabled =
    loading ||
    selectedFiles.length >= maxFiles ||
    remainingSubmissionSize === 0;

  useEffect(() => {
    async function loadPageData() {
      try {
        const [meData, data, loadedSettings] = await Promise.all([
          apiRequest("/me"),
          apiRequest("/options"),
          loadClientSystemSettings(),
        ]);
        const currentUser: User = meData.user;

        setUser(currentUser);
        setForm((current) => ({
          ...current,
          department_id:
            currentUser.role?.name === "Staff" && currentUser.department_id
              ? String(currentUser.department_id)
              : current.department_id,
          source: currentUser.department?.name || "",
          date_received: current.date_received || localDateToday(),
          storage_location:
            currentUser.role?.name === "Staff"
              ? ""
              : current.storage_location,
        }));

        setDepartments(data.departments || []);
        setCategories(data.categories || []);
        setSystemSettings(loadedSettings);

        if (
          currentUser.role?.name === "Staff" &&
          !data.departments?.some(
            (department: Department) =>
              department.id === currentUser.department_id
          )
        ) {
          setSubmitError(
            "Your account is not assigned to one of the four current colleges. Ask an Administrator to update your account before submitting."
          );
        }
      } catch (error) {
        console.error(error);
        setSubmitError("Failed to load form options.");
      }
    }

    loadPageData();
  }, []);

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setSubmitError("");
  }

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(event.target.files || []);

    setFileError("");

    if (selectedFiles.length + files.length > maxFiles) {
      setFileError(`You may upload a maximum of ${maxFiles} files.`);
      resetFileInput();
      return;
    }

    for (const file of files) {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "";

      if (!allowedExtensions.includes(extension)) {
        setFileError(`${file.name} is not an allowed file type.`);
        resetFileInput();
        return;
      }

      if (file.size > maxFileSize) {
        setFileError(
          `${file.name} exceeds the ${effectiveMaxFileSizeMb} MB available per-file limit.`
        );
        resetFileInput();
        return;
      }

      const duplicate = selectedFiles.some(
        (selectedFile) =>
          selectedFile.file.name === file.name &&
          selectedFile.file.size === file.size &&
          selectedFile.file.lastModified === file.lastModified
      );

      if (duplicate) {
        setFileError(`${file.name} has already been selected.`);
        resetFileInput();
        return;
      }
    }

    const addedFileSize = files.reduce(
      (total, file) => total + file.size,
      0
    );

    if (totalFileSize + addedFileSize > maxSubmissionSize) {
      setFileError(
        `The combined file size may not exceed ${systemSettings.files.max_submission_size_mb} MB per submission.`
      );
      resetFileInput();
      return;
    }

    const newFiles: SelectedFile[] = files.map((file) => ({
      id: createFileId(file),
      file,
    }));

    setSelectedFiles((current) => [...current, ...newFiles]);
    resetFileInput();
  }

  function resetFileInput() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeFile(id: string) {
    setSelectedFiles((current) =>
      current.filter((selectedFile) => selectedFile.id !== id)
    );

    setFileError("");
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) {
      return "0 Bytes";
    }

    const units = ["Bytes", "KB", "MB", "GB"];
    const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, unitIndex);

    return `${value.toFixed(unitIndex === 0 ? 0 : 2)} ${
      units[unitIndex]
    }`;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    setSubmitError("");
    setFileError("");
    const progressTimers: number[] = [];

    try {
      if (!form.category_id) {
        throw new Error("Please select a category.");
      }

      if (!form.department_id) {
        throw new Error("Please select a department.");
      }

      if (isStaff && !user?.department_id) {
        throw new Error(
          "Your account is not assigned to a department."
        );
      }

      if (
        systemSettings.records.require_submission_remarks &&
        !form.remarks.trim()
      ) {
        throw new Error(
          "Submission remarks are required by the current system settings."
        );
      }

      setLoading(true);
      setSubmissionStage("preparing");
      progressTimers.push(
        window.setTimeout(
          () => setSubmissionStage("uploading"),
          450
        ),
        window.setTimeout(
          () => setSubmissionStage("finalizing"),
          1800
        )
      );

      const payload = new FormData();

      payload.append("title", form.title.trim());
      payload.append("description", form.description);
      payload.append("category_id", form.category_id);

      payload.append(
        "department_id",
        isStaff && user?.department_id
          ? String(user.department_id)
          : form.department_id
      );

      payload.append("date_received", form.date_received);

      payload.append(
        "storage_location",
        isStaff ? "" : form.storage_location
      );

      payload.append("remarks", form.remarks);

      selectedFiles.forEach(({ file }) => {
        payload.append("files[]", file);
      });

      await apiRequest("/records", {
        method: "POST",
        body: payload,
      });

      progressTimers.forEach((timer) =>
        window.clearTimeout(timer)
      );
      setSubmissionStage("success");

      localStorage.setItem(
        "iram_records_changed_at",
        String(Date.now())
      );
      window.dispatchEvent(
        new CustomEvent("iram:records-changed")
      );

      await new Promise((resolve) =>
        window.setTimeout(resolve, 750)
      );
      router.push("/records");
      router.refresh();
    } catch (error: unknown) {
      progressTimers.forEach((timer) =>
        window.clearTimeout(timer)
      );
      setLoading(false);
      setSubmissionStage("preparing");
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to submit the record."
      );
    }
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#075A3A] via-[#064D33] to-[#043D28] p-5 text-white shadow-lg shadow-[#075A3A]/10 sm:p-6">
          <div className="absolute -right-14 -top-20 h-52 w-52 rounded-full bg-[#D9961A]/15 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4C25E]">
              {isStaff ? "Staff Submission" : "Record Encoder"}
            </p>

            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {isStaff ? "New Submission" : "Add New Record"}
            </h1>

            <p className="mt-1 max-w-xl text-sm leading-6 text-[#E5DDCC]">
              {isStaff
                ? "Submit a digital or physical record for review by the Records Office."
                : "Encode a newly acquired physical or digital document into the IRAM archive."}
            </p>
          </div>

          <Link
            href="/records"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Records
          </Link>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5"
          aria-busy={loading}
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {submitError}
            </div>
          )}

          <section className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#DED5C5] sm:p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#075A3A]" />
            <SectionTitle number="1" title="Basic Information" subtitle="Required details for identifying and classifying the record." />

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <ReadOnlyField icon={<Hash className="h-5 w-5" />} label="Record Code" value="Generated after saving" helper="A collision-safe code such as IRAM-2026-R000123 will be assigned automatically." />

              <div className="relative"><CalendarDays className="pointer-events-none absolute right-4 top-[46px] h-4 w-4 text-[#766F63]" /><FormInput label="Date Received" name="date_received" type="date" value={form.date_received} onChange={handleChange} required /></div>

              <div className="md:col-span-2">
                <FormInput
                  label="Title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter record title"
                  required
                />
              </div>

              <FormSelect
                label="Category"
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </FormSelect>

              <FormSelect
                label={isStaff ? "Account College" : "Record College"}
                name="department_id"
                value={form.department_id}
                onChange={handleChange}
                required
                disabled={isStaff}
              >
                <option value="">Select department</option>

                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </FormSelect>

              {isStaff && (
                <p className="-mt-1 text-xs text-[#766F63] md:col-start-2">
                  The record college is assigned automatically from your
                  account.
                </p>
              )}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#DED5C5] sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="absolute inset-x-0 top-0 h-1 bg-[#D9961A]" />
                <SectionTitle
                  number="2"
                  title="Record Files"
                  subtitle="Add the documents that belong to this record. Limits are checked before anything is uploaded."
                />
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#EAF5EF] px-3 py-1.5 text-xs font-extrabold text-[#075A3A] ring-1 ring-[#CFE0D6]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Secure document upload
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <UploadLimitCard
                label="Submission limit"
                value={`${systemSettings.files.max_submission_size_mb} MB total`}
                helper={`${formatFileSize(remainingSubmissionSize)} remaining`}
              />
              <UploadLimitCard
                label="Per file"
                value={`Up to ${effectiveMaxFileSizeMb} MB`}
                helper="Subject to remaining total space"
              />
              <UploadLimitCard
                label="File count"
                value={`${selectedFiles.length} of ${maxFiles}`}
                helper={`${Math.max(0, maxFiles - selectedFiles.length)} slots remaining`}
              />
            </div>

            <div className="mt-4 rounded-2xl border border-[#E3DCCE] bg-[#FCFAF5] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-4 text-xs font-semibold">
                <span className="text-[#514D46]">Submission capacity</span>
                <span className="tabular-nums text-[#075A3A]">
                  {formatFileSize(totalFileSize)} / {systemSettings.files.max_submission_size_mb} MB
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Combined file size"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(uploadUsagePercent)}
                className="h-2 overflow-hidden rounded-full bg-[#E8E1D5]"
              >
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-300 ${
                    uploadUsagePercent >= 90
                      ? "bg-red-500"
                      : uploadUsagePercent >= 70
                        ? "bg-[#D9961A]"
                        : "bg-[#075A3A]"
                  }`}
                  style={{ width: `${uploadUsagePercent}%` }}
                />
              </div>

              <label
                htmlFor="record-files"
                className={`mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition sm:px-6 sm:py-9 ${
                  uploadDisabled
                    ? "cursor-not-allowed border-[#D8D1C5] bg-[#F0ECE4] opacity-70"
                    : "cursor-pointer border-[#B9CFC2] bg-white hover:border-[#559273] hover:bg-[#F4FAF7] focus-within:border-[#075A3A] focus-within:ring-4 focus-within:ring-[#E6F2EC]"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#075A3A] text-white shadow-md shadow-[#075A3A]/20">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </span>

                <span className="mt-3 text-sm font-bold text-[#2D332F]">
                  {uploadDisabled
                    ? "Upload capacity reached"
                    : "Browse documents"}
                </span>

                <span id="record-files-help" className="mt-1 max-w-lg text-xs leading-5 text-[#766F63]">
                  {uploadDisabled
                    ? "Remove a selected file to add another document."
                    : `Select one or several files. ${formatFileSize(remainingSubmissionSize)} of combined space is available.`}
                </span>

                <span className="mt-3 rounded-full bg-[#F3EFE7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#766F63]">
                  {allowedExtensions
                    .map((extension) => extension.toUpperCase())
                    .join(" / ")}
                </span>

                <input
                  ref={fileInputRef}
                  id="record-files"
                  type="file"
                  multiple
                  accept={allowedExtensions
                    .map((extension) => `.${extension}`)
                    .join(",")}
                  onChange={handleFileChange}
                  disabled={uploadDisabled}
                  aria-describedby="record-files-help"
                  className="sr-only"
                />
              </label>

              {fileError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{fileError}</span>
                </div>
              )}

              {selectedFiles.length > 0 && (
                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Files className="h-4 w-4 text-[#075A3A]" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-[#2D332F]">Selected documents</h3>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#766F63]">
                      {selectedFiles.length}/{maxFiles}
                    </span>
                  </div>

                  <div className="space-y-2">
                  {selectedFiles.map(({ id, file }) => (
                    <div
                      key={id}
                      className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#DED5C5] bg-white p-3 shadow-sm transition hover:border-[#B9CFC2]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF3D6] text-xs font-extrabold uppercase text-[#A66B00] ring-1 ring-[#EBCF8F]">
                        {file.name
                          .split(".")
                          .pop()
                          ?.slice(0, 4) || "FILE"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#2D332F]">
                          {file.name}
                        </p>

                        <p className="mt-0.5 text-xs text-[#766F63]">
                          {formatFileSize(file.size)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFile(id)}
                        disabled={loading}
                        className="shrink-0 rounded-lg border border-transparent px-3 py-2 text-xs font-semibold text-red-600 transition hover:border-red-100 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Remove ${file.name}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#DED5C5] sm:p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#6B0F2B]" />
            <SectionTitle number="3" title={isStaff ? "Submission Details" : "Archive Details"} subtitle={isStaff ? "Add a description and optional notes for review." : "Add status, location, and notes for archive tracking."} />

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <ReadOnlyField icon={<UserRound className="h-5 w-5" />} label="Sender" value={form.source || "No account department assigned"} helper="Automatically taken from your signed-in account." />

              <ReadOnlyField icon={<FileCheck2 className="h-5 w-5" />} label="Initial Status" value="Received" helper="Every new record enters the review workflow with Received status." />

              {!isStaff && (
                <div className="md:col-span-2">
                  <FormInput
                    label="Storage Location"
                    name="storage_location"
                    value={form.storage_location}
                    onChange={handleChange}
                    placeholder="Cabinet A - Drawer 1"
                  />
                </div>
              )}

              <div className="md:col-span-2">
                <FormTextarea
                  label="Description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Briefly describe the record..."
                />
              </div>

              <div className="md:col-span-2">
                <FormTextarea
                  label={`Remarks${
                    systemSettings.records.require_submission_remarks
                      ? " (required)"
                      : ""
                  }`}
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder={
                    systemSettings.records.require_submission_remarks
                      ? "Add the required submission remarks..."
                      : "Optional notes..."
                  }
                  required={
                    systemSettings.records.require_submission_remarks
                  }
                />
              </div>
            </div>
          </section>

          <div className="sticky bottom-0 -mx-4 border-t border-[#E3DCCE] bg-[#F8F5EE]/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
              <Link
                href="/records"
                className="flex w-full items-center justify-center rounded-xl border border-[#E3DCCE] bg-white px-5 py-3 text-sm font-semibold text-[#514D46] transition hover:bg-[#FCFAF5] hover:text-[#6B0F2B] sm:w-auto"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center rounded-xl bg-[#6B0F2B] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#6B0F2B]/20 transition hover:-translate-y-0.5 hover:bg-[#571023] focus:outline-none focus:ring-4 focus:ring-[#D9961A]/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading ? (
                  <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                {loading
                  ? "Submitting securely..."
                  : isStaff
                    ? "Submit for Review"
                    : "Save Record"}
              </button>
            </div>
          </div>
        </form>
      </div>
      <SubmissionProgressOverlay
        open={loading}
        stage={submissionStage}
        fileCount={selectedFiles.length}
      />
    </AppShell>
  );
}

function UploadLimitCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-xl border border-[#DED5C5] bg-gradient-to-br from-white to-[#FCFAF5] px-4 py-3 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8A8173]">
        {label}
      </p>
      <p className="mt-1 text-base font-extrabold text-[#2D332F]">{value}</p>
      <p className="mt-0.5 text-xs leading-5 text-[#766F63]">{helper}</p>
    </div>
  );
}

function SectionTitle({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#075A3A] text-xs font-extrabold text-[#F4C25E] shadow-sm">
        {number}
      </span>
      <div>
        <h2 className="text-lg font-extrabold text-[#2D332F]">{title}</h2>
        <p className="mt-0.5 text-sm leading-5 text-[#766F63]">{subtitle}</p>
      </div>
    </div>
  );
}

function ReadOnlyField({
  icon,
  label,
  value,
  helper,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-xl border border-[#CFE0D6] bg-gradient-to-br from-[#F0F7F3] to-[#FCFAF5] px-4 py-3 ring-1 ring-[#E6F2EC]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-[#514D46]">{label}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#075A3A] ring-1 ring-[#CFE0D6]">
          <LockKeyhole className="h-3 w-3" /> Auto
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-[#075A3A]">
        {icon}
        <strong className="min-w-0 truncate text-sm">{value}</strong>
      </div>
      <p className="mt-1.5 text-[11px] leading-4 text-[#766F63]">{helper}</p>
    </div>
  );
}

function localDateToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function FormInput({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-[#514D46]">
        {label}
      </span>

      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="mt-2 min-h-12 w-full rounded-xl border border-[#E3DCCE] bg-[#F8F5EE] px-4 py-3 text-base text-[#2D332F] outline-none transition placeholder:text-[#A09582] focus:border-[#075A3A] focus:bg-white focus:ring-4 focus:ring-[#E6F2EC] sm:text-sm"
      />
    </label>
  );
}

function FormSelect({
  label,
  name,
  value,
  onChange,
  children,
  required = false,
  disabled = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-[#514D46]">
        {label}
      </span>

      <select
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className="mt-2 min-h-12 w-full rounded-xl border border-[#E3DCCE] bg-[#F8F5EE] px-4 py-3 text-base text-[#2D332F] outline-none transition focus:border-[#075A3A] focus:bg-white focus:ring-4 focus:ring-[#E6F2EC] disabled:cursor-not-allowed disabled:bg-[#F0ECE4] disabled:text-[#766F63] sm:text-sm"
      >
        {children}
      </select>
    </label>
  );
}

function FormTextarea({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-[#514D46]">
        {label}
      </span>

      <textarea
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        rows={4}
        className="mt-2 w-full resize-none rounded-xl border border-[#E3DCCE] bg-[#F8F5EE] px-4 py-3 text-base text-[#2D332F] outline-none transition placeholder:text-[#A09582] focus:border-[#075A3A] focus:bg-white focus:ring-4 focus:ring-[#E6F2EC] sm:text-sm"
      />
    </label>
  );
}
