import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client.js";
import { useTimezone, ZONES } from "../context/timezone.js";
import { useFetch } from "../hooks.js";
import CategorySelect from "./CategorySelect.jsx";

const MAX_FILES = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const EMPTY = {
  title: "",
  description: "",
  categoryId: "",
  publishDate: "",
  publishTime: "",
};

function validate(form, files) {
  const errors = {};
  if (form.title.trim().length < 3)
    errors.title = "Title must be at least 3 characters";
  if (form.description.trim().length < 10)
    errors.description = "Description must be at least 10 characters";
  if (!form.categoryId) errors.categoryId = "Choose a category";
  if (!form.publishDate) errors.publishDate = "Choose a publish date";
  if (!form.publishTime) errors.publishTime = "Choose a publish time";
  if (!files.length) errors.photos = "Add at least one photo";
  else if (files.length > MAX_FILES)
    errors.photos = `You can upload at most ${MAX_FILES} photos`;
  else if (files.some((f) => !TYPES.includes(f.type)))
    errors.photos = "Only JPEG, PNG, WebP and GIF images are allowed";
  else if (files.some((f) => f.size > MAX_BYTES))
    errors.photos = "Each photo must be 5 MB or smaller";
  return errors;
}

function Field({ label, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function EventForm({ onCreated, onCancel }) {
  const { timezone: viewerZone } = useTimezone();
  const categories = useFetch("/categories");
  const [form, setForm] = useState({ ...EMPTY, timezone: viewerZone });
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const previews = useMemo(
    () => files.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })),
    [files],
  );
  useEffect(
    () => () => previews.forEach((p) => URL.revokeObjectURL(p.url)),
    [previews],
  );

  const bind = (name) => ({
    value: form[name],
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(form, files);
    setErrors(found);
    setMessage("");
    if (Object.keys(found).length) return;

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    files.forEach((file) => data.append("photos", file));

    setSaving(true);
    try {
      await api("/events", {
        method: "POST",
        body: data,
        timezone: viewerZone,
      });
      onCreated();
    } catch (failure) {
      setErrors(failure.fields ?? {});
      setMessage(failure.message);
      setSaving(false);
    }
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>New event</h2>
      {message && (
        <p className="alert error" role="alert">
          {message}
        </p>
      )}
      <Field label="Title" error={errors.title}>
        <input {...bind("title")} maxLength={150} />
      </Field>
      <Field label="Description" error={errors.description}>
        <textarea {...bind("description")} rows={4} maxLength={5000} />
      </Field>
      <Field label="Category" error={errors.categoryId}>
        <CategorySelect
          tree={categories.body?.data ?? []}
          placeholder="Select a category"
          {...bind("categoryId")}
        />
      </Field>
      <div className="row">
        <Field label="Publish date" error={errors.publishDate}>
          <input
            type="date"
            min="2000-01-01"
            max="2099-12-31"
            {...bind("publishDate")}
          />
        </Field>
        <Field label="Publish time" error={errors.publishTime}>
          <input type="time" {...bind("publishTime")} />
        </Field>
        <Field label="Time zone of this date and time" error={errors.timezone}>
          <select {...bind("timezone")}>
            {ZONES.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label={`Photos (up to ${MAX_FILES}, 5 MB each)`}
        error={errors.photos}
      >
        <input
          type="file"
          multiple
          accept={TYPES.join(",")}
          onChange={(e) => setFiles([...e.target.files])}
        />
      </Field>
      {previews.length > 0 && (
        <div className="previews">
          {previews.map((p) => (
            <img key={p.url} src={p.url} alt={p.name} />
          ))}
        </div>
      )}
      <div className="actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Create event"}
        </button>
      </div>
    </form>
  );
}
