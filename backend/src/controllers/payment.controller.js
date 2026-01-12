const Invoice = require("../models/Invoice");
const ParkingSession = require("../models/ParkingSession");

/**
 * USER: Create payment intent (mock)
 */
exports.createPaymentIntent = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const userId = req.user.id;

    const session = await ParkingSession.findById(sessionId);
    if (!session || session.status !== "COMPLETED") {
      return res.status(400).json({ message: "Invalid session" });
    }

    const invoice = await Invoice.create({
      session: session._id,
      user: userId,
      amount: session.amount,
      provider: "MOCK",
    });

    res.json({
      invoiceId: invoice._id,
      amount: invoice.amount,
      currency: invoice.currency,
      status: invoice.status,
      // frontend will redirect to gateway later
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to create payment intent" });
  }
};

/**
 * USER: Confirm payment (mock success)
 */
exports.confirmPayment = async (req, res) => {
  try {
    const { invoiceId, providerRef } = req.body;

    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    invoice.status = "PAID";
    invoice.providerRef = providerRef || "MOCK_SUCCESS";
    await invoice.save();

    res.json({ message: "Payment successful", invoice });
  } catch (err) {
    res.status(500).json({ message: "Payment confirmation failed" });
  }
};
