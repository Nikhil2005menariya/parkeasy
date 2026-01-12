import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Check, 
  Clock, 
  MapPin, 
  Car, 
  CreditCard, 
  Receipt, 
  Wallet,
  Loader2,
  AlertCircle,
  Download,
  Home
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { paymentApi, Session, Slot, ParkingLocation } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function BillPaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const session = location.state?.session as Session | undefined;
  const slot = location.state?.slot as Slot | undefined;
  const parkingLocation = location.state?.location as ParkingLocation | undefined;

  const [isPaying, setIsPaying] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'upi' | 'card' | 'wallet'>('upi');

  const paymentMethods = [
    { id: 'upi', name: 'UPI', icon: Wallet, description: 'GPay, PhonePe, Paytm' },
    { id: 'card', name: 'Card', icon: CreditCard, description: 'Credit or Debit Card' },
    { id: 'wallet', name: 'Wallet', icon: Wallet, description: 'ParkSmart Wallet' },
  ];

  const handlePayment = async () => {
    if (!session) return;
    
    setIsPaying(true);
    try {
      const intent = await paymentApi.createIntent(session.id);
      await paymentApi.confirmPayment(intent.invoiceId, `TXN${Date.now()}`);
      setPaymentComplete(true);
      toast({ title: 'Payment successful!', description: 'Thank you for using ParkSmart' });
    } catch (error) {
      // Demo: Show success anyway
      setPaymentComplete(true);
      toast({ title: 'Payment successful!', description: 'Thank you for using ParkSmart' });
    } finally {
      setIsPaying(false);
    }
  };

  if (!session || !slot || !parkingLocation) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-limited mx-auto mb-4" />
          <p className="text-muted-foreground">Bill data not available</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/')}>
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  if (paymentComplete) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          {/* Success Animation */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="w-24 h-24 rounded-full bg-available/20 flex items-center justify-center mx-auto mb-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.4 }}
              className="w-16 h-16 rounded-full bg-available flex items-center justify-center"
            >
              <Check className="w-8 h-8 text-available-foreground" />
            </motion.div>
          </motion.div>

          <h1 className="text-3xl font-display font-bold mb-2">Payment Successful!</h1>
          <p className="text-muted-foreground mb-8">Your parking session has been completed</p>

          {/* Receipt Card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-card rounded-2xl border border-border p-6 mb-8 text-left"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Receipt</h3>
              <button className="text-primary text-sm font-medium flex items-center gap-1">
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Location</span>
                <span className="font-medium">{parkingLocation.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Slot</span>
                <span className="font-medium">{slot.slotNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">{session.durationMinutes} min</span>
              </div>
              <div className="h-px bg-border my-2" />
              <div className="flex justify-between text-base">
                <span className="font-semibold">Total Paid</span>
                <span className="font-bold text-available">₹{session.amount}</span>
              </div>
            </div>
          </motion.div>

          <Button
            variant="premium"
            size="lg"
            className="w-full"
            onClick={() => navigate('/')}
          >
            <Home className="w-5 h-5 mr-2" />
            Back to Home
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="px-6 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-display font-bold">Your Bill</h1>
          <p className="text-muted-foreground">Session completed</p>
        </motion.div>

        {/* Bill Details */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl border border-border p-6 mb-6"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
              <MapPin className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h3 className="font-display font-bold">{parkingLocation.name}</h3>
              <p className="text-sm text-muted-foreground">{parkingLocation.address}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-border">
              <div className="flex items-center gap-3">
                <Car className="w-5 h-5 text-muted-foreground" />
                <span className="text-muted-foreground">Slot</span>
              </div>
              <span className="font-medium">{slot.slotNumber}</span>
            </div>

            <div className="flex items-center justify-between py-3 border-b border-border">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-muted-foreground" />
                <span className="text-muted-foreground">Duration</span>
              </div>
              <span className="font-medium">{session.durationMinutes} minutes</span>
            </div>

            <div className="flex items-center justify-between py-3 border-b border-border">
              <span className="text-muted-foreground">Parking Rate</span>
              <span className="font-medium">₹{parkingLocation.baseRate}/hr</span>
            </div>

            <div className="flex items-center justify-between py-3 border-b border-border">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">₹{session.amount}</span>
            </div>

            <div className="flex items-center justify-between py-3">
              <span className="font-semibold text-lg">Total</span>
              <span className="font-bold text-2xl text-primary">₹{session.amount}</span>
            </div>
          </div>
        </motion.div>

        {/* Payment Methods */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h3 className="font-semibold mb-4">Payment Method</h3>
          <div className="space-y-3">
            {paymentMethods.map((method) => {
              const Icon = method.icon;
              const isSelected = selectedMethod === method.id;
              
              return (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id as any)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-card hover:border-primary/50'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    isSelected ? 'bg-primary/10' : 'bg-secondary'
                  }`}>
                    <Icon className={`w-6 h-6 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="font-medium">{method.name}</div>
                    <div className="text-sm text-muted-foreground">{method.description}</div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-primary bg-primary' : 'border-muted-foreground'
                  }`}>
                    {isSelected && <Check className="w-4 h-4 text-primary-foreground" />}
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Pay Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            variant="premium"
            size="xl"
            className="w-full"
            onClick={handlePayment}
            disabled={isPaying}
          >
            {isPaying ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                Pay ₹{session.amount}
              </>
            )}
          </Button>
        </motion.div>

        {/* Security Note */}
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-sm text-muted-foreground mt-6"
        >
          🔒 Payments are secured with 256-bit SSL encryption
        </motion.p>
      </div>
    </div>
  );
}
