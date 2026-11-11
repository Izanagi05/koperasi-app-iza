
import type {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

interface CmsInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
}

interface CmsTextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  description?: string;
}

const INPUT_CLASS =
  "w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-[#075D20] transition-colors";

export function CmsInput({
  label,
  description,
  className = "",
  ...props
}: CmsInputProps) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#17211C] mb-1">
        {label}
      </label>

      {description && (
        <p className="text-[11px] text-stone-500 mb-1.5">
          {description}
        </p>
      )}

      <input
        {...props}
        className={`${INPUT_CLASS} ${className}`}
      />
    </div>
  );
}

export function CmsTextarea({
  label,
  description,
  className = "",
  ...props
}: CmsTextareaProps) {
  return (
    <div>
      <label className="block text-xs font-bold text-[#17211C] mb-1">
        {label}
      </label>

      {description && (
        <p className="text-[11px] text-stone-500 mb-1.5">
          {description}
        </p>
      )}

      <textarea
        {...props}
        className={`${INPUT_CLASS} resize-y ${className}`}
      />
    </div>
  );
}
