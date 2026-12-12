import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";

export default function ProduceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [produce, setProduce] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [showCartPopup, setShowCartPopup] = useState(false);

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

  // ADD TO CART
  const addToCart = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        `${base_url}/api/cart/add`,
        {
          produce_id: produce.id,
          quantity: quantity,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setShowCartPopup(true);
    } catch (err) {
      console.error(err);
      alert("Failed to add to cart");
    }
  };

  // BUY NOW
  const buyNow = async () => {
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        `${base_url}/api/cart/add`,
        {
          produce_id: produce.id,
          quantity: quantity,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      navigate("/checkout");
    } catch (err) {
      console.error(err);
      alert("Failed to process order");
    }
  };

  if (!produce) return <div className="p-10">Loading...</div>;

  return (
    <div className="bg-white min-h-screen">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* IMAGE SECTION */}
        <div className="flex gap-4">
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

          <p className="text-gray-700">{produce.description}</p>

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

          {/* QUANTITY SELECTOR */}
          <div className="flex items-center gap-4 pt-4">
            <span className="font-semibold">Quantity</span>

            <div className="flex items-center border rounded-lg">
              <button
                onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                className="px-4 py-2 hover:bg-gray-100"
              >
                -
              </button>

              <span className="px-6">{quantity}</span>

              <button
                onClick={() => setQuantity(quantity + 1)}
                className="px-4 py-2 hover:bg-gray-100"
              >
                +
              </button>
            </div>
          </div>

          {/* BUY SECTION */}
          <div className="flex gap-4 pt-4">
            <button
              onClick={addToCart}
              className="border border-gray-800 px-6 py-3 rounded-lg hover:bg-gray-100 flex-1"
            >
              Add to Cart
            </button>

            <button
              onClick={buyNow}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 flex-1"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* CART POPUP */}
      {showCartPopup && (
        <div className="fixed top-6 right-6 bg-white shadow-2xl border rounded-xl p-5 w-80 z-50">
          <h3 className="font-semibold text-lg mb-2">Item added to cart</h3>

          <p className="text-gray-700 mb-4">{produce.title}</p>

          <div className="flex gap-3">
            <button
              onClick={() => navigate("/cart")}
              className="flex-1 bg-black text-white py-2 rounded-lg"
            >
              View Cart
            </button>

            <button
              onClick={() => setShowCartPopup(false)}
              className="flex-1 border py-2 rounded-lg"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
