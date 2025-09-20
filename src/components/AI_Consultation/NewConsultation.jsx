// import { useState, useEffect } from "react";

// import axios from "axios";

// const NewConsultation = ({ isOpen, onClose, onSuccess }) => {
//   const base_url = import.meta.env.VITE_BASE_API;

//   const [formData, setFormData] = useState({
//     cropType: "",
//     issueType: "",
//     problemDescription: "",
//     image: null,
//   });

//   const [imagePreview, setImagePreview] = useState(null);

//   const [loading, setLoading] = useState(false); // ✅ loading state

//   const cropOptions = [
//     "Wheat",
//     "Corn",
//     "Rice",
//     "Soybeans",
//     "Cotton",
//     "Potatoes",
//     "Tomatoes",
//     "Apples",
//     "Grapes",
//     "Other",
//   ];

//   const issueOptions = [
//     "Pest infestation",
//     "Disease",
//     "Nutrient deficiency",
//     "Water issues",
//     "Weather damage",
//     "Growth abnormalities",
//     "Other",
//   ];

//   const handleInputChange = (field, value) => {
//     setFormData((prev) => ({
//       ...prev,
//       [field]: value,
//     }));
//   };

//   // ✅ Fixed: only one async handleSubmit
//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     try {
//       // send JSON request (Laravel generate expects JSON, not FormData)
//       await axios.post(
//         `${base_url}/api/consultations/generate`,

//         {
//           cropType: formData.cropType,
//           issueType: formData.issueType,
//           problemDescription: formData.problemDescription,
//         },
//         {
//           headers: {
//             Authorization: `Bearer ${localStorage.getItem("token")}`,
//           },
//         }
//       );

//       if (onSuccess) onSuccess(); // refresh list in parent
//       alert("Consultation submitted successfully!");

//       // Reset state

//       setFormData({
//         cropType: "",
//         issueType: "",
//         problemDescription: "",
//         image: null,
//       });
//       setImagePreview(null);
//       onClose();
//     } catch (err) {
//       console.error("❌ Failed to submit consultation:", err);
//       alert("Something went wrong while submitting!");

//     } finally {
//       setLoading(false); // ✅ stop loading

//     }
//   };

//   const handleCancel = () => {
//     setFormData({
//       cropType: "",
//       issueType: "",
//       problemDescription: "",
//       image: null,
//     });
//     setImagePreview(null);
//     onClose();
//   };

//   const handleImageChange = (e) => {
//     const file = e.target.files[0];
//     if (file) {
//       const reader = new FileReader();
//       reader.onloadend = () => {
//         setImagePreview(reader.result);
//         handleInputChange("image", file);
//       };
//       reader.readAsDataURL(file);
//     }
//   };

//   useEffect(() => {
//     document.body.style.overflow = isOpen ? "hidden" : "auto";
//   }, [isOpen]);

//   if (!isOpen) return null;

//   return (
//     <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-opacity duration-300">
//       <div
//         className={`
//           bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden
//           transform transition-all duration-300
//           ${isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0"}
//         `}
//       >
//         {/* Header */}
//         <div className="bg-green-600 py-4 px-6 flex justify-between items-center">
//           <h2 className="text-white text-xl font-bold">
//             Submit Agricultural Consultation
//           </h2>
//           <button
//             onClick={onClose}
//             className="text-white hover:text-gray-200 text-lg"
//           >
//             ×
//           </button>
//         </div>

//         {/* Form */}
//         <form
//           onSubmit={handleSubmit}
//           className="p-6 max-h-[80vh] overflow-y-auto"
//         >
//           {/* Crop Type */}
//           <div className="mb-4">
//             <label className="block text-gray-700 font-medium mb-2">
//               Crop Type
//             </label>
//             <select
//               value={formData.cropType}
//               onChange={(e) => handleInputChange("cropType", e.target.value)}
//               className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
//               required
//             >
//               <option value="">Select crop</option>
//               {cropOptions.map((crop) => (
//                 <option key={crop} value={crop}>
//                   {crop}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {/* Issue Type */}
//           <div className="mb-4">
//             <label className="block text-gray-700 font-medium mb-2">
//               Issue Type
//             </label>
//             <select
//               value={formData.issueType}
//               onChange={(e) => handleInputChange("issueType", e.target.value)}
//               className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
//               required
//             >
//               <option value="">Select issue type</option>
//               {issueOptions.map((issue) => (
//                 <option key={issue} value={issue}>
//                   {issue}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {/* Problem Description */}
//           <div className="mb-4">
//             <label className="block text-gray-700 font-medium mb-2">
//               Describe the Problem
//             </label>
//             <textarea
//               value={formData.problemDescription}
//               onChange={(e) =>
//                 handleInputChange("problemDescription", e.target.value)
//               }
//               placeholder="Describe what you're seeing..."
//               className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 h-32"
//               required
//             />
//           </div>

