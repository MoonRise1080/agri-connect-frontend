import { useLocation } from "react-router-dom";
import { useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";

export default function Checkout() {
  const location = useLocation();

  const produce = location.state?.produce;
  const quantity = location.state?.quantity || 1;

  const base_url = import.meta.env.VITE_BASE_API;

  const [shipping, setShipping] = useState("free");

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    zip: "",
    description: "",
  });

  const shippingCost = shipping === "express" ? 100 : 0;

  const subtotal = produce.price * quantity;

  const total = subtotal + shippingCost;

  const placeOrder = async () => {
    const token = localStorage.getItem("token");

    await axios.post(
      `${base_url}/api/checkout`,
      {
        ...form,

        shipping_method: shipping,
        shipping_cost: shippingCost,
        total_price: total,

        items: [
          {
            produce_id: produce.id,
            quantity: quantity,
            price: produce.price,
          },
        ],
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );

    alert("Order placed successfully");
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <Navbar />

      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 p-10">
        {/* SHIPPING FORM */}

        <div className="bg-white p-6 rounded-xl shadow space-y-4">
          <h2 className="text-xl font-semibold">Shipping Address</h2>

          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="First name"
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="border p-2 rounded"
            />

            <input
              placeholder="Last name"
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="border p-2 rounded"
            />
          </div>

          <input
            placeholder="Email"
            className="border p-2 rounded w-full"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <input
            placeholder="Phone"
            className="border p-2 rounded w-full"
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />

          <div className="grid grid-cols-3 gap-4">
            <input
              placeholder="City"
              className="border p-2 rounded"
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />

            <input
              placeholder="State"
              className="border p-2 rounded"
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />

            <input
              placeholder="Zip"
              className="border p-2 rounded"
              onChange={(e) => setForm({ ...form, zip: e.target.value })}
            />
          </div>

          <textarea
            placeholder="Description"
            className="border p-2 rounded w-full"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          {/* SHIPPING */}

          <div className="space-y-2">
            <label className="flex justify-between border p-3 rounded">
              <span>Free Shipping</span>

              <input
                type="radio"
                checked={shipping === "free"}
                onChange={() => setShipping("free")}
              />
            </label>

            <label className="flex justify-between border p-3 rounded">
              <span>Express Shipping</span>

              <input
                type="radio"
                checked={shipping === "express"}
                onChange={() => setShipping("express")}
              />
            </label>
          </div>
        </div>

        {/* ORDER SUMMARY */}

        <div className="bg-white p-6 rounded-xl shadow h-fit">
          <h2 className="text-xl font-semibold mb-4">Your Cart</h2>

          <div className="flex justify-between mb-3">
            <span>{produce.title}</span>

            <span>Tk {subtotal}</span>
          </div>

          <div className="flex justify-between text-gray-600">
            <span>Shipping</span>

            <span>Tk {shippingCost}</span>
          </div>

          <hr className="my-3" />

          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>

            <span>Tk {total}</span>
          </div>

          <button
            onClick={placeOrder}
            className="w-full mt-6 bg-black text-white py-3 rounded"
          >
            Continue to Payment
          </button>
        </div>
      </div>
    </div>
  );
}
