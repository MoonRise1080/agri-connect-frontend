import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";

export default function Checkout() {
  const base_url = import.meta.env.VITE_BASE_API;
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [errors, setErrors] = useState({});

  const [cartItems, setCartItems] = useState([]);
  const [shipping, setShipping] = useState("free");
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    fetchCart();
  }, []);

  async function fetchCart() {
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const res = await axios.get(`${base_url}/api/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setCartItems(res.data || []);
    } catch (err) {
      console.error(err);
    }
  }

  const shippingCost = shipping === "express" ? 100 : 0;

  const subtotal = cartItems.reduce((sum, item) => {
    return sum + (item?.produce?.price || 0) * item.quantity;
  }, 0);

  const total = subtotal + shippingCost;

  const validateForm = () => {
    let newErrors = {};

    if (!form.first_name.trim())
      newErrors.first_name = "First name is required";

    if (!form.last_name.trim()) newErrors.last_name = "Last name is required";

    if (!form.email.match(/^\S+@\S+\.\S+$/))
      newErrors.email = "Valid email is required";

    if (!form.phone.match(/^[0-9]{10,15}$/))
      newErrors.phone = "Valid phone number required";

    if (!form.city.trim()) newErrors.city = "City is required";

    if (!form.state.trim()) newErrors.state = "State is required";

    if (!form.zip.match(/^[0-9]{4,10}$/))
      newErrors.zip = "Valid ZIP code required";

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const placeOrder = async () => {
    if (!validateForm()) {
      return;
    }

    if (cartItems.length === 0) {
      alert("Your cart is empty");
      return;
    }

    try {
      setLoading(true);

      const items = cartItems.map((item) => ({
        produce_id: item.produce_id,
        quantity: item.quantity,
      }));

      await axios.post(
        `${base_url}/api/checkout`,
        {
          ...form,
          shipping_method: shipping,
          shipping_cost: shippingCost,
          items: items,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert("Order placed successfully");

      setCartItems([]);

      navigate("/");
    } catch (err) {
      console.error(err);

      if (err.response?.data?.message) {
        alert(err.response.data.message);
      } else {
        alert("Order failed");
      }
    } finally {
      setLoading(false);
    }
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
              className="border p-2 rounded"
              onChange={(e) =>
                setForm({ ...form, first_name: e.target.value })
              }
            />

            <input
              placeholder="Last name"
              className="border p-2 rounded"
              onChange={(e) =>
                setForm({ ...form, last_name: e.target.value })
              }
            />
          </div>

          {errors.first_name && (
            <p className="text-red-500 text-sm">{errors.first_name}</p>
          )}

          {errors.last_name && (
            <p className="text-red-500 text-sm">{errors.last_name}</p>
          )}

          <input
            placeholder="Email"
            className="border p-2 rounded w-full"
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          {errors.email && (
            <p className="text-red-500 text-sm">{errors.email}</p>
          )}

          <input
            placeholder="Phone"
            className="border p-2 rounded w-full"
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />

          {errors.phone && (
            <p className="text-red-500 text-sm">{errors.phone}</p>
          )}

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

          {errors.city && (
            <p className="text-red-500 text-sm">{errors.city}</p>
          )}

          {errors.state && (
            <p className="text-red-500 text-sm">{errors.state}</p>
          )}

          {errors.zip && (
            <p className="text-red-500 text-sm">{errors.zip}</p>
          )}

          <textarea
            placeholder="Description"
            className="border p-2 rounded w-full"
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
          />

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
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

          {cartItems.length === 0 && (
            <p className="text-gray-500">Your cart is empty</p>
          )}

          {cartItems.map((item) => (
            <div key={item.id} className="flex justify-between mb-3">
              <span>
                {item?.produce?.title} × {item.quantity}
              </span>

              <span>
                Tk {(item?.produce?.price || 0) * item.quantity}
              </span>
            </div>
          ))}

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
            disabled={loading}
            onClick={placeOrder}
            className="w-full mt-6 bg-black text-white py-3 rounded"
          >
            {loading ? "Placing Order..." : "Continue to Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}