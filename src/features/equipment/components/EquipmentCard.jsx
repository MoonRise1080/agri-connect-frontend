import { useNavigate } from "react-router-dom";
import Chip from "@mui/material/Chip";
import { MapPin, Calendar, Tag } from "lucide-react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { EQUIPMENT_CONDITION_COLORS } from "@/constants/equipment";
import { toTitleCase } from "@/lib/format";
import { cardPhotoProps } from "@/lib/listingPhotos";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";
import ListingOwnerActions from "@/components/listing/ListingOwnerActions";
import { ListEquipmentDialog } from "./ListEquipmentDialog";
import { deleteEquipment } from "../api";

/**
 * Equipment in the market grid and in "Similar equipment". The whole card opens the details page
 * (FE-2.3.4). "Contact seller" opens the phone / chat menu (ContactSellerButton, FE-3.1); on your own
 * listings Edit and Delete take its place. `onSaved(listing)` / `onDeleted()` let the list update.
 */
export default function EquipmentCard({ equipment, onSaved, onDeleted }) {
  const navigate = useNavigate();
  const openDetails = () => navigate(`/equipment/${equipment.id}`);
  const categoryDisplayName = toTitleCase(equipment.category);
  const conditionLabel = toTitleCase(equipment.condition);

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
      aria-label={equipment.title}
      className="flex h-full flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 group hover:shadow-lg transition-shadow duration-200 bg-surface border border-gray-200"
    >
      <div className="relative">
        <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
          <img
            {...cardPhotoProps(equipment.image_urls?.[0] || "/placeholder-equipment.svg")}
            alt={equipment.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </div>

        {/* Condition badge */}
        <Chip
          label={conditionLabel}
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            bgcolor: EQUIPMENT_CONDITION_COLORS[equipment.condition] || "#6b7280",
            color: "white",
            fontSize: "0.75rem",
          }}
          size="small"
        />

        {/* Type badge */}
        <Chip
          label={toTitleCase(equipment.type)}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            bgcolor: "#374151",
            color: "white",
            fontSize: "0.75rem",
          }}
          size="small"
        />
      </div>

      <CardContent className="flex flex-1 flex-col p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-lg text-gray-900 mb-1">
            {equipment.title}
          </h3>
          <p className="text-sm text-gray-600 font-medium">
            {categoryDisplayName}
          </p>
        </div>

        <div className="text-xl font-bold text-gray-900">
          Tk {equipment.price}
        </div>

        {/* Always three lines high, so long and short descriptions give cards of the same size */}
        <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 h-[3lh]">
          {equipment.description}
        </p>

        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span>{equipment.location}</span>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>
              Manufactured:{" "}
              {new Date(equipment.manufacturing_date).toLocaleDateString()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-gray-400" />
            <span>{conditionLabel}</span>
          </div>
        </div>

        <div className="mt-auto">
          {equipment.is_owner ? (
            <ListingOwnerActions
              variant="card"
              listing={equipment}
              onDelete={() => deleteEquipment(equipment.id)}
              onDeleted={onDeleted}
              marketPath="/equipment"
              editDialog={ListEquipmentDialog}
              onSaved={onSaved}
            />
          ) : (
            <ContactSellerButton listingType="equipment" listing={equipment} variant="card" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
