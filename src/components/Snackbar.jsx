import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle } from "lucide-react";

const Snackbar = ({ show, onClose, header, message }) => {
  // Auto close after 2 seconds
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed top-5 right-5 z-50 w-80 rounded-xl bg-blue-50 text-gray-800 shadow-lg"
        >
          <div className="flex items-center gap-2 border-b border-blue-200 px-4 py-2 font-semibold">
            <AlertCircle size={20} />
            {header}
          </div>
          <div className="px-4 py-3 text-sm">{message}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Snackbar;
