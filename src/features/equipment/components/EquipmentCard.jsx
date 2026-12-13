import { useNavigate } from "react-router-dom";
import Chip from "@mui/material/Chip";
import { MapPin, Calendar, Tag } from "lucide-react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { EQUIPMENT_CONDITION_COLORS } from "@/constants/equipment";
import { toTitleCase } from "@/lib/format";
import ContactSellerButton from "@/features/messaging/components/ContactSellerButton";

/**
 * Equipment in the market grid and in "Similar equipment". The whole card opens the details page
 * (FE-2.3.4). "Contact seller" opens the phone / chat menu (ContactSellerButton, FE-3.1); it isn't
 * shown on your own listings.
 */
export default function EquipmentCard({ equipment }) {
  const navigate = useNavigate();
  const openDetails = () => navigate(`/equipment/${equipment.id}`);
  const truncatedDescription =
    equipment.description.length > 150
      ? equipment.description.substring(0, 150) + "..."
      : equipment.description;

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
      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 group hover:shadow-lg transition-shadow duration-200 bg-surface border border-gray-200"
    >
      <div className="relative">
        <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
          <img
            src={equipment.image_urls?.[0] || "/placeholder-equipment.svg"}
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

      <CardContent className="p-4 space-y-3">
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

        <p className="text-sm text-gray-600 leading-relaxed min-h-[60px]">
          {truncatedDescription}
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

        <ContactSellerButton listingType="equipment" listing={equipment} variant="card" />
      </CardContent>
    </Card>
  );
}
