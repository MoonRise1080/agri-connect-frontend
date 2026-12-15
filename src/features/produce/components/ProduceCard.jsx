import { useNavigate } from "react-router-dom";
import Chip from "@mui/material/Chip";
import { MapPin, Calendar, Package } from "lucide-react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { toTitleCase } from "@/lib/format";
import { cardPhotoProps } from "@/lib/listingPhotos";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import ListingOwnerActions from "@/components/listing/ListingOwnerActions";
import { ListProduceDialog } from "./ListProduceDialog";
import { deleteProduce } from "../api";

/**
 * Produce in the market grid and in "Similar produce". The whole card opens the details page
 * (FE-2.2.4). "Contact farmer" opens the phone / chat menu (ContactSellerButton, FE-3.1); on your own
 * listings Edit and Delete take its place. `onSaved(listing)` / `onDeleted()` let the list update.
 */
export default function ProduceCard({ produce, onSaved, onDeleted }) {
  const navigate = useNavigate();
  const openDetails = () => navigate(`/produce/${produce.id}`);
  const categoryDisplayName = toTitleCase(produce.category);

  return (
    <Card
      onClick={openDetails}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          openDetails();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={produce.title}
      className="flex h-full flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 group hover:shadow-lg transition-shadow duration-200 bg-surface border border-gray-200"
    >
      <div className="relative">
        <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
          <img
            {...cardPhotoProps(produce.image_urls?.[0] || "/placeholder.svg")}
            alt={produce.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </div>
        {produce.isOrganic && (
          <Chip
            label="Organic"
            sx={{
              position: "absolute",
              top: 12,
              left: 12,
              bgcolor: "#16a34a",
              color: "white",
              fontSize: "0.75rem",
              "&:hover": { bgcolor: "#15803d" },
            }}
            size="small"
          />
        )}
      </div>

      <CardContent className="flex flex-1 flex-col p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-lg text-gray-900 mb-1">
            {produce.title}
          </h3>
          <p className="text-sm text-gray-600 font-medium">
            {categoryDisplayName}
          </p>
        </div>

        <div className="text-xl font-bold text-gray-900">
          Tk {produce.price}{" "}
          <span className="text-sm font-normal text-gray-600">
            per {produce.unit}
          </span>
        </div>

        {/* Always three lines high, so long and short descriptions give cards of the same size */}
        <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 h-[3lh]">
          {produce.description}
        </p>

        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span>{produce.location}</span>
          </div>

          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-400" />
            <span>Available: {produce.available_units_left}</span>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>
              Harvested: {new Date(produce.harvest_date).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="mt-auto">
          {produce.is_owner ? (
            <ListingOwnerActions
              variant="card"
              listing={produce}
              onDelete={() => deleteProduce(produce.id)}
              onDeleted={onDeleted}
              marketPath="/produce"
              editDialog={ListProduceDialog}
              onSaved={onSaved}
            />
          ) : (
            <ContactSellerButton listingType="produce" listing={produce} variant="card" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
