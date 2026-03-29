import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../UI/Button';
import { Card } from '../UI/Card';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const PhoneLogin = () => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone -> otp
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const { login } = useAuthStore();

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.1 }
    },
    exit: { opacity: 0, y: -20, transition: { duration: 0.2 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
    show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 100, damping: 15 } }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await axios.post(`${API_URL}/auth/send-otp`, { phone });
      setStep('otp');
    } catch (err) {
      setError('Failed to send OTP. Check server.');
    }
    setLoading(false);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/auth/verify-otp`, { phone, otp });
      login(res.data.user, res.data.token);
    } catch (err) {
      setError('Invalid OTP.');
    }
    setLoading(false);
  };

  return (
    <motion.div 
      initial="hidden" 
      animate="show" 
      exit="exit"
      variants={{
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { duration: 0.5 } },
        exit: { opacity: 0 }
      }}
      className="min-h-screen bg-surface-dark flex flex-col justify-center items-center p-6 relative overflow-hidden"
    >
      {/* Background Graphic */}
      <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-primary-600/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2 translate-x-1/2 animate-neon-pulse" />
      <div className="absolute bottom-0 left-0 w-[30rem] h-[30rem] bg-primary-400/10 rounded-full blur-[100px] pointer-events-none translate-y-1/3 -translate-x-1/3" />

      <motion.div
        variants={containerVariants}
        className="w-full max-w-sm z-10 flex flex-col items-center"
      >
        <motion.div variants={itemVariants} className="text-center mb-10 w-full">
          <h1 className="text-5xl font-black italic tracking-tighter mb-2 drop-shadow-lg">
            <span className="text-white">TURF</span>
            <span className="text-gradient drop-shadow-[0_0_15px_rgba(255,71,61,0.5)]">RUN</span>
          </h1>
          <p className="text-gray-400 font-medium tracking-wide">Claim your city, one step at a time.</p>
        </motion.div>

        <motion.div variants={itemVariants} className="w-full">
          <Card className="glass-neon p-8 w-full border border-primary-500/20 shadow-[0_8px_32px_0_rgba(255,71,61,0.15)] rounded-2xl">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }} 
                animate={{ opacity: 1, scale: 1 }} 
                className="mb-6 text-sm text-red-400 bg-red-950/50 border border-red-500/30 p-4 rounded-xl font-medium text-center shadow-[0_0_10px_rgba(255,0,0,0.2)]"
              >
                {error}
              </motion.div>
            )}
            
            <AnimatePresence mode="wait">
              {step === 'phone' ? (
                <motion.form 
                  key="phone-form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleSendOtp} 
                  className="space-y-6"
                >
                  <div className="space-y-3">
                    <label className="text-sm font-semibold tracking-wide text-gray-300 uppercase">📱 Mobile Number</label>
                    <div className="flex gap-2 relative">
                      <span className="bg-surface-darker/80 border border-white/10 rounded-xl px-4 py-3 flex items-center text-gray-400 font-bold shadow-inner">+91</span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="flex-1 bg-surface-darker/80 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500/80 focus:border-primary-500/50 transition-all shadow-inner"
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button type="submit" size="lg" className="w-full shadow-[0_0_20px_rgba(255,71,61,0.3)] hover:shadow-[0_0_30px_rgba(255,71,61,0.5)]" disabled={loading}>
                      {loading ? 'Sending...' : 'Send OTP'}
                    </Button>
                  </motion.div>
                </motion.form>
              ) : (
                <motion.form 
                  key="otp-form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleVerify} 
                  className="space-y-6"
                >
                  <div className="space-y-3">
                    <label className="text-sm font-semibold tracking-wide text-gray-300 uppercase block text-center">
                      Enter OTP sent to <span className="text-primary-400">{phone}</span>
                    </label>
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="••••••"
                      maxLength={6}
                      className="w-full bg-surface-darker/80 border border-white/10 rounded-xl px-4 py-4 text-white placeholder-gray-600 text-center tracking-[0.75em] text-2xl font-mono focus:outline-none focus:ring-2 focus:ring-primary-500/80 focus:border-primary-500/50 transition-all shadow-inner"
                      required
                      autoFocus
                    />
                  </div>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button type="submit" size="lg" className="w-full shadow-[0_0_20px_rgba(255,71,61,0.3)] hover:shadow-[0_0_30px_rgba(255,71,61,0.5)]" disabled={loading}>
                      {loading ? 'Verifying...' : 'Authenticate'}
                    </Button>
                  </motion.div>
                </motion.form>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};