//           {/* Image Upload */}
//           <div className="mb-6">
//             <label className="block text-gray-700 font-medium mb-2">
//               Upload Image
//             </label>
//             <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md p-4">
//               {imagePreview ? (
//                 <div className="mb-4">
//                   <img
//                     src={imagePreview}
//                     alt="Preview"
//                     className="max-h-48 mx-auto rounded-md"
//                   />
//                 </div>
//               ) : (
//                 <p className="text-gray-500 mb-4 text-center">
//                   Upload a clear photo of the affected area
//                 </p>
//               )}
//               <label className="cursor-pointer bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors">
//                 Choose Image
//                 <input
//                   type="file"
//                   accept="image/*"
//                   onChange={handleImageChange}
//                   className="hidden"
//                 />
//               </label>
//             </div>
//           </div>

//           {/* Buttons */}
//           <div className="flex justify-between">
//             <button
//               type="button"
//               onClick={handleCancel}
//               className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 transition-colors"

//               disabled={loading} // ✅ disable while loading

//             >
//               Cancel
//             </button>

//             <button
//               type="submit"

//               className={`px-6 py-2 rounded-md text-white transition-colors ${
//                 loading
//                   ? "bg-green-400 cursor-not-allowed"
//                   : "bg-green-600 hover:bg-green-700"
//               }`}
//               disabled={loading} // ✅ disable while loading
//             >
//               {loading ? "Submitting..." : "Submit for Analysis"}

//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };

// export default NewConsultation;
import { useState, useEffect } from "react";
import axios from "axios";

const NewConsultation = ({ isOpen, onClose, onSuccess }) => {
  const base_url = import.meta.env.VITE_BASE_API;

  const [formData, setFormData] = useState({
    cropType: "",
    issueType: "",
    problemDescription: "",
    image: null,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false); // ✅ loading state

  const cropOptions = [
    "Wheat",
    "Corn",
    "Rice",
    "Soybeans",
    "Cotton",
    "Potatoes",
    "Tomatoes",
    "Apples",
    "Grapes",
    "Other",
  ];

  const issueOptions = [
    "Pest infestation",
    "Disease",
    "Nutrient deficiency",
    "Water issues",
    "Weather damage",
    "Growth abnormalities",
    "Other",
  ];

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true); // ✅ start loading

    try {
      // send JSON request (Laravel generate expects JSON, not FormData)
      await axios.post(
        `${base_url}/api/consultations/generate`,
        {
          cropType: formData.cropType,
          issueType: formData.issueType,
          problemDescription: formData.problemDescription,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (onSuccess) onSuccess(); // refresh list in parent
      alert("Consultation submitted successfully!");

      // Reset state
      setFormData({
        cropType: "",
        issueType: "",
        problemDescription: "",
        image: null,
      });
      setImagePreview(null);
      onClose();
    } catch (err) {
      console.error("❌ Failed to submit consultation:", err);
      alert("Something went wrong while submitting!");
    } finally {
      setLoading(false); // ✅ stop loading
    }
  };

  const handleCancel = () => {
    setFormData({
      cropType: "",
      issueType: "",
      problemDescription: "",
      image: null,
    });
    setImagePreview(null);
    onClose();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        handleInputChange("image", file);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "auto";
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-opacity duration-300">
      <div
        className={`
          bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden
          transform transition-all duration-300
          ${isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0"}
        `}
      >
        {/* Header */}
        <div className="bg-green-600 py-4 px-6 flex justify-between items-center">
          <h2 className="text-white text-xl font-bold">
            Submit Agricultural Consultation
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-lg"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-6 max-h-[80vh] overflow-y-auto"
        >
          {/* Crop Type */}
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Crop Type
            </label>
            <select
              value={formData.cropType}
              onChange={(e) => handleInputChange("cropType", e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">Select crop</option>
              {cropOptions.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>
          </div>

          {/* Issue Type */}
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Issue Type
            </label>
            <select
              value={formData.issueType}
              onChange={(e) => handleInputChange("issueType", e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">Select issue type</option>
              {issueOptions.map((issue) => (
                <option key={issue} value={issue}>
                  {issue}
                </option>
              ))}
            </select>
          </div>

          {/* Problem Description */}
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Describe the Problem
            </label>
            <textarea
              value={formData.problemDescription}
              onChange={(e) =>
                handleInputChange("problemDescription", e.target.value)
              }
              placeholder="Describe what you're seeing..."
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 h-32"
              required
            />
          </div>

          {/* Image Upload */}
          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">
              Upload Image
            </label>
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md p-4">
              {imagePreview ? (
                <div className="mb-4">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-48 mx-auto rounded-md"
                  />
                </div>
              ) : (
                <p className="text-gray-500 mb-4 text-center">
                  Upload a clear photo of the affected area
                </p>
              )}
              <label className="cursor-pointer bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors">
                Choose Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-between">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 transition-colors"
              disabled={loading} // ✅ disable while loading
            >
              Cancel
            </button>

            <button
              type="submit"
              className={`px-6 py-2 rounded-md text-white transition-colors ${
                loading
                  ? "bg-green-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700"
              }`}
              disabled={loading} // ✅ disable while loading
            >
              {loading ? "Submitting..." : "Submit for Analysis"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewConsultation;
