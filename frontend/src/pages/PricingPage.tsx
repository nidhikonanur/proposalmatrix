import { useState } from "react";
import { useToast } from "@vector-ui";
import { useAuth } from "@/auth";
import { api } from "@/services/api";

const styles = `
  .pricing { min-height:100vh; background:#f2efe9; padding:48px; }
  .pricing-title { font-size:40px; font-weight:900; letter-spacing:-0.04em; margin-bottom:10px; }
  .pricing-sub { color:rgba(26,26,24,0.58); max-width:720px; margin-bottom:28px; line-height:1.6; }
  .pricing-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 320px)); gap:18px; }
  .pricing-card { background:#fff; border:1px solid rgba(26,26,24,0.1); border-radius:16px; padding:24px; }
  .pricing-name { font-size:22px; font-weight:900; margin-bottom:6px; }
  .pricing-price { font-size:34px; font-weight:900; letter-spacing:-0.04em; margin-bottom:10px; }
  .pricing-list { margin:0 0 18px; padding-left:18px; color:rgba(26,26,24,0.68); line-height:1.7; }
  .pricing-btn { border:none; background:#1a35f0; color:#fff; border-radius:10px; padding:12px 16px; font-weight:800; cursor:pointer; }
`;

export function PricingPage() {
  const { toast } = useToast();
  const { isAuthenticated, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);

  async function handleUpgrade() {
    if (!isAuthenticated) {
      toast({ title: "Sign in required", description: "Create an account before starting a subscription." });
      return;
    }
    setLoading(true);
    try {
      const response = await api.post("/api/accounts/billing/checkout/");
      const checkoutUrl = response.data.checkout_url as string | null | undefined;
      if (checkoutUrl) {
        window.location.href = checkoutUrl;
        return;
      }
      await refreshUser();
      toast({ title: "Subscription updated", description: response.data.detail ?? "Your plan is now active." });
    } catch {
      toast({ title: "Upgrade unavailable", description: "Stripe checkout is not configured yet.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{styles}</style>
      <div className="pricing">
        <div className="pricing-title">Pricing</div>
        <div className="pricing-sub">Choose a plan for your proposal team. The backend now persists subscription state per user and can redirect to Stripe when a payment link is configured.</div>
        <div className="pricing-grid">
          <div className="pricing-card">
            <div className="pricing-name">Starter</div>
            <div className="pricing-price">$0</div>
            <ul className="pricing-list">
              <li>Single-user workspace</li>
              <li>RFP library and matrix export</li>
              <li>Trial subscription status in the database</li>
            </ul>
          </div>
          <div className="pricing-card">
            <div className="pricing-name">Professional</div>
            <div className="pricing-price">$79/mo</div>
            <ul className="pricing-list">
              <li>Team-ready proposal workspace</li>
              <li>Priority support and managed billing</li>
              <li>Stripe-ready checkout flow</li>
            </ul>
            <button className="pricing-btn" onClick={() => void handleUpgrade()} disabled={loading}>
              {loading ? "Working..." : "Upgrade"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
