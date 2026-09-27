import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiHome, FiArrowLeft } from 'react-icons/fi';
import { motion } from 'framer-motion';

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      className="min-h-screen bg-cv-dark flex items-center justify-center p-6 text-center"
      style={{
        backgroundImage: 'radial-gradient(circle at center, #1b1b3a 0%, #0A0A0F 80%)',
      }}
    >
      <div className="max-w-md">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-9xl font-black text-cv-red tracking-widest drop-shadow-[0_0_30px_rgba(229,9,20,0.3)]">
            404
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mt-6 mb-2">Lost in space?</h1>
          <p className="text-white/50 text-sm md:text-base mb-8">
            The page you are looking for doesn't exist or has been moved to another coordinate.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/home')}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <FiHome size={18} />
              Back to Home
            </button>
            <button
              onClick={() => navigate(-1)}
              className="btn-secondary flex items-center justify-center gap-2"
            >
              <FiArrowLeft size={18} />
              Go Back
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default NotFoundPage;
