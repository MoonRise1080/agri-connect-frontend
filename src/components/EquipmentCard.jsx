import Chip from "@mui/material/Chip";
import Button from "./Button";
import { MapPin, Calendar, Tag } from "lucide-react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import { useNavigate } from "react-router-dom";

export default function EquipmentCard({ equipment, onContactSeller }) {
  const navigate = useNavigate();
  const truncatedDescription =
    equipment.description.length > 150
      ? equipment.description.substring(0, 150) + "..."
      : equipment.description;

  const categoryDisplayName =
    equipment.category.charAt(0).toUpperCase() + equipment.category.slice(1);

  const conditionColors = {
    New: "#16a34a",
    "Like New": "#0ea5e9",
    Used: "#f59e0b",
    "For Parts": "#dc2626",
  };

  return (
    <Card
      onClick={() => navigate(`/equipment/${equipment.id}`)}
      className="group hover:shadow-lg transition-shadow duration-200 bg-white border border-gray-200"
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
          label={equipment.condition}
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            bgcolor: conditionColors[equipment.condition] || "#6b7280",
            color: "white",
            fontSize: "0.75rem",
          }}
          size="small"
        />

        {/* Type badge */}
        <Chip
          label={equipment.type}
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
            <span>{equipment.condition}</span>
          </div>
        </div>

        <Button
          onClick={(e) => {
            e.stopPropagation();
            onContactSeller(equipment);
          }}
          className="w-full bg-gray-900 hover:bg-gray-800 text-white py-2.5"
        >
          Contact Seller
        </Button>
      </CardContent>
    </Card>
  );
}
