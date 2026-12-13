import React from "react";

export default function InputField({
  label,
  type = "text",
  name,
  value,
  onChange,
  required = false,
  disabled = false,
  placeholder,
  textarea = false,
  rows = 1,
  icon: Icon,
}) {
  return (
    <div className="space-y-1">
      {/* Label */}
      <label className="block text-sm font-medium text-gray-700">{label}</label>

      {/* Input Wrapper */}
      <div className="relative">
        {textarea ? (
          <textarea
            name={name}
            value={value}
            rows={rows}
            onChange={(e) => {
              onChange(e);
              e.target.style.height = "auto"; // reset
              e.target.style.height = e.target.scrollHeight + "px"; // resize
            }}
            required={required}
            disabled={disabled}
            placeholder={placeholder}
            className=" bg-surface w-full rounded-lg border border-gray-300 p-2 pl-10 focus:ring-2 focus:ring-green-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        ) : (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            required={required}
            disabled={disabled}
            placeholder={placeholder}
            className=" bg-surface w-full rounded-lg border border-gray-300 p-2 pl-10 focus:ring-2 focus:ring-green-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        )}

        {/* Icon inside input */}
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-green-400 w-5 h-5 pointer-events-none" />
        )}
      </div>
    </div>
  );
}
