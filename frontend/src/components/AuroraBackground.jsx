export default function AuroraBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-void">
      <div
        className="absolute top-[-10%] left-[-10%] w-[45vw] h-[45vw] rounded-full animate-drift"
        style={{
          background: "radial-gradient(circle, rgba(94,234,212,0.16), transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-[-15%] right-[-10%] w-[50vw] h-[50vw] rounded-full animate-drift"
        style={{
          background: "radial-gradient(circle, rgba(167,139,250,0.14), transparent 70%)",
          animationDelay: "-9s",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}
