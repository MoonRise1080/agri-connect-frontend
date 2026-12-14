import { AVATAR } from "@/constants/profile";

const SIZES = { sm: "h-10 w-10", md: "h-12 w-12" };

/** The other person's picture in the chat UI, with a green dot when they're online (E7). */
export default function ChatAvatar({ url, online = false, size = "md", onlineLabel }) {
  return (
    <span className="relative inline-block shrink-0">
      <img
        src={url || AVATAR.fallback}
        alt=""
        className={`${SIZES[size]} rounded-full border border-gray-200 object-cover`}
      />
      {online && (
        <span
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-green-500"
          title={onlineLabel}
        >
          {onlineLabel && <span className="sr-only">{onlineLabel}</span>}
        </span>
      )}
    </span>
  );
}
