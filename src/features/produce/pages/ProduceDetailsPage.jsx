import { useParams } from "react-router-dom";
import { Calendar, Clock, MapPin, Package, Tag } from "lucide-react";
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
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import ProduceCard from "../components/ProduceCard";
import ListProduceDialog from "../components/ListProduceDialog";
import { deleteProduce, getProduce, getSimilarProduce } from "../api";

const renderSimilar = (item, actions) => <ProduceCard produce={item} {...actions} />;

/**
 * /produce/:id (FE-2.2): photos, price, details, seller, description, similar produce.
 * Owner: Edit and Delete. Others: Show phone number (chat comes in FE-3.1).
 */
export default function ProduceDetailsPage() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const { status, listing: produce, retry, setListing } = useListingDetails(getProduce, id);

  const back = { to: "/produce", label: t("produce.back") };

  let body;
  if (status === "loading") {
    body = <ListingSkeleton />;
  } else if (status !== "ready") {
    body = <ListingState variant={status} back={back} onRetry={retry} />;
  } else {
    const inStock = produce.available_units_left > 0;
    body = (
      <ListingDetailsLayout
        back={back}
        gallery={<ImageGallery images={produce.image_urls ?? []} alt={produce.title} />}
        header={
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                {toTitleCase(produce.category)}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  inStock ? "bg-leaf-100 text-leaf-700" : "bg-gray-200 text-gray-700"
                }`}
              >
                {inStock ? t("produce.inStock") : t("produce.soldOut")}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{produce.title}</h1>
            <p className="text-2xl font-bold text-gray-900">
              Tk {produce.price}{" "}
              <span className="text-base font-normal text-gray-600">
                {t("produce.perUnit").replace("{unit}", produce.unit)}
              </span>
            </p>
          </div>
        }
        specs={
          <ListingSpecs
            items={[
              { icon: Tag, label: t("produce.category"), value: toTitleCase(produce.category) },
              {
                icon: Package,
                label: t("produce.available"),
                value: `${produce.available_units_left} ${produce.unit}`,
              },
              { icon: Calendar, label: t("produce.harvested"), value: formatLongDate(produce.harvest_date, lang) },
              { icon: MapPin, label: t("produce.location"), value: produce.location },
              { icon: Clock, label: t("produce.listed"), value: formatLongDate(produce.created_at, lang) },
            ]}
          />
        }
        actions={
          produce.is_owner ? (
            <ListingOwnerActions
              listing={produce}
              onDelete={() => deleteProduce(produce.id)}
              marketPath="/produce"
              editDialog={ListProduceDialog}
              onSaved={setListing}
            />
          ) : (
            <ContactSellerButton listingType="produce" listing={produce} />
          )
        }
        seller={<SellerCard seller={produce.seller} title={t("produce.farmer")} />}
        description={produce.description}
        similar={
          <SimilarListings
            listingId={produce.id}
            load={getSimilarProduce}
            renderItem={renderSimilar}
            title={t("produce.similar")}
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
