import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";

export default function CartPage() {

  const [cartItems, setCartItems] = useState([]);
  const [total, setTotal] = useState(0);

  const base_url = import.meta.env.VITE_BASE_API;
  const token = localStorage.getItem("token");

  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  async function fetchCart() {
    try {

      const res = await axios.get(`${base_url}/api/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const items = Array.isArray(res.data) ? res.data : [];

      setCartItems(items);
      calculateTotal(items);

    } catch (err) {
      console.error(err);
      setCartItems([]);
    }
  }

  function calculateTotal(items) {

    if (!Array.isArray(items)) {
      setTotal(0);
      return;
    }

    let sum = 0;

    items.forEach((item) => {
      if (item?.produce?.price) {
        sum += item.produce.price * item.quantity;
      }
    });

    setTotal(sum);
  }

  async function removeItem(id) {
    try {

      await axios.delete(`${base_url}/api/cart/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      fetchCart();

    } catch (err) {
      console.error(err);
    }
  }

  function checkout() {
    navigate("/checkout");
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <Navbar />

      <div className="max-w-6xl mx-auto p-6">

        <h1 className="text-2xl font-bold mb-6">
          Your Cart
        </h1>

        {cartItems?.length === 0 && (
          <p>Your cart is empty</p>
        )}

        <div className="space-y-4">

          {cartItems?.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between bg-white p-4 rounded-lg shadow"
            >

              <div className="flex items-center gap-4">

                <img
                  src={item?.produce?.image_urls?.[0]}
                  alt=""
                  className="w-20 h-20 object-cover rounded"
                />

                <div>
                  <h2 className="font-semibold">
                    {item?.produce?.title}
                  </h2>

                  <p className="text-gray-600">
                    Tk {item?.produce?.price}/{item?.produce?.unit}
                  </p>

                  <p className="text-sm text-gray-500">
                    Quantity: {item.quantity}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">

                <p className="font-bold">
                  Tk {(item?.produce?.price || 0) * item.quantity}
                </p>

                <button
                  onClick={() => removeItem(item.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  Remove
                </button>

              </div>

            </div>
          ))}

        </div>

        {cartItems?.length > 0 && (

          <div className="mt-8 bg-white p-6 rounded-lg shadow">

            <div className="flex justify-between text-lg font-semibold mb-4">
              <span>Total</span>
              <span>Tk {total}</span>
            </div>

            <button
              onClick={checkout}
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700"
            >
              Proceed to Checkout
            </button>

          </div>

        )}

      </div>

    </div>
  );
}