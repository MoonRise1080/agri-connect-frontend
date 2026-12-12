// Profile rules shared by the profile inputs. Keep in step with the backend:
// app/Support/Phone.php and config/profile.php (BE-1.2, BE-1.6).

/** Stored phone format: +8801XXXXXXXXX (operator digit 3–9). */
export const PHONE_PATTERN = /^\+8801[3-9]\d{8}$/;
export const PHONE_PREFIX = "+880";
/** Digits after +880 (e.g. 1712345678). */
export const PHONE_LOCAL_LENGTH = 10;

export const NID_LENGTHS = [10, 13, 17];

export const AVATAR = {
  types: ["image/jpeg", "image/png", "image/webp"],
  accept: ".jpg,.jpeg,.png,.webp",
  maxBytes: 5 * 1024 * 1024,
  maxLabel: "5 MB",
  fallback: "/images/user-avatar.png",
};

/** Fields the backend requires for a complete profile (config/profile.php `required_fields`). */
export const REQUIRED_PROFILE_FIELDS = ["phone", "nid", "division", "district", "address_line"];
