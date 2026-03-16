import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";

export default function ProduceDetails() {
  const { id } = useParams();

  const [produce, setProduce] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const base_url = import.meta.env.VITE_BASE_API;

  useEffect(() => {
    async function fetchProduce() {
      try {
        const res = await axios.get(`${base_url}/api/produces/${id}`);

        setProduce(res.data.data);
        setSelectedImage(res.data.data.image_urls?.[0]);
      } catch (err) {
        console.error(err);
      }
    }

    fetchProduce();
  }, [id]);

  if (!produce) return <div className="p-10">Loading...</div>;

  return (
    <div className="bg-white min-h-screen">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* IMAGE SECTION */}
        <div className="flex gap-4">

          {/* thumbnails */}
          <div className="flex flex-col gap-3">
            {produce.image_urls?.map((img, index) => (
              <img
                key={index}
                src={img}
                onClick={() => setSelectedImage(img)}
                className="w-20 h-20 object-cover rounded-lg cursor-pointer border hover:border-black"
              />
            ))}
          </div>

          {/* main image */}
          <div className="flex-1">
            <img
              src={selectedImage}
              className="w-full h-[500px] object-cover rounded-xl"
            />
          </div>
        </div>

        {/* DETAILS SECTION */}
        <div className="space-y-6">

          <h1 className="text-3xl font-bold">{produce.title}</h1>

          <p className="text-gray-600">{produce.location}</p>

          <div className="text-2xl font-bold text-green-600">
            Tk {produce.price}/{produce.unit}
          </div>

          <p className="text-gray-700">
            {produce.description}
          </p>

          <div className="border-t pt-4 space-y-2">

            <p>
              <span className="font-semibold">Category:</span>{" "}
              {produce.category}
            </p>

            <p>
              <span className="font-semibold">Available:</span>{" "}
              {produce.available_units_left} {produce.unit}
            </p>

            <p>
              <span className="font-semibold">Harvest Date:</span>{" "}
              {produce.harvest_date}
            </p>

            <p>
              <span className="font-semibold">Farmer:</span>{" "}
              {produce.user?.name}
            </p>

          </div>

          {/* BUY SECTION */}
          <div className="flex gap-4 pt-4">

            <button className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700">
              Buy Now
            </button>

            <button className="border px-6 py-3 rounded-lg hover:bg-gray-100">
              Contact Farmer
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}