import { useParams } from "react-router-dom";
import { Ban, Calendar, Clock, MapPin, Tag, Wrench } from "lucide-react";
import { useAuth } from "@/context/authContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ImageGallery from "@/components/listing/ImageGallery";
import SellerCard from "@/components/listing/SellerCard";
import ListingSpecs from "@/components/listing/ListingSpecs";
import ListingDetailsLayout from "@/components/listing/ListingDetailsLayout";
import SimilarListings from "@/components/listing/SimilarListings";
import ListingSkeleton from "@/components/listing/ListingSkeleton";
import ListingState from "@/components/listing/ListingState";
import ListingOwnerActions from "@/components/listing/ListingOwnerActions";
import useListingDetails from "@/hooks/useListingDetails";
import { useI18n } from "@/i18n/languageContext";
import { formatLongDate, toTitleCase } from "@/lib/format";
import { EQUIPMENT_CONDITION_COLORS } from "@/constants/equipment";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import BlockUserButton from "@/features/moderation/components/BlockUserButton";
import ReportButton from "@/features/moderation/components/ReportButton";
import useBlockUser from "@/features/moderation/hooks/useBlockUser";
import EquipmentCard from "../components/EquipmentCard";
import ListEquipmentDialog from "../components/ListEquipmentDialog";
import { deleteEquipment, getEquipmentItem, getSimilarEquipment } from "../api";

const renderSimilar = (item, actions) => <EquipmentCard equipment={item} {...actions} />;

/**
 * /equipment/:id (FE-2.3): photos, rent/sale and condition badges, price, details, seller,
 * description, similar equipment. The price has no rent period yet (FQ3).
 * Owner: Edit and Delete. Others: Contact seller (Show phone / Chat), Report listing (FE-5.3),
 * and a quiet Block / Unblock user control on the seller card (FE-5.5): while blocked, the contact
 * button is replaced by a note box and the listing stays visible.
 */
export default function EquipmentDetailsPage() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const { isAuthenticated } = useAuth();
  const { status, listing: equipment, retry, setListing } = useListingDetails(getEquipmentItem, id);

  // Blocking (FE-5.5): only a logged-in visitor on someone else's listing. The status comes from
  // GET /api/users/{id}/block; after a change the listing is reloaded for fresh contact flags.
  const sellerId = equipment?.seller?.id;
  const canBlockSeller = Boolean(sellerId) && isAuthenticated && !equipment?.is_owner;
  const sellerBlock = useBlockUser(sellerId, { enabled: canBlockSeller });
  const sellerBlocked = canBlockSeller && sellerBlock.blockedByMe;
  const refreshListing = () => {
    if (!equipment?.id) return;
    getEquipmentItem(equipment.id).then(setListing).catch(() => {});
  };

  const back = { to: "/equipment", label: t("equipment.back") };

  let body;
  if (status === "loading") {
    body = <ListingSkeleton />;
  } else if (status !== "ready") {
    body = <ListingState variant={status} back={back} onRetry={retry} />;
  } else {
    const condition = toTitleCase(equipment.condition);
    body = (
      <ListingDetailsLayout
        back={back}
        gallery={<ImageGallery images={equipment.image_urls ?? []} alt={equipment.title} />}
        header={
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">
                {toTitleCase(equipment.type)}
              </span>
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: EQUIPMENT_CONDITION_COLORS[equipment.condition] ?? "#6b7280" }}
              >
                {condition}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{equipment.title}</h1>
            <p className="text-2xl font-bold text-gray-900">Tk {equipment.price}</p>
          </div>
        }
        specs={
          <ListingSpecs
            items={[
              { icon: Tag, label: t("equipment.category"), value: toTitleCase(equipment.category) },
              { icon: Wrench, label: t("equipment.condition"), value: condition },
              {
                icon: Calendar,
                label: t("equipment.manufactured"),
                value: formatLongDate(equipment.manufacturing_date, lang),
              },
              { icon: MapPin, label: t("equipment.location"), value: equipment.location },
              { icon: Clock, label: t("equipment.listed"), value: formatLongDate(equipment.created_at, lang) },
            ]}
          />
        }
        actions={
          <div className="space-y-2">
            {equipment.is_owner ? (
              <ListingOwnerActions
                listing={equipment}
                onDelete={() => deleteEquipment(equipment.id)}
                marketPath="/equipment"
                editDialog={ListEquipmentDialog}
                onSaved={setListing}
              />
            ) : (
              <>
                {sellerBlocked ? (
                  <div className="flex items-start gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-700">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                    <p>{t("moderation.blockedContactNote")}</p>
                  </div>
                ) : (
                  <ContactSellerButton listingType="equipment" listing={equipment} />
                )}
                <ReportButton reportableType="equipment" reportableId={equipment.id} />
              </>
            )}
          </div>
        }
        seller={
          <SellerCard
            seller={equipment.seller}
            action={
              canBlockSeller ? (
                <BlockUserButton
                  name={equipment.seller.name}
                  blocked={sellerBlocked}
                  onBlock={async () => {
                    await sellerBlock.block();
                    refreshListing();
                  }}
                  onUnblock={async () => {
                    await sellerBlock.unblock();
                    refreshListing();
                  }}
                />
              ) : null
            }
          />
        }
        description={equipment.description}
        similar={
          <SimilarListings
            listingId={equipment.id}
            load={getSimilarEquipment}
            renderItem={renderSimilar}
            title={t("equipment.similar")}
          />
        }
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-page">
      <Navbar />
      {body}
      <Footer />
    </div>
  );
}
