const LINK = /\b((?:https?:\/\/|www\.)[^\s<]+[^\s<.,:;"')\]!?])/gi;

/**
 * Message text with clickable links (FE-3.5.4). Only http(s) and www. links become links; they open
 * in a new tab without passing on this page. Line breaks are kept.
 */
export default function MessageText({ text, mine = false }) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const label = match[0];
    const href = label.toLowerCase().startsWith("www.") ? `https://${label}` : label;
    parts.push(
      <a
        key={match.index}
        href={href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={`break-all underline ${mine ? "text-white" : "text-green-700"}`}
      >
        {label}
      </a>,
    );
    last = match.index + label.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <p className="whitespace-pre-wrap break-words">{parts}</p>;
}
