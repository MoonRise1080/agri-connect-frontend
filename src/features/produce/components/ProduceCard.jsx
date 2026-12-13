import { useNavigate } from "react-router-dom";
import Chip from "@mui/material/Chip";
import Button from "@/components/Button";
import { MapPin, Calendar, Package } from "lucide-react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { toTitleCase } from "@/lib/format";

/**
 * Produce in the market grid and in "Similar produce". The whole card opens the details page
 * (FE-2.2.4). Contact Farmer runs `onContactFarmer(produce)` if given, otherwise it also opens
 * the details page, where the phone number is (ContactSellerButton replaces it in FE-3.1).
 */
export default function ProduceCard({ produce, onContactFarmer }) {
  const navigate = useNavigate();
  const openDetails = () => navigate(`/produce/${produce.id}`);
  const truncatedDescription =
    produce.description.length > 150
      ? produce.description.substring(0, 150) + "..."
      : produce.description;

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
      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 group hover:shadow-lg transition-shadow duration-200 bg-surface border border-gray-200"
    >
      <div className="relative">
        <div className="aspect-[4/3] bg-gray-100 rounded-t-lg overflow-hidden">
          <img
            src={produce.image_urls?.[0] || "/placeholder.svg"}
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

      <CardContent className="p-4 space-y-3">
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

        <p className="text-sm text-gray-600 leading-relaxed min-h-[60px]">
          {truncatedDescription}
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

        <Button
          onClick={(e) => {
            e.stopPropagation(); // don't also trigger the card's click
            if (onContactFarmer) onContactFarmer(produce);
            else openDetails();
          }}
          className="w-full bg-ink hover:bg-ink-hover text-white py-2.5"
        >
          Contact Farmer
        </Button>
      </CardContent>
    </Card>
  );
}
