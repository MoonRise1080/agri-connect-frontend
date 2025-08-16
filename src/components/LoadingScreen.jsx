import { motion } from "framer-motion";
import React from "react";

function LoadingScreen({ message = "Please wait..." }) {
  return (
    <motion.div
      key="loading"
      className="flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-green-600 border-t-transparent"></div>
      <p className="mt-4 text-lg font-medium text-gray-700">{message}</p>
    </motion.div>
  );
}

export default LoadingScreen;
