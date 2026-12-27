import { useI18n } from "@/i18n/languageContext";
import { formatShortDate, formatTaka, toTitleCase } from "@/lib/format";
import { thumbnailPhotoProps } from "@/lib/listingPhotos";
import { fillTemplate, formatCount } from "../format";
import { ADMIN_HELPER_TEXT } from "../ui";
import AdminEmptyState from "./AdminEmptyState";
import AdminPanel from "./AdminPanel";

const FIELD_LABEL = "text-[13px] leading-5 font-medium text-gray-600";

function displayValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "string" ? value : String(value);
}

function titled(value) {
  const text = displayValue(value);
  return text === "—" ? text : toTitleCase(text);
}

function idValue(value) {
  return value === null || value === undefined || value === "" ? "—" : `#${value}`;
}

function priceValue(value) {
  const text = formatTaka(value);
  return text === "" ? "—" : `Tk ${text}`;
}

function dateValue(value) {
  return formatShortDate(value) ?? "—";
}

function countValue(value) {
  return value === null || value === undefined || value === "" ? "—" : formatCount(value);
}

function Field({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className={FIELD_LABEL}>{label}</dt>
      <dd className="mt-0.5 break-words text-sm leading-6 text-gray-900">{children}</dd>
    </div>
  );
}

/** Small thumbnails of the snapshot's image URLs (each opens the original in a new tab). */
function SnapshotImages({ urls }) {
  const { t } = useI18n();
  const list = (Array.isArray(urls) ? urls : []).filter(
    (url) => typeof url === "string" && url !== ""
  );
  if (list.length === 0) return null;

  return (
    <div className="mt-5">
      <p className={FIELD_LABEL}>{t("admin.reportDetail.snapImages")}</p>
      <ul className="mt-1.5 flex flex-wrap gap-2">
        {list.map((url, index) => (
          <li key={`${url}-${index}`}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={fillTemplate(t("admin.reportDetail.openImage"), { index: index + 1 })}
              className="block overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition-colors hover:border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/50"
            >
              <img {...thumbnailPhotoProps(url)} alt="" className="h-20 w-20 object-cover" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SnapshotHeading({ title }) {
  return (
    <h3 className="break-words font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-900">
      {displayValue(title)}
    </h3>
  );
}

function ListingSnapshot({ snapshot, kind }) {
  const { t } = useI18n();
  const isEquipment = kind === "equipment";
  const hasDescription =
    snapshot.description !== null &&
    snapshot.description !== undefined &&
    snapshot.description !== "";

  return (
    <div>
      <SnapshotHeading title={snapshot.title} />
      {hasDescription && (
        <p className="mt-2 max-w-[70ch] whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
          {snapshot.description}
        </p>
      )}
      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label={t("admin.reportDetail.snapCategory")}>{titled(snapshot.category)}</Field>
        {isEquipment ? (
          <Field label={t("admin.reportDetail.snapType")}>{titled(snapshot.equipment_type)}</Field>
        ) : (
          <Field label={t("admin.reportDetail.snapUnit")}>{displayValue(snapshot.unit)}</Field>
        )}
        {isEquipment && (
          <Field label={t("admin.reportDetail.snapCondition")}>
            {titled(snapshot.condition)}
          </Field>
        )}
        <Field label={t("admin.reportDetail.snapPrice")}>{priceValue(snapshot.price)}</Field>
        {!isEquipment && (
          <Field label={t("admin.reportDetail.snapAvailable")}>
            {countValue(snapshot.available_units_left)}
          </Field>
        )}
        <Field label={t("admin.reportDetail.snapLocation")}>
          {displayValue(snapshot.location)}
        </Field>
        {isEquipment ? (
          <Field label={t("admin.reportDetail.snapManufacturingDate")}>
            {dateValue(snapshot.manufacturing_date)}
          </Field>
        ) : (
          <Field label={t("admin.reportDetail.snapHarvestDate")}>
            {dateValue(snapshot.harvest_date)}
          </Field>
        )}
      </dl>
      <SnapshotImages urls={snapshot.image_urls} />
    </div>
  );
}

function BlogSnapshot({ snapshot }) {
  const { t } = useI18n();
  const hasDescription =
    snapshot.description !== null &&
    snapshot.description !== undefined &&
    snapshot.description !== "";

  return (
    <div>
      <SnapshotHeading title={snapshot.title} />
      {hasDescription && (
        <p className="mt-2 max-w-[70ch] whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
          {snapshot.description}
        </p>
      )}
      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label={t("admin.reportDetail.snapCategory")}>{titled(snapshot.category)}</Field>
        <Field label={t("admin.reportDetail.snapBlogger")}>
          {displayValue(snapshot.blogger_name)}
        </Field>
      </dl>
      <SnapshotImages urls={snapshot.image_url ? [snapshot.image_url] : []} />
    </div>
  );
}

function MessageSnapshot({ snapshot }) {
  const { t } = useI18n();
  const hasText = typeof snapshot.message_text === "string" && snapshot.message_text !== "";
  const attachments = Number(snapshot.attachment_count ?? 0);

  return (
    <div>
      <p className={FIELD_LABEL}>{t("admin.reportDetail.snapMessageText")}</p>
      {hasText ? (
        <blockquote className="mt-1.5 whitespace-pre-wrap break-words rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-900">
          {snapshot.message_text}
        </blockquote>
      ) : (
        <p className={`mt-1.5 ${ADMIN_HELPER_TEXT}`}>
          {attachments > 0
            ? t("admin.reportDetail.snapMessageAttachmentsOnly")
            : t("admin.reportDetail.snapMessageNoText")}
        </p>
      )}
      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label={t("admin.reportDetail.snapMessageId")}>{idValue(snapshot.message_id)}</Field>
        <Field label={t("admin.reportDetail.snapConversationId")}>
          {idValue(snapshot.conversation_id)}
        </Field>
        <Field label={t("admin.reportDetail.snapSenderId")}>{idValue(snapshot.sender_id)}</Field>
        <Field label={t("admin.reportDetail.snapMessageType")}>
          {titled(snapshot.message_type)}
        </Field>
        <Field label={t("admin.reportDetail.snapAttachments")}>
          {countValue(snapshot.attachment_count)}
        </Field>
      </dl>
    </div>
  );
}

/**
 * Snapshot card on /admin/reports/:id (FE-9.4.2, UI18): the reported content as it was at
 * report time, by target type. Every text value is rendered as plain text (never HTML); image
 * URLs become small thumbnails (thumbnailPhotoProps) that open the original in a new tab.
 */
export default function ReportSnapshot({ report }) {
  const { t } = useI18n();
  const snapshot =
    report.snapshot &&
    typeof report.snapshot === "object" &&
    !Array.isArray(report.snapshot)
      ? report.snapshot
      : null;

  let body;
  if (!snapshot) {
    body = <AdminEmptyState>{t("admin.reportDetail.snapshotEmpty")}</AdminEmptyState>;
  } else if (report.reportable_type === "produce" || report.reportable_type === "equipment") {
    body = <ListingSnapshot snapshot={snapshot} kind={report.reportable_type} />;
  } else if (report.reportable_type === "blog") {
    body = <BlogSnapshot snapshot={snapshot} />;
  } else if (report.reportable_type === "message") {
    body = <MessageSnapshot snapshot={snapshot} />;
  } else {
    body = <AdminEmptyState>{t("admin.reportDetail.snapshotUnsupported")}</AdminEmptyState>;
  }

  return (
    <AdminPanel
      title={t("admin.reportDetail.snapshotTitle")}
      meta={t("admin.reportDetail.snapshotMeta")}
    >
      {body}
    </AdminPanel>
  );
}
