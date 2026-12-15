import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ChevronDown,
  ImagePlus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { CATEGORIES, CONDITIONS } from '../constants';
import { resolveImageUrl } from '../utils/format';
import Field from './Field';
import Button from './Button';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;
const FORM_FIELDS = ['title', 'description', 'category', 'condition', 'image', 'is_active'];
const FIELD_ALIASES = {
  title: 'title',
  description: 'description',
  category: 'category',
  condition: 'condition',
  image: 'image',
  is_active: 'is_active',
};

export default function ItemForm({
  mode = 'create',
  initialItem = null,
  submitLabel = 'Publish item',
  loadingLabel = 'Publishing...',
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialItem?.title || '');
  const [category, setCategory] = useState(initialItem?.category || '');
  const [condition, setCondition] = useState(initialItem?.condition || '');
  const [description, setDescription] = useState(initialItem?.description || '');
  const [isActive, setIsActive] = useState(
    initialItem ? Boolean(initialItem.is_active) : true,
  );
  const [imageFile, setImageFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(
    initialItem?.image_url ? resolveImageUrl(initialItem.image_url) : '',
  );
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  function clearError(field) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Only JPG, PNG, and WebP images are allowed.',
      }));
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image must be 2 MB or smaller.',
      }));
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageFile(file);
    setRemoveImage(false);
    setImageLoadFailed(false);
    setPreviewUrl(nextUrl);
    setErrors((prev) => ({ ...prev, image: '' }));
    setFormError('');
  }

  function handleRemoveImage() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImageFile(null);
    setRemoveImage(Boolean(initialItem?.image_url));
    setPreviewUrl('');
    setImageLoadFailed(false);
    setErrors((prev) => ({ ...prev, image: '' }));
  }

  function validate() {
    const nextErrors = {};
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      nextErrors.title = 'Title is required.';
    } else if (cleanTitle.length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (cleanTitle.length > 100) {
      nextErrors.title = 'Title must be at most 100 characters.';
    }

    if (!category) nextErrors.category = 'Choose a category.';
    if (!condition) nextErrors.condition = 'Choose a condition.';

    if (!cleanDescription) {
      nextErrors.description = 'Description is required.';
    } else if (cleanDescription.length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    } else if (cleanDescription.length > 2000) {
      nextErrors.description = 'Description must be at most 2000 characters.';
    }

    if (errors.image) nextErrors.image = errors.image;
    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setFormError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('category', category);
    formData.append('condition', condition);
    formData.append('is_active', isActive ? 'true' : 'false');
    if (mode === 'edit') {
      formData.append('remove_image', removeImage ? 'true' : 'false');
    }
    if (imageFile) formData.append('image', imageFile);

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      const status = error.response?.status;
      if (status === 401) return;
      const message = getErrorMessage(error);
      const serverFields = status === 422 ? getFieldErrors(error) : {};
      const mapped = {};
      for (const [field, fieldMessage] of Object.entries(serverFields)) {
        const target = FIELD_ALIASES[field] || (FORM_FIELDS.includes(field) ? field : '');
        if (target) mapped[target] = fieldMessage;
      }
      if (Object.keys(mapped).length > 0) {
        setErrors((prev) => ({ ...prev, ...mapped }));
      } else if (status !== 422) {
        setFormError(message);
      } else {
        setFormError(message);
      }
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  const showPreview = Boolean(previewUrl) && !imageLoadFailed;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-8"
    >
      <div className="space-y-5">
        {/* Photo upload */}
        <div>
          <p className="mb-1.5 text-sm font-medium text-body">
            Photo <span className="font-normal text-muted">(optional)</span>
          </p>
          <div className="rounded-3xl border border-dashed border-line bg-[#FAFAFA] p-3 sm:p-4">
            <input
              ref={fileInputRef}
              id="item-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleFileChange}
              aria-label="Upload item photo"
            />

            {showPreview ? (
              <div className="relative aspect-[16/9] max-h-[320px] w-full overflow-hidden rounded-2xl border border-line bg-white">
                <img
                  src={previewUrl}
                  alt="Item photo preview"
                  className="h-full w-full object-cover"
                  onError={() => setImageLoadFailed(true)}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl px-4 py-9 text-center transition hover:bg-white"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary"
                  aria-hidden="true"
                >
                  <ImagePlus size={22} />
                </span>
                <span className="text-sm font-semibold text-body">
                  {imageLoadFailed
                    ? 'Preview failed. Click to choose another photo'
                    : 'Click to upload a photo'}
                </span>
                <span className="text-xs text-muted">
                  JPG, PNG, or WebP. Maximum 2 MB.
                </span>
              </button>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap gap-2">
                {showPreview && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-body transition hover:border-primary hover:text-primary"
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    Change photo
                  </button>
                )}
                {showPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-white px-3.5 py-2 text-xs font-semibold text-danger transition hover:bg-red-50"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Remove photo
                  </button>
                )}
                {!showPreview && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-body transition hover:border-primary hover:text-primary"
                  >
                    <Upload size={13} aria-hidden="true" />
                    Choose a photo
                  </button>
                )}
              </div>
              <span className="text-xs text-muted">
                Items without a photo use a category placeholder.
              </span>
            </div>
          </div>
          {errors.image && (
            <p
              id="item-image-error"
              role="alert"
              className="mt-1.5 text-[13px] font-medium text-danger"
            >
              {errors.image}
            </p>
          )}
        </div>

        <Field label="Title" htmlFor="item-title" error={errors.title}>
          <input
            id="item-title"
            name="title"
            type="text"
            maxLength={100}
            placeholder="e.g. Casio FX-991EX Calculator"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError('title');
            }}
            aria-invalid={errors.title ? 'true' : 'false'}
            aria-describedby={errors.title ? 'item-title-error' : undefined}
            className={`input-pill ${errors.title ? 'input-error' : ''}`}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="item-category" error={errors.category}>
            <div className="relative">
              <select
                id="item-category"
                name="category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  clearError('category');
                }}
                aria-invalid={errors.category ? 'true' : 'false'}
                aria-describedby={errors.category ? 'item-category-error' : undefined}
                className={`input-pill cursor-pointer appearance-none pr-10 ${
                  errors.category ? 'input-error' : ''
                } ${category ? 'text-body' : 'text-muted'}`}
              >
                <option value="" disabled>
                  Select a category
                </option>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </Field>

          <Field label="Condition" htmlFor="item-condition" error={errors.condition}>
            <div className="relative">
              <select
                id="item-condition"
                name="condition"
                value={condition}
                onChange={(event) => {
                  setCondition(event.target.value);
                  clearError('condition');
                }}
                aria-invalid={errors.condition ? 'true' : 'false'}
                aria-describedby={
                  errors.condition ? 'item-condition-error' : undefined
                }
                className={`input-pill cursor-pointer appearance-none pr-10 ${
                  errors.condition ? 'input-error' : ''
                } ${condition ? 'text-body' : 'text-muted'}`}
              >
                <option value="" disabled>
                  Select a condition
                </option>
                {CONDITIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="item-description"
          error={errors.description}
          hint="Describe the item, its condition, and anything the borrower should know."
        >
          <textarea
            id="item-description"
            name="description"
            rows={5}
            maxLength={2000}
            placeholder="What is it, how does it work, and what should the borrower know?"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              clearError('description');
            }}
            aria-invalid={errors.description ? 'true' : 'false'}
            aria-describedby={
              errors.description ? 'item-description-error' : 'item-description-hint'
            }
            className={`w-full resize-y rounded-2xl border border-line bg-white px-4 py-3 text-[15px] leading-relaxed text-body placeholder:text-muted/80 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
              errors.description ? 'input-error' : ''
            }`}
          />
        </Field>

        {/* Availability */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-[#FAFAFA] px-4 py-3.5">
          <div>
            <p id="availability-label" className="text-sm font-semibold text-ink">
              Available for borrowing
            </p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
              {isActive
                ? 'This item can appear in Browse and receive requests.'
                : 'Turned off: the item stays in My Items but is hidden from Browse.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-labelledby="availability-label"
            onClick={() => setIsActive((active) => !active)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              isActive ? 'bg-primary' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                isActive ? 'translate-x-[20px]' : 'translate-x-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/20 bg-red-50 px-4 py-3 text-sm font-medium text-danger"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center">
          <Button
            type="submit"
            size="lg"
            loading={submitting}
            className="sm:min-w-[170px]"
          >
            {submitting ? loadingLabel : submitLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
